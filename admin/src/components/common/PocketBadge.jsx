import React from 'react';
import { RED_SET } from '../../utils/formatters';

export function PocketBadge({ pocket, size = 'md' }) {
  const isGreen = pocket === '0' || pocket === '00';
  const isRed = RED_SET.has(pocket);
  const bg = isGreen
    ? 'bg-emerald-600 border-emerald-700'
    : isRed
    ? 'bg-red-600 border-red-700'
    : 'bg-slate-900 border-slate-950';
  const dim = size === 'sm' ? 'h-7 w-7 text-xs' : 'h-8 w-8 text-sm';

  return (
    <span className={`inline-flex items-center justify-center rounded-full border font-mono-num font-bold text-white shadow-sm ${bg} ${dim}`}>
      {pocket}
    </span>
  );
}
