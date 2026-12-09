import React, { useState } from 'react';
import { RefreshCw, Search } from 'lucide-react';
import { PaginationControls } from '../components/common/PaginationControls';
import { LEDGER_ENTRY_TYPES, formatMoney, formatSignedMoney, formatTimestamp } from '../utils/formatters';

export function LedgersPage({ ledgersPage, loading, onQueryLedgers }) {
  const [username, setUsername] = useState('');
  const [entryType, setEntryType] = useState('ALL');

  const items = ledgersPage?.items || [];
  const page = ledgersPage?.page ?? 0;
  const size = ledgersPage?.size ?? 25;
  const totalElements = ledgersPage?.totalElements ?? 0;
  const totalPages = ledgersPage?.totalPages ?? 1;

  const triggerQuery = (nextPage = 0, nextSize = size, nextUser = username, nextType = entryType) => {
    onQueryLedgers({ page: nextPage, size: nextSize, username: nextUser, entryType: nextType });
  };

  return (
    <div className="space-y-4">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          triggerQuery(0, size, username, entryType);
        }}
        className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm"
      >
        <div className="relative min-w-[220px] flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="Filter by username (leave blank for all)..."
            className="w-full rounded-xl border border-slate-300 bg-white py-2 pl-9 pr-4 text-xs text-slate-900 placeholder:text-slate-400 outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20"
          />
        </div>

        <select
          value={entryType}
          onChange={(e) => {
            const nextType = e.target.value;
            setEntryType(nextType);
            triggerQuery(0, size, username, nextType);
          }}
          className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-800 outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20"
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
          className="flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-slate-800 disabled:opacity-50"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          Query Ledgers
        </button>
      </form>

      <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">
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
            <tbody className="divide-y divide-slate-100">
              {items.map((l) => {
                const amt = Number(l.amount || 0);
                return (
                  <tr key={l.id} className="hover:bg-slate-50/80">
                    <td className="px-4 py-3 text-[11px] text-slate-500">{formatTimestamp(l.createdAt)}</td>
                    <td className="px-4 py-3 font-semibold text-slate-900">{l.playerUsername}</td>
                    <td className="px-4 py-3">
                      <span className="rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 font-mono-num text-[10px] font-bold text-amber-800">
                        {l.entryType}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-mono-num text-slate-700">
                      {l.roundNumber > 0 ? `#${l.roundNumber}` : l.roundId || '—'}
                    </td>
                    <td className="px-4 py-3 font-mono-num text-[11px] text-slate-500">{l.tranId || '—'}</td>
                    <td className={`px-4 py-3 text-right font-mono-num font-semibold ${amt >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                      {formatSignedMoney(amt)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono-num text-slate-500">{formatMoney(l.balanceBefore)}</td>
                    <td className="px-4 py-3 text-right font-mono-num font-semibold text-slate-900">{formatMoney(l.balanceAfter)}</td>
                  </tr>
                );
              })}
              {items.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-10 text-center text-slate-400">
                    {loading ? 'Loading ledger entries...' : 'No wallet ledger entries found for the selected filters.'}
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
          pageSizeOptions={[15, 25, 50]}
          onPageChange={(nextPage) => triggerQuery(nextPage, size, username, entryType)}
          onSizeChange={(nextSize) => triggerQuery(0, nextSize, username, entryType)}
        />
      </div>
    </div>
  );
}
