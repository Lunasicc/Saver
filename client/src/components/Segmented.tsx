import { useId } from 'react';
import { motion } from 'framer-motion';

/** Small two-or-three-way switch between views of the same section. */
export function Segmented<T extends string>({
  options,
  value,
  onChange,
  label,
}: {
  options: { id: T; label: string }[];
  value: T;
  onChange: (id: T) => void;
  label: string;
}) {
  const id = useId();
  return (
    <div className="seg" role="group" aria-label={label}>
      {options.map((o) => {
        const on = o.id === value;
        return (
          <button key={o.id} aria-pressed={on} className={`seg-btn${on ? ' tab--active' : ''}`} onClick={() => onChange(o.id)}>
            {on && <motion.span layoutId={id} className="tab-bg" transition={{ type: 'spring', stiffness: 500, damping: 40 }} />}
            <span>{o.label}</span>
          </button>
        );
      })}
    </div>
  );
}
