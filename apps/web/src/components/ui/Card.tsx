import type { CSSProperties, ReactNode } from 'react';

interface CardProps {
  children: ReactNode;
  className?: string;
  centered?: boolean;
  style?: CSSProperties;
}

export function Card({ children, className = '', centered = false, style }: CardProps) {
  const combinedStyle: CSSProperties | undefined = centered
    ? { textAlign: 'center', padding: '28px', color: 'var(--muted)', fontSize: '0.85rem', ...style }
    : style;

  return (
    <div
      className={`card ${className}`.trim()}
      style={combinedStyle}
    >
      {children}
    </div>
  );
}
