import React from 'react';

const COLOR_BARS = [
  { key: 'RED', label: 'Red', cls: 'bg-red-600' },
  { key: 'BLACK', label: 'Black', cls: 'bg-slate-700' },
  { key: 'GREEN', label: 'Green (0 / 00)', cls: 'bg-emerald-600' },
];

export function ColorDistributionCard({ colorCounts = {}, subtitle = 'Recent 200 Spins' }) {
  const totalSample = Object.values(colorCounts).reduce((a, b) => a + b, 0) || 1;

  return (
    <div className="rounded-2xl border border-white/10 bg-[#0f1626] p-6">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="text-sm font-bold uppercase tracking-wider text-white">Outcome Color Distribution</h3>
        <span className="text-xs text-slate-400">{subtitle}</span>
      </div>
      <div className="space-y-4">
        {COLOR_BARS.map(({ key, label, cls }) => {
          const count = colorCounts[key] || 0;
          const pct = ((count / totalSample) * 100).toFixed(1);
          return (
            <div key={key}>
              <div className="mb-1 flex justify-between text-xs font-medium">
                <span className="text-slate-300">{label}</span>
                <span className="font-mono-num text-slate-400">{count} ({pct}%)</span>
              </div>
              <div className="h-3 overflow-hidden rounded-full bg-slate-900">
                <div className={`h-full rounded-full ${cls} transition-all`} style={{ width: `${pct}%` }} />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
