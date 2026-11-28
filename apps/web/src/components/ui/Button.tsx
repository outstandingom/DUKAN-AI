import type { ButtonHTMLAttributes, ReactNode } from 'react';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'add' | 'call' | 'outline';
  icon?: string;
  children: ReactNode;
}

export function Button({ variant = 'add', icon, children, className = '', ...props }: ButtonProps) {
  return (
    <button className={`btn btn-${variant} ${className}`.trim()} {...props}>
      {icon && <span className="material-symbols-rounded">{icon}</span>}
      {children}
    </button>
  );
}
