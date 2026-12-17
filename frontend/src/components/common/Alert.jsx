import { AlertCircle, CheckCircle2, Info } from 'lucide-react';

const VARIANTS = {
  error: {
    container: 'bg-rose-50 border-rose-200 text-rose-800',
    Icon: AlertCircle,
  },
  success: {
    container: 'bg-emerald-50 border-emerald-200 text-emerald-800',
    Icon: CheckCircle2,
  },
  info: {
    container: 'bg-indigo-50 border-indigo-200 text-indigo-800',
    Icon: Info,
  },
};

export function Alert({ variant = 'error', title, message, action, className = '' }) {
  const { container, Icon } = VARIANTS[variant] || VARIANTS.error;

  return (
    <div
      role="alert"
      className={`flex items-start justify-between gap-3 rounded-xl border px-4 py-3 text-sm ${container} ${className}`}
    >
      <div className="flex items-start gap-2.5">
        <Icon className="mt-0.5 h-4 w-4 shrink-0" />
        <div>
          {title && <p className="font-semibold">{title}</p>}
          {message && <p className={title ? 'mt-0.5 opacity-90' : ''}>{message}</p>}
        </div>
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}
