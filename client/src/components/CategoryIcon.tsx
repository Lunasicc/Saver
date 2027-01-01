import { createElement } from 'react';
import { iconForCategory } from '../lib/categoryIcons';

type Props = {
  name: string | null | undefined;
  color?: string | null;
  /** The category's chosen icon key; falls back to one matching the name. */
  icon?: string | null;
  size?: number;
};

/** Ink on light colours, white on deep ones. */
function glyphColor(hex: string) {
  const channel = (i: number) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  const luminance = 0.2126 * channel(1) + 0.7152 * channel(3) + 0.0722 * channel(5);
  return luminance > 0.24 ? '#1d1746' : '#ffffff';
}

/** Flat pictogram on a solid disc of the category's colour; "?" when uncategorized. */
export function CategoryIcon({ name, color, icon, size = 40 }: Props) {
  const fill = name && color ? color : null;
  return (
    <span
      className="cat-icon"
      aria-hidden="true"
      style={{
        width: size,
        height: size,
        background: fill ?? 'var(--warning-soft)',
        color: fill ? glyphColor(fill) : 'var(--warning)',
      }}
    >
      {createElement(iconForCategory(name, icon), { size: Math.round(size * 0.5), weight: 'fill' })}
    </span>
  );
}
