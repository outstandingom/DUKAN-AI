import type { ReactNode } from 'react';

interface BadgeProps {
  tone?: 'ok' | 'warn' | 'info';
  icon?: string;
  children: ReactNode;
}

export function Badge({ tone = 'ok', icon, children }: BadgeProps) {
  return (
    <span className={`pill ${tone}`}>
      {icon && <span className="material-symbols-rounded">{icon}</span>}
      {children}
    </span>
  );
}
