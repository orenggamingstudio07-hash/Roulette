import React from 'react';

const COLOR_BARS = [
  { key: 'RED', label: 'Red', theo: '47.4% theo', cls: 'bg-red-600' },
  { key: 'BLACK', label: 'Black', theo: '47.4% theo', cls: 'bg-slate-800' },
  { key: 'GREEN', label: 'Green (0 / 00)', theo: '5.3% theo', cls: 'bg-emerald-600' },
];

export function ColorDistributionCard({ colorCounts = {}, subtitle = 'Recent 200 Spins' }) {
  const totalSample = Object.values(colorCounts).reduce((a, b) => a + b, 0) || 1;
  const rawTotal = Object.values(colorCounts).reduce((a, b) => a + b, 0);

  return (
    <div className="flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm">
      <div>
        <div className="mb-5 flex items-center justify-between gap-2">
          <h3 className="text-sm font-bold uppercase tracking-wider text-slate-900">Outcome Color Distribution</h3>
          <span className="text-xs text-slate-500">{subtitle}</span>
        </div>
        <div className="space-y-4">
          {COLOR_BARS.map(({ key, label, theo, cls }) => {
            const count = colorCounts[key] || 0;
            const pct = ((count / totalSample) * 100).toFixed(1);
            return (
              <div key={key}>
                <div className="mb-1.5 flex items-center justify-between text-xs font-medium">
                  <span className="text-slate-700">
                    {label} <span className="ml-1 text-[11px] font-normal text-slate-400">({theo})</span>
                  </span>
                  <span className="font-mono-num text-slate-600">{count} ({pct}%)</span>
                </div>
                <div className="h-3 overflow-hidden rounded-full bg-slate-100">
                  <div className={`h-full rounded-full ${cls} transition-all`} style={{ width: `${pct}%` }} />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500">
        <span>Total Sampled Pockets</span>
        <span className="font-mono-num font-semibold text-slate-800">{rawTotal} spins</span>
      </div>
    </div>
  );
}
