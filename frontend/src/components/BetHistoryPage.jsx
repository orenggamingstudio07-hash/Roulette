import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Copy,
  History,
  RefreshCw,
  Search,
} from 'lucide-react';
import { apiUrl } from '../utils/api';
import { formatMoney, getPocketColor } from '../utils/americanRoulette';

function formatTimestamp(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString([], {
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

function PocketChip({ pocket, color }) {
  const c = color || getPocketColor(pocket);
  const bg =
    c === 'GREEN'
      ? 'bg-emerald-700 border-emerald-400/60 text-white'
      : c === 'RED'
        ? 'bg-[#a6221d] border-red-400/60 text-white'
        : 'bg-[#121619] border-white/25 text-slate-100';

  return (
    <span
      className={`inline-flex items-center justify-center min-w-[28px] h-7 px-1.5 rounded-full border font-mono-num text-xs font-bold shadow ${bg}`}
    >
      {pocket}
    </span>
  );
}

function CopyableId({ value, copiedKey, idKey, onCopy }) {
  if (!value) {
    return <span className="font-mono-num text-xs text-slate-500">—</span>;
  }
  const isCopied = copiedKey === idKey;
  return (
    <button
      type="button"
      onClick={() => onCopy(idKey, value)}
      title={`Copy ${value}`}
      className="group inline-flex items-center gap-1.5 rounded-md border border-white/10 bg-black/45 hover:border-[#cfa854]/60 hover:bg-black/75 px-2 py-1 text-left transition cursor-pointer max-w-[190px]"
    >
      <span className="font-mono-num text-[11px] text-slate-200 truncate">
        {value}
      </span>
      {isCopied ? (
        <Check className="w-3 h-3 shrink-0 text-emerald-400" />
      ) : (
        <Copy className="w-3 h-3 shrink-0 text-slate-400 group-hover:text-[#fde68a]" />
      )}
    </button>
  );
}

export default function BetHistoryPage({
  username,
  partnerCode,
  sessionId,
  currencySymbol = '₹',
  onBack,
}) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [sessionScope, setSessionScope] = useState('all'); // 'all' | 'current'
  const [outcomeFilter, setOutcomeFilter] = useState('all'); // 'all' | 'won' | 'lost'
  const [copiedKey, setCopiedKey] = useState('');

  const handleCopy = useCallback((key, value) => {
    if (!value) return;
    navigator.clipboard?.writeText(value).catch(() => {});
    setCopiedKey(key);
    setTimeout(() => {
      setCopiedKey((prev) => (prev === key ? '' : prev));
    }, 1500);
  }, []);

  const fetchBetHistory = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams({ limit: '150' });
      if (username) params.set('username', username);
      if (partnerCode) params.set('partnerCode', partnerCode);
      if (sessionScope === 'current' && sessionId) {
        params.set('sessionId', sessionId);
      }

      const res = await fetch(apiUrl(`/api/game/bet-history?${params.toString()}`));
      const data = await res.json().catch(() => []);
      if (!res.ok) {
        throw new Error(data?.message || 'Failed to load bet history.');
      }
      setItems(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message || 'Unable to load bet history.');
    } finally {
      setLoading(false);
    }
  }, [username, partnerCode, sessionId, sessionScope]);

  useEffect(() => {
    fetchBetHistory();
  }, [fetchBetHistory]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (outcomeFilter === 'won' && !item.won) return false;
      if (outcomeFilter === 'lost' && item.won) return false;
      if (!q) return true;
      const numbersText = Array.isArray(item.numbers) ? item.numbers.join(',') : '';
      return (
        String(item.betId || '').toLowerCase().includes(q) ||
        String(item.sessionId || '').toLowerCase().includes(q) ||
        String(item.roundNumber || '').includes(q) ||
        String(item.betType || '').toLowerCase().includes(q) ||
        String(item.winningPocket || '').toLowerCase().includes(q) ||
        numbersText.toLowerCase().includes(q)
      );
    });
  }, [items, outcomeFilter, search]);

  const summary = useMemo(() => {
    let totalStake = 0;
    let totalPayout = 0;
    let wins = 0;
    for (const item of filteredItems) {
      totalStake += Number(item.stake || 0);
      totalPayout += Number(item.payout || 0);
      if (item.won) wins += 1;
    }
    return {
      count: filteredItems.length,
      wins,
      totalStake,
      totalPayout,
      netProfit: totalPayout - totalStake,
    };
  }, [filteredItems]);

  return (
    <div className="min-h-[100dvh] w-screen bg-[#0b0a09] text-white flex flex-col artdeco-wallpaper overflow-x-hidden">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-[#cfa854]/30 bg-[#0b0a09]/92 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#cfa854]/60 bg-[#141815] hover:bg-[#1e2620] px-3.5 py-1.5 text-xs font-semibold text-[#fde68a] transition cursor-pointer shadow"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Table</span>
            </button>
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full border border-[#cfa854]/55 bg-[#161a18] flex items-center justify-center text-[#fde68a]">
                <History className="w-4 h-4" />
              </div>
              <div>
                <h1 className="font-display text-sm sm:text-base font-bold tracking-wide text-[#fff3c4]">
                  Bet History
                </h1>
                <p className="text-[11px] text-slate-400">
                  Player: <span className="text-slate-200 font-medium">{username}</span>
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {sessionId && (
              <div className="flex items-center gap-1.5 rounded-full border border-white/12 bg-black/55 px-3 py-1 text-[11px]">
                <span className="uppercase tracking-wider text-[10px] text-[#d4b064] font-semibold">
                  Session ID
                </span>
                <CopyableId
                  value={sessionId}
                  copiedKey={copiedKey}
                  idKey="active-session"
                  onCopy={handleCopy}
                />
              </div>
            )}
            <button
              type="button"
              onClick={fetchBetHistory}
              disabled={loading}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#cfa854]/55 bg-[#111513] hover:bg-[#1b221e] px-3 py-1.5 text-xs font-medium text-white disabled:opacity-50 transition cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
          </div>
        </div>
      </header>

      {/* Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-6 py-4 sm:py-6 space-y-4">
        {/* Summary Cards */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3">
          <div className="rounded-xl border border-[#cfa854]/25 bg-black/65 backdrop-blur-md p-3 sm:p-4">
            <div className="text-[10px] uppercase tracking-wider text-[#d4b064] font-semibold">
              Total Bets
            </div>
            <div className="mt-1 font-mono-num text-lg sm:text-xl font-bold text-white">
              {summary.count}
            </div>
            <div className="text-[11px] text-slate-400 font-mono-num">
              {summary.wins} won • {summary.count - summary.wins} lost
            </div>
          </div>

          <div className="rounded-xl border border-[#cfa854]/25 bg-black/65 backdrop-blur-md p-3 sm:p-4">
            <div className="text-[10px] uppercase tracking-wider text-[#d4b064] font-semibold">
              Total Wagered
            </div>
            <div className="mt-1 font-mono-num text-lg sm:text-xl font-bold text-[#fff3c4]">
              {currencySymbol}{formatMoney(summary.totalStake)}
            </div>
          </div>

          <div className="rounded-xl border border-[#cfa854]/25 bg-black/65 backdrop-blur-md p-3 sm:p-4">
            <div className="text-[10px] uppercase tracking-wider text-[#d4b064] font-semibold">
              Total Payout
            </div>
            <div className="mt-1 font-mono-num text-lg sm:text-xl font-bold text-amber-300">
              {currencySymbol}{formatMoney(summary.totalPayout)}
            </div>
          </div>

          <div className="rounded-xl border border-[#cfa854]/25 bg-black/65 backdrop-blur-md p-3 sm:p-4">
            <div className="text-[10px] uppercase tracking-wider text-[#d4b064] font-semibold">
              Net Result
            </div>
            <div
              className={`mt-1 font-mono-num text-lg sm:text-xl font-bold ${
                summary.netProfit >= 0 ? 'text-emerald-400' : 'text-rose-400'
              }`}
            >
              {summary.netProfit >= 0 ? '+' : '-'}
              {currencySymbol}
              {formatMoney(Math.abs(summary.netProfit))}
            </div>
          </div>
        </section>

        {/* Filters */}
        <section className="rounded-xl border border-white/12 bg-black/65 backdrop-blur-md p-3 flex flex-wrap items-center justify-between gap-2.5">
          <div className="relative flex-1 min-w-[220px] max-w-md">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by Bet ID, Session ID, Round #, or Bet Type..."
              className="w-full rounded-lg border border-white/15 bg-[#0f1311] pl-8 pr-3 py-1.5 text-xs text-white placeholder:text-slate-500 focus:border-[#cfa854] focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-lg border border-white/15 bg-[#0f1311] p-0.5 text-[11px]">
              <button
                type="button"
                onClick={() => setSessionScope('all')}
                className={`px-2.5 py-1 rounded-md font-medium transition cursor-pointer ${
                  sessionScope === 'all'
                    ? 'bg-[#cfa854] text-slate-950 font-semibold'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                All Sessions
              </button>
              <button
                type="button"
                onClick={() => setSessionScope('current')}
                disabled={!sessionId}
                className={`px-2.5 py-1 rounded-md font-medium transition cursor-pointer disabled:opacity-40 ${
                  sessionScope === 'current'
                    ? 'bg-[#cfa854] text-slate-950 font-semibold'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                Current Session
              </button>
            </div>

            <div className="inline-flex rounded-lg border border-white/15 bg-[#0f1311] p-0.5 text-[11px]">
              {[
                { id: 'all', label: 'All' },
                { id: 'won', label: 'Won' },
                { id: 'lost', label: 'Lost' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setOutcomeFilter(opt.id)}
                  className={`px-2.5 py-1 rounded-md font-medium transition cursor-pointer ${
                    outcomeFilter === opt.id
                      ? 'bg-emerald-600 text-white font-semibold'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Error */}
        {error && (
          <div className="rounded-xl border border-rose-500/40 bg-rose-950/70 px-4 py-3 text-xs text-rose-200">
            {error}
          </div>
        )}

        {/* Table / Cards */}
        <section className="rounded-2xl border border-[#cfa854]/30 bg-black/70 backdrop-blur-md overflow-hidden shadow-2xl">
          {loading ? (
            <div className="py-16 text-center text-xs text-slate-400">
              Loading bet history...
            </div>
          ) : filteredItems.length === 0 ? (
            <div className="py-16 text-center space-y-2">
              <div className="text-sm font-medium text-slate-300">No bets found</div>
              <div className="text-xs text-slate-500">
                Place a bet on the table and spin the wheel to record bets with their Session ID and Bet ID.
              </div>
            </div>
          ) : (
            <>
              {/* Desktop Table */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#111513] border-b border-white/10 text-[10px] uppercase tracking-wider text-[#d4b064]">
                    <tr>
                      <th className="px-4 py-3">Bet ID</th>
                      <th className="px-4 py-3">Session ID</th>
                      <th className="px-4 py-3">Round</th>
                      <th className="px-4 py-3">Bet</th>
                      <th className="px-4 py-3">Result</th>
                      <th className="px-4 py-3 text-right">Stake</th>
                      <th className="px-4 py-3 text-right">Payout</th>
                      <th className="px-4 py-3 text-right">Net</th>
                      <th className="px-4 py-3 text-right">Time</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/8">
                    {filteredItems.map((item) => {
                      const net = Number(item.netProfit ?? Number(item.payout || 0) - Number(item.stake || 0));
                      return (
                        <tr key={item.betId} className="hover:bg-white/5 transition">
                          <td className="px-4 py-3">
                            <CopyableId
                              value={item.betId}
                              copiedKey={copiedKey}
                              idKey={`bet-${item.betId}`}
                              onCopy={handleCopy}
                            />
                          </td>
                          <td className="px-4 py-3">
                            <CopyableId
                              value={item.sessionId}
                              copiedKey={copiedKey}
                              idKey={`sess-${item.betId}`}
                              onCopy={handleCopy}
                            />
                          </td>
                          <td className="px-4 py-3 font-mono-num font-semibold text-slate-200">
                            #{item.roundNumber}
                          </td>
                          <td className="px-4 py-3">
                            <div className="font-semibold text-white">{item.betType}</div>
                            <div className="font-mono-num text-[10px] text-slate-400 max-w-[180px] truncate" title={(item.numbers || []).join(', ')}>
                              [{(item.numbers || []).join(', ')}]
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <PocketChip pocket={item.winningPocket} color={item.pocketColor} />
                          </td>
                          <td className="px-4 py-3 text-right font-mono-num text-slate-200">
                            {currencySymbol}{formatMoney(item.stake)}
                          </td>
                          <td className="px-4 py-3 text-right font-mono-num text-amber-300 font-semibold">
                            {currencySymbol}{formatMoney(item.payout)}
                          </td>
                          <td className="px-4 py-3 text-right font-mono-num">
                            <span
                              className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-bold ${
                                item.won
                                  ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-400/30'
                                  : 'bg-rose-500/10 text-rose-300 border border-rose-400/20'
                              }`}
                            >
                              {net >= 0 ? '+' : '-'}
                              {currencySymbol}
                              {formatMoney(Math.abs(net))}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-right font-mono-num text-[11px] text-slate-400 whitespace-nowrap">
                            {formatTimestamp(item.createdAt)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Mobile Cards */}
              <div className="md:hidden divide-y divide-white/10">
                {filteredItems.map((item) => {
                  const net = Number(item.netProfit ?? Number(item.payout || 0) - Number(item.stake || 0));
                  return (
                    <div key={item.betId} className="p-3.5 space-y-2.5 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <PocketChip pocket={item.winningPocket} color={item.pocketColor} />
                          <div>
                            <div className="font-semibold text-white">
                              {item.betType}{' '}
                              <span className="font-mono-num text-slate-400 text-[11px]">
                                • Round #{item.roundNumber}
                              </span>
                            </div>
                            <div className="font-mono-num text-[10px] text-slate-400 truncate max-w-[200px]">
                              [{(item.numbers || []).join(', ')}]
                            </div>
                          </div>
                        </div>
                        <span
                          className={`rounded-full px-2 py-0.5 font-mono-num text-[11px] font-bold ${
                            item.won
                              ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-400/30'
                              : 'bg-rose-500/10 text-rose-300 border border-rose-400/20'
                          }`}
                        >
                          {net >= 0 ? '+' : '-'}
                          {currencySymbol}
                          {formatMoney(Math.abs(net))}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-2 rounded-lg bg-white/5 p-2">
                        <div>
                          <div className="text-[10px] uppercase text-[#d4b064]">Bet ID</div>
                          <CopyableId
                            value={item.betId}
                            copiedKey={copiedKey}
                            idKey={`m-bet-${item.betId}`}
                            onCopy={handleCopy}
                          />
                        </div>
                        <div>
                          <div className="text-[10px] uppercase text-[#d4b064]">Session ID</div>
                          <CopyableId
                            value={item.sessionId}
                            copiedKey={copiedKey}
                            idKey={`m-sess-${item.betId}`}
                            onCopy={handleCopy}
                          />
                        </div>
                      </div>

                      <div className="flex items-center justify-between text-[11px] font-mono-num text-slate-300">
                        <span>Stake: {currencySymbol}{formatMoney(item.stake)}</span>
                        <span>Payout: {currencySymbol}{formatMoney(item.payout)}</span>
                        <span className="text-slate-400">{formatTimestamp(item.createdAt)}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </section>
      </main>
    </div>
  );
}
