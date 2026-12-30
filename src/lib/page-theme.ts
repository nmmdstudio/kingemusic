// Each variant paints the page behind it (visible on overscroll and in the
// browser chrome) and puts things back when you leave.
export function pageTheme(color: string): () => void {
	const root = document.documentElement;
	const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
	const before = { bg: root.style.backgroundColor, theme: meta?.content };
	root.style.backgroundColor = color;
	if (meta) meta.content = color;
	return () => {
		root.style.backgroundColor = before.bg;
		if (meta && before.theme) meta.content = before.theme;
	};
}

// Adds `.is-in` to every [data-rise] element under `root` as it scrolls in.
export function observeRise(root: ParentNode = document): () => void {
	const io = new IntersectionObserver(
		(entries) => {
			for (const entry of entries) {
				if (!entry.isIntersecting) continue;
				entry.target.classList.add('is-in');
				io.unobserve(entry.target);
			}
		},
		{ rootMargin: '0px 0px -8% 0px', threshold: 0.05 }
	);
	root.querySelectorAll('[data-rise]').forEach((el) => io.observe(el));
	return () => io.disconnect();
}
