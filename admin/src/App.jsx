import React, { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  BarChart3,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Coins,
  ExternalLink,
  RefreshCw,
  Settings,
  Shield,
  Sliders,
  TrendingUp,
  Users,
} from 'lucide-react';
import { apiUrl } from './utils/api';

const WHEEL_ORDER = [
  '0', '28', '9', '26', '30', '11', '7', '20', '32', '17',
  '5', '22', '34', '15', '3', '24', '36', '13', '1', '00',
  '27', '10', '25', '29', '12', '8', '19', '31', '18', '6',
  '21', '33', '16', '4', '23', '35', '14', '2'
];

const RED_SET = new Set([
  '1', '3', '5', '7', '9', '12', '14', '16', '18',
  '19', '21', '23', '25', '27', '30', '32', '34', '36'
]);

function formatMoney(v) {
  return Number(v || 0).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function PocketBadge({ pocket, color }) {
  const bg =
    color === 'GREEN'
      ? 'bg-emerald-600 text-white'
      : color === 'RED'
      ? 'bg-red-700 text-white'
      : 'bg-slate-800 text-slate-100 border border-slate-600';
  return (
    <span className={`inline-flex items-center justify-center min-w-[30px] h-7 px-1.5 rounded-md font-mono-num text-xs font-bold ${bg}`}>
      {pocket}
    </span>
  );
}

export default function App() {
  const [tab, setTab] = useState('overview');
  const [dashboard, setDashboard] = useState(null);
  const [players, setPlayers] = useState([]);
  const [config, setConfig] = useState(null);
  const [expandedRound, setExpandedRound] = useState(null);
  const [roundFilter, setRoundFilter] = useState('');
  const [savingConfig, setSavingConfig] = useState(false);
  const [toast, setToast] = useState('');
  const [error, setError] = useState('');

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  };

  const fetchAll = useCallback(async () => {
    try {
      setError('');
      const [dRes, pRes, cRes] = await Promise.all([
        fetch(apiUrl('/api/admin/dashboard')),
        fetch(apiUrl('/api/admin/players')),
        fetch(apiUrl('/api/admin/config')),
      ]);
      if (dRes.ok) setDashboard(await dRes.json());
      if (pRes.ok) setPlayers(await pRes.json());
      if (cRes.ok) setConfig(await cRes.json());
    } catch {
      setError('Cannot connect to backend server.');
    }
  }, []);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  const handlePlayerAdjust = async (id, balanceDelta, status) => {
    try {
      const res = await fetch(apiUrl(`/api/admin/players/${id}`), {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ balanceDelta, status }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Update failed');
      setPlayers((prev) => prev.map((p) => (p.id === id ? data : p)));
      showToast(`Updated player ${data.username}`);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleSaveConfig = async (e) => {
    e.preventDefault();
    if (!config) return;
    setSavingConfig(true);
    setError('');
    try {
      const res = await fetch(apiUrl('/api/admin/config'), {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tableName: config.tableName,
          minBet: Number(config.minBet),
          maxBet: Number(config.maxBet),
          maxStraightBet: Number(config.maxStraightBet),
          tableOpen: Boolean(config.tableOpen),
          provablyFairEnabled: Boolean(config.provablyFairEnabled),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Failed to save config');
      setConfig(data);
      showToast('Table configuration saved & live');
    } catch (err) {
      setError(err.message);
    } finally {
      setSavingConfig(false);
    }
  };

  const colorCounts = dashboard?.colorCounts || { RED: 0, BLACK: 0, GREEN: 0 };
  const totalColorHits = (colorCounts.RED || 0) + (colorCounts.BLACK || 0) + (colorCounts.GREEN || 0) || 1;
  const maxPocketHit = Math.max(1, ...Object.values(dashboard?.pocketCounts || { '0': 1 }));

  const filteredRounds = (dashboard?.recentRounds || []).filter((r) => {
    if (!roundFilter.trim()) return true;
    const q = roundFilter.toLowerCase();
    return (
      r.username.toLowerCase().includes(q) ||
      r.winningPocket.toLowerCase() === q ||
      String(r.roundNumber).includes(q)
    );
  });

  return (
    <div className="min-h-screen flex flex-col bg-[#090d16]">
      {/* Top Bar */}
      <header className="border-b border-slate-800 bg-[#0d1322]/90 backdrop-blur sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-400 to-emerald-700 flex items-center justify-center text-slate-950 font-bold">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-base font-bold text-white tracking-tight">
                Monte Carlo Ops Console
              </h1>
              <p className="text-xs text-slate-400">
                American Roulette Risk, RTP & Audit Administration
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {config && (
              <span
                className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                  config.tableOpen
                    ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                    : 'bg-rose-500/15 text-rose-300 border border-rose-500/30'
                }`}
              >
                {config.tableOpen ? 'Table Live' : 'Table Paused'}
              </span>
            )}
            <button
              onClick={fetchAll}
              className="flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800/70 hover:bg-slate-700 px-3 py-2 text-xs font-medium text-slate-200 transition cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Refresh
            </button>
            <a
              href={
                import.meta.env.VITE_PLAYER_URL ||
                (typeof window !== 'undefined'
                  ? `${window.location.protocol}//${window.location.hostname}:5173`
                  : 'http://localhost:5173')
              }
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 px-3 py-2 text-xs font-semibold text-slate-950 transition"
            >
              <span>Open Player Table</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="max-w-7xl mx-auto px-4 flex gap-1 overflow-x-auto">
          {[
            { id: 'overview', label: 'Overview & Analytics', icon: BarChart3 },
            { id: 'rounds', label: 'Round Audit Log', icon: Activity },
            { id: 'players', label: 'Player Management', icon: Users },
            { id: 'config', label: 'Table Limits & Config', icon: Sliders },
          ].map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setTab(item.id)}
                className={`flex items-center gap-2 px-4 py-2.5 text-xs font-semibold border-b-2 transition cursor-pointer whitespace-nowrap ${
                  active
                    ? 'border-emerald-400 text-emerald-300'
                    : 'border-transparent text-slate-400 hover:text-slate-200'
                }`}
              >
                <Icon className="w-4 h-4" />
                {item.label}
              </button>
            );
          })}
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-6 space-y-6">
        {toast && (
          <div className="flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-2.5 text-xs font-medium text-emerald-200">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            {toast}
          </div>
        )}
        {error && (
          <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-xs font-medium text-rose-200">
            {error}
          </div>
        )}

        {/* OVERVIEW TAB */}
        {tab === 'overview' && dashboard && (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="rounded-2xl border border-slate-800 bg-[#0f1626] p-5">
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span>Net GGR (House Profit)</span>
                  <TrendingUp className="w-4 h-4 text-emerald-400" />
                </div>
                <div
                  className={`mt-2 font-mono-num text-2xl font-bold ${
                    Number(dashboard.netGgr) >= 0 ? 'text-emerald-300' : 'text-rose-400'
                  }`}
                >
                  ${formatMoney(dashboard.netGgr)}
                </div>
                <div className="mt-1 text-[11px] text-slate-500">
                  Across {dashboard.totalSpins} total spins
                </div>
              </div>

              <div className="rounded-2xl border border-slate-800 bg-[#0f1626] p-5">
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span>Total Handle (Wagered)</span>
                  <Coins className="w-4 h-4 text-amber-400" />
                </div>
                <div className="mt-2 font-mono-num text-2xl font-bold text-white">
                  ${formatMoney(dashboard.totalWagered)}
                </div>
                <div className="mt-1 text-[11px] text-slate-500">
                  Total Payouts: ${formatMoney(dashboard.totalPayouts)}
                </div>
              </div>

              <div className="rounded-2xl border border-slate-800 bg-[#0f1626] p-5">
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span>Actual RTP vs Theoretical</span>
                  <Activity className="w-4 h-4 text-sky-400" />
                </div>
                <div className="mt-2 font-mono-num text-2xl font-bold text-sky-300">
                  {dashboard.actualRtpPercent.toFixed(2)}%
                </div>
                <div className="mt-1 text-[11px] text-slate-500">
                  Theoretical American RTP: {dashboard.theoreticalRtpPercent}% (5.26% edge)
                </div>
              </div>

              <div className="rounded-2xl border border-slate-800 bg-[#0f1626] p-5">
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span>Players</span>
                  <Users className="w-4 h-4 text-violet-400" />
                </div>
                <div className="mt-2 font-mono-num text-2xl font-bold text-white">
                  {dashboard.activePlayers}{' '}
                  <span className="text-sm font-normal text-slate-400">Active</span>
                </div>
                <div className="mt-1 text-[11px] text-slate-500">
                  {dashboard.suspendedPlayers} Suspended
                </div>
              </div>
            </div>

            {/* Color Distribution + 38-Pocket Heatmap */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
              <div className="rounded-2xl border border-slate-800 bg-[#0f1626] p-5 space-y-4">
                <h2 className="text-sm font-semibold text-white">Outcome Color Distribution</h2>
                {[
                  { key: 'RED', label: 'Red (18 pockets)', bar: 'bg-red-600' },
                  { key: 'BLACK', label: 'Black (18 pockets)', bar: 'bg-slate-600' },
                  { key: 'GREEN', label: 'Green 0 / 00 (2 pockets)', bar: 'bg-emerald-500' },
                ].map((c) => {
                  const count = colorCounts[c.key] || 0;
                  const pct = ((count / totalColorHits) * 100).toFixed(1);
                  return (
                    <div key={c.key} className="space-y-1.5">
                      <div className="flex justify-between text-xs">
                        <span className="text-slate-300">{c.label}</span>
                        <span className="font-mono-num text-slate-400">
                          {count} ({pct}%)
                        </span>
                      </div>
                      <div className="h-2.5 rounded-full bg-slate-800 overflow-hidden">
                        <div className={`h-full ${c.bar}`} style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="lg:col-span-2 rounded-2xl border border-slate-800 bg-[#0f1626] p-5">
                <div className="flex items-center justify-between mb-3">
                  <h2 className="text-sm font-semibold text-white">38-Pocket Wheel Frequency Heatmap</h2>
                  <span className="text-[11px] text-slate-400">Ordered by American wheel sequence</span>
                </div>
                <div className="grid grid-cols-10 sm:grid-cols-19 gap-1.5">
                  {WHEEL_ORDER.map((p) => {
                    const count = dashboard.pocketCounts?.[p] || 0;
                    const intensity = count / maxPocketHit;
                    const isGreen = p === '0' || p === '00';
                    const isRed = RED_SET.has(p);
                    return (
                      <div
                        key={p}
                        title={`Pocket ${p}: ${count} hits`}
                        className="rounded-lg border border-slate-800 p-1.5 flex flex-col items-center justify-center text-center"
                        style={{
                          backgroundColor:
                            count === 0
                              ? 'rgba(15, 23, 42, 0.7)'
                              : `rgba(16, 185, 129, ${0.15 + intensity * 0.5})`,
                        }}
                      >
                        <span
                          className={`text-[11px] font-mono-num font-bold ${
                            isGreen ? 'text-emerald-400' : isRed ? 'text-red-400' : 'text-slate-200'
                          }`}
                        >
                          {p}
                        </span>
                        <span className="text-[10px] font-mono-num text-slate-400">{count}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </>
        )}

        {/* ROUND AUDIT LOG TAB */}
        {tab === 'rounds' && (
          <div className="rounded-2xl border border-slate-800 bg-[#0f1626] overflow-hidden">
            <div className="p-4 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-sm font-semibold text-white">Spin Round & Provably Fair Audit Log</h2>
              <input
                type="text"
                value={roundFilter}
                onChange={(e) => setRoundFilter(e.target.value)}
                placeholder="Filter by player, pocket, or round #..."
                className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-white focus:border-emerald-400 focus:outline-none w-64"
              />
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-900/80 text-slate-400 uppercase text-[11px]">
                  <tr>
                    <th className="px-4 py-3">Round</th>
                    <th className="px-4 py-3">Player</th>
                    <th className="px-4 py-3">Outcome</th>
                    <th className="px-4 py-3">Wagered</th>
                    <th className="px-4 py-3">Payout</th>
                    <th className="px-4 py-3">House P&L</th>
                    <th className="px-4 py-3">Nonce</th>
                    <th className="px-4 py-3 text-right">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {filteredRounds.map((r) => {
                    const isOpen = expandedRound === r.id;
                    return (
                      <React.Fragment key={r.id}>
                        <tr
                          onClick={() => setExpandedRound(isOpen ? null : r.id)}
                          className="hover:bg-slate-800/40 cursor-pointer transition"
                        >
                          <td className="px-4 py-3 font-mono-num font-semibold text-slate-200">
                            #{r.roundNumber}
                          </td>
                          <td className="px-4 py-3 text-slate-300">{r.username}</td>
                          <td className="px-4 py-3">
                            <PocketBadge pocket={r.winningPocket} color={r.pocketColor} />
                          </td>
                          <td className="px-4 py-3 font-mono-num text-slate-200">
                            ${formatMoney(r.totalBetAmount)}
                          </td>
                          <td className="px-4 py-3 font-mono-num text-amber-300">
                            ${formatMoney(r.totalPayoutAmount)}
                          </td>
                          <td
                            className={`px-4 py-3 font-mono-num font-semibold ${
                              Number(r.netHouseProfit) >= 0 ? 'text-emerald-400' : 'text-rose-400'
                            }`}
                          >
                            {Number(r.netHouseProfit) >= 0 ? '+' : ''}${formatMoney(r.netHouseProfit)}
                          </td>
                          <td className="px-4 py-3 font-mono-num text-slate-400">#{r.nonce}</td>
                          <td className="px-4 py-3 text-right text-slate-400">
                            {isOpen ? (
                              <ChevronDown className="w-4 h-4 inline" />
                            ) : (
                              <ChevronRight className="w-4 h-4 inline" />
                            )}
                          </td>
                        </tr>
                        {isOpen && (
                          <tr className="bg-slate-950/60">
                            <td colSpan={8} className="px-6 py-4 space-y-3">
                              <div className="grid grid-cols-1 md:grid-cols-4 gap-3 text-[11px] font-mono-num">
                                <div className="rounded-lg bg-slate-900 p-2.5 border border-slate-800">
                                  <div className="text-slate-400 mb-0.5">Session ID</div>
                                  <div className="break-all text-sky-300">{r.sessionId || '—'}</div>
                                </div>
                                <div className="rounded-lg bg-slate-900 p-2.5 border border-slate-800">
                                  <div className="text-slate-400 mb-0.5">Server Seed Hash</div>
                                  <div className="break-all text-emerald-300">{r.serverSeedHash}</div>
                                </div>
                                <div className="rounded-lg bg-slate-900 p-2.5 border border-slate-800">
                                  <div className="text-slate-400 mb-0.5">Revealed Server Seed</div>
                                  <div className="break-all text-slate-200">{r.serverSeed}</div>
                                </div>
                                <div className="rounded-lg bg-slate-900 p-2.5 border border-slate-800">
                                  <div className="text-slate-400 mb-0.5">Client Seed & Nonce</div>
                                  <div className="text-amber-300">
                                    {r.clientSeed} (Nonce #{r.nonce})
                                  </div>
                                </div>
                              </div>
                              <div className="space-y-1">
                                <div className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">
                                  Bets in Round #{r.roundNumber}
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                                  {r.bets.map((b) => (
                                    <div
                                      key={b.id}
                                      className={`rounded-lg border p-2 text-xs flex items-center justify-between ${
                                        b.won
                                          ? 'border-emerald-500/40 bg-emerald-500/10'
                                          : 'border-slate-800 bg-slate-900/60'
                                      }`}
                                    >
                                      <div>
                                        <span className="font-semibold text-white">{b.betType}</span>
                                        <div className="text-[10px] font-mono-num text-slate-400 truncate max-w-[180px]">
                                          [{b.numbersCsv}]
                                        </div>
                                        <div className="text-[10px] font-mono-num text-slate-500 truncate max-w-[180px]" title={b.id}>
                                          Bet ID: {b.id}
                                        </div>
                                      </div>
                                      <div className="text-right font-mono-num">
                                        <div className="text-slate-300">${formatMoney(b.stake)}</div>
                                        <div className={b.won ? 'text-emerald-300 font-bold' : 'text-slate-500'}>
                                          {b.won ? `+$${formatMoney(b.payout)}` : 'Lost'}
                                        </div>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* PLAYERS TAB */}
        {tab === 'players' && (
          <div className="rounded-2xl border border-slate-800 bg-[#0f1626] overflow-hidden">
            <div className="p-4 border-b border-slate-800">
              <h2 className="text-sm font-semibold text-white">Player Accounts & Bankroll Controls</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-900/80 text-slate-400 uppercase text-[11px]">
                  <tr>
                    <th className="px-4 py-3">Player</th>
                    <th className="px-4 py-3">Balance</th>
                    <th className="px-4 py-3">Total Wagered</th>
                    <th className="px-4 py-3">Total Won</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {players.map((p) => (
                    <tr key={p.id} className="hover:bg-slate-800/40">
                      <td className="px-4 py-3">
                        <div className="font-semibold text-white">{p.displayName}</div>
                        <div className="font-mono-num text-[11px] text-slate-400">@{p.username}</div>
                      </td>
                      <td className="px-4 py-3 font-mono-num font-bold text-amber-300">
                        ${formatMoney(p.balance)}
                      </td>
                      <td className="px-4 py-3 font-mono-num text-slate-300">
                        ${formatMoney(p.totalWagered)}
                      </td>
                      <td className="px-4 py-3 font-mono-num text-emerald-300">
                        ${formatMoney(p.totalWon)}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                            p.status === 'ACTIVE'
                              ? 'bg-emerald-500/15 text-emerald-300'
                              : 'bg-rose-500/15 text-rose-300'
                          }`}
                        >
                          {p.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right space-x-2">
                        <button
                          onClick={() => handlePlayerAdjust(p.id, 1000, null)}
                          className="rounded-lg bg-emerald-600/20 hover:bg-emerald-600/40 border border-emerald-500/30 px-2.5 py-1 text-[11px] font-semibold text-emerald-300 cursor-pointer"
                        >
                          +$1,000
                        </button>
                        <button
                          onClick={() => handlePlayerAdjust(p.id, -500, null)}
                          className="rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 px-2.5 py-1 text-[11px] font-semibold text-slate-300 cursor-pointer"
                        >
                          -$500
                        </button>
                        <button
                          onClick={() =>
                            handlePlayerAdjust(
                              p.id,
                              null,
                              p.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE'
                            )
                          }
                          className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold border cursor-pointer ${
                            p.status === 'ACTIVE'
                              ? 'bg-rose-500/15 hover:bg-rose-500/30 border-rose-500/30 text-rose-300'
                              : 'bg-emerald-500/15 hover:bg-emerald-500/30 border-emerald-500/30 text-emerald-300'
                          }`}
                        >
                          {p.status === 'ACTIVE' ? 'Suspend' : 'Activate'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TABLE CONFIG TAB */}
        {tab === 'config' && config && (
          <form
            onSubmit={handleSaveConfig}
            className="max-w-2xl rounded-2xl border border-slate-800 bg-[#0f1626] p-6 space-y-5"
          >
            <div className="flex items-center gap-2.5 border-b border-slate-800 pb-4">
              <Settings className="w-5 h-5 text-emerald-400" />
              <div>
                <h2 className="text-sm font-semibold text-white">Table Limits & Operational Controls</h2>
                <p className="text-xs text-slate-400">
                  Changes apply immediately to all incoming bets on the player table.
                </p>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">Table Name</label>
              <input
                type="text"
                value={config.tableName}
                onChange={(e) => setConfig({ ...config, tableName: e.target.value })}
                className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 text-sm text-white focus:border-emerald-400 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">Min Bet ($)</label>
                <input
                  type="number"
                  step="0.5"
                  value={config.minBet}
                  onChange={(e) => setConfig({ ...config, minBet: e.target.value })}
                  className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 font-mono-num text-sm text-white focus:border-emerald-400 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">Max Table Bet ($)</label>
                <input
                  type="number"
                  step="1"
                  value={config.maxBet}
                  onChange={(e) => setConfig({ ...config, maxBet: e.target.value })}
                  className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 font-mono-num text-sm text-white focus:border-emerald-400 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">Max Straight-Up ($)</label>
                <input
                  type="number"
                  step="1"
                  value={config.maxStraightBet}
                  onChange={(e) => setConfig({ ...config, maxStraightBet: e.target.value })}
                  className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 font-mono-num text-sm text-white focus:border-emerald-400 focus:outline-none"
                />
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-4 pt-2">
              <label className="flex items-center gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={config.tableOpen}
                  onChange={(e) => setConfig({ ...config, tableOpen: e.target.checked })}
                  className="w-4 h-4 accent-emerald-500"
                />
                <span className="text-xs font-medium text-slate-200">
                  Table Open for Wagering (uncheck for Maintenance Mode)
                </span>
              </label>

              <label className="flex items-center gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={config.provablyFairEnabled}
                  onChange={(e) =>
                    setConfig({ ...config, provablyFairEnabled: e.target.checked })
                  }
                  className="w-4 h-4 accent-emerald-500"
                />
                <span className="text-xs font-medium text-slate-200">Provably Fair Commitments</span>
              </label>
            </div>

            <button
              type="submit"
              disabled={savingConfig}
              className="rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold px-6 py-2.5 text-xs transition cursor-pointer disabled:opacity-50"
            >
              {savingConfig ? 'Saving...' : 'Save Configuration'}
            </button>
          </form>
        )}
      </main>
    </div>
  );
}
