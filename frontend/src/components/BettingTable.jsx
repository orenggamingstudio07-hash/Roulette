import React, { useState } from 'react';
import { CHIPS, buildOutsideNumbers, getPocketColor, makeBetKey } from '../utils/americanRoulette';

const ROWS = [
  [3, 6, 9, 12, 15, 18, 21, 24, 27, 30, 33, 36],
  [2, 5, 8, 11, 14, 17, 20, 23, 26, 29, 32, 35],
  [1, 4, 7, 10, 13, 16, 19, 22, 25, 28, 31, 34],
];

function getChipPalette(amount) {
  for (let i = CHIPS.length - 1; i >= 0; i--) {
    if (amount >= CHIPS[i].value) return CHIPS[i];
  }
  return CHIPS[0];
}

export function ChipToken({ amount, size = 'sm' }) {
  if (!amount || amount <= 0) return null;
  const label =
    amount >= 1000 ? `${(amount / 1000).toFixed(amount % 1000 === 0 ? 0 : 1)}K` : amount;
  const spec = getChipPalette(amount);
  const dim = size === 'sm' ? 'w-[22px] h-[22px] sm:w-[25px] sm:h-[25px] text-[8.5px] sm:text-[9.5px]' : 'w-7 h-7 text-[10px]';

  return (
    <span
      className={`pointer-events-none z-30 relative inline-flex items-center justify-center rounded-full font-mono-num font-extrabold ${dim}`}
      style={{
        background: `radial-gradient(circle at 32% 28%, rgba(255,255,255,0.28), transparent 48%), ${spec.bg}`,
        border: `2.5px dashed ${spec.rim}`,
        boxShadow: `inset 0 0 0 2px ${spec.inner}, inset 0 2px 3px rgba(255,255,255,0.28), 0 4px 8px rgba(0,0,0,0.88)`,
        color: spec.text,
      }}
    >
      <span className="drop-shadow-[0_1px_1px_rgba(0,0,0,0.9)]">{label}</span>
    </span>
  );
}

export default function BettingTable({ betsMap, onPlaceBet, winningPocket, disabled }) {
  const [hoveredNumbers, setHoveredNumbers] = useState(new Set());
  const [hoverLabel, setHoverLabel] = useState('');

  const setHover = (numbers, label) => {
    if (disabled) return;
    setHoveredNumbers(new Set(numbers.map(String)));
    setHoverLabel(label);
  };

  const clearHover = () => {
    setHoveredNumbers(new Set());
    setHoverLabel('');
  };

  const getStake = (betType, numbers) => {
    const key = makeBetKey(betType, numbers.map(String));
    return betsMap[key]?.stake || 0;
  };

  const place = (betType, numbers) => {
    if (disabled) return;
    onPlaceBet(betType, numbers.map(String));
  };

  const isHighlighted = (numStr) => hoveredNumbers.has(numStr);
  const isWinner = (numStr) => winningPocket === numStr;

  return (
    <div className="relative w-full max-w-[min(1200px,98vw)] sm:max-w-[min(1200px,86vw)] mx-auto select-none">
      {/* Hover Tooltip Pill */}
      {hoverLabel && !disabled && (
        <div className="pointer-events-none absolute -top-5 left-1/2 -translate-x-1/2 z-40 whitespace-nowrap rounded-full border border-[#e3be69]/60 bg-black/90 px-3.5 py-0.5 text-[11px] font-mono-num text-[#fde68a] shadow-xl">
          {hoverLabel}
        </div>
      )}

      {/* 3D Perspective Felt Grid Wrapper */}
      <div className={`felt-table-perspective px-0.5 sm:px-2 transition-opacity duration-200 ${disabled ? 'pointer-events-none opacity-80' : ''}`}>
        <div className="casino-mat-frame relative rounded-2xl border border-[#cfa854]/40 p-1.5 sm:p-2.5">
          {/* Inner hairline gold border */}
          <div className="pointer-events-none absolute inset-[4px] sm:inset-[6px] rounded-xl border border-[#e6c46e]/25" />

          {/* Main Inner Matrix: [Pointed 00/0 Cap] + [3x12 Grid] + [2:1 Column Bets] */}
          <div className="relative grid grid-cols-[36px_1fr_36px] sm:grid-cols-[74px_1fr_64px] lg:grid-cols-[88px_1fr_76px]">
            {/* LEFT POINTED CAP: American 00 / 0 */}
            <div className="relative grid grid-rows-2">
              <svg
                viewBox="0 0 100 150"
                preserveAspectRatio="none"
                className="pointer-events-none absolute inset-0 w-full h-full z-10 overflow-visible"
              >
                <defs>
                  <linearGradient id="zeroCapGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#166534" stopOpacity="0.95" />
                    <stop offset="55%" stopColor="#0f4c24" stopOpacity="0.96" />
                    <stop offset="100%" stopColor="#082e14" stopOpacity="0.98" />
                  </linearGradient>
                </defs>
                <polygon
                  points="28,0 100,0 100,150 28,150 2,75"
                  fill="url(#zeroCapGrad)"
                  stroke="#d9b45a"
                  strokeWidth="2.4"
                />
                <line
                  x1="2"
                  y1="75"
                  x2="100"
                  y2="75"
                  stroke="#d9b45a"
                  strokeWidth="2"
                />
              </svg>

              {['00', '0'].map((zeroPocket, idx) => {
                const stake = getStake('STRAIGHT', [zeroPocket]);
                const winner = isWinner(zeroPocket);
                const highlighted = isHighlighted(zeroPocket);
                return (
                  <button
                    key={zeroPocket}
                    type="button"
                    onClick={() => place('STRAIGHT', [zeroPocket])}
                    onMouseEnter={() => setHover([zeroPocket], `Straight Up ${zeroPocket} (35:1)`)}
                    onMouseLeave={clearHover}
                    className={`relative z-20 flex items-center justify-center pl-2 font-casino italic font-bold text-lg sm:text-2xl lg:text-[26px] text-white transition cursor-pointer ${
                      idx === 0 ? 'pt-1' : 'pb-1'
                    } ${
                      winner
                        ? 'bg-amber-400/30 shadow-[inset_0_0_20px_rgba(251,191,36,0.9)]'
                        : highlighted
                        ? 'bg-amber-300/20'
                        : 'hover:bg-white/10'
                    }`}
                    style={{
                      clipPath:
                        idx === 0
                          ? 'polygon(28% 0%, 100% 0%, 100% 100%, 2% 100%)'
                          : 'polygon(2% 0%, 100% 0%, 100% 100%, 28% 100%)',
                    }}
                  >
                    <span
                      className={`drop-shadow-[0_2px_3px_rgba(0,0,0,0.9)] transition ${
                        stake > 0 ? 'opacity-20' : ''
                      }`}
                    >
                      {zeroPocket}
                    </span>
                    {winner && stake === 0 && (
                      <span className="pointer-events-none absolute top-1 right-1.5 h-2.5 w-2.5 rounded-full bg-amber-300 shadow-[0_0_8px_rgba(251,191,36,1)] ring-2 ring-amber-100/80" />
                    )}
                    {stake > 0 && (
                      <div className="absolute inset-0 flex items-center justify-center pl-2">
                        <ChipToken amount={stake} />
                      </div>
                    )}
                  </button>
                );
              })}

              {/* Split 0 / 00 */}
              <button
                type="button"
                aria-label="Split 0 and 00"
                onClick={() => place('SPLIT', ['0', '00'])}
                onMouseEnter={() => setHover(['0', '00'], 'Split 0 / 00 (17:1)')}
                onMouseLeave={clearHover}
                className="absolute left-2 right-1 top-1/2 -translate-y-1/2 h-3 z-30 flex items-center justify-center cursor-pointer group"
              >
                <span className="w-full h-1 bg-transparent group-hover:bg-amber-400/80 transition" />
                <ChipToken amount={getStake('SPLIT', ['0', '00'])} />
              </button>

              {/* Basket 0-00-1-2-3 */}
              <button
                type="button"
                aria-label="Top Line 0-00-1-2-3"
                onClick={() => place('TOP_LINE', ['0', '00', '1', '2', '3'])}
                onMouseEnter={() => setHover(['0', '00', '1', '2', '3'], 'Basket 0-00-1-2-3 (6:1)')}
                onMouseLeave={clearHover}
                className="absolute -right-1.5 top-1/2 -translate-y-1/2 w-3.5 h-6 z-35 flex items-center justify-center cursor-pointer group"
              >
                <span className="w-2.5 h-5 rounded-full bg-transparent group-hover:bg-amber-400/90 transition" />
                <div className="absolute">
                  <ChipToken amount={getStake('TOP_LINE', ['0', '00', '1', '2', '3'])} />
                </div>
              </button>
            </div>

            {/* CENTER 3x12 NUMBER GRID */}
            <div className="relative grid grid-cols-12 grid-rows-3 border-t-[1.5px] border-l-[1.5px] border-[#d9b45a]">
              {ROWS.map((row, rIdx) =>
                row.map((num, cIdx) => {
                  const numStr = String(num);
                  const color = getPocketColor(numStr);
                  const highlighted = isHighlighted(numStr);
                  const winner = isWinner(numStr);
                  const straightStake = getStake('STRAIGHT', [numStr]);

                  const rightNum = cIdx < 11 ? num + 3 : null;
                  const bottomNum = rIdx < 2 ? num - 1 : null;
                  const cornerNums =
                    rIdx < 2 && cIdx < 11 ? [num - 1, num, num + 2, num + 3] : null;
                  const streetNums = rIdx === 2 ? [num, num + 1, num + 2] : null;
                  const sixLineNums =
                    rIdx === 2 && cIdx < 11
                      ? [num, num + 1, num + 2, num + 3, num + 4, num + 5]
                      : null;

                  return (
                    <div key={num} className="relative">
                      <button
                        type="button"
                        onClick={() => place('STRAIGHT', [numStr])}
                        onMouseEnter={() => setHover([numStr], `Straight Up ${numStr} (35:1)`)}
                        onMouseLeave={clearHover}
                        className={`relative w-full h-[clamp(34px,6.2dvh,56px)] border-r-[1.5px] border-b-[1.5px] border-[#d9b45a] flex items-center justify-center transition cursor-pointer shadow-[inset_0_1px_0_rgba(255,255,255,0.16),inset_0_-3px_6px_rgba(0,0,0,0.55)] ${
                          color === 'RED'
                            ? 'bg-gradient-to-b from-[#c82320] via-[#a71916] to-[#7d110e] hover:from-[#da2a26] hover:to-[#991713]'
                            : 'bg-gradient-to-b from-[#232730] via-[#15181f] to-[#0a0c10] hover:from-[#303542] hover:to-[#13161c]'
                        } ${
                          winner
                            ? 'z-20 ring-2 ring-[#fde047] winning-pulse'
                            : highlighted
                            ? 'z-10 ring-1 ring-amber-300 shadow-[inset_0_0_14px_rgba(251,191,36,0.55)]'
                            : ''
                        }`}
                      >
                        <span
                          className={`font-casino italic font-bold text-sm sm:text-xl lg:text-[24px] text-white drop-shadow-[0_2px_3px_rgba(0,0,0,0.9)] transition ${
                            straightStake > 0 ? 'opacity-20' : ''
                          }`}
                        >
                          {num}
                        </span>

                        {winner && straightStake === 0 && (
                          <span className="pointer-events-none absolute top-1 right-1 h-2.5 w-2.5 rounded-full bg-amber-300 shadow-[0_0_8px_rgba(251,191,36,1)] ring-2 ring-white/80" />
                        )}

                        {straightStake > 0 && (
                          <div className="absolute inset-0 flex items-center justify-center">
                            <ChipToken amount={straightStake} />
                          </div>
                        )}
                      </button>

                      {/* Horizontal Right Split */}
                      {rightNum && (
                        <button
                          type="button"
                          onClick={() => place('SPLIT', [num, rightNum])}
                          onMouseEnter={() => setHover([num, rightNum], `Split ${num}/${rightNum} (17:1)`)}
                          onMouseLeave={clearHover}
                          className="absolute top-1.5 bottom-1.5 -right-1.5 w-3 z-20 flex items-center justify-center cursor-pointer group"
                        >
                          <span className="w-1 h-4 rounded-full bg-transparent group-hover:bg-amber-400 transition" />
                          <div className="absolute">
                            <ChipToken amount={getStake('SPLIT', [num, rightNum])} />
                          </div>
                        </button>
                      )}

                      {/* Vertical Bottom Split */}
                      {bottomNum && (
                        <button
                          type="button"
                          onClick={() => place('SPLIT', [bottomNum, num])}
                          onMouseEnter={() =>
                            setHover([bottomNum, num], `Split ${bottomNum}/${num} (17:1)`)
                          }
                          onMouseLeave={clearHover}
                          className="absolute left-1.5 right-1.5 -bottom-1.5 h-3 z-20 flex items-center justify-center cursor-pointer group"
                        >
                          <span className="h-1 w-4 rounded-full bg-transparent group-hover:bg-amber-400 transition" />
                          <div className="absolute">
                            <ChipToken amount={getStake('SPLIT', [bottomNum, num])} />
                          </div>
                        </button>
                      )}

                      {/* 4-Number Corner */}
                      {cornerNums && (
                        <button
                          type="button"
                          onClick={() => place('CORNER', cornerNums)}
                          onMouseEnter={() => setHover(cornerNums, `Corner ${cornerNums.join('-')} (8:1)`)}
                          onMouseLeave={clearHover}
                          className="absolute -right-1.5 -bottom-1.5 w-3.5 h-3.5 z-25 flex items-center justify-center cursor-pointer group"
                        >
                          <span className="w-2.5 h-2.5 rounded-full bg-transparent group-hover:bg-amber-400 transition" />
                          <div className="absolute">
                            <ChipToken amount={getStake('CORNER', cornerNums)} />
                          </div>
                        </button>
                      )}

                      {/* Bottom Border Street (1-2-3, etc.) */}
                      {streetNums && (
                        <button
                          type="button"
                          onClick={() => place('STREET', streetNums)}
                          onMouseEnter={() => setHover(streetNums, `Street ${streetNums.join('-')} (11:1)`)}
                          onMouseLeave={clearHover}
                          className="absolute left-1.5 right-1.5 -bottom-1.5 h-3 z-25 flex items-center justify-center cursor-pointer group"
                        >
                          <span className="h-1 w-4 rounded-full bg-transparent group-hover:bg-amber-400 transition" />
                          <div className="absolute">
                            <ChipToken amount={getStake('STREET', streetNums)} />
                          </div>
                        </button>
                      )}

                      {/* Bottom Border Six Line */}
                      {sixLineNums && (
                        <button
                          type="button"
                          onClick={() => place('SIX_LINE', sixLineNums)}
                          onMouseEnter={() =>
                            setHover(sixLineNums, `Six Line ${sixLineNums[0]}-${sixLineNums[5]} (5:1)`)
                          }
                          onMouseLeave={clearHover}
                          className="absolute -right-1.5 -bottom-1.5 w-3.5 h-3.5 z-30 flex items-center justify-center cursor-pointer group"
                        >
                          <span className="w-2.5 h-2.5 rounded-full bg-transparent group-hover:bg-amber-400 transition" />
                          <div className="absolute">
                            <ChipToken amount={getStake('SIX_LINE', sixLineNums)} />
                          </div>
                        </button>
                      )}
                    </div>
                  );
                })
              )}
            </div>

            {/* RIGHT 2:1 COLUMN BETS */}
            <div className="grid grid-rows-3 border-t-[1.5px] border-[#d9b45a]">
              {[
                { kind: 'COL_3', desc: 'Top Column (2:1)' },
                { kind: 'COL_2', desc: 'Middle Column (2:1)' },
                { kind: 'COL_1', desc: 'Bottom Column (2:1)' },
              ].map((col) => {
                const nums = buildOutsideNumbers(col.kind);
                const stake = getStake('COLUMN', nums);
                return (
                  <button
                    key={col.kind}
                    type="button"
                    onClick={() => place('COLUMN', nums)}
                    onMouseEnter={() => setHover(nums, col.desc)}
                    onMouseLeave={clearHover}
                    className="relative border-r-[1.5px] border-b-[1.5px] border-[#d9b45a] bg-gradient-to-b from-[#135327]/90 to-[#0a3316]/95 hover:from-[#1b6e35]/90 hover:to-[#0f4820] shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] font-casino italic font-bold text-xs sm:text-base lg:text-lg text-[#fef3c7] flex items-center justify-center transition cursor-pointer"
                  >
                    <span className={stake > 0 ? 'opacity-25' : ''}>2:1</span>
                    {stake > 0 && (
                      <div className="absolute inset-0 flex items-center justify-center">
                        <ChipToken amount={stake} />
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* ROW 4: DOZENS (1st - 12, 2nd - 12, 3rd - 12) */}
          <div className="relative grid grid-cols-[36px_1fr_36px] sm:grid-cols-[74px_1fr_64px] lg:grid-cols-[88px_1fr_76px]">
            <div />
            <div className="grid grid-cols-3 border-l-[1.5px] border-[#d9b45a]">
              {[
                { kind: 'DOZEN_1', label: '1st 12', desc: '1st Dozen 1-12 (2:1)' },
                { kind: 'DOZEN_2', label: '2nd 12', desc: '2nd Dozen 13-24 (2:1)' },
                { kind: 'DOZEN_3', label: '3rd 12', desc: '3rd Dozen 25-36 (2:1)' },
              ].map((d) => {
                const nums = buildOutsideNumbers(d.kind);
                const stake = getStake('DOZEN', nums);
                return (
                  <button
                    key={d.kind}
                    type="button"
                    onClick={() => place('DOZEN', nums)}
                    onMouseEnter={() => setHover(nums, d.desc)}
                    onMouseLeave={clearHover}
                    className="relative h-[clamp(28px,5.0dvh,42px)] border-r-[1.5px] border-b-[1.5px] border-[#d9b45a] bg-gradient-to-b from-[#135327]/90 to-[#0a3316]/95 hover:from-[#1b6e35]/90 hover:to-[#0f4820] shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] font-casino font-semibold text-xs sm:text-sm lg:text-[17px] tracking-wide text-[#fffbeb] flex items-center justify-center transition cursor-pointer"
                  >
                    <span className={stake > 0 ? 'opacity-25' : ''}>{d.label}</span>
                    {stake > 0 && (
                      <div className="absolute inset-0 flex items-center justify-center">
                        <ChipToken amount={stake} />
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
            <div />
          </div>

          {/* ROW 5: OUTSIDE EVEN-MONEY BETS */}
          <div className="relative grid grid-cols-[36px_1fr_36px] sm:grid-cols-[74px_1fr_64px] lg:grid-cols-[88px_1fr_76px]">
            <div />
            <div className="grid grid-cols-6 border-l-[1.5px] border-[#d9b45a]">
              {[
                { type: 'LOW', kind: 'LOW', label: '1 - 18', desc: 'Low 1-18 (1:1)', style: '' },
                { type: 'EVEN', kind: 'EVEN', label: 'EVEN', desc: 'Even (1:1)', style: '' },
                { type: 'RED', kind: 'RED', label: 'RED', desc: 'Red (1:1)', style: 'diamond-red' },
                { type: 'BLACK', kind: 'BLACK', label: 'BLACK', desc: 'Black (1:1)', style: 'diamond-black' },
                { type: 'ODD', kind: 'ODD', label: 'ODD', desc: 'Odd (1:1)', style: '' },
                { type: 'HIGH', kind: 'HIGH', label: '19 - 36', desc: 'High 19-36 (1:1)', style: '' },
              ].map((b) => {
                const nums = buildOutsideNumbers(b.kind);
                const stake = getStake(b.type, nums);
                return (
                  <button
                    key={b.type}
                    type="button"
                    onClick={() => place(b.type, nums)}
                    onMouseEnter={() => setHover(nums, b.desc)}
                    onMouseLeave={clearHover}
                    className="relative h-[clamp(28px,5.0dvh,42px)] border-r-[1.5px] border-b-[1.5px] border-[#d9b45a] bg-gradient-to-b from-[#135327]/90 to-[#0a3316]/95 hover:from-[#1b6e35]/90 hover:to-[#0f4820] shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] font-casino font-semibold text-[11px] sm:text-sm lg:text-[15px] tracking-wider text-[#fffbeb] uppercase flex items-center justify-center transition cursor-pointer"
                  >
                    {b.style === 'diamond-red' ? (
                      <div
                        className={`w-full h-full flex items-center justify-center p-1.5 ${
                          stake > 0 ? 'opacity-30' : ''
                        }`}
                      >
                        <svg viewBox="0 0 100 44" className="w-full h-full max-w-[92px] drop-shadow-[0_2px_4px_rgba(0,0,0,0.85)]">
                          <polygon
                            points="50,3 95,22 50,41 5,22"
                            fill="#c82320"
                            stroke="#e5c16c"
                            strokeWidth="2.2"
                          />
                        </svg>
                      </div>
                    ) : b.style === 'diamond-black' ? (
                      <div
                        className={`w-full h-full flex items-center justify-center p-1.5 ${
                          stake > 0 ? 'opacity-30' : ''
                        }`}
                      >
                        <svg viewBox="0 0 100 44" className="w-full h-full max-w-[92px] drop-shadow-[0_2px_4px_rgba(0,0,0,0.85)]">
                          <polygon
                            points="50,3 95,22 50,41 5,22"
                            fill="#111419"
                            stroke="#e5c16c"
                            strokeWidth="2.2"
                          />
                        </svg>
                      </div>
                    ) : (
                      <span className={stake > 0 ? 'opacity-25' : ''}>{b.label}</span>
                    )}

                    {stake > 0 && (
                      <div className="absolute inset-0 flex items-center justify-center">
                        <ChipToken amount={stake} />
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
            <div />
          </div>
        </div>
      </div>
    </div>
  );
}
