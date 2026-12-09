import React from 'react';
import { Activity, Coins, Shield, Sliders, TrendingUp, Users } from 'lucide-react';
import { KpiCard } from '../components/common/KpiCard';
import { PocketBadge } from '../components/common/PocketBadge';
import { ColorDistributionCard } from '../components/analytics/ColorDistributionCard';
import { WheelHeatmapCard } from '../components/analytics/WheelHeatmapCard';
import { ProfitTrendChart } from '../components/analytics/ProfitTrendChart';
import { formatMoney, formatPercent, formatSignedMoney } from '../utils/formatters';

export function OverviewPage({ dashboard, onNavigate }) {
  const hp = dashboard?.houseProfitConfig;

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          title="Net House Profit (GGR)"
          value={formatSignedMoney(dashboard?.netGgr)}
          sub={`Across ${dashboard?.totalSpins ?? 0} settled rounds`}
          icon={TrendingUp}
          tone={Number(dashboard?.netGgr ?? 0) >= 0 ? 'emerald' : 'rose'}
        />
        <KpiCard
          title="Total Handle (Wagered)"
          value={formatMoney(dashboard?.totalWagered)}
          sub={`Total Payouts: ${formatMoney(dashboard?.totalPayouts)}`}
          icon={Coins}
          tone="amber"
        />
        <KpiCard
          title="Actual House Edge"
          value={formatPercent(dashboard?.actualHouseEdgePercent)}
          sub={`Actual RTP ${formatPercent(dashboard?.actualRtpPercent)} vs Theo ${formatPercent(dashboard?.theoreticalRtpPercent ?? 94.74)}`}
          icon={Activity}
          tone="sky"
        />
        <KpiCard
          title="Active Players"
          value={dashboard?.activePlayers ?? 0}
          sub={`${dashboard?.suspendedPlayers ?? 0} suspended accounts`}
          icon={Users}
          tone="emerald"
        />
      </div>

      {/* House Profit Quick Banner */}
      <div className="flex flex-col gap-4 rounded-2xl border border-amber-500/25 bg-gradient-to-r from-amber-500/10 via-[#0f1626] to-[#0f1626] p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="rounded-xl bg-amber-500/15 p-2.5 text-amber-400">
            <Sliders className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-amber-300">
              House Profit Strategy: {hp?.houseProfitControlEnabled ? `${hp?.houseProfitMode} (${formatPercent(hp?.targetHouseProfitPercent)})` : 'Standard Fair (Disabled)'}
            </p>
            <p className="mt-1 text-xs text-slate-300">
              Max Spin Payout Cap:{' '}
              <span className="font-mono-num font-semibold text-white">
                {Number(hp?.maxSpinPayoutLimit ?? 0) > 0 ? formatMoney(hp.maxSpinPayoutLimit) : 'Unlimited'}
              </span>
              {' · '}Actual Margin:{' '}
              <span className="font-mono-num font-semibold text-emerald-300">
                {formatPercent(dashboard?.actualHouseEdgePercent)}
              </span>
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => onNavigate('house-profit')}
            className="rounded-xl bg-amber-500 px-4 py-2 text-xs font-bold text-slate-950 transition hover:bg-amber-400"
          >
            Configure House Profit
          </button>
          <button
            type="button"
            onClick={() => onNavigate('analytics')}
            className="rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold text-white transition hover:bg-white/10"
          >
            Full Analytics
          </button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <ColorDistributionCard colorCounts={dashboard?.colorCounts} />
        <ProfitTrendChart points={dashboard?.profitTrend} />
      </div>

      <WheelHeatmapCard pocketCounts={dashboard?.pocketCounts} />

      <div className="rounded-2xl border border-white/10 bg-[#0f1626] overflow-hidden">
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
          <div className="flex items-center gap-2">
            <Shield className="h-4 w-4 text-amber-400" />
            <h3 className="text-sm font-bold uppercase tracking-wider text-white">Latest Spins Snapshot</h3>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('rounds')}
            className="text-xs font-semibold text-amber-400 hover:text-amber-300"
          >
            Inspect All Rounds →
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-900/70 text-[11px] uppercase tracking-wider text-slate-400">
              <tr>
                <th className="px-4 py-3">Round</th>
                <th className="px-4 py-3">Player</th>
                <th className="px-4 py-3">Pocket</th>
                <th className="px-4 py-3">Profit Mode</th>
                <th className="px-4 py-3 text-right">Wager</th>
                <th className="px-4 py-3 text-right">Payout</th>
                <th className="px-4 py-3 text-right">House P/L</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {(dashboard?.recentRounds || []).slice(0, 8).map((r) => (
                <tr key={r.id} className="hover:bg-white/[0.02]">
                  <td className="px-4 py-3 font-mono-num font-semibold text-amber-300">#{r.roundNumber}</td>
                  <td className="px-4 py-3 text-slate-200">{r.username}</td>
                  <td className="px-4 py-3"><PocketBadge pocket={r.winningPocket} size="sm" /></td>
                  <td className="px-4 py-3">
                    <span className="rounded bg-white/5 px-2 py-0.5 text-[10px] font-semibold text-slate-300">
                      {r.houseProfitMode || 'STANDARD_FAIR'}
                    </span>
                    {r.profitAdjusted ? (
                      <span className="ml-1.5 rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-bold text-amber-300">
                        GUARDED
                      </span>
                    ) : null}
                  </td>
                  <td className="px-4 py-3 text-right font-mono-num">{formatMoney(r.totalBetAmount)}</td>
                  <td className="px-4 py-3 text-right font-mono-num text-amber-300">{formatMoney(r.totalPayoutAmount)}</td>
                  <td className={`px-4 py-3 text-right font-mono-num font-semibold ${Number(r.netHouseProfit) >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {formatSignedMoney(r.netHouseProfit)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
