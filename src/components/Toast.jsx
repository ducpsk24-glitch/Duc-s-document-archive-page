import { CheckCircle2, AlertCircle, X } from 'lucide-react';

export default function Toast({ toast, onDismiss }) {
  if (!toast) return null;
  const isError = toast.type === 'error';

  return (
    <div
      className={`toast ${isError ? 'toast--error' : 'toast--success'}`}
      role="status"
      aria-live="polite"
    >
      {isError ? <AlertCircle size={16} /> : <CheckCircle2 size={16} />}
      <span>{toast.message}</span>
      <button type="button" className="toast-close" onClick={onDismiss} aria-label="Đóng thông báo">
        <X size={14} />
      </button>
    </div>
  );
}
