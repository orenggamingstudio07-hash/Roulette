import React from 'react';
import { formatMoney, formatSignedMoney } from '../../utils/formatters';

export function TopPlayersCard({ players = [] }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-[#0f1626] overflow-hidden">
      <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
        <h3 className="text-sm font-bold uppercase tracking-wider text-white">Top Players by Handle</h3>
        <span className="text-xs text-slate-400">Net contribution to house</span>
      </div>
      <div className="divide-y divide-white/5">
        {players.slice(0, 6).map((p) => {
          const houseNet = Number(p.totalWagered || 0) - Number(p.totalWon || 0);
          return (
            <div key={p.id} className="flex items-center justify-between px-6 py-3 text-xs hover:bg-white/[0.02]">
              <div>
                <p className="font-semibold text-white">{p.displayName || p.username}</p>
                <p className="font-mono-num text-[11px] text-slate-500">@{p.username} · {p.status}</p>
              </div>
              <div className="text-right font-mono-num">
                <p className="text-slate-200">Wagered {formatMoney(p.totalWagered)}</p>
                <p className={houseNet >= 0 ? 'text-emerald-400' : 'text-rose-400'}>
                  House Net {formatSignedMoney(houseNet)}
                </p>
              </div>
            </div>
          );
        })}
        {players.length === 0 ? (
          <div className="px-6 py-8 text-center text-xs text-slate-500">No players registered yet.</div>
        ) : null}
      </div>
    </div>
  );
}
