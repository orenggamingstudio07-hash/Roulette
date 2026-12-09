import React from 'react';
import { Settings } from 'lucide-react';

export function TableConfigPage({ configForm, onChange, onSave }) {
  return (
    <form onSubmit={onSave} className="max-w-2xl space-y-5 rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm">
      <div className="flex items-center gap-2.5 border-b border-slate-200 pb-4">
        <div className="rounded-lg bg-amber-50 p-2 text-amber-600 ring-1 ring-amber-200">
          <Settings className="h-4 w-4" />
        </div>
        <h2 className="text-base font-bold text-slate-900">American Roulette Table Limits & Fairness Settings</h2>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600">Table Name</label>
          <input
            type="text"
            value={configForm.tableName}
            onChange={(e) => onChange({ ...configForm, tableName: e.target.value })}
            className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-900 outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600">Minimum Bet (₹)</label>
          <input
            type="number"
            min="1"
            step="0.5"
            value={configForm.minBet}
            onChange={(e) => onChange({ ...configForm, minBet: e.target.value })}
            className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 font-mono-num text-sm text-slate-900 outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600">Maximum Total Bet (₹)</label>
          <input
            type="number"
            min="10"
            step="10"
            value={configForm.maxBet}
            onChange={(e) => onChange({ ...configForm, maxBet: e.target.value })}
            className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 font-mono-num text-sm text-slate-900 outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600">Max Straight-Up Bet (₹)</label>
          <input
            type="number"
            min="10"
            step="10"
            value={configForm.maxStraightBet}
            onChange={(e) => onChange({ ...configForm, maxStraightBet: e.target.value })}
            className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 font-mono-num text-sm text-slate-900 outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20"
          />
        </div>

        <div className="flex flex-col justify-end gap-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3">
          <label className="flex cursor-pointer items-center gap-2.5 text-xs font-medium text-slate-800">
            <input
              type="checkbox"
              checked={configForm.tableOpen}
              onChange={(e) => onChange({ ...configForm, tableOpen: e.target.checked })}
              className="accent-amber-600"
            />
            Table Open for Betting
          </label>
          <label className="flex cursor-pointer items-center gap-2.5 text-xs font-medium text-slate-800">
            <input
              type="checkbox"
              checked={configForm.provablyFairEnabled}
              onChange={(e) => onChange({ ...configForm, provablyFairEnabled: e.target.checked })}
              className="accent-amber-600"
            />
            Provably Fair Seed Audit Enabled
          </label>
        </div>
      </div>

      <div className="pt-2">
        <button
          type="submit"
          className="rounded-xl bg-slate-900 px-6 py-2.5 text-xs font-bold uppercase tracking-wider text-white shadow-xs transition hover:bg-slate-800"
        >
          Save Table Configuration
        </button>
      </div>
    </form>
  );
}
