// Catches anything thrown by the lazy 3D viewer: its code chunk failing to load, WebGL renderer
// creation, or a render error (R3F 8's Canvas re-throws errors from inside the scene to the nearest
// outer boundary). The island remounts it with a new key to retry.
import { Component, type ReactNode } from 'react';

interface Props {
	onError: (error: unknown) => void;
	children: ReactNode;
}

export class Viewer3dBoundary extends Component<Props, { failed: boolean }> {
	state = { failed: false };

	static getDerivedStateFromError() {
		return { failed: true };
	}

	componentDidCatch(error: unknown) {
		this.props.onError(error);
	}

	render() {
		return this.state.failed ? null : this.props.children;
	}
}
