import React, { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, Sliders, ShieldCheck } from 'lucide-react';
import { HouseProfitPresetCard } from '../components/houseProfit/HouseProfitPresetCard';
import { HOUSE_PROFIT_PRESETS, formatMoney, formatPercent, formatSignedMoney } from '../utils/formatters';

export function HouseProfitPage({ config, dashboard, onSave }) {
  const [enabled, setEnabled] = useState(false);
  const [mode, setMode] = useState('STANDARD_FAIR');
  const [targetPercent, setTargetPercent] = useState('5.26');
  const [maxPayoutLimit, setMaxPayoutLimit] = useState('0');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!config) return;
    setEnabled(Boolean(config.houseProfitControlEnabled));
    setMode(config.houseProfitMode || 'STANDARD_FAIR');
    setTargetPercent(String(config.targetHouseProfitPercent ?? 5.26));
    setMaxPayoutLimit(String(config.maxSpinPayoutLimit ?? 0));
  }, [config]);

  const handleSelectPreset = (preset) => {
    setMode(preset.mode);
    if (preset.mode !== 'CUSTOM') {
      setTargetPercent(String(preset.targetPercent));
    }
    if (preset.mode === 'STANDARD_FAIR') {
      setEnabled(false);
    } else {
      setEnabled(true);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSave({
        houseProfitControlEnabled: enabled,
        houseProfitMode: mode,
        targetHouseProfitPercent: Number(targetPercent),
        maxSpinPayoutLimit: Number(maxPayoutLimit || 0),
      });
    } finally {
      setSaving(false);
    }
  };

  const actualEdge = Number(dashboard?.actualHouseEdgePercent ?? 0);
  const targetEdgeNum = Number(targetPercent || 0);
  const edgeGap = actualEdge - targetEdgeNum;

  return (
    <div className="space-y-6">
      {/* Live Comparison Banner */}
      <div className="grid gap-4 md:grid-cols-3">
        <div className="rounded-2xl border border-white/10 bg-[#0f1626] p-5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Current Actual House Margin</p>
          <p className={`mt-2 font-mono-num text-2xl font-bold ${actualEdge >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
            {formatPercent(actualEdge)}
          </p>
          <p className="mt-1 text-xs text-slate-400">Net GGR: {formatSignedMoney(dashboard?.netGgr)}</p>
        </div>

        <div className="rounded-2xl border border-amber-500/25 bg-[#0f1626] p-5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Configured Target Margin</p>
          <p className="mt-2 font-mono-num text-2xl font-bold text-amber-300">{formatPercent(targetEdgeNum)}</p>
          <p className="mt-1 text-xs text-slate-400">
            Status: {enabled ? 'Active Profit Guard' : 'Disabled (Pure Provably Fair)'}
          </p>
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#0f1626] p-5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Margin Variance vs Target</p>
          <p className={`mt-2 font-mono-num text-2xl font-bold ${edgeGap >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
            {edgeGap >= 0 ? '+' : ''}{edgeGap.toFixed(2)}%
          </p>
          <p className="mt-1 text-xs text-slate-400">
            {edgeGap >= 0 ? 'Above target — natural RNG runs freely' : 'Below target — high-payout guard engages when active'}
          </p>
        </div>
      </div>

      {/* Main Form */}
      <form onSubmit={handleSubmit} className="space-y-6 rounded-2xl border border-white/10 bg-[#0f1626] p-6">
        <div className="flex flex-col gap-3 border-b border-white/10 pb-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-amber-500/15 p-2.5 text-amber-400">
              <Sliders className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">House Profit Control Engine</h2>
              <p className="text-xs text-slate-400">
                Select a preset strategy or set a custom target house margin % and per-spin payout ceiling.
              </p>
            </div>
          </div>

          <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-white/10 bg-slate-900 px-4 py-2.5">
            <input
              type="checkbox"
              checked={enabled}
              onChange={(e) => {
                const next = e.target.checked;
                setEnabled(next);
                if (next && mode === 'STANDARD_FAIR') {
                  setMode('BALANCED');
                  setTargetPercent('8.00');
                }
              }}
              className="h-4 w-4 accent-amber-500"
            />
            <span className="text-xs font-bold uppercase tracking-wider text-white">
              {enabled ? 'Profit Control Enabled' : 'Profit Control Disabled'}
            </span>
          </label>
        </div>

        {/* Presets */}
        <div>
          <p className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-300">Profit Mode Presets</p>
          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
            {HOUSE_PROFIT_PRESETS.map((preset) => (
              <HouseProfitPresetCard
                key={preset.mode}
                preset={preset}
                selected={mode === preset.mode}
                onSelect={handleSelectPreset}
              />
            ))}
          </div>
        </div>

        {/* Fine Tuning Inputs */}
        <div className="grid gap-5 border-t border-white/10 pt-5 md:grid-cols-2">
          <div>
            <div className="flex items-center justify-between">
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300">
                Target House Profit Margin (%)
              </label>
              <span className="font-mono-num text-sm font-bold text-amber-300">{formatPercent(targetEdgeNum)}</span>
            </div>
            <input
              type="range"
              min="0"
              max="60"
              step="0.25"
              value={targetPercent}
              onChange={(e) => {
                setTargetPercent(e.target.value);
                setMode('CUSTOM');
              }}
              className="mt-3 w-full accent-amber-500"
            />
            <div className="mt-2 flex items-center gap-2">
              <input
                type="number"
                min="0"
                max="60"
                step="0.01"
                value={targetPercent}
                onChange={(e) => {
                  setTargetPercent(e.target.value);
                  setMode('CUSTOM');
                }}
                className="w-36 rounded-xl border border-white/10 bg-slate-900 px-3 py-2 font-mono-num text-sm text-white outline-none focus:border-amber-500"
              />
              <span className="text-xs text-slate-400">Range: 0.00% to 60.00%</span>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300">
              Max Spin Payout Cap ($)
            </label>
            <input
              type="number"
              min="0"
              step="10"
              value={maxPayoutLimit}
              onChange={(e) => setMaxPayoutLimit(e.target.value)}
              className="mt-2 w-full rounded-xl border border-white/10 bg-slate-900 px-4 py-2.5 font-mono-num text-sm text-white outline-none focus:border-amber-500"
            />
            <p className="mt-1.5 text-xs text-slate-400">
              Set to <span className="font-mono-num text-slate-200">0</span> for unlimited payout. When greater than 0 and
              Profit Control is enabled, single-spin payouts above{' '}
              <span className="font-mono-num text-amber-300">{formatMoney(maxPayoutLimit || 0)}</span> are capped.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-white/10 bg-slate-950/60 px-4 py-3 text-xs">
          <div className="flex items-center gap-2 text-slate-300">
            {enabled && mode !== 'STANDARD_FAIR' ? (
              <>
                <AlertTriangle className="h-4 w-4 text-amber-400" />
                <span>
                  When enabled, spins where natural payout drops house edge below target or exceeds payout cap will re-draw
                  from compliant pockets and flag <span className="font-mono-num text-amber-300">profitAdjusted = true</span>.
                </span>
              </>
            ) : (
              <>
                <ShieldCheck className="h-4 w-4 text-emerald-400" />
                <span>
                  Standard Fair mode is active: 100% pure HMAC-SHA256 provably fair outcomes (~5.26% American edge).
                </span>
              </>
            )}
          </div>

          <button
            type="submit"
            disabled={saving}
            className="flex items-center gap-2 rounded-xl bg-amber-500 px-6 py-2.5 text-xs font-bold uppercase tracking-wider text-slate-950 transition hover:bg-amber-400 disabled:opacity-50"
          >
            <CheckCircle2 className="h-4 w-4" />
            {saving ? 'Saving...' : 'Apply House Profit Settings'}
          </button>
        </div>
      </form>
    </div>
  );
}
