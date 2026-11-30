import type { HTMLAttributes, ReactNode } from 'react';

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: 'neutral' | 'brand' | 'success' | 'warning' | 'danger' | 'promo';
  children: ReactNode;
}

export function Badge({ tone = 'neutral', children, className = '', ...props }: BadgeProps) {
  return (
    <span {...props} className={`ds-badge ds-badge--${tone} ${className}`.trim()}>
      {children}
    </span>
  );
}
