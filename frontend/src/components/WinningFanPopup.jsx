import React from 'react';
import { X } from 'lucide-react';
import { WHEEL_ORDER, formatMoney, getPocketColor } from '../utils/americanRoulette';

const CX = 180;
const CY = 186;

function polar(cx, cy, r, angleDeg) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function describeArcWedge(cx, cy, rInner, rOuter, startDeg, endDeg) {
  const p1 = polar(cx, cy, rOuter, startDeg);
  const p2 = polar(cx, cy, rOuter, endDeg);
  const p3 = polar(cx, cy, rInner, endDeg);
  const p4 = polar(cx, cy, rInner, startDeg);
  return [
    `M ${p1.x} ${p1.y}`,
    `A ${rOuter} ${rOuter} 0 0 1 ${p2.x} ${p2.y}`,
    `L ${p3.x} ${p3.y}`,
    `A ${rInner} ${rInner} 0 0 0 ${p4.x} ${p4.y}`,
    'Z',
  ].join(' ');
}

function getWedgeColors(color, isCenter) {
  if (color === 'GREEN') {
    return isCenter ? '#16a34a' : '#15803d';
  }
  if (color === 'RED') {
    return isCenter ? '#b92b1f' : '#992219';
  }
  return isCenter ? '#1c1f24' : '#26292e';
}

export default function WinningFanPopup({ result, visible, currency = 'INR', onClose }) {
  if (!visible || !result) return null;

  const pocket = result.winningPocket;
  const idx = WHEEL_ORDER.indexOf(pocket);
  if (idx === -1) return null;

  const leftPocket = WHEEL_ORDER[(idx - 1 + WHEEL_ORDER.length) % WHEEL_ORDER.length];
  const rightPocket = WHEEL_ORDER[(idx + 1) % WHEEL_ORDER.length];

  const leftColor = getPocketColor(leftPocket);
  const centerColor = getPocketColor(pocket);
  const rightColor = getPocketColor(rightPocket);

  const leftTextPos = polar(CX, CY, 114, -37.5);
  const rightTextPos = polar(CX, CY, 114, 37.5);
  const centerTextPos = polar(CX, CY, 138, 0);
  const ballPos = polar(CX, CY, 94, 0);

  const isWin = Number(result.totalPayout) > 0;

  return (
    <div className="pointer-events-auto relative flex flex-col items-center animate-[fadeIn_0.25s_ease-out] select-none">
      {/* Close button */}
      <button
        type="button"
        onClick={onClose}
        aria-label="Dismiss result"
        className="absolute -top-1 right-2 z-20 rounded-full bg-black/70 border border-white/20 p-1 text-slate-300 hover:text-white hover:bg-black transition cursor-pointer"
      >
        <X className="w-3.5 h-3.5" />
      </button>

      {/* 3-Pocket Curved Fan SVG */}
      <div className="w-[270px] sm:w-[320px] drop-shadow-[0_14px_30px_rgba(0,0,0,0.85)]">
        <svg viewBox="0 0 360 144" className="w-full h-auto overflow-visible">
          <defs>
            <radialGradient id="fanBall3d" cx="35%" cy="28%" r="68%">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="50%" stopColor="#f1f5f9" />
              <stop offset="85%" stopColor="#cbd5e1" />
              <stop offset="100%" stopColor="#64748b" />
            </radialGradient>
            <filter id="fanBallShadow" x="-40%" y="-40%" width="180%" height="180%">
              <feDropShadow dx="0" dy="3" stdDeviation="2.5" floodColor="#000000" floodOpacity="0.65" />
            </filter>
            <filter id="centerWedgeShadow" x="-20%" y="-20%" width="140%" height="140%">
              <feDropShadow dx="0" dy="4" stdDeviation="4" floodColor="#000000" floodOpacity="0.55" />
            </filter>
          </defs>

          {/* Left Neighbor Wedge */}
          <path
            d={describeArcWedge(CX, CY, 74, 148, -56, -19.5)}
            fill={getWedgeColors(leftColor, false)}
            fillOpacity="0.96"
          />
          <text
            x={leftTextPos.x}
            y={leftTextPos.y}
            fill="rgba(255,255,255,0.65)"
            fontSize="24"
            fontWeight="600"
            fontFamily="Georgia, serif"
            textAnchor="middle"
            dominantBaseline="central"
            transform={`rotate(-37.5, ${leftTextPos.x}, ${leftTextPos.y})`}
          >
            {leftPocket}
          </text>

          {/* Right Neighbor Wedge */}
          <path
            d={describeArcWedge(CX, CY, 74, 148, 19.5, 56)}
            fill={getWedgeColors(rightColor, false)}
            fillOpacity="0.96"
          />
          <text
            x={rightTextPos.x}
            y={rightTextPos.y}
            fill="rgba(255,255,255,0.65)"
            fontSize="24"
            fontWeight="600"
            fontFamily="Georgia, serif"
            textAnchor="middle"
            dominantBaseline="central"
            transform={`rotate(37.5, ${rightTextPos.x}, ${rightTextPos.y})`}
          >
            {rightPocket}
          </text>

          {/* Center Winning Wedge */}
          <g filter="url(#centerWedgeShadow)">
            <path
              d={describeArcWedge(CX, CY, 70, 166, -19.5, 19.5)}
              fill={getWedgeColors(centerColor, true)}
            />
            <text
              x={centerTextPos.x}
              y={centerTextPos.y}
              fill="#ffffff"
              fontSize="36"
              fontWeight="700"
              fontFamily="Georgia, serif"
              textAnchor="middle"
              dominantBaseline="central"
            >
              {pocket}
            </text>
            <circle
              cx={ballPos.x}
              cy={ballPos.y}
              r="14.5"
              fill="url(#fanBall3d)"
              filter="url(#fanBallShadow)"
            />
          </g>
        </svg>
      </div>

      {/* Horizontal Dark Glass YOU WIN Banner (exact match to reference) */}
      {isWin ? (
        <div
          className="-mt-3 w-[300px] sm:w-[360px] border-y border-amber-400/55 bg-black/75 backdrop-blur-md py-3 px-6 text-center shadow-[0_14px_34px_rgba(0,0,0,0.85)]"
          style={{
            maskImage: 'linear-gradient(to right, transparent 0%, black 12%, black 88%, transparent 100%)',
            WebkitMaskImage:
              'linear-gradient(to right, transparent 0%, black 12%, black 88%, transparent 100%)',
          }}
        >
          <div className="text-base sm:text-lg font-medium tracking-[0.14em] text-white uppercase">
            YOU WIN
          </div>
          <div
            className="font-mono-num text-2xl sm:text-3xl font-extrabold tracking-tight my-0.5 bg-gradient-to-b from-[#fef08a] via-[#fbbf24] to-[#d97706] bg-clip-text text-transparent drop-shadow-[0_2px_8px_rgba(245,158,11,0.45)]"
          >
            {String(currency || 'INR').toUpperCase()} {formatMoney(result.totalPayout)}
          </div>
          <div className="text-xs font-semibold tracking-wide text-slate-200">
            American Roulette VIP
          </div>
        </div>
      ) : (
        <div className="-mt-2 rounded-full border border-white/20 bg-black/80 backdrop-blur-md px-4 py-1 text-xs font-mono-num text-slate-300 shadow-xl">
          Round #{result.roundNumber} • {pocket} ({centerColor})
        </div>
      )}
    </div>
  );
}
