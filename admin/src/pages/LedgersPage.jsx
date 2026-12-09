import React, { useState } from 'react';
import { RefreshCw, Search } from 'lucide-react';
import { LEDGER_ENTRY_TYPES, formatMoney, formatSignedMoney, formatTimestamp } from '../utils/formatters';

export function LedgersPage({ ledgers = [], loading, onQueryLedgers }) {
  const [username, setUsername] = useState('');
  const [entryType, setEntryType] = useState('ALL');

  const handleSubmit = (e) => {
    e.preventDefault();
    onQueryLedgers({ username, entryType });
  };

  return (
    <div className="space-y-4">
      <form
        onSubmit={handleSubmit}
        className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#0f1626] p-4"
      >
        <div className="relative min-w-[220px] flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="Filter by exact username (leave blank for all)..."
            className="w-full rounded-xl border border-white/10 bg-slate-900 py-2 pl-9 pr-4 text-xs text-white outline-none focus:border-amber-500"
          />
        </div>

        <select
          value={entryType}
          onChange={(e) => {
            const nextType = e.target.value;
            setEntryType(nextType);
            onQueryLedgers({ username, entryType: nextType });
          }}
          className="rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-xs text-white outline-none focus:border-amber-500"
        >
          {LEDGER_ENTRY_TYPES.map((type) => (
            <option key={type} value={type}>
              Entry Type: {type}
            </option>
          ))}
        </select>

        <button
          type="submit"
          disabled={loading}
          className="flex items-center gap-1.5 rounded-xl bg-amber-500 px-4 py-2 text-xs font-bold text-slate-950 transition hover:bg-amber-400 disabled:opacity-50"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          Query Ledgers
        </button>
      </form>

      <div className="rounded-2xl border border-white/10 bg-[#0f1626] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-900/70 text-[11px] uppercase tracking-wider text-slate-400">
              <tr>
                <th className="px-4 py-3">Timestamp</th>
                <th className="px-4 py-3">Player</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Round / Ref</th>
                <th className="px-4 py-3">Transaction ID</th>
                <th className="px-4 py-3 text-right">Delta</th>
                <th className="px-4 py-3 text-right">Before</th>
                <th className="px-4 py-3 text-right">After</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {ledgers.map((l) => {
                const amt = Number(l.amount || 0);
                return (
                  <tr key={l.id} className="hover:bg-white/[0.02]">
                    <td className="px-4 py-3 text-[11px] text-slate-400">{formatTimestamp(l.createdAt)}</td>
                    <td className="px-4 py-3 font-semibold text-white">{l.playerUsername}</td>
                    <td className="px-4 py-3">
                      <span className="rounded bg-white/10 px-2 py-0.5 font-mono-num text-[10px] font-bold text-amber-300">
                        {l.entryType}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-mono-num text-slate-300">
                      {l.roundNumber > 0 ? `#${l.roundNumber}` : l.roundId || '—'}
                    </td>
                    <td className="px-4 py-3 font-mono-num text-[11px] text-slate-400">{l.tranId || '—'}</td>
                    <td className={`px-4 py-3 text-right font-mono-num font-semibold ${amt >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                      {formatSignedMoney(amt)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono-num text-slate-400">{formatMoney(l.balanceBefore)}</td>
                    <td className="px-4 py-3 text-right font-mono-num font-semibold text-white">{formatMoney(l.balanceAfter)}</td>
                  </tr>
                );
              })}
              {ledgers.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-10 text-center text-slate-500">
                    No wallet ledger entries found for the selected filters.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
