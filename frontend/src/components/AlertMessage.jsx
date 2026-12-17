import { AlertCircle, CheckCircle2, X } from 'lucide-react';

const AlertMessage = ({ type, message, onDismiss }) => {
  if (!message) return null;
  const isError = type === 'error';
  const Icon = isError ? AlertCircle : CheckCircle2;

  return (
    <div
      role={isError ? 'alert' : 'status'}
      className={`mb-6 flex items-start gap-2.5 rounded-2xl border px-4 py-3 text-sm ${
        isError
          ? 'border-red-200 bg-red-50 text-red-800'
          : 'border-primary-200 bg-primary-50 text-primary-800'
      }`}
    >
      <Icon size={18} className="mt-0.5 shrink-0" aria-hidden />
      <span className="min-w-0 flex-1">{message}</span>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Fermer le message"
          className="shrink-0 rounded-lg p-0.5 opacity-70 transition hover:opacity-100"
        >
          <X size={16} />
        </button>
      )}
    </div>
  );
};

export default AlertMessage;
