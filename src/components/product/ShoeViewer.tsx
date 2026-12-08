// The product page's 3D shoe (plan 09). Loaded lazily by ProductView only when a shopper opens the
// 3D view, so three.js never reaches the server build or the page's first load. React Three Fiber 8
// (React 18). Everything comes from three's bundled addons: GLTFLoader with its meshopt decoder (the
// catalog GLBs need EXT_meshopt_compression, EXT_texture_webp and KHR_mesh_quantization), OrbitControls
// and RoomEnvironment (built locally, no HDR download). Nothing loads from a CDN.
//
// Colors: each part mesh gets its own material clone; a preset sets each part's base color to its
// zone's hex, and the customizer's colors (plan 10) override it per part label. The GLB's own base colors equal its madeFromColor preset and its neutral shading is baked
// into the textures, so tone mapping is off (`flat`) to keep the hex true.
//
// Failures reach the island through onFail (load, timeout, context loss); anything thrown while
// rendering is re-thrown by R3F's Canvas to the island's error boundary.
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useEffect, useRef, useState } from 'react';
import { Box3, Color, Group, Mesh, MathUtils, PMREMGenerator, PerspectiveCamera, Texture, Triangle, Vector3, type BufferGeometry, type Material, type Object3D } from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { DesignColors, PartInfo } from '../../lib/design';
import type { Viewer3dFailure } from '../../scripts/analytics';
import type { ProductModel } from '../../server/product-model';

export interface ShoeViewerProps {
	model: ProductModel;
	/** The picked Color choice; null or a choice without a preset shows the model's own colors. */
	choiceId: string | null;
	/** A design's colors by part label (plan 10); they override the preset. */
	colors?: DesignColors | null;
	/** Once after the model loads: each part label's surface share and own color. */
	onParts?: (parts: PartInfo[]) => void;
	/** Arrow presses, signed (each step turns the shoe 45°). */
	turn: number;
	onReady: () => void;
	onInteract: (kind: 'drag' | 'zoom') => void;
	onFail: (reason: Viewer3dFailure, error: unknown) => void;
}

const LOAD_TIMEOUT_MS = 20_000;
const TURN_STEP = Math.PI / 4;
const FOV = 30;

/** A material whose base color can be set (every glTF PBR material). */
type Tintable = Material & { color: Color };

interface LoadedShoe {
	root: Group;
	/** zone → that zone's materials, cloned per part. */
	byZone: Map<string, Tintable[]>;
	/** part label → its materials (the customizer's unit). */
	byLabel: Map<string, Tintable[]>;
	/** Per label: surface share and own color, in model order. */
	parts: PartInfo[];
	/** Each material's own color, for a color without a preset. */
	original: Map<Tintable, Color>;
}

const prefersReducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
	return new Promise((resolve, reject) => {
		const timer = setTimeout(() => reject(new Error(`3D model timed out after ${ms / 1000} s`)), ms);
		promise.then(
			(value) => {
				clearTimeout(timer);
				resolve(value);
			},
			(error) => {
				clearTimeout(timer);
				reject(error);
			},
		);
	});
}

/** World-space surface area of a mesh (quantized and interleaved attributes included). */
function surfaceArea(geometry: BufferGeometry, mesh: Mesh): number {
	const position = geometry.getAttribute('position');
	if (!position) return 0;
	const index = geometry.getIndex();
	const count = index ? index.count : position.count;
	const [a, b, c] = [new Vector3(), new Vector3(), new Vector3()];
	const triangle = new Triangle(a, b, c);
	let area = 0;
	for (let i = 0; i + 2 < count; i += 3) {
		const [ia, ib, ic] = index ? [index.getX(i), index.getX(i + 1), index.getX(i + 2)] : [i, i + 1, i + 2];
		a.fromBufferAttribute(position, ia).applyMatrix4(mesh.matrixWorld);
		b.fromBufferAttribute(position, ib).applyMatrix4(mesh.matrixWorld);
		c.fromBufferAttribute(position, ic).applyMatrix4(mesh.matrixWorld);
		area += triangle.getArea();
	}
	return area;
}

function prepare(scene: Object3D, model: ProductModel): LoadedShoe {
	const byZone = new Map<string, Tintable[]>();
	const byLabel = new Map<string, Tintable[]>();
	const original = new Map<Tintable, Color>();
	const areas = new Map<string, number>();
	const ownHex = new Map<string, string>();
	scene.updateMatrixWorld(true);
	for (const part of model.parts) {
		const node = scene.getObjectByName(part.node);
		if (!areas.has(part.label)) areas.set(part.label, 0);
		node?.traverse((child) => {
			if (!(child instanceof Mesh)) return;
			areas.set(part.label, areas.get(part.label)! + surfaceArea(child.geometry, child));
			const clone = (Array.isArray(child.material) ? child.material : [child.material]).map((m: Material) => m.clone());
			child.material = Array.isArray(child.material) ? clone : clone[0];
			for (const material of clone) {
				if (!('color' in material) || !(material.color instanceof Color)) continue;
				const tintable = material as Tintable;
				original.set(tintable, tintable.color.clone());
				if (!ownHex.has(part.label)) ownHex.set(part.label, `#${tintable.color.getHexString().toUpperCase()}`);
				byZone.set(part.zone, [...(byZone.get(part.zone) ?? []), tintable]);
				byLabel.set(part.label, [...(byLabel.get(part.label) ?? []), tintable]);
			}
		});
	}
	const total = [...areas.values()].reduce((sum, a) => sum + a, 0);
	const parts: PartInfo[] = [...areas.entries()].map(([label, area]) => ({
		label,
		share: total > 0 ? area / total : 1 / areas.size,
		originalHex: ownHex.get(label) ?? '#FFFFFF',
	}));
	// Turn the shoe to its default angle, then stand it on the floor, centered.
	const root = new Group();
	const turned = new Group();
	turned.rotation.y = MathUtils.degToRad(model.rotateYDegrees);
	turned.add(scene);
	root.add(turned);
	const box = new Box3().setFromObject(root);
	const center = box.getCenter(new Vector3());
	turned.position.set(-center.x, -box.min.y, -center.z);
	return { root, byZone, byLabel, parts, original };
}

function dispose(root: Object3D) {
	root.traverse((child) => {
		if (!(child instanceof Mesh)) return;
		child.geometry.dispose();
		for (const material of Array.isArray(child.material) ? child.material : [child.material]) {
			for (const value of Object.values(material)) if (value instanceof Texture) value.dispose();
			material.dispose();
		}
	});
}

function applyPreset(shoe: LoadedShoe, model: ProductModel, choiceId: string | null, colors?: DesignColors | null) {
	const preset = model.presets.find((p) => p.choiceId === choiceId);
	for (const [zone, materials] of shoe.byZone) {
		const hex = preset?.zones[zone];
		for (const material of materials) {
			if (hex) material.color.set(hex);
			else material.color.copy(shoe.original.get(material)!);
		}
	}
	// A design's part colors win over the colorway.
	if (colors) for (const [label, hex] of Object.entries(colors)) for (const material of shoe.byLabel.get(label) ?? []) material.color.set(hex);
}

/** Lighting: a local room environment plus one soft key light. */
function Lights() {
	const gl = useThree((s) => s.gl);
	const scene = useThree((s) => s.scene);
	useEffect(() => {
		const pmrem = new PMREMGenerator(gl);
		const room = new RoomEnvironment();
		const env = pmrem.fromScene(room, 0.04).texture;
		scene.environment = env;
		scene.environmentIntensity = 0.6;
		return () => {
			scene.environment = null;
			env.dispose();
			room.dispose();
			pmrem.dispose();
		};
	}, [gl, scene]);
	return (
		<>
			<ambientLight intensity={0.25} />
			<directionalLight position={[3, 6, 4]} intensity={0.9} />
		</>
	);
}

interface StageProps {
	shoe: LoadedShoe;
	turn: number;
	onReady: () => void;
	onInteract: (kind: 'drag' | 'zoom') => void;
}

/** Frames the shoe, drives the controls (turntable, damping, arrow turns) and reports the first frame. */
function Stage({ shoe, turn, onReady, onInteract }: StageProps) {
	const camera = useThree((s) => s.camera) as PerspectiveCamera;
	const gl = useThree((s) => s.gl);
	const invalidate = useThree((s) => s.invalidate);
	const controls = useRef<OrbitControls | null>(null);
	const pendingTurn = useRef(0);
	const lastTurn = useRef(turn);
	const reported = useRef(false);
	const callbacks = useRef({ onReady, onInteract });
	callbacks.current = { onReady, onInteract };

	useEffect(() => {
		// Fit: the camera sits in front of the shoe, a little above, far enough that its bounding sphere fits.
		const box = new Box3().setFromObject(shoe.root);
		const size = box.getSize(new Vector3());
		const radius = size.length() / 2;
		const halfFov = MathUtils.degToRad(FOV / 2);
		const halfFovX = Math.atan(Math.tan(halfFov) * camera.aspect);
		const distance = (radius / Math.sin(Math.min(halfFov, halfFovX))) * 0.78;
		const target = new Vector3(0, size.y * 0.45, 0);
		camera.fov = FOV;
		camera.near = distance / 100;
		camera.far = distance * 10;
		camera.position.copy(target).add(new Vector3(0, distance * 0.28, distance).setLength(distance));
		camera.updateProjectionMatrix();

		const c = new OrbitControls(camera, gl.domElement);
		c.target.copy(target);
		c.enablePan = false;
		c.enableDamping = true;
		c.dampingFactor = 0.08;
		c.minDistance = distance * 0.6;
		c.maxDistance = distance * 1.6;
		c.maxPolarAngle = Math.PI * 0.55;
		c.autoRotate = !prefersReducedMotion();
		c.autoRotateSpeed = 1.2;
		c.update();
		controls.current = c;

		const onChange = () => invalidate();
		const stopTurntable = () => {
			c.autoRotate = false;
		};
		const onPointerDown = () => {
			stopTurntable();
			callbacks.current.onInteract('drag');
		};
		const onWheel = () => {
			stopTurntable();
			callbacks.current.onInteract('zoom');
		};
		c.addEventListener('change', onChange);
		gl.domElement.addEventListener('pointerdown', onPointerDown);
		gl.domElement.addEventListener('wheel', onWheel, { passive: true });
		invalidate();
		return () => {
			c.removeEventListener('change', onChange);
			gl.domElement.removeEventListener('pointerdown', onPointerDown);
			gl.domElement.removeEventListener('wheel', onWheel);
			c.dispose();
			controls.current = null;
		};
	}, [shoe, camera, gl, invalidate]);

	// Arrow turns: queue 45° per step, eased in over a few frames (at once under reduced motion).
	useEffect(() => {
		const delta = turn - lastTurn.current;
		lastTurn.current = turn;
		if (!delta || !controls.current) return;
		controls.current.autoRotate = false;
		pendingTurn.current += delta * TURN_STEP;
		invalidate();
	}, [turn, invalidate]);

	useFrame(() => {
		const c = controls.current;
		if (!c) return;
		let moved = false;
		if (pendingTurn.current !== 0) {
			const step = prefersReducedMotion() ? pendingTurn.current : pendingTurn.current * 0.2;
			const angle = Math.abs(pendingTurn.current) < 0.002 ? pendingTurn.current : step;
			const offset = camera.position.clone().sub(c.target).applyAxisAngle(new Vector3(0, 1, 0), angle);
			camera.position.copy(c.target).add(offset);
			pendingTurn.current -= angle;
			moved = true;
		}
		// update() returns true while damping or the turntable still moves the camera.
		if (c.update() || moved || c.autoRotate || pendingTurn.current !== 0) invalidate();
		if (!reported.current) {
			reported.current = true;
			// After this frame is on screen.
			requestAnimationFrame(() => callbacks.current.onReady());
		}
	});

	return <primitive object={shoe.root} />;
}

export default function ShoeViewer({ model, choiceId, colors = null, onParts, turn, onReady, onInteract, onFail }: ShoeViewerProps) {
	const [shoe, setShoe] = useState<LoadedShoe | null>(null);
	const failed = useRef(false);
	const onFailRef = useRef(onFail);
	onFailRef.current = onFail;
	const choiceRef = useRef(choiceId);
	choiceRef.current = choiceId;
	const colorsRef = useRef(colors);
	colorsRef.current = colors;
	const onPartsRef = useRef(onParts);
	onPartsRef.current = onParts;
	// R3F forces a context loss when it disposes the canvas on close: only a live viewer can fail.
	const alive = useRef(true);
	useEffect(
		() => () => {
			alive.current = false;
		},
		[],
	);
	const fail = (reason: Viewer3dFailure, error: unknown) => {
		if (failed.current || !alive.current) return;
		failed.current = true;
		onFailRef.current(reason, error);
	};

	useEffect(() => {
		let cancelled = false;
		let loaded: LoadedShoe | null = null;
		const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
		withTimeout(loader.loadAsync(model.modelUrl), LOAD_TIMEOUT_MS)
			.then((gltf) => {
				loaded = prepare(gltf.scene, model);
				// Colored before its first frame.
				applyPreset(loaded, model, choiceRef.current, colorsRef.current);
				if (cancelled) dispose(loaded.root);
				else {
					setShoe(loaded);
					onPartsRef.current?.(loaded.parts);
				}
			})
			.catch((error) => {
				if (!cancelled) fail('load_failed', error);
			});
		return () => {
			cancelled = true;
			if (loaded) dispose(loaded.root);
		};
		// One model per mount; the island remounts the viewer to retry.
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [model.modelUrl]);

	const invalidateRef = useRef<(() => void) | null>(null);
	useEffect(() => {
		if (!shoe) return;
		applyPreset(shoe, model, choiceId, colors);
		invalidateRef.current?.();
	}, [shoe, model, choiceId, colors]);

	return (
		<Canvas
			className="shoe-viewer-canvas"
			frameloop="demand"
			dpr={[1, 2]}
			flat
			camera={{ fov: FOV, position: [0, 0, 3] }}
			gl={{ antialias: true, alpha: true }}
			onCreated={({ gl, invalidate }) => {
				invalidateRef.current = invalidate;
				gl.setClearColor(0x000000, 0);
				gl.domElement.addEventListener('webglcontextlost', (event) => {
					event.preventDefault();
					fail('context_lost', new Error('WebGL context lost'));
				});
			}}
		>
			<Lights />
			{shoe && <Stage shoe={shoe} turn={turn} onReady={onReady} onInteract={onInteract} />}
		</Canvas>
	);
}
