import React, { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { formatMoney, formatSignedMoney } from '../utils/formatters';

export function PlayersPage({ players = [], onAdjustPlayer }) {
  const [search, setSearch] = useState('');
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

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#0f1626] p-4">
        <div className="relative min-w-[240px] flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search player username, display name, or status..."
            className="w-full rounded-xl border border-white/10 bg-slate-900 py-2 pl-9 pr-4 text-xs text-white outline-none focus:border-amber-500"
          />
        </div>
        <span className="text-xs text-slate-400">{filtered.length} player accounts</span>
      </div>

      <div className="rounded-2xl border border-white/10 bg-[#0f1626] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-900/70 text-[11px] uppercase tracking-wider text-slate-400">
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
            <tbody className="divide-y divide-white/5">
              {filtered.map((p) => {
                const houseNet = Number(p.totalWagered || 0) - Number(p.totalWon || 0);
                const customVal = customAmounts[p.id] ?? '';
                return (
                  <tr key={p.id} className="hover:bg-white/[0.02]">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-white">{p.displayName || p.username}</p>
                      <p className="font-mono-num text-[11px] text-slate-500">@{p.username}</p>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                          p.status === 'ACTIVE'
                            ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                            : 'bg-red-500/15 text-red-300 border border-red-500/30'
                        }`}
                      >
                        {p.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right font-mono-num font-bold text-amber-300">{formatMoney(p.balance)}</td>
                    <td className="px-4 py-3 text-right font-mono-num">{formatMoney(p.totalWagered)}</td>
                    <td className="px-4 py-3 text-right font-mono-num">{formatMoney(p.totalWon)}</td>
                    <td className={`px-4 py-3 text-right font-mono-num font-semibold ${houseNet >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                      {formatSignedMoney(houseNet)}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap items-center justify-end gap-1.5">
                        <input
                          type="number"
                          step="10"
                          placeholder="±$"
                          value={customVal}
                          onChange={(e) => setCustomAmounts((prev) => ({ ...prev, [p.id]: e.target.value }))}
                          className="w-20 rounded-lg border border-white/10 bg-slate-900 px-2 py-1 font-mono-num text-[11px] text-white outline-none focus:border-amber-500"
                        />
                        <button
                          type="button"
                          disabled={!customVal || Number(customVal) === 0}
                          onClick={async () => {
                            await onAdjustPlayer(p.id, { balanceDelta: Number(customVal) });
                            setCustomAmounts((prev) => ({ ...prev, [p.id]: '' }));
                          }}
                          className="rounded-lg border border-sky-500/30 bg-sky-500/15 px-2 py-1 text-[11px] font-semibold text-sky-300 hover:bg-sky-500/25 disabled:opacity-40"
                        >
                          Apply
                        </button>
                        <button
                          type="button"
                          onClick={() => onAdjustPlayer(p.id, { balanceDelta: 500 })}
                          className="rounded-lg border border-emerald-500/30 bg-emerald-500/15 px-2.5 py-1 text-[11px] font-semibold text-emerald-300 hover:bg-emerald-500/25"
                        >
                          +$500
                        </button>
                        <button
                          type="button"
                          onClick={() => onAdjustPlayer(p.id, { balanceDelta: -100 })}
                          className="rounded-lg border border-amber-500/30 bg-amber-500/15 px-2.5 py-1 text-[11px] font-semibold text-amber-300 hover:bg-amber-500/25"
                        >
                          -$100
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onAdjustPlayer(p.id, { status: p.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE' })
                          }
                          className="rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] font-semibold text-slate-300 hover:bg-white/10"
                        >
                          {p.status === 'ACTIVE' ? 'Suspend' : 'Activate'}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-slate-500">No players found.</td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
