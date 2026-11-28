import type { ReactNode } from 'react';

interface BottomSheetProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  children: ReactNode;
}

export function BottomSheet({ open, onClose, title, children }: BottomSheetProps) {
  if (!open) return null;
  return (
    <div className="backdrop" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="sheet">
        <div className="handle" />
        {title && (
          <div className="row">
            <span className="title">{title}</span>
            <button className="lang-btn" onClick={onClose}>Close</button>
          </div>
        )}
        {children}
      </div>
    </div>
  );
}
