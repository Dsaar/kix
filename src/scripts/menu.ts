// Disclosure menus (Menu.astro, plan 04): open and close, nothing else.

function wire(root: HTMLElement) {
	const trigger = root.querySelector<HTMLButtonElement>('[data-menu-trigger]');
	const panel = root.querySelector<HTMLElement>('[data-menu-panel]');
	if (!trigger || !panel || root.dataset.menuWired) return;
	root.dataset.menuWired = 'true';

	const isOpen = () => !panel.hidden;
	const setOpen = (open: boolean, { focusTrigger = false } = {}) => {
		panel.hidden = !open;
		trigger.setAttribute('aria-expanded', String(open));
		if (!open && focusTrigger) trigger.focus();
	};

	trigger.setAttribute('aria-expanded', String(isOpen()));
	trigger.addEventListener('click', () => setOpen(!isOpen()));
	root.addEventListener('keydown', (event) => {
		if (event.key === 'Escape' && isOpen()) {
			event.preventDefault();
			setOpen(false, { focusTrigger: true });
		}
	});
	// Focus leaving the menu (Tab past the last item, or a click elsewhere) closes it.
	root.addEventListener('focusout', (event) => {
		const next = event.relatedTarget as Node | null;
		if (isOpen() && next && !root.contains(next)) setOpen(false);
	});
	document.addEventListener('pointerdown', (event) => {
		if (isOpen() && !root.contains(event.target as Node)) setOpen(false);
	});
}

export function initMenus(scope: ParentNode = document) {
	for (const root of scope.querySelectorAll<HTMLElement>('[data-menu]')) wire(root);
}
