import type { CSSProperties, ReactNode } from 'react';

interface BadgeProps {
  tone?: 'ok' | 'warn' | 'info';
  icon?: string;
  style?: CSSProperties;
  className?: string;
  children: ReactNode;
}

export function Badge({ tone = 'ok', icon, style, className = '', children }: BadgeProps) {
  return (
    <span className={`pill ${tone} ${className}`.trim()} style={style}>
      {icon && <span className="material-symbols-rounded">{icon}</span>}
      {children}
    </span>
  );
}
