import React from 'react';

export function HouseProfitPresetCard({ preset, selected, onSelect }) {
  return (
    <button
      type="button"
      onClick={() => onSelect(preset)}
      className={`flex flex-col justify-between rounded-2xl border p-4 text-left transition ${
        selected
          ? 'border-amber-500 bg-amber-500/15 shadow-lg shadow-amber-950/30'
          : 'border-white/10 bg-slate-900/60 hover:border-white/25 hover:bg-slate-900'
      }`}
    >
      <div>
        <div className="flex items-center justify-between gap-2">
          <span className="text-sm font-bold text-white">{preset.label}</span>
          <span
            className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
              selected ? 'bg-amber-500 text-slate-950' : 'bg-white/10 text-slate-300'
            }`}
          >
            {preset.badge}
          </span>
        </div>
        <p className="mt-2 font-mono-num text-xl font-bold text-amber-300">{preset.targetPercent.toFixed(2)}%</p>
      </div>
      <p className="mt-2 text-xs leading-relaxed text-slate-400">{preset.description}</p>
    </button>
  );
}
