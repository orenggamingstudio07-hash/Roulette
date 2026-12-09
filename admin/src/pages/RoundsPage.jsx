import React, { useState } from 'react';
import { ChevronDown, ChevronUp, RefreshCw, Search } from 'lucide-react';
import { PocketBadge } from '../components/common/PocketBadge';
import { PaginationControls } from '../components/common/PaginationControls';
import { RoundDetailsPanel } from '../components/rounds/RoundDetailsPanel';
import { formatMoney, formatSignedMoney } from '../utils/formatters';

export function RoundsPage({ roundsPage, loading, onQueryRounds }) {
  const [expandedRound, setExpandedRound] = useState(null);
  const [search, setSearch] = useState('');
  const [onlyGuarded, setOnlyGuarded] = useState(false);

  const items = roundsPage?.items || [];
  const page = roundsPage?.page ?? 0;
  const size = roundsPage?.size ?? 20;
  const totalElements = roundsPage?.totalElements ?? 0;
  const totalPages = roundsPage?.totalPages ?? 1;

  const triggerQuery = (nextPage = 0, nextSize = size, nextSearch = search, nextGuarded = onlyGuarded) => {
    setExpandedRound(null);
    onQueryRounds({ page: nextPage, size: nextSize, search: nextSearch, onlyGuarded: nextGuarded });
  };

  return (
    <div className="space-y-4">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          triggerQuery(0, size, search, onlyGuarded);
        }}
        className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm"
      >
        <div className="relative min-w-[240px] flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by round #, player, session ID, or pocket..."
            className="w-full rounded-xl border border-slate-300 bg-white py-2 pl-9 pr-4 text-xs text-slate-900 placeholder:text-slate-400 outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20"
          />
        </div>

        <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100">
          <input
            type="checkbox"
            checked={onlyGuarded}
            onChange={(e) => {
              const next = e.target.checked;
              setOnlyGuarded(next);
              triggerQuery(0, size, search, next);
            }}
            className="accent-amber-600"
          />
          Profit-Adjusted Only
        </label>

        <button
          type="submit"
          disabled={loading}
          className="flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-slate-800 disabled:opacity-50"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          Search
        </button>
      </form>

      <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">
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
            <tbody className="divide-y divide-slate-100">
              {items.map((r) => {
                const isOpen = expandedRound === r.id;
                return (
                  <React.Fragment key={r.id}>
                    <tr className="hover:bg-slate-50/80">
                      <td className="px-4 py-3 font-mono-num font-bold text-amber-700">#{r.roundNumber}</td>
                      <td className="px-4 py-3 font-medium text-slate-800">{r.username}</td>
                      <td className="px-4 py-3 font-mono-num text-[11px] text-slate-500">
                        {r.sessionId ? (r.sessionId.length > 14 ? `${r.sessionId.slice(0, 14)}…` : r.sessionId) : '—'}
                      </td>
                      <td className="px-4 py-3"><PocketBadge pocket={r.winningPocket} size="sm" /></td>
                      <td className="px-4 py-3">
                        <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-700">
                          {r.houseProfitMode || 'STANDARD_FAIR'}
                        </span>
                        {r.profitAdjusted ? (
                          <span className="ml-1.5 rounded-md bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">
                            GUARDED
                          </span>
                        ) : null}
                      </td>
                      <td className="px-4 py-3 text-right font-mono-num text-slate-700">{formatMoney(r.totalBetAmount)}</td>
                      <td className="px-4 py-3 text-right font-mono-num text-amber-700">{formatMoney(r.totalPayoutAmount)}</td>
                      <td className={`px-4 py-3 text-right font-mono-num font-semibold ${Number(r.netHouseProfit) >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                        {formatSignedMoney(r.netHouseProfit)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => setExpandedRound(isOpen ? null : r.id)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100"
                        >
                          {isOpen ? 'Hide' : 'Inspect'}
                          {isOpen ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
                        </button>
                      </td>
                    </tr>
                    {isOpen ? (
                      <tr className="bg-slate-50/90">
                        <td colSpan={9} className="px-6 py-4">
                          <RoundDetailsPanel round={r} />
                        </td>
                      </tr>
                    ) : null}
                  </React.Fragment>
                );
              })}
              {items.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-4 py-10 text-center text-slate-400">
                    {loading ? 'Loading rounds...' : 'No matching rounds found.'}
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>

        <PaginationControls
          page={page}
          size={size}
          totalElements={totalElements}
          totalPages={totalPages}
          loading={loading}
          pageSizeOptions={[10, 20, 50]}
          onPageChange={(nextPage) => triggerQuery(nextPage, size, search, onlyGuarded)}
          onSizeChange={(nextSize) => triggerQuery(0, nextSize, search, onlyGuarded)}
        />
      </div>
    </div>
  );
}
