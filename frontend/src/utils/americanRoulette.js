export const WHEEL_ORDER = [
  '0', '28', '9', '26', '30', '11', '7', '20', '32', '17',
  '5', '22', '34', '15', '3', '24', '36', '13', '1', '00',
  '27', '10', '25', '29', '12', '8', '19', '31', '18', '6',
  '21', '33', '16', '4', '23', '35', '14', '2'
];

export const RED_NUMBERS = new Set([
  '1', '3', '5', '7', '9', '12', '14', '16', '18',
  '19', '21', '23', '25', '27', '30', '32', '34', '36'
]);

export const BLACK_NUMBERS = new Set([
  '2', '4', '6', '8', '10', '11', '13', '15', '17',
  '20', '22', '24', '26', '28', '29', '31', '33', '35'
]);

export function getPocketColor(pocket) {
  if (pocket === '0' || pocket === '00') return 'GREEN';
  return RED_NUMBERS.has(pocket) ? 'RED' : 'BLACK';
}

export const CHIPS = [
  { value: 10, label: '10', bg: '#1649b8', rim: '#f8fafc', text: '#ffffff', inner: '#0c2769' },
  { value: 25, label: '25', bg: '#157a2e', rim: '#f8fafc', text: '#ffffff', inner: '#0a4018' },
  { value: 50, label: '50', bg: '#c81e2b', rim: '#f8fafc', text: '#ffffff', inner: '#7a1018' },
  { value: 100, label: '100', bg: '#141619', rim: '#e5b84b', text: '#ffffff', inner: '#08090a' },
  { value: 500, label: '500', bg: '#69229e', rim: '#f8fafc', text: '#ffffff', inner: '#3b115c' },
  { value: 1000, label: '1K', bg: '#b45309', rim: '#fef3c7', text: '#ffffff', inner: '#5c2804' },
];

export function getWheelNeighbors(pocket, radius = 2) {
  const idx = WHEEL_ORDER.indexOf(pocket);
  if (idx === -1) return [];
  const res = [];
  for (let d = -radius; d <= radius; d++) {
    const i = (idx + d + WHEEL_ORDER.length) % WHEEL_ORDER.length;
    res.push(WHEEL_ORDER[i]);
  }
  return res;
}

export function buildOutsideNumbers(kind) {
  const all1To36 = Array.from({ length: 36 }, (_, i) => String(i + 1));
  switch (kind) {
    case 'RED': return Array.from(RED_NUMBERS);
    case 'BLACK': return Array.from(BLACK_NUMBERS);
    case 'EVEN': return all1To36.filter((n) => Number(n) % 2 === 0);
    case 'ODD': return all1To36.filter((n) => Number(n) % 2 === 1);
    case 'LOW': return all1To36.filter((n) => Number(n) <= 18);
    case 'HIGH': return all1To36.filter((n) => Number(n) >= 19);
    case 'DOZEN_1': return all1To36.slice(0, 12);
    case 'DOZEN_2': return all1To36.slice(12, 24);
    case 'DOZEN_3': return all1To36.slice(24, 36);
    case 'COL_1': return all1To36.filter((n) => Number(n) % 3 === 1);
    case 'COL_2': return all1To36.filter((n) => Number(n) % 3 === 2);
    case 'COL_3': return all1To36.filter((n) => Number(n) % 3 === 0);
    default: return [];
  }
}

export function makeBetKey(betType, numbers) {
  const sorted = [...numbers].sort((a, b) => {
    const ka = a === '0' ? -2 : a === '00' ? -1 : Number(a);
    const kb = b === '0' ? -2 : b === '00' ? -1 : Number(b);
    return ka - kb;
  });
  return `${betType}:${sorted.join(',')}`;
}

export function formatMoney(val) {
  const num = Number(val || 0);
  return num.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

const CURRENCY_SYMBOLS = {
  INR: '₹',
  USD: '$',
  EUR: '€',
  GBP: '£',
  AED: 'AED ',
  BDT: '৳',
  PKR: 'Rs ',
  NPR: 'Rs ',
};

export function getCurrencySymbol(currency = 'INR') {
  const code = String(currency || 'INR').trim().toUpperCase();
  return CURRENCY_SYMBOLS[code] || `${code} `;
}
