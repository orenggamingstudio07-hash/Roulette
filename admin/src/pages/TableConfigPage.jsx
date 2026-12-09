import React from 'react';
import { Settings } from 'lucide-react';

export function TableConfigPage({ configForm, onChange, onSave }) {
  return (
    <form onSubmit={onSave} className="max-w-2xl rounded-2xl border border-white/10 bg-[#0f1626] p-6 space-y-5">
      <div className="flex items-center gap-2 border-b border-white/10 pb-4">
        <Settings className="h-5 w-5 text-amber-400" />
        <h2 className="text-base font-bold text-white">American Roulette Table Limits & Fairness Settings</h2>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400">Table Name</label>
          <input
            type="text"
            value={configForm.tableName}
            onChange={(e) => onChange({ ...configForm, tableName: e.target.value })}
            className="mt-1.5 w-full rounded-xl border border-white/10 bg-slate-900 px-4 py-2.5 text-sm text-white outline-none focus:border-amber-500"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400">Minimum Bet ($)</label>
          <input
            type="number"
            min="1"
            step="0.5"
            value={configForm.minBet}
            onChange={(e) => onChange({ ...configForm, minBet: e.target.value })}
            className="mt-1.5 w-full rounded-xl border border-white/10 bg-slate-900 px-4 py-2.5 font-mono-num text-sm text-white outline-none focus:border-amber-500"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400">Maximum Total Bet ($)</label>
          <input
            type="number"
            min="10"
            step="10"
            value={configForm.maxBet}
            onChange={(e) => onChange({ ...configForm, maxBet: e.target.value })}
            className="mt-1.5 w-full rounded-xl border border-white/10 bg-slate-900 px-4 py-2.5 font-mono-num text-sm text-white outline-none focus:border-amber-500"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400">Max Straight-Up Bet ($)</label>
          <input
            type="number"
            min="10"
            step="10"
            value={configForm.maxStraightBet}
            onChange={(e) => onChange({ ...configForm, maxStraightBet: e.target.value })}
            className="mt-1.5 w-full rounded-xl border border-white/10 bg-slate-900 px-4 py-2.5 font-mono-num text-sm text-white outline-none focus:border-amber-500"
          />
        </div>

        <div className="flex flex-col justify-end gap-2">
          <label className="flex items-center gap-2.5 text-xs text-slate-200 cursor-pointer">
            <input
              type="checkbox"
              checked={configForm.tableOpen}
              onChange={(e) => onChange({ ...configForm, tableOpen: e.target.checked })}
              className="accent-amber-500"
            />
            Table Open for Betting
          </label>
          <label className="flex items-center gap-2.5 text-xs text-slate-200 cursor-pointer">
            <input
              type="checkbox"
              checked={configForm.provablyFairEnabled}
              onChange={(e) => onChange({ ...configForm, provablyFairEnabled: e.target.checked })}
              className="accent-amber-500"
            />
            Provably Fair Seed Audit Enabled
          </label>
        </div>
      </div>

      <div className="pt-2">
        <button
          type="submit"
          className="rounded-xl bg-amber-500 px-6 py-2.5 text-xs font-bold uppercase tracking-wider text-slate-950 transition hover:bg-amber-400"
        >
          Save Table Configuration
        </button>
      </div>
    </form>
  );
}
