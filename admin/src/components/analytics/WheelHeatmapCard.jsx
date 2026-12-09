import React from 'react';
import { RED_SET, WHEEL_ORDER } from '../../utils/formatters';

export function WheelHeatmapCard({ pocketCounts = {} }) {
  const maxHit = Math.max(1, ...Object.values(pocketCounts));

  return (
    <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="text-sm font-bold uppercase tracking-wider text-slate-900">38-Pocket Wheel Heatmap</h3>
        <span className="text-xs text-slate-500">Double-Zero American Order</span>
      </div>
      <div className="grid grid-cols-6 gap-1.5 sm:grid-cols-10 xl:grid-cols-19">
        {WHEEL_ORDER.map((pocket) => {
          const hits = pocketCounts[pocket] || 0;
          const intensity = hits / maxHit;
          const isGreen = pocket === '0' || pocket === '00';
          const isRed = RED_SET.has(pocket);
          const colorCls = isGreen
            ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
            : isRed
            ? 'border-red-200 bg-red-50 text-red-900'
            : 'border-slate-200 bg-slate-100 text-slate-900';

          return (
            <div
              key={pocket}
              className={`flex flex-col items-center rounded-lg border py-1.5 text-center transition ${colorCls}`}
              style={{
                boxShadow: hits > 0 ? `inset 0 0 0 1.5px rgba(217,119,6,${0.25 + intensity * 0.65})` : 'none',
              }}
              title={`Pocket ${pocket}: ${hits} hits`}
            >
              <span className="font-mono-num text-xs font-bold">{pocket}</span>
              <span className="font-mono-num text-[10px] font-semibold text-amber-700">{hits}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
