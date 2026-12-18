/**
 * Builds an SVG path string for a stadium capsule with 100% Figma-style
 * continuous corner smoothing (G2 curvature continuity where straight edges
 * meet curved arches, with zero flat segments along the short ends).
 *
 * At 100% smoothing (s = 1.0), the circular arc section vanishes (angleBeta = 0)
 * and each corner is formed by two symmetric cubic Beziers meeting at 45deg
 * with p = min(w, h) / 2 and r = p / 2.
 */
export function buildSmoothStadiumPath(width: number, height: number, inset = 0): string {
	const w = Math.max(2, width - inset * 2);
	const h = Math.max(2, height - inset * 2);
	const ox = inset;
	const oy = inset;

	const p = Math.min(w, h) / 2;
	const r = p / 2;
	const u = r * (1 - Math.SQRT1_2);
	const t2 = 2 * u;
	const t1 = (p + 4 * u) / 3;

	const f = (n: number) => Number(n.toFixed(2));

	return [
		`M ${f(ox + p)} ${f(oy)}`,
		`L ${f(ox + w - p)} ${f(oy)}`,
		`C ${f(ox + w - t1)} ${f(oy)} ${f(ox + w - t2)} ${f(oy)} ${f(ox + w - u)} ${f(oy + u)}`,
		`C ${f(ox + w)} ${f(oy + t2)} ${f(ox + w)} ${f(oy + t1)} ${f(ox + w)} ${f(oy + p)}`,
		`L ${f(ox + w)} ${f(oy + h - p)}`,
		`C ${f(ox + w)} ${f(oy + h - t1)} ${f(ox + w)} ${f(oy + h - t2)} ${f(ox + w - u)} ${f(oy + h - u)}`,
		`C ${f(ox + w - t2)} ${f(oy + h)} ${f(ox + w - t1)} ${f(oy + h)} ${f(ox + w - p)} ${f(oy + h)}`,
		`L ${f(ox + p)} ${f(oy + h)}`,
		`C ${f(ox + t1)} ${f(oy + h)} ${f(ox + t2)} ${f(oy + h)} ${f(ox + u)} ${f(oy + h - u)}`,
		`C ${f(ox)} ${f(oy + h - t2)} ${f(ox)} ${f(oy + h - t1)} ${f(ox)} ${f(oy + h - p)}`,
		`L ${f(ox)} ${f(oy + p)}`,
		`C ${f(ox)} ${f(oy + t1)} ${f(ox)} ${f(oy + t2)} ${f(ox + u)} ${f(oy + u)}`,
		`C ${f(ox + t2)} ${f(oy)} ${f(ox + t1)} ${f(oy)} ${f(ox + p)} ${f(oy)}`,
		'Z'
	].join(' ');
}
