import React from 'react';
import { RED_SET, WHEEL_ORDER } from '../../utils/formatters';

export function WheelHeatmapCard({ pocketCounts = {} }) {
  const maxHit = Math.max(1, ...Object.values(pocketCounts));

  return (
    <div className="rounded-2xl border border-white/10 bg-[#0f1626] p-6">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="text-sm font-bold uppercase tracking-wider text-white">38-Pocket Wheel Heatmap</h3>
        <span className="text-xs text-slate-400">Double-Zero American Order</span>
      </div>
      <div className="grid grid-cols-10 gap-1.5 sm:grid-cols-19">
        {WHEEL_ORDER.map((pocket) => {
          const hits = pocketCounts[pocket] || 0;
          const intensity = hits / maxHit;
          const isGreen = pocket === '0' || pocket === '00';
          const isRed = RED_SET.has(pocket);
          const colorCls = isGreen
            ? 'border-emerald-500/40 bg-emerald-950/60'
            : isRed
            ? 'border-red-500/35 bg-red-950/50'
            : 'border-slate-700 bg-slate-900/90';

          return (
            <div
              key={pocket}
              className={`flex flex-col items-center rounded-lg border py-1.5 text-center ${colorCls}`}
              style={{ boxShadow: hits > 0 ? `inset 0 0 12px rgba(245,158,11,${0.12 + intensity * 0.48})` : 'none' }}
              title={`Pocket ${pocket}: ${hits} hits`}
            >
              <span className="font-mono-num text-xs font-bold text-white">{pocket}</span>
              <span className="font-mono-num text-[10px] text-amber-300/80">{hits}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
