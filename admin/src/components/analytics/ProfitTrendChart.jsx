import React from 'react';
import { formatMoney, formatPercent, formatSignedMoney } from '../../utils/formatters';

export function ProfitTrendChart({ points = [] }) {
  const recent = points.slice(-30);
  const maxAbsProfit = Math.max(1, ...recent.map((p) => Math.abs(Number(p.netHouseProfit || 0))));
  const latestCumulative = recent.length > 0 ? recent[recent.length - 1].cumulativeHouseProfit : 0;
  const firstRound = recent[0]?.roundNumber;
  const midRound = recent[Math.floor(recent.length / 2)]?.roundNumber;
  const lastRound = recent[recent.length - 1]?.roundNumber;

  return (
    <div className="flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm">
      <div className="mb-4 flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h3 className="text-sm font-bold uppercase tracking-wider text-slate-900">
            Round-by-Round House Profit Trend
          </h3>
          <p className="mt-0.5 text-xs text-slate-500">
            Last {recent.length} rounds · Emerald = Profit · Rose = Payout Loss
          </p>
        </div>
        <div className="shrink-0 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-right">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Sample P/L</p>
          <p
            className={`font-mono-num text-sm font-bold ${
              Number(latestCumulative) >= 0 ? 'text-emerald-600' : 'text-rose-600'
            }`}
          >
            {formatSignedMoney(latestCumulative)}
          </p>
        </div>
      </div>

      {recent.length === 0 ? (
        <div className="flex h-44 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-xs text-slate-400">
          Place spins to generate cumulative house profit trendlines.
        </div>
      ) : (
        <div>
          <div className="flex h-44 w-full items-end gap-1 overflow-hidden rounded-xl border border-slate-200 bg-slate-50 px-3 pt-4 pb-2">
            {recent.map((pt) => {
              const val = Number(pt.netHouseProfit || 0);
              const heightPct = Math.max(10, Math.round((Math.abs(val) / maxAbsProfit) * 100));
              const positive = val >= 0;
              return (
                <div
                  key={pt.roundNumber}
                  className="group flex h-full min-w-0 flex-1 flex-col justify-end"
                  title={`#${pt.roundNumber} | Bet ${formatMoney(pt.totalBetAmount)} | Paid ${formatMoney(pt.totalPayoutAmount)} | P/L ${formatSignedMoney(val)} | Cum RTP ${formatPercent(pt.cumulativeRtpPercent)}`}
                >
                  <div
                    className={`w-full rounded-t-sm transition-all ${
                      positive ? 'bg-emerald-500 group-hover:bg-emerald-600' : 'bg-rose-500 group-hover:bg-rose-600'
                    }`}
                    style={{ height: `${heightPct}%` }}
                  />
                </div>
              );
            })}
          </div>
          <div className="mt-2 flex items-center justify-between px-1 font-mono-num text-[10px] text-slate-400">
            <span>Round #{firstRound}</span>
            {midRound && midRound !== firstRound && midRound !== lastRound ? <span>#{midRound}</span> : null}
            <span>Round #{lastRound}</span>
          </div>
        </div>
      )}
    </div>
  );
}
