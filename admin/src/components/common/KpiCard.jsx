import React from 'react';

export function KpiCard({ title, value, sub, icon: Icon, tone = 'amber' }) {
  const toneStyles = {
    amber: 'from-amber-500/15 to-transparent border-amber-500/20 text-amber-400',
    emerald: 'from-emerald-500/15 to-transparent border-emerald-500/20 text-emerald-400',
    rose: 'from-rose-500/15 to-transparent border-rose-500/20 text-rose-400',
    sky: 'from-sky-500/15 to-transparent border-sky-500/20 text-sky-400',
  };

  return (
    <div className={`rounded-2xl border bg-gradient-to-br ${toneStyles[tone] || toneStyles.amber} bg-[#0f1626] p-5 shadow-xl`}>
      <div className="flex items-start justify-between">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-400">{title}</p>
          <p className="mt-2 font-mono-num text-2xl font-bold text-white">{value}</p>
          {sub ? <p className="mt-1 text-xs text-slate-400">{sub}</p> : null}
        </div>
        {Icon ? (
          <div className="rounded-xl bg-white/5 p-2.5">
            <Icon className="h-5 w-5" />
          </div>
        ) : null}
      </div>
    </div>
  );
}
