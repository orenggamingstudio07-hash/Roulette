import React from 'react';
import { formatMoney, formatPercent, formatSignedMoney } from '../../utils/formatters';

export function BetTypeBreakdownTable({ breakdown = [] }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-[#0f1626] overflow-hidden">
      <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
        <h3 className="text-sm font-bold uppercase tracking-wider text-white">Bet Type Profitability Breakdown</h3>
        <span className="text-xs text-slate-400">{breakdown.length} active bet categories</span>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-900/70 text-[11px] uppercase tracking-wider text-slate-400">
            <tr>
              <th className="px-4 py-3">Bet Type</th>
              <th className="px-4 py-3 text-right">Bets</th>
              <th className="px-4 py-3 text-right">Wins</th>
              <th className="px-4 py-3 text-right">Win Rate</th>
              <th className="px-4 py-3 text-right">Total Staked</th>
              <th className="px-4 py-3 text-right">Paid Out</th>
              <th className="px-4 py-3 text-right">House Profit</th>
              <th className="px-4 py-3 text-right">Actual RTP</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {breakdown.map((row) => {
              const winRate = row.betCount > 0 ? (row.winCount / row.betCount) * 100 : 0;
              const positive = Number(row.netHouseProfit) >= 0;
              return (
                <tr key={row.betType} className="hover:bg-white/[0.02]">
                  <td className="px-4 py-3 font-semibold text-white">{row.betType}</td>
                  <td className="px-4 py-3 text-right font-mono-num text-slate-300">{row.betCount}</td>
                  <td className="px-4 py-3 text-right font-mono-num text-slate-300">{row.winCount}</td>
                  <td className="px-4 py-3 text-right font-mono-num text-slate-400">{formatPercent(winRate)}</td>
                  <td className="px-4 py-3 text-right font-mono-num text-slate-200">{formatMoney(row.totalStaked)}</td>
                  <td className="px-4 py-3 text-right font-mono-num text-amber-300">{formatMoney(row.totalPaidOut)}</td>
                  <td className={`px-4 py-3 text-right font-mono-num font-semibold ${positive ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {formatSignedMoney(row.netHouseProfit)}
                  </td>
                  <td className="px-4 py-3 text-right font-mono-num text-slate-300">{formatPercent(row.actualRtpPercent)}</td>
                </tr>
              );
            })}
            {breakdown.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-4 py-10 text-center text-slate-500">
                  No bet telemetry recorded yet.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </div>
  );
}
