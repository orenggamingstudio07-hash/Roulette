import React, { useState } from 'react';
import { WHEEL_ORDER, getPocketColor, getWheelNeighbors } from '../utils/americanRoulette';

export default function RacetrackPanel({ onPlaceQuickBets, disabled }) {
  const [neighbors, setNeighbors] = useState(2);

  const placeWheelPocketWithNeighbors = (pocket) => {
    if (disabled) return;
    const nums = getWheelNeighbors(pocket, neighbors);
    onPlaceQuickBets(nums.map((n) => ({ betType: 'STRAIGHT', numbers: [n] })));
  };

  const placeSector = (pockets) => {
    if (disabled) return;
    onPlaceQuickBets(pockets.map((n) => ({ betType: 'STRAIGHT', numbers: [n] })));
  };

  const topRow = WHEEL_ORDER.slice(0, 19);
  const botRow = WHEEL_ORDER.slice(19).reverse();

  return (
    <div className="rounded-2xl border border-white/15 bg-black/75 backdrop-blur-md p-2.5 shadow-2xl w-full">
      <div className="flex items-center justify-between mb-1.5 px-0.5">
        <span className="text-[10px] font-semibold uppercase tracking-wider text-amber-300">
          Racetrack
        </span>
        <div className="flex items-center gap-1.5 text-[10px] font-mono-num">
          <span className="text-slate-400">Neighbors</span>
          <button
            type="button"
            onClick={() => setNeighbors((n) => Math.max(0, n - 1))}
            className="w-4 h-4 rounded bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer"
          >
            -
          </button>
          <span className="text-amber-300 font-bold w-3 text-center">{neighbors}</span>
          <button
            type="button"
            onClick={() => setNeighbors((n) => Math.min(4, n + 1))}
            className="w-4 h-4 rounded bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer"
          >
            +
          </button>
        </div>
      </div>

      <div className="rounded-xl border border-amber-500/30 bg-black/55 p-1 space-y-1">
        <div className="grid gap-[1px]" style={{ gridTemplateColumns: 'repeat(19, minmax(0, 1fr))' }}>
          {topRow.map((p) => {
            const c = getPocketColor(p);
            return (
              <button
                key={p}
                type="button"
                onClick={() => placeWheelPocketWithNeighbors(p)}
                title={`${p} ± ${neighbors} neighbors`}
                className={`h-5 px-0 text-[7.5px] leading-none font-mono-num font-bold rounded-[2px] hover:ring-1 hover:ring-amber-400 transition cursor-pointer flex items-center justify-center ${
                  c === 'GREEN'
                    ? 'bg-emerald-700 text-white'
                    : c === 'RED'
                    ? 'bg-red-700 text-white'
                    : 'bg-zinc-900 text-slate-200'
                }`}
              >
                {p}
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-4 gap-1">
          <button
            type="button"
            onClick={() => placeSector(['0', '00', '1', '2', '3'])}
            className="py-1 rounded bg-white/5 hover:bg-amber-500/20 text-[9px] font-semibold text-slate-200 border border-white/10 transition cursor-pointer"
          >
            0 / 00
          </button>
          <button
            type="button"
            onClick={() => placeSector(WHEEL_ORDER.slice(0, 10))}
            className="py-1 rounded bg-white/5 hover:bg-amber-500/20 text-[9px] font-semibold text-slate-200 border border-white/10 transition cursor-pointer"
          >
            VOISINS
          </button>
          <button
            type="button"
            onClick={() => placeSector(WHEEL_ORDER.slice(10, 22))}
            className="py-1 rounded bg-white/5 hover:bg-amber-500/20 text-[9px] font-semibold text-slate-200 border border-white/10 transition cursor-pointer"
          >
            ORPHELINS
          </button>
          <button
            type="button"
            onClick={() => placeSector(WHEEL_ORDER.slice(22, 34))}
            className="py-1 rounded bg-white/5 hover:bg-amber-500/20 text-[9px] font-semibold text-slate-200 border border-white/10 transition cursor-pointer"
          >
            TIERS
          </button>
        </div>

        <div className="grid gap-[1px]" style={{ gridTemplateColumns: 'repeat(19, minmax(0, 1fr))' }}>
          {botRow.map((p) => {
            const c = getPocketColor(p);
            return (
              <button
                key={p}
                type="button"
                onClick={() => placeWheelPocketWithNeighbors(p)}
                title={`${p} ± ${neighbors} neighbors`}
                className={`h-5 px-0 text-[7.5px] leading-none font-mono-num font-bold rounded-[2px] hover:ring-1 hover:ring-amber-400 transition cursor-pointer flex items-center justify-center ${
                  c === 'GREEN'
                    ? 'bg-emerald-700 text-white'
                    : c === 'RED'
                    ? 'bg-red-700 text-white'
                    : 'bg-zinc-900 text-slate-200'
                }`}
              >
                {p}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
