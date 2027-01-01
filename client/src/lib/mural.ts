/**
 * Geometry for the spending mural: a bundle of vertical stripes, one per category,
 * each turning a corner into its own row. Widths are proportional to money, corners
 * share a centre line so the stripes stay nested and never cross.
 */
export type MuralSize = { bundle: number; gap: number; min: number; row: number; corner: number };

export type Stripe = { x: number; width: number; rowHeight: number; radius: number };

/** Stripes in row order: the first (largest) is innermost and turns off first. */
export function layoutStripes(values: number[], size: MuralSize): Stripe[] {
  const n = values.length;
  const total = values.reduce((s, v) => s + v, 0);
  // Every stripe gets a visible minimum; the rest of the bundle is shared by value.
  const spare = Math.max(0, size.bundle - size.gap * (n - 1) - size.min * n);
  let right = size.bundle;
  return values.map((v) => {
    const width = size.min + (total > 0 ? (v / total) * spare : 0);
    const x = right - width / 2;
    right -= width + size.gap;
    return { x, width, rowHeight: Math.max(size.row, width + 14), radius: size.corner + size.bundle - x };
  });
}

/** Down from the top edge, round the corner, out to `endX`. */
export function stripePath({ x, radius }: Stripe, y: number, endX: number) {
  const f = (n: number) => n.toFixed(1);
  return `M ${f(x)} 0 V ${f(y - radius)} A ${f(radius)} ${f(radius)} 0 0 0 ${f(x + radius)} ${f(y)} H ${f(endX)}`;
}
