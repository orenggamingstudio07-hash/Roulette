import React from 'react';
import { formatMoney, formatSignedMoney } from '../../utils/formatters';

export function TopPlayersCard({ players = [] }) {
  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm">
      <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
        <h3 className="text-sm font-bold uppercase tracking-wider text-slate-900">Top Players by Handle</h3>
        <span className="text-xs text-slate-500">Net contribution to house</span>
      </div>
      <div className="divide-y divide-slate-100">
        {players.slice(0, 6).map((p) => {
          const houseNet = Number(p.totalWagered || 0) - Number(p.totalWon || 0);
          return (
            <div key={p.id} className="flex items-center justify-between px-6 py-3 text-xs hover:bg-slate-50">
              <div>
                <p className="font-semibold text-slate-900">{p.displayName || p.username}</p>
                <p className="font-mono-num text-[11px] text-slate-500">@{p.username} · {p.status}</p>
              </div>
              <div className="text-right font-mono-num">
                <p className="text-slate-700">Wagered {formatMoney(p.totalWagered)}</p>
                <p className={houseNet >= 0 ? 'font-semibold text-emerald-600' : 'font-semibold text-rose-600'}>
                  House Net {formatSignedMoney(houseNet)}
                </p>
              </div>
            </div>
          );
        })}
        {players.length === 0 ? (
          <div className="px-6 py-8 text-center text-xs text-slate-400">No players registered yet.</div>
        ) : null}
      </div>
    </div>
  );
}
