import React from 'react';
import { formatMoney, formatPercent, formatSignedMoney } from '../../utils/formatters';

export function ProfitTrendChart({ points = [] }) {
  const recent = points.slice(-30);
  const maxAbsProfit = Math.max(1, ...recent.map((p) => Math.abs(Number(p.netHouseProfit || 0))));
  const latestCumulative = recent.length > 0 ? recent[recent.length - 1].cumulativeHouseProfit : 0;

  return (
    <div className="rounded-2xl border border-white/10 bg-[#0f1626] p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-bold uppercase tracking-wider text-white">Round-by-Round House Profit Trend</h3>
          <p className="text-xs text-slate-400">Last {recent.length} rounds · Green = House Profit · Rose = House Payout Loss</p>
        </div>
        <div className="text-right">
          <p className="text-[10px] uppercase tracking-wider text-slate-400">Sample Cumulative P/L</p>
          <p className={`font-mono-num text-sm font-bold ${Number(latestCumulative) >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
            {formatSignedMoney(latestCumulative)}
          </p>
        </div>
      </div>

      {recent.length === 0 ? (
        <div className="flex h-44 items-center justify-center text-xs text-slate-500">
          Place spins to generate cumulative house profit trendlines.
        </div>
      ) : (
        <div className="flex h-44 items-end gap-1.5 rounded-xl border border-white/5 bg-slate-950/60 p-3">
          {recent.map((pt) => {
            const val = Number(pt.netHouseProfit || 0);
            const heightPct = Math.max(10, Math.round((Math.abs(val) / maxAbsProfit) * 100));
            const positive = val >= 0;
            return (
              <div
                key={pt.roundNumber}
                className="group relative flex h-full flex-1 flex-col justify-end"
                title={`#${pt.roundNumber} | Bet ${formatMoney(pt.totalBetAmount)} | Paid ${formatMoney(pt.totalPayoutAmount)} | P/L ${formatSignedMoney(val)} | Cum RTP ${formatPercent(pt.cumulativeRtpPercent)}`}
              >
                <div
                  className={`w-full rounded-t transition-all ${
                    positive ? 'bg-emerald-500/80 group-hover:bg-emerald-400' : 'bg-rose-500/80 group-hover:bg-rose-400'
                  }`}
                  style={{ height: `${heightPct}%` }}
                />
                <span className="mt-1 hidden text-center font-mono-num text-[9px] text-slate-500 xl:block">
                  {pt.roundNumber}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
