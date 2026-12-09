import React from 'react';

export function KpiCard({ title, value, sub, icon: Icon, tone = 'amber' }) {
  const iconToneStyles = {
    amber: 'bg-amber-50 text-amber-600 ring-1 ring-amber-200/70',
    emerald: 'bg-emerald-50 text-emerald-600 ring-1 ring-emerald-200/70',
    rose: 'bg-rose-50 text-rose-600 ring-1 ring-rose-200/70',
    sky: 'bg-sky-50 text-sky-600 ring-1 ring-sky-200/70',
  };

  const accentBorder = {
    amber: 'border-t-amber-500',
    emerald: 'border-t-emerald-500',
    rose: 'border-t-rose-500',
    sky: 'border-t-sky-500',
  };

  return (
    <div
      className={`rounded-2xl border border-slate-200/90 border-t-2 ${
        accentBorder[tone] || accentBorder.amber
      } bg-white p-5 shadow-sm transition hover:shadow-md`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">{title}</p>
          <p className="mt-2 truncate font-mono-num text-2xl font-bold text-slate-900">{value}</p>
          {sub ? <p className="mt-1 text-xs text-slate-500">{sub}</p> : null}
        </div>
        {Icon ? (
          <div className={`shrink-0 rounded-xl p-2.5 ${iconToneStyles[tone] || iconToneStyles.amber}`}>
            <Icon className="h-5 w-5" />
          </div>
        ) : null}
      </div>
    </div>
  );
}
