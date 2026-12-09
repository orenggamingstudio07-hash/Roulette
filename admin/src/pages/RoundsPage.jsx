import React, { useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, Search } from 'lucide-react';
import { PocketBadge } from '../components/common/PocketBadge';
import { RoundDetailsPanel } from '../components/rounds/RoundDetailsPanel';
import { formatMoney, formatSignedMoney } from '../utils/formatters';

export function RoundsPage({ rounds = [] }) {
  const [expandedRound, setExpandedRound] = useState(null);
  const [search, setSearch] = useState('');
  const [onlyGuarded, setOnlyGuarded] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rounds.filter((r) => {
      if (onlyGuarded && !r.profitAdjusted) return false;
      if (!q) return true;
      return (
        String(r.roundNumber).includes(q) ||
        (r.username || '').toLowerCase().includes(q) ||
        (r.sessionId || '').toLowerCase().includes(q) ||
        (r.id || '').toLowerCase().includes(q) ||
        (r.winningPocket || '').toLowerCase() === q
      );
    });
  }, [rounds, search, onlyGuarded]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#0f1626] p-4">
        <div className="relative min-w-[240px] flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter by round #, player, session ID, or pocket..."
            className="w-full rounded-xl border border-white/10 bg-slate-900 py-2 pl-9 pr-4 text-xs text-white outline-none focus:border-amber-500"
          />
        </div>

        <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-xs text-slate-300">
          <input
            type="checkbox"
            checked={onlyGuarded}
            onChange={(e) => setOnlyGuarded(e.target.checked)}
            className="accent-amber-500"
          />
          Profit-Adjusted Only
        </label>

        <span className="text-xs text-slate-400">Showing {filtered.length} of {rounds.length} rounds</span>
      </div>

      <div className="rounded-2xl border border-white/10 bg-[#0f1626] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-900/70 text-[11px] uppercase tracking-wider text-slate-400">
              <tr>
                <th className="px-4 py-3">Round</th>
                <th className="px-4 py-3">Player</th>
                <th className="px-4 py-3">Session ID</th>
                <th className="px-4 py-3">Pocket</th>
                <th className="px-4 py-3">Profit Mode</th>
                <th className="px-4 py-3 text-right">Wager</th>
                <th className="px-4 py-3 text-right">Payout</th>
                <th className="px-4 py-3 text-right">House P/L</th>
                <th className="px-4 py-3 text-right">Audit</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {filtered.map((r) => {
                const isOpen = expandedRound === r.id;
                return (
                  <React.Fragment key={r.id}>
                    <tr className="hover:bg-white/[0.02]">
                      <td className="px-4 py-3 font-mono-num font-bold text-amber-300">#{r.roundNumber}</td>
                      <td className="px-4 py-3 text-slate-200">{r.username}</td>
                      <td className="px-4 py-3 font-mono-num text-[11px] text-slate-400">
                        {r.sessionId ? (r.sessionId.length > 14 ? `${r.sessionId.slice(0, 14)}…` : r.sessionId) : '—'}
                      </td>
                      <td className="px-4 py-3"><PocketBadge pocket={r.winningPocket} size="sm" /></td>
                      <td className="px-4 py-3">
                        <span className="rounded bg-white/5 px-2 py-0.5 text-[10px] font-semibold text-slate-300">
                          {r.houseProfitMode || 'STANDARD_FAIR'}
                        </span>
                        {r.profitAdjusted ? (
                          <span className="ml-1.5 rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-bold text-amber-300">
                            GUARDED
                          </span>
                        ) : null}
                      </td>
                      <td className="px-4 py-3 text-right font-mono-num">{formatMoney(r.totalBetAmount)}</td>
                      <td className="px-4 py-3 text-right font-mono-num text-amber-300">{formatMoney(r.totalPayoutAmount)}</td>
                      <td className={`px-4 py-3 text-right font-mono-num font-semibold ${Number(r.netHouseProfit) >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                        {formatSignedMoney(r.netHouseProfit)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => setExpandedRound(isOpen ? null : r.id)}
                          className="inline-flex items-center gap-1 rounded-lg bg-white/5 px-2.5 py-1 text-[11px] font-medium text-slate-300 hover:bg-white/10"
                        >
                          {isOpen ? 'Hide' : 'Inspect'}
                          {isOpen ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
                        </button>
                      </td>
                    </tr>
                    {isOpen ? (
                      <tr className="bg-slate-900/50">
                        <td colSpan={9} className="px-6 py-4">
                          <RoundDetailsPanel round={r} />
                        </td>
                      </tr>
                    ) : null}
                  </React.Fragment>
                );
              })}
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-4 py-10 text-center text-slate-500">No matching rounds found.</td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
