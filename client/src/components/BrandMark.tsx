/** Three painted stripes turning a corner: the mural in miniature. */
export function BrandMark({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" strokeWidth="7" aria-hidden="true">
      <path d="M4.5 0V7A20.5 20.5 0 0 0 25 27.5H32" stroke="#ff5a1f" />
      <path d="M13.5 0V7A11.5 11.5 0 0 0 25 18.5H32" stroke="#ffb21a" />
      <path d="M22.5 0V7A2.5 2.5 0 0 0 25 9.5H32" stroke="#ff6fa8" />
    </svg>
  );
}
