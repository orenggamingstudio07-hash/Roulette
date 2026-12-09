import React from 'react';
import { RED_SET } from '../../utils/formatters';

export function PocketBadge({ pocket, size = 'md' }) {
  const isGreen = pocket === '0' || pocket === '00';
  const isRed = RED_SET.has(pocket);
  const bg = isGreen
    ? 'bg-emerald-700 border-emerald-400/50'
    : isRed
    ? 'bg-red-700 border-red-400/50'
    : 'bg-slate-900 border-slate-600';
  const dim = size === 'sm' ? 'h-7 w-7 text-xs' : 'h-8 w-8 text-sm';

  return (
    <span className={`inline-flex items-center justify-center rounded-full border font-mono-num font-bold text-white shadow ${bg} ${dim}`}>
      {pocket}
    </span>
  );
}
