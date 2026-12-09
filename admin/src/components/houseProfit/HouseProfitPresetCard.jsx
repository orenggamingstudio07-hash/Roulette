import React from 'react';

export function HouseProfitPresetCard({ preset, selected, onSelect }) {
  return (
    <button
      type="button"
      onClick={() => onSelect(preset)}
      className={`flex flex-col justify-between rounded-2xl border p-4 text-left transition ${
        selected
          ? 'border-amber-400 bg-amber-50/80 ring-2 ring-amber-400/25 shadow-sm'
          : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
      }`}
    >
      <div>
        <div className="flex items-center justify-between gap-2">
          <span className="text-sm font-bold text-slate-900">{preset.label}</span>
          <span
            className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
              selected ? 'bg-amber-500 text-white' : 'bg-slate-100 text-slate-600'
            }`}
          >
            {preset.badge}
          </span>
        </div>
        <p className="mt-2 font-mono-num text-xl font-bold text-amber-600">{preset.targetPercent.toFixed(2)}%</p>
      </div>
      <p className="mt-2 text-xs leading-relaxed text-slate-500">{preset.description}</p>
    </button>
  );
}
