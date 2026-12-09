import React, { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { PaginationControls } from '../components/common/PaginationControls';
import { formatMoney, formatSignedMoney } from '../utils/formatters';

export function PlayersPage({ players = [], onAdjustPlayer }) {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(15);
  const [customAmounts, setCustomAmounts] = useState({});

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return players;
    return players.filter(
      (p) =>
        (p.username || '').toLowerCase().includes(q) ||
        (p.displayName || '').toLowerCase().includes(q) ||
        (p.status || '').toLowerCase().includes(q)
    );
  }, [players, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / size));
  const safePage = Math.min(page, totalPages - 1);
  const pageItems = filtered.slice(safePage * size, (safePage + 1) * size);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm">
        <div className="relative min-w-[240px] flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(0);
            }}
            placeholder="Search player username, display name, or status..."
            className="w-full rounded-xl border border-slate-300 bg-white py-2 pl-9 pr-4 text-xs text-slate-900 placeholder:text-slate-400 outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20"
          />
        </div>
        <span className="text-xs text-slate-500">{filtered.length} player accounts</span>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3">Player</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Balance</th>
                <th className="px-4 py-3 text-right">Total Wagered</th>
                <th className="px-4 py-3 text-right">Total Won</th>
                <th className="px-4 py-3 text-right">House Net</th>
                <th className="px-4 py-3 text-right">Wallet & Status Controls</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {pageItems.map((p) => {
                const houseNet = Number(p.totalWagered || 0) - Number(p.totalWon || 0);
                const customVal = customAmounts[p.id] ?? '';
                return (
                  <tr key={p.id} className="hover:bg-slate-50/80">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-900">{p.displayName || p.username}</p>
                      <p className="font-mono-num text-[11px] text-slate-500">@{p.username}</p>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                          p.status === 'ACTIVE'
                            ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                            : 'border-rose-200 bg-rose-50 text-rose-700'
                        }`}
                      >
                        {p.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right font-mono-num font-bold text-amber-700">{formatMoney(p.balance)}</td>
                    <td className="px-4 py-3 text-right font-mono-num text-slate-700">{formatMoney(p.totalWagered)}</td>
                    <td className="px-4 py-3 text-right font-mono-num text-slate-700">{formatMoney(p.totalWon)}</td>
                    <td className={`px-4 py-3 text-right font-mono-num font-semibold ${houseNet >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                      {formatSignedMoney(houseNet)}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap items-center justify-end gap-1.5">
                        <input
                          type="number"
                          step="10"
                          placeholder="±₹"
                          value={customVal}
                          onChange={(e) => setCustomAmounts((prev) => ({ ...prev, [p.id]: e.target.value }))}
                          className="w-20 rounded-lg border border-slate-300 bg-white px-2 py-1 font-mono-num text-[11px] text-slate-900 outline-none focus:border-amber-500"
                        />
                        <button
                          type="button"
                          disabled={!customVal || Number(customVal) === 0}
                          onClick={async () => {
                            await onAdjustPlayer(p.id, { balanceDelta: Number(customVal) });
                            setCustomAmounts((prev) => ({ ...prev, [p.id]: '' }));
                          }}
                          className="rounded-lg border border-sky-200 bg-sky-50 px-2 py-1 text-[11px] font-semibold text-sky-700 hover:bg-sky-100 disabled:opacity-40"
                        >
                          Apply
                        </button>
                        <button
                          type="button"
                          onClick={() => onAdjustPlayer(p.id, { balanceDelta: 500 })}
                          className="rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 hover:bg-emerald-100"
                        >
                          +₹500
                        </button>
                        <button
                          type="button"
                          onClick={() => onAdjustPlayer(p.id, { balanceDelta: -100 })}
                          className="rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-700 hover:bg-amber-100"
                        >
                          -₹100
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onAdjustPlayer(p.id, { status: p.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE' })
                          }
                          className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
                        >
                          {p.status === 'ACTIVE' ? 'Suspend' : 'Activate'}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {pageItems.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-slate-400">No players found.</td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>

        <PaginationControls
          page={safePage}
          size={size}
          totalElements={filtered.length}
          totalPages={totalPages}
          pageSizeOptions={[10, 15, 25, 50]}
          onPageChange={setPage}
          onSizeChange={(nextSize) => {
            setSize(nextSize);
            setPage(0);
          }}
        />
      </div>
    </div>
  );
}
