import React from 'react';
import { AlertCircle, CheckCircle2, X } from 'lucide-react';

export function StatusBanner({ status, onDismiss }) {
  if (!status?.text) return null;
  const isError = status.type === 'error';

  return (
    <div
      className={`mb-6 flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm shadow-xs ${
        isError
          ? 'border-rose-200 bg-rose-50 text-rose-800'
          : 'border-emerald-200 bg-emerald-50 text-emerald-800'
      }`}
    >
      <div className="flex items-center gap-2">
        {isError ? <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" /> : <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />}
        <span>{status.text}</span>
      </div>
      {onDismiss ? (
        <button type="button" onClick={onDismiss} className="rounded p-1 opacity-70 hover:bg-black/5 hover:opacity-100">
          <X className="h-3.5 w-3.5" />
        </button>
      ) : null}
    </div>
  );
}
