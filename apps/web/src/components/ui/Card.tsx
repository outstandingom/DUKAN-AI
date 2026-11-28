import type { ReactNode } from 'react';

interface CardProps {
  children: ReactNode;
  className?: string;
  centered?: boolean;
}

export function Card({ children, className = '', centered = false }: CardProps) {
  return (
    <div
      className={`card ${className}`.trim()}
      style={centered ? { textAlign: 'center', padding: '28px', color: 'var(--muted)', fontSize: '0.85rem' } : undefined}
    >
      {children}
    </div>
  );
}
