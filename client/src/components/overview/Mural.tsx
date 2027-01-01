import { useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { formatMoney, formatMoneyWhole, monthShort } from '../../lib/format';
import { layoutStripes, stripePath, type MuralSize } from '../../lib/mural';
import type { MonthlyCategoryBreakdown } from '../../lib/types';
import { plural, txLink, type OverviewData } from './shared';

const WIDE: MuralSize = { bundle: 300, gap: 4, min: 5, row: 48, corner: 28 };
const NARROW: MuralSize = { bundle: 84, gap: 2, min: 3, row: 52, corner: 12 };
const COLLAPSED = 8;

const DRAW = { duration: 0.95, ease: [0.65, 0, 0.35, 1] as const };
const MOVE = { type: 'spring' as const, stiffness: 190, damping: 27 };
const INSTANT = { duration: 0 };

type Row = {
  key: string;
  name: string;
  value: number;
  color: string;
  over: number;
  category?: MonthlyCategoryBreakdown;
};

const overBy = (spent: number, budget: number | undefined) =>
  budget !== undefined && Math.round(spent * 100) > Math.round(budget * 100) ? spent - budget : 0;

/**
 * The month as a painted mural. Each stripe is a category and its thickness is money.
 * It pours down the page, turns off to its label, and opens when you pick it.
 */
export function Mural({ data, month, children }: { data: OverviewData; month: string; children: ReactNode }) {
  const { categories, uncategorized } = data.snapshot;
  const [showAll, setShowAll] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  const [hover, setHover] = useState<string | null>(null);
  const reduced = useReducedMotion();

  const rootRef = useRef<HTMLDivElement>(null);
  const rowsRef = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState({ width: 0, top: 0 });
  const [detailHeight, setDetailHeight] = useState(0);

  const budgets = useMemo(() => new Map(data.budgets.map((b) => [b.category_id, b.amount])), [data.budgets]);

  const rows = useMemo<Row[]>(() => {
    const all: Row[] = categories
      .filter((c) => c.total > 0)
      .map((c) => ({
        key: String(c.category_id),
        name: c.name,
        value: c.total,
        color: c.color,
        over: overBy(c.total, budgets.get(c.category_id)),
        category: c,
      }))
      .sort((a, b) => b.value - a.value);
    const keep = showAll || all.length <= COLLAPSED + 1 ? all.length : COLLAPSED;
    const shown = all.slice(0, keep);
    const rest = all.slice(keep);
    if (rest.length > 0) {
      const sum = (pick: (r: Row) => number) => rest.reduce((s, r) => s + pick(r), 0);
      shown.push({ key: 'rest', name: `${rest.length} more`, value: sum((r) => r.value), color: 'var(--line-strong)', over: sum((r) => r.over) });
    }
    if (uncategorized.total > 0) {
      shown.push({
        key: 'uncategorized',
        name: `${uncategorized.count} to categorize`,
        value: uncategorized.total,
        color: 'var(--text-3)',
        over: 0,
      });
    }
    return shown;
  }, [categories, uncategorized, budgets, showAll]);

  const size = box.width >= 760 ? WIDE : NARROW;
  const stripes = useMemo(() => layoutStripes(rows.map((r) => r.value), size), [rows, size]);
  const endX = size === WIDE ? Math.max(size.bundle + size.corner + 60, box.width - 500) : size.bundle + size.corner + 22;
  const openIndex = rows.findIndex((r) => r.key === open && r.category);

  useLayoutEffect(() => {
    const root = rootRef.current;
    const list = rowsRef.current;
    if (!root || !list) return;
    const measure = () => setBox({ width: root.clientWidth, top: list.offsetTop });
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(root);
    for (const el of root.children) observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Where each row's centre line sits, making room for whichever one is open.
  const centres = stripes.map((s, i) => {
    const above = stripes.slice(0, i).reduce((sum, p) => sum + p.rowHeight, 0);
    const detail = openIndex >= 0 && i > openIndex ? detailHeight : 0;
    return box.top + above + detail + s.rowHeight / 2;
  });

  const lit = hover ?? (openIndex >= 0 ? open : null);
  const move = reduced ? INSTANT : MOVE;

  function pick(row: Row) {
    if (row.key === 'rest') setShowAll(true);
    else setOpen((o) => (o === row.key ? null : row.key));
  }

  return (
    <div className="mural" ref={rootRef}>
      {box.width > 0 && (
        <svg className="mural-paint" aria-hidden="true">
          <AnimatePresence>
            {rows.map((row, i) => {
              const d = stripePath(stripes[i], centres[i], endX);
              return (
                <motion.path
                  key={row.key}
                  fill="none"
                  stroke={row.color}
                  initial={{ d, strokeWidth: stripes[i].width, pathLength: reduced ? 1 : 0, opacity: 1 }}
                  animate={{ d, strokeWidth: stripes[i].width, pathLength: 1, opacity: lit && lit !== row.key ? 0.16 : 1 }}
                  exit={{ opacity: 0, strokeWidth: 0, transition: { duration: 0.2 } }}
                  transition={{
                    default: move,
                    pathLength: reduced ? INSTANT : { ...DRAW, delay: i * 0.055 },
                    opacity: { duration: 0.18 },
                  }}
                />
              );
            })}
          </AnimatePresence>
        </svg>
      )}

      <div className="mural-head" style={{ paddingLeft: size.bundle + (size === WIDE ? 56 : 24) }}>
        {children}
      </div>

      <div ref={rowsRef} className="mural-rows" style={{ marginLeft: endX + (size === WIDE ? 20 : 12) }} onMouseLeave={() => setHover(null)}>
        {rows.map((row, i) => {
          const expanded = i === openIndex;
          const label = (
            <>
              <span className="mural-name">{row.name}</span>
              {row.over > 0 && <span className="mural-over">{formatMoneyWhole(row.over)} over</span>}
              <span className="mural-amount num">{formatMoneyWhole(row.value)}</span>
            </>
          );
          const shared = {
            className: `mural-row${lit && lit !== row.key ? ' mural-row--dim' : ''}`,
            onMouseEnter: () => setHover(row.key),
            onFocus: () => setHover(row.key),
            onBlur: () => setHover(null),
          };
          return (
            <motion.div
              key={row.key}
              initial={{ opacity: reduced ? 1 : 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.3, delay: 0.55 + i * 0.055 }}
            >
              {/* The stripe's own height, so label and paint always line up. */}
              <div className="mural-slot" style={{ height: stripes[i].rowHeight }}>
                {row.key === 'uncategorized' ? (
                  <Link to={txLink(month, 'uncategorized')} {...shared} className={`${shared.className} mural-row--todo`}>
                    {label}
                  </Link>
                ) : (
                  <button type="button" aria-expanded={row.category ? expanded : undefined} onClick={() => pick(row)} {...shared}>
                    {label}
                  </button>
                )}
              </div>
              <AnimatePresence initial={false}>
                {expanded && row.category && (
                  <motion.div
                    className="mural-detail"
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: detailHeight, opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ default: move, opacity: { duration: 0.15 } }}
                  >
                    <Measured onHeight={setDetailHeight}>
                      <Detail data={data} month={month} category={row.category} budget={budgets.get(row.category.category_id)} />
                    </Measured>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}

/** Reports its natural height, so the stripes below know how far to move. */
function Measured({ onHeight, children }: { onHeight: (h: number) => void; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => onHeight(el.offsetHeight);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [onHeight]);
  return <div ref={ref}>{children}</div>;
}

/** One category up close: recent months, its limit, and what it's made of. */
function Detail({
  data,
  month,
  category,
  budget,
}: {
  data: OverviewData;
  month: string;
  category: MonthlyCategoryBreakdown;
  budget: number | undefined;
}) {
  const { months } = data.history;
  const history = data.history.categories.find((h) => h.category_id === category.category_id);
  const peak = Math.max(...(history?.totals ?? []), 1);
  const over = overBy(category.total, budget);

  return (
    <div className="mural-detail-inner">
      <div className="mural-facts">
        {history && history.usual !== null && history.usual > 0 && (
          <span>
            <strong className="num">{formatMoneyWhole(history.usual)}</strong> in a usual month
          </span>
        )}
        {budget !== undefined && (
          <span>
            <strong className={`num${over > 0 ? ' amount--bad' : ''}`}>{formatMoneyWhole(over > 0 ? over : budget - category.total)}</strong>{' '}
            {over > 0 ? 'over' : 'left of'} {formatMoneyWhole(budget)} budget
          </span>
        )}
      </div>

      {history && history.totals.length > 1 && (
        <div className="mural-months">
          {history.totals.map((t, i) => (
            <div key={months[i]} title={`${monthShort(months[i])}: ${formatMoney(t)}`}>
              <span className="mural-month-track">
                <span
                  className="mural-month-bar"
                  style={{
                    height: `${Math.max((t / peak) * 100, 3)}%`,
                    background: i === history.totals.length - 1 ? category.color : 'var(--surface-3)',
                    animationDelay: `${i * 35}ms`,
                  }}
                />
              </span>
              {monthShort(months[i])}
            </div>
          ))}
        </div>
      )}

      {category.children.length > 0 && (
        <div className="mural-children">
          {category.children.map((c) => (
            <Link key={c.category_id} to={txLink(month, c.category_id)}>
              <span>{c.name}</span>
              <span className="num">{formatMoney(c.total)}</span>
            </Link>
          ))}
        </div>
      )}

      <Link to={txLink(month, category.category_id)} className="panel-link">
        See {plural(category.count, 'transaction')}
      </Link>
    </div>
  );
}
