import React, { useState } from 'react';
import { PaginationControls } from '../common/PaginationControls';
import { formatMoney, formatPercent, formatSignedMoney } from '../../utils/formatters';

export function BetTypeBreakdownTable({ breakdown = [] }) {
  const [page, setPage] = useState(0);
  const size = 8;
  const totalPages = Math.max(1, Math.ceil(breakdown.length / size));
  const safePage = Math.min(page, totalPages - 1);
  const visible = breakdown.slice(safePage * size, (safePage + 1) * size);

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm">
      <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
        <h3 className="text-sm font-bold uppercase tracking-wider text-slate-900">Bet Type Profitability Breakdown</h3>
        <span className="text-xs text-slate-500">{breakdown.length} active bet categories</span>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-slate-200 bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">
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
          <tbody className="divide-y divide-slate-100">
            {visible.map((row) => {
              const winRate = row.betCount > 0 ? (row.winCount / row.betCount) * 100 : 0;
              const positive = Number(row.netHouseProfit) >= 0;
              return (
                <tr key={row.betType} className="hover:bg-slate-50/80">
                  <td className="px-4 py-3 font-semibold text-slate-900">{row.betType}</td>
                  <td className="px-4 py-3 text-right font-mono-num text-slate-600">{row.betCount}</td>
                  <td className="px-4 py-3 text-right font-mono-num text-slate-600">{row.winCount}</td>
                  <td className="px-4 py-3 text-right font-mono-num text-slate-500">{formatPercent(winRate)}</td>
                  <td className="px-4 py-3 text-right font-mono-num text-slate-800">{formatMoney(row.totalStaked)}</td>
                  <td className="px-4 py-3 text-right font-mono-num text-amber-700">{formatMoney(row.totalPaidOut)}</td>
                  <td className={`px-4 py-3 text-right font-mono-num font-semibold ${positive ? 'text-emerald-600' : 'text-rose-600'}`}>
                    {formatSignedMoney(row.netHouseProfit)}
                  </td>
                  <td className="px-4 py-3 text-right font-mono-num text-slate-600">{formatPercent(row.actualRtpPercent)}</td>
                </tr>
              );
            })}
            {visible.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-4 py-10 text-center text-slate-400">
                  No bet telemetry recorded yet.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
      {breakdown.length > size ? (
        <PaginationControls
          page={safePage}
          size={size}
          totalElements={breakdown.length}
          totalPages={totalPages}
          onPageChange={setPage}
        />
      ) : null}
    </div>
  );
}
