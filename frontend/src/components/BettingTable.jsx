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
  const dim = size === 'sm' ? 'w-[22px] h-[22px] text-[8.5px]' : 'w-7 h-7 text-[10px]';

  return (
    <span
      className={`pointer-events-none z-30 inline-flex items-center justify-center rounded-full font-mono-num font-extrabold shadow-[0_3px_7px_rgba(0,0,0,0.85)] ${dim}`}
      style={{
        backgroundColor: spec.bg,
        border: `2.5px dashed ${spec.rim}`,
        boxShadow: `inset 0 0 0 2px ${spec.inner}, 0 3px 7px rgba(0,0,0,0.85)`,
        color: spec.text,
      }}
    >
      {label}
    </span>
  );
}

export default function BettingTable({ betsMap, onPlaceBet, winningPocket, disabled }) {
  const [hoveredNumbers, setHoveredNumbers] = useState(new Set());
  const [hoverLabel, setHoverLabel] = useState('');

  const setHover = (numbers, label) => {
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
    <div className="relative w-full max-w-[min(1220px,98vw)] sm:max-w-[min(1220px,86vw)] mx-auto select-none">
      {/* Hover Tooltip Pill */}
      {hoverLabel && (
        <div className="pointer-events-none absolute -top-5 left-1/2 -translate-x-1/2 z-40 whitespace-nowrap rounded-full border border-amber-400/50 bg-black/85 px-3 py-0.5 text-[11px] font-mono-num text-amber-200 shadow-lg">
          {hoverLabel}
        </div>
      )}

      {/* 3D Perspective Felt Grid Wrapper */}
      <div className={`felt-table-perspective px-0.5 sm:px-2 transition-opacity duration-200 ${disabled ? 'pointer-events-none opacity-80' : ''}`}>
        <div className="relative p-[2px] sm:p-[3px] shadow-[0_18px_36px_rgba(0,0,0,0.55)]">
          {/* Main Inner Matrix: [Pointed 00/0 Cap] + [3x12 Grid] + [2:1 Column Bets] */}
          <div className="grid grid-cols-[36px_1fr_34px] sm:grid-cols-[74px_1fr_64px] lg:grid-cols-[90px_1fr_76px]">
            {/* LEFT POINTED CAP: American 00 / 0 */}
            <div className="relative grid grid-rows-2">
              {/* Crisp metallic gold pointed outline matching reference layout */}
              <svg
                viewBox="0 0 100 150"
                preserveAspectRatio="none"
                className="pointer-events-none absolute inset-0 w-full h-full z-10 overflow-visible"
              >
                <polygon
                  points="30,0 100,0 100,150 30,150 2,75"
                  fill="rgba(10, 56, 22, 0.55)"
                  stroke="#cfa854"
                  strokeWidth="2.2"
                />
                <line
                  x1="2"
                  y1="75"
                  x2="100"
                  y2="75"
                  stroke="#cfa854"
                  strokeWidth="1.8"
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
                        ? 'bg-amber-400/25 shadow-[inset_0_0_18px_rgba(251,191,36,0.75)]'
                        : highlighted
                        ? 'bg-amber-400/15'
                        : 'hover:bg-white/10'
                    }`}
                    style={{
                      clipPath:
                        idx === 0
                          ? 'polygon(30% 0%, 100% 0%, 100% 100%, 2% 100%)'
                          : 'polygon(2% 0%, 100% 0%, 100% 100%, 30% 100%)',
                    }}
                  >
                    <span
                      className={`drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)] transition ${
                        stake > 0 ? 'opacity-25' : ''
                      }`}
                    >
                      {zeroPocket}
                    </span>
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
            <div className="relative grid grid-cols-12 grid-rows-3 border-t border-l border-[#cfa854]/85">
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
                        className={`relative w-full h-[clamp(34px,6.2dvh,56px)] border-r border-b border-[#cfa854]/85 flex items-center justify-center transition cursor-pointer ${
                          color === 'RED'
                            ? 'bg-gradient-to-b from-[#bd201d] to-[#9b1815] hover:from-[#d42723] hover:to-[#b01c19]'
                            : 'bg-gradient-to-b from-[#17191d] to-[#0e1013] hover:from-[#262a31] hover:to-[#181b20]'
                        } ${
                          winner
                            ? 'z-20 ring-2 ring-[#fbbf24] shadow-[0_0_20px_rgba(245,158,11,0.95),inset_0_0_14px_rgba(251,191,36,0.55)] winning-pulse'
                            : highlighted
                            ? 'z-10 ring-1 ring-amber-300 shadow-[inset_0_0_12px_rgba(251,191,36,0.55)]'
                            : ''
                        }`}
                      >
                        <span
                          className={`font-casino italic font-bold text-sm sm:text-xl lg:text-[25px] text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)] transition ${
                            straightStake > 0 ? 'opacity-20' : ''
                          }`}
                        >
                          {num}
                        </span>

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
            <div className="grid grid-rows-3 border-t border-[#cfa854]/85">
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
                    className="relative border-r border-b border-[#cfa854]/85 bg-[#0a3816]/55 hover:bg-white/10 font-casino italic font-bold text-xs sm:text-base lg:text-lg text-white flex items-center justify-center transition cursor-pointer"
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
          <div className="grid grid-cols-[36px_1fr_34px] sm:grid-cols-[74px_1fr_64px] lg:grid-cols-[90px_1fr_76px]">
            <div />
            <div className="grid grid-cols-3 border-l border-[#cfa854]/85">
              {[
                { kind: 'DOZEN_1', label: '1st - 12', desc: '1st Dozen 1-12 (2:1)' },
                { kind: 'DOZEN_2', label: '2nd - 12', desc: '2nd Dozen 13-24 (2:1)' },
                { kind: 'DOZEN_3', label: '3rd - 12', desc: '3rd Dozen 25-36 (2:1)' },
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
                    className="relative h-[clamp(28px,5.0dvh,44px)] border-r border-b border-[#cfa854]/85 bg-[#0a3816]/55 hover:bg-white/10 font-casino font-semibold text-xs sm:text-sm lg:text-[17px] tracking-wide text-white flex items-center justify-center transition cursor-pointer"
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
          <div className="grid grid-cols-[36px_1fr_34px] sm:grid-cols-[74px_1fr_64px] lg:grid-cols-[90px_1fr_76px]">
            <div />
            <div className="grid grid-cols-6 border-l border-[#cfa854]/85">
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
                    className="relative h-[clamp(28px,5.0dvh,44px)] border-r border-b border-[#cfa854]/85 bg-[#0a3816]/55 hover:bg-white/10 font-casino font-semibold text-[11px] sm:text-sm lg:text-[16px] tracking-wider text-white uppercase flex items-center justify-center transition cursor-pointer"
                  >
                    {b.style === 'diamond-red' ? (
                      <div
                        className={`w-full h-full flex items-center justify-center p-1.5 ${
                          stake > 0 ? 'opacity-30' : ''
                        }`}
                      >
                        <svg viewBox="0 0 100 44" className="w-full h-full max-w-[96px] drop-shadow">
                          <polygon
                            points="50,3 95,22 50,41 5,22"
                            fill="#b91c1c"
                            stroke="rgba(255,255,255,0.8)"
                            strokeWidth="2"
                          />
                        </svg>
                      </div>
                    ) : b.style === 'diamond-black' ? (
                      <div
                        className={`w-full h-full flex items-center justify-center p-1.5 ${
                          stake > 0 ? 'opacity-30' : ''
                        }`}
                      >
                        <svg viewBox="0 0 100 44" className="w-full h-full max-w-[96px] drop-shadow">
                          <polygon
                            points="50,3 95,22 50,41 5,22"
                            fill="#111317"
                            stroke="rgba(255,255,255,0.8)"
                            strokeWidth="2"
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
