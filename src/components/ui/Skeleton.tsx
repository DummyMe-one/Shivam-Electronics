import type { HTMLAttributes } from 'react';

export interface SkeletonProps extends HTMLAttributes<HTMLSpanElement> {
  shape?: 'line' | 'circle' | 'block';
}

export function Skeleton({ shape = 'line', className = '', ...props }: SkeletonProps) {
  return (
    <span
      {...props}
      className={`ds-skeleton ds-skeleton--${shape} ${className}`.trim()}
      aria-hidden="true"
    />
  );
}
