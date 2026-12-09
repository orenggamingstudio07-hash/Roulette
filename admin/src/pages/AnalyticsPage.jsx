import React from 'react';
import { Award, BarChart3, Flame, Percent, Scale } from 'lucide-react';
import { KpiCard } from '../components/common/KpiCard';
import { ProfitTrendChart } from '../components/analytics/ProfitTrendChart';
import { BetTypeBreakdownTable } from '../components/analytics/BetTypeBreakdownTable';
import { WheelHeatmapCard } from '../components/analytics/WheelHeatmapCard';
import { ColorDistributionCard } from '../components/analytics/ColorDistributionCard';
import { TopPlayersCard } from '../components/analytics/TopPlayersCard';
import { formatMoney, formatPercent, formatSignedMoney } from '../utils/formatters';

export function AnalyticsPage({ dashboard }) {
  const winSpins = dashboard?.winningSpins ?? 0;
  const loseSpins = dashboard?.losingSpins ?? 0;
  const sampleTotal = winSpins + loseSpins;
  const playerWinFreq = sampleTotal > 0 ? (winSpins / sampleTotal) * 100 : 0;

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          title="Actual House Edge"
          value={formatPercent(dashboard?.actualHouseEdgePercent)}
          sub={`Target Edge: ${formatPercent(dashboard?.houseProfitConfig?.targetHouseProfitPercent ?? 5.26)}`}
          icon={Percent}
          tone={Number(dashboard?.actualHouseEdgePercent ?? 0) >= 0 ? 'emerald' : 'rose'}
        />
        <KpiCard
          title="Average Wager / Spin"
          value={formatMoney(dashboard?.avgBetPerSpin)}
          sub={`Avg Payout / Spin: ${formatMoney(dashboard?.avgPayoutPerSpin)}`}
          icon={Scale}
          tone="amber"
        />
        <KpiCard
          title="Biggest Single Win"
          value={formatMoney(dashboard?.biggestWinPayout)}
          sub={`Player Win Hit Rate: ${formatPercent(playerWinFreq)}`}
          icon={Flame}
          tone="rose"
        />
        <KpiCard
          title="Net Lifetime Hold"
          value={formatSignedMoney(dashboard?.netGgr)}
          sub={`${winSpins} winning vs ${loseSpins} house-sweep spins (last 200)`}
          icon={Award}
          tone="sky"
        />
      </div>

      <ProfitTrendChart points={dashboard?.profitTrend} />

      <BetTypeBreakdownTable breakdown={dashboard?.betTypeBreakdown} />

      <div className="grid gap-6 lg:grid-cols-2">
        <ColorDistributionCard colorCounts={dashboard?.colorCounts} />
        <TopPlayersCard players={dashboard?.topPlayers} />
      </div>

      <WheelHeatmapCard pocketCounts={dashboard?.pocketCounts} />

      <div className="rounded-2xl border border-slate-200 bg-white p-5 text-xs text-slate-600 shadow-sm">
        <div className="flex items-center gap-2 font-semibold text-slate-900">
          <BarChart3 className="h-4 w-4 text-amber-600" />
          <span>Analytics Methodology</span>
        </div>
        <p className="mt-1.5">
          Lifetime totals (Handle, Payouts, Net House Profit, Actual RTP, and Actual House Edge) are aggregated across all
          settled MongoDB <span className="font-mono-num text-slate-900">spin_rounds</span>. Bet-type breakdown, pocket
          heatmap, and cumulative profit trendlines sample the most recent 200 settled rounds.
        </p>
      </div>
    </div>
  );
}
