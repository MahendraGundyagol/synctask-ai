import { Loader2 } from 'lucide-react';

export function Spinner({ size = 'md', label }) {
  const sizes = {
    sm: 'h-4 w-4',
    md: 'h-6 w-6',
    lg: 'h-8 w-8',
  };

  return (
    <div className="inline-flex items-center gap-2 text-slate-500">
      <Loader2 className={`animate-spin text-indigo-600 ${sizes[size] || sizes.md}`} />
      {label && <span className="text-sm font-medium">{label}</span>}
    </div>
  );
}
