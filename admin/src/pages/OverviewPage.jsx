import React from 'react';
import { Activity, Award, Coins, Flame, Percent, Scale, Shield, Sliders, TrendingUp, Users } from 'lucide-react';
import { KpiCard } from '../components/common/KpiCard';
import { PocketBadge } from '../components/common/PocketBadge';
import { ColorDistributionCard } from '../components/analytics/ColorDistributionCard';
import { WheelHeatmapCard } from '../components/analytics/WheelHeatmapCard';
import { ProfitTrendChart } from '../components/analytics/ProfitTrendChart';
import { BetTypeBreakdownTable } from '../components/analytics/BetTypeBreakdownTable';
import { TopPlayersCard } from '../components/analytics/TopPlayersCard';
import { formatMoney, formatPercent, formatSignedMoney } from '../utils/formatters';

export function OverviewPage({ dashboard, onNavigate }) {
  const hp = dashboard?.houseProfitConfig;
  const winSpins = dashboard?.winningSpins ?? 0;
  const loseSpins = dashboard?.losingSpins ?? 0;
  const sampleTotal = winSpins + loseSpins;
  const playerWinRate = sampleTotal > 0 ? (winSpins / sampleTotal) * 100 : 0;

  return (
    <div className="space-y-6">
      {/* Row 1: Primary Financial & Profit Stats */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          title="Total Profit (Net GGR)"
          value={formatSignedMoney(dashboard?.netGgr)}
          sub={`Profit %: ${formatPercent(dashboard?.actualHouseEdgePercent)} · ${dashboard?.totalSpins ?? 0} spins`}
          icon={TrendingUp}
          tone={Number(dashboard?.netGgr ?? 0) >= 0 ? 'emerald' : 'rose'}
        />
        <KpiCard
          title="Total Bet Amount"
          value={formatMoney(dashboard?.totalWagered)}
          sub={`Avg Bet / Spin: ${formatMoney(dashboard?.avgBetPerSpin)}`}
          icon={Coins}
          tone="amber"
        />
        <KpiCard
          title="Profit in %"
          value={formatPercent(dashboard?.actualHouseEdgePercent)}
          sub={`Target: ${formatPercent(hp?.targetHouseProfitPercent ?? 5.26)} · Theo Edge: 5.26%`}
          icon={Percent}
          tone={Number(dashboard?.actualHouseEdgePercent ?? 0) >= 0 ? 'emerald' : 'rose'}
        />
        <KpiCard
          title="Total Payouts"
          value={formatMoney(dashboard?.totalPayouts)}
          sub={`Actual RTP ${formatPercent(dashboard?.actualRtpPercent)} vs Theo ${formatPercent(dashboard?.theoreticalRtpPercent ?? 94.74)}`}
          icon={Activity}
          tone="sky"
        />
      </div>

      {/* Row 2: Operational & Performance Stats */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          title="Avg Bet / Spin"
          value={formatMoney(dashboard?.avgBetPerSpin)}
          sub={`Avg Payout / Spin: ${formatMoney(dashboard?.avgPayoutPerSpin)}`}
          icon={Scale}
          tone="amber"
        />
        <KpiCard
          title="Biggest Single Win"
          value={formatMoney(dashboard?.biggestWinPayout)}
          sub={`Player Hit Rate: ${formatPercent(playerWinRate)} (last 200)`}
          icon={Flame}
          tone="rose"
        />
        <KpiCard
          title="Win vs House Spins"
          value={`${winSpins} / ${loseSpins}`}
          sub={`${winSpins} player-win · ${loseSpins} house-win (last 200)`}
          icon={Award}
          tone="sky"
        />
        <KpiCard
          title="Players (Active)"
          value={dashboard?.activePlayers ?? 0}
          sub={`${dashboard?.suspendedPlayers ?? 0} suspended accounts`}
          icon={Users}
          tone="emerald"
        />
      </div>

      {/* House Profit Quick Banner */}
      <div className="flex flex-col gap-4 rounded-2xl border border-amber-200 bg-gradient-to-r from-amber-50 via-white to-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="rounded-xl bg-amber-100 p-2.5 text-amber-700">
            <Sliders className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-amber-800">
              House Profit Strategy: {hp?.houseProfitControlEnabled ? `${hp?.houseProfitMode} (${formatPercent(hp?.targetHouseProfitPercent)})` : 'Standard Fair (Disabled)'}
            </p>
            <p className="mt-1 text-xs text-slate-600">
              Max Spin Payout Cap:{' '}
              <span className="font-mono-num font-semibold text-slate-900">
                {Number(hp?.maxSpinPayoutLimit ?? 0) > 0 ? formatMoney(hp.maxSpinPayoutLimit) : 'Unlimited'}
              </span>
              {' · '}Actual Profit %:{' '}
              <span className="font-mono-num font-semibold text-emerald-700">
                {formatPercent(dashboard?.actualHouseEdgePercent)}
              </span>
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => onNavigate('house-profit')}
            className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-slate-800"
          >
            Configure House Profit
          </button>
          <button
            type="button"
            onClick={() => onNavigate('analytics')}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 shadow-xs transition hover:bg-slate-50"
          >
            Full Analytics
          </button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <ColorDistributionCard colorCounts={dashboard?.colorCounts} />
        <ProfitTrendChart points={dashboard?.profitTrend} />
      </div>

      <BetTypeBreakdownTable breakdown={dashboard?.betTypeBreakdown} />

      <WheelHeatmapCard pocketCounts={dashboard?.pocketCounts} />

      <TopPlayersCard players={dashboard?.topPlayers} />

      <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div className="flex items-center gap-2">
            <Shield className="h-4 w-4 text-amber-600" />
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-900">Latest Spins Snapshot</h3>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('rounds')}
            className="text-xs font-semibold text-amber-700 hover:text-amber-800"
          >
            Inspect All Rounds →
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">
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
            <tbody className="divide-y divide-slate-100">
              {(dashboard?.recentRounds || []).slice(0, 8).map((r) => (
                <tr key={r.id} className="hover:bg-slate-50/80">
                  <td className="px-4 py-3 font-mono-num font-semibold text-amber-700">#{r.roundNumber}</td>
                  <td className="px-4 py-3 font-medium text-slate-800">{r.username}</td>
                  <td className="px-4 py-3"><PocketBadge pocket={r.winningPocket} size="sm" /></td>
                  <td className="px-4 py-3">
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-700">
                      {r.houseProfitMode || 'STANDARD_FAIR'}
                    </span>
                    {r.profitAdjusted ? (
                      <span className="ml-1.5 rounded-md bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">
                        GUARDED
                      </span>
                    ) : null}
                  </td>
                  <td className="px-4 py-3 text-right font-mono-num text-slate-700">{formatMoney(r.totalBetAmount)}</td>
                  <td className="px-4 py-3 text-right font-mono-num text-amber-700">{formatMoney(r.totalPayoutAmount)}</td>
                  <td className={`px-4 py-3 text-right font-mono-num font-semibold ${Number(r.netHouseProfit) >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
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
