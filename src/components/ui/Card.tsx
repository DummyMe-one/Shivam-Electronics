import type { HTMLAttributes, ReactNode } from 'react';

export interface CardProps extends HTMLAttributes<HTMLElement> {
  eyebrow?: string;
  title?: string;
  action?: ReactNode;
  children: ReactNode;
}

export function Card({ eyebrow, title, action, children, className = '', ...props }: CardProps) {
  return (
    <section {...props} className={`ds-card ${className}`.trim()}>
      {(eyebrow || title || action) && (
        <header className="ds-card__header">
          <div>
            {eyebrow && <p className="ds-eyebrow">{eyebrow}</p>}
            {title && <h3 className="ds-card__title">{title}</h3>}
          </div>
          {action}
        </header>
      )}
      <div className="ds-card__body">{children}</div>
    </section>
  );
}
