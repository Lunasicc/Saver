import { useEffect } from 'react';
import { motion, useMotionValue, useReducedMotion, useSpring, useTransform } from 'framer-motion';
import { formatMoney } from '../lib/format';

type Props = {
  value: number;
  currency?: string;
  /** Render the cents smaller, for large headline figures. */
  splitCents?: boolean;
};

// Smoothly counts to the target whenever it changes.
export function AnimatedNumber({ value, currency = 'NZD', splitCents = false }: Props) {
  const reduced = useReducedMotion();
  const motionValue = useMotionValue(value);
  const spring = useSpring(motionValue, { stiffness: 140, damping: 24, mass: 0.6 });
  const full = useTransform(reduced ? motionValue : spring, (v) => formatMoney(v, currency));
  const whole = useTransform(full, (s) => s.replace(/\.\d{2}$/, ''));
  const cents = useTransform(full, (s) => s.match(/\.\d{2}$/)?.[0] ?? '');

  useEffect(() => {
    motionValue.set(value);
  }, [value, motionValue]);

  if (!splitCents) return <motion.span className="num">{full}</motion.span>;
  return (
    <span className="num" role="img" aria-label={formatMoney(value, currency)}>
      <motion.span aria-hidden="true">{whole}</motion.span>
      <motion.span aria-hidden="true" style={{ fontSize: '0.42em', color: 'var(--text-3)', letterSpacing: 0, marginLeft: '0.06em' }}>
        {cents}
      </motion.span>
    </span>
  );
}
