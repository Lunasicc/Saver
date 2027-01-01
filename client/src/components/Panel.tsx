import type { CSSProperties, ReactNode } from 'react';

type Props = {
  title?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
};

/** A titled section of a page. */
export function Panel({ title, action, children, className = '', style }: Props) {
  return (
    <section className={`panel ${className}`} style={style}>
      {(title || action) && (
        <header className="panel-head">
          {typeof title === 'string' ? <h2 className="panel-title">{title}</h2> : title}
          {action}
        </header>
      )}
      {children}
    </section>
  );
}
