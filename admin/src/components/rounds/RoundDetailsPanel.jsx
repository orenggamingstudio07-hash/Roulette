import React from 'react';
import { formatMoney, formatTimestamp } from '../../utils/formatters';

export function RoundDetailsPanel({ round }) {
  if (!round) return null;

  return (
    <div className="grid gap-6 md:grid-cols-2">
      <div>
        <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-amber-300">
          Round & Provably Fair Cryptographic Audit
        </p>
        <div className="space-y-1.5 rounded-xl border border-white/10 bg-slate-950/70 p-3 font-mono-num text-[11px] text-slate-300">
          <p><span className="text-slate-500">Round ID:</span> {round.id}</p>
          <p><span className="text-slate-500">Session ID:</span> {round.sessionId || 'N/A'}</p>
          <p><span className="text-slate-500">Timestamp:</span> {formatTimestamp(round.createdAt)}</p>
          <p><span className="text-slate-500">Profit Mode:</span> {round.houseProfitMode || 'STANDARD_FAIR'}</p>
          <p><span className="text-slate-500">Profit Guard Triggered:</span> {round.profitAdjusted ? 'YES (Outcome Protected)' : 'NO'}</p>
          <p><span className="text-slate-500">Nonce:</span> {round.nonce}</p>
          <p className="break-all"><span className="text-slate-500">Client Seed:</span> {round.clientSeed}</p>
          <p className="break-all"><span className="text-slate-500">Server Seed:</span> {round.serverSeed}</p>
          <p className="break-all"><span className="text-slate-500">SHA-256 Hash:</span> {round.serverSeedHash}</p>
        </div>
      </div>

      <div>
        <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-amber-300">
          Bets Breakdown ({round.bets?.length || 0})
        </p>
        <div className="space-y-2">
          {(round.bets || []).map((b, idx) => (
            <div key={b.id || idx} className="flex items-center justify-between rounded-lg border border-white/10 bg-slate-950/70 px-3 py-2 text-xs">
              <div>
                <p className="font-semibold text-white">{b.betType}</p>
                <p className="font-mono-num text-[10px] text-slate-400">
                  Bet ID: {b.id || 'N/A'} · Numbers: {b.numbersCsv}
                </p>
              </div>
              <div className="text-right font-mono-num">
                <p className="text-slate-300">Stake {formatMoney(b.stake)}</p>
                <p className={b.won ? 'text-emerald-400' : 'text-slate-500'}>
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
