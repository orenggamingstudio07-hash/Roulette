export const WHEEL_ORDER = [
  '0', '28', '9', '26', '30', '11', '7', '20', '32', '17', '5', '22', '34', '15', '3', '24', '36', '13', '1',
  '00', '27', '10', '25', '29', '12', '8', '19', '31', '18', '6', '21', '33', '16', '4', '23', '35', '14', '2',
];

export const RED_SET = new Set([
  '1', '3', '5', '7', '9', '12', '14', '16', '18',
  '19', '21', '23', '25', '27', '30', '32', '34', '36',
]);

export const HOUSE_PROFIT_PRESETS = [
  {
    mode: 'STANDARD_FAIR',
    label: 'Standard Fair',
    targetPercent: 5.26,
    badge: 'Provably Fair',
    description: 'Uses unmodified HMAC-SHA256 provably fair outcomes (~5.26% theoretical American Roulette edge).',
  },
  {
    mode: 'GENEROUS_PROMO',
    label: 'Generous Promo',
    targetPercent: 2.0,
    badge: 'Player Friendly',
    description: 'Allows higher player returns while protecting the house against drops below 2.00% cumulative margin.',
  },
  {
    mode: 'BALANCED',
    label: 'Balanced',
    targetPercent: 8.0,
    badge: 'Recommended',
    description: 'Maintains a steady 8.00% house margin and enforces optional per-spin payout ceilings.',
  },
  {
    mode: 'PROFIT_GUARD',
    label: 'Profit Guard',
    targetPercent: 15.0,
    badge: 'Protected',
    description: 'Actively protects a 15.00% cumulative house margin when large winning spins threaten floor profit.',
  },
  {
    mode: 'AGGRESSIVE_PROFIT',
    label: 'Aggressive Profit',
    targetPercent: 25.0,
    badge: 'High Hold',
    description: 'Targets a 25.00% house hold rate by filtering high-liability outcomes during margin deficits.',
  },
  {
    mode: 'CUSTOM',
    label: 'Custom Margin',
    targetPercent: 10.0,
    badge: 'Manual %',
    description: 'Configure your own custom target house profit percentage (0% – 60%) and max spin payout cap.',
  },
];

export const LEDGER_ENTRY_TYPES = ['ALL', 'BET', 'WIN', 'OPS_SYNC', 'ADMIN_ADJUST'];

export function formatMoney(value) {
  const num = Number(value ?? 0);
  if (Number.isNaN(num)) return '$0.00';
  return `$${num.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function formatSignedMoney(value) {
  const num = Number(value ?? 0);
  if (Number.isNaN(num)) return '$0.00';
  const sign = num > 0 ? '+' : num < 0 ? '-' : '';
  return `${sign}$${Math.abs(num).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function formatPercent(value) {
  const num = Number(value ?? 0);
  if (Number.isNaN(num)) return '0.00%';
  return `${num.toFixed(2)}%`;
}

export function formatTimestamp(value) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleString();
}
