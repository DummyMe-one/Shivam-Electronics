import { CheckCircle2, X } from 'lucide-react';

export interface ToastProps {
  message: string;
  open: boolean;
  onClose: () => void;
}

export function Toast({ message, open, onClose }: ToastProps) {
  if (!open) return null;

  return (
    <div className="ds-toast" role="status" aria-live="polite">
      <CheckCircle2 aria-hidden="true" />
      <span>{message}</span>
      <button type="button" onClick={onClose} aria-label="Dismiss notification">
        <X aria-hidden="true" />
      </button>
    </div>
  );
}
