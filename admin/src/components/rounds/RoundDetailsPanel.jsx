import React from 'react';
import { formatMoney, formatTimestamp } from '../../utils/formatters';

export function RoundDetailsPanel({ round }) {
  if (!round) return null;

  return (
    <div className="grid gap-6 md:grid-cols-2">
      <div>
        <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-amber-700">
          Round & Provably Fair Cryptographic Audit
        </p>
        <div className="space-y-1.5 rounded-xl border border-slate-200 bg-white p-3.5 font-mono-num text-[11px] text-slate-700 shadow-xs">
          <p><span className="text-slate-400">Round ID:</span> {round.id}</p>
          <p><span className="text-slate-400">Session ID:</span> {round.sessionId || 'N/A'}</p>
          <p><span className="text-slate-400">Timestamp:</span> {formatTimestamp(round.createdAt)}</p>
          <p><span className="text-slate-400">Profit Mode:</span> {round.houseProfitMode || 'STANDARD_FAIR'}</p>
          <p><span className="text-slate-400">Profit Guard Triggered:</span> {round.profitAdjusted ? 'YES (Outcome Protected)' : 'NO'}</p>
          <p><span className="text-slate-400">Nonce:</span> {round.nonce}</p>
          <p className="break-all"><span className="text-slate-400">Client Seed:</span> {round.clientSeed}</p>
          <p className="break-all"><span className="text-slate-400">Server Seed:</span> {round.serverSeed}</p>
          <p className="break-all"><span className="text-slate-400">SHA-256 Hash:</span> {round.serverSeedHash}</p>
        </div>
      </div>

      <div>
        <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-amber-700">
          Bets Breakdown ({round.bets?.length || 0})
        </p>
        <div className="space-y-2">
          {(round.bets || []).map((b, idx) => (
            <div key={b.id || idx} className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs shadow-xs">
              <div>
                <p className="font-semibold text-slate-900">{b.betType}</p>
                <p className="font-mono-num text-[10px] text-slate-500">
                  Bet ID: {b.id || 'N/A'} · Numbers: {b.numbersCsv}
                </p>
              </div>
              <div className="text-right font-mono-num">
                <p className="text-slate-700">Stake {formatMoney(b.stake)}</p>
                <p className={b.won ? 'font-semibold text-emerald-600' : 'text-slate-400'}>
                  {b.won ? `Won ${formatMoney(b.payout)}` : 'Lost'}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
