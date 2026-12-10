import React, { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  History,
  Home,
  Plus,
  RefreshCw,
  RotateCcw,
  Star,
  Undo2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import BettingTable from './components/BettingTable';
import BetHistoryPage from './components/BetHistoryPage';
import {
  CHIPS,
  WHEEL_ORDER,
  formatMoney,
  getCurrencySymbol,
  getPocketColor,
  makeBetKey,
} from './utils/americanRoulette';
import { apiUrl } from './utils/api';
import { casinoAudio } from './utils/sound';
import { dealerVoice } from './utils/voice';

const RouletteWheel = lazy(() => import('./components/RouletteWheel'));
const RacetrackPanel = lazy(() => import('./components/RacetrackPanel'));
const WinningFanPopup = lazy(() => import('./components/WinningFanPopup'));

const DEMO_USERS = [
  { username: 'vip_player', label: 'Monte Carlo VIP' },
  { username: 'alex_mercer', label: 'Alex Mercer' },
  { username: 'elena_v', label: 'Elena Vance' },
];

const FAVORITE_PRESETS = [
  {
    name: 'Lucky 17 & Neighbors',
    bets: ['17', '32', '5', '20', '22'].map((n) => ({ betType: 'STRAIGHT', numbers: [n] })),
  },
  {
    name: '0 / 00 Basket',
    bets: [{ betType: 'TOP_LINE', numbers: ['0', '00', '1', '2', '3'] }],
  },
  {
    name: 'Voisins Sector',
    bets: WHEEL_ORDER.slice(0, 9).map((n) => ({ betType: 'STRAIGHT', numbers: [n] })),
  },
  {
    name: 'High Red + Dozen 3',
    bets: [
      { betType: 'RED', numbers: ['1', '3', '5', '7', '9', '12', '14', '16', '18', '19', '21', '23', '25', '27', '30', '32', '34', '36'] },
      { betType: 'DOZEN', numbers: ['25', '26', '27', '28', '29', '30', '31', '32', '33', '34', '35', '36'] },
    ],
  },
];

const STORAGE_KEY = 'roulette_session_v2';

function readLaunchSession() {
  if (typeof window === 'undefined') {
    return { currency: null, lang: 'en' };
  }
  const params = new URLSearchParams(window.location.search);
  return {
    token: params.get('token')?.trim() || null,
    partnerCode: params.get('partner_code')?.trim() || null,
    gid: params.get('gid')?.trim() || null,
    gameCode: params.get('game_code')?.trim() || null,
    username: params.get('username')?.trim() || null,
    userId: params.get('user_id')?.trim() || null,
    currency: params.get('currency')?.trim()?.toUpperCase() || null,
    lang: (params.get('lang')?.trim() || 'en').toLowerCase(),
    extsess: params.get('extsess')?.trim() || null,
    sessionId: params.get('session_id')?.trim() || null,
    closeUrl: params.get('close_url')?.trim() || null,
  };
}

function resolveClientSessionId(launchSession) {
  if (launchSession?.sessionId) return launchSession.sessionId;
  if (launchSession?.extsess) return launchSession.extsess;
  if (launchSession?.token) return launchSession.token;
  if (typeof window === 'undefined') return 'sess-server';
  const key = 'roulette_client_session_id';
  try {
    let existing = window.sessionStorage.getItem(key);
    if (!existing) {
      existing =
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? `sess-${crypto.randomUUID()}`
          : `sess-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
      window.sessionStorage.setItem(key, existing);
    }
    return existing;
  } catch {
    return `sess-${Date.now()}`;
  }
}

function isSafeCloseUrl(url) {
  if (!url) return false;
  if (url.startsWith('/')) return true;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function exitGame(closeUrl) {
  if (!closeUrl) return window.close();
  try {
    (window.top || window).location.href = closeUrl;
  } catch {
    window.location.href = closeUrl;
  }
}

function isSessionExpiredResponse(httpStatus, data) {
  if (httpStatus === 401 || data?.sessionExpired) return true;
  const code = String(data?.code || data?.message || '').toUpperCase();
  return code.includes('ERR-0011') || code.includes('ERR-0012') || code.includes('ERR-0013');
}

function readSavedSession() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function getRingClass(color) {
  if (color === 'GREEN') return 'border-[#22c55e] text-white';
  if (color === 'RED') return 'border-[#ef4444] text-white';
  return 'border-white/85 text-white';
}

export default function App() {
  const launchSession = useMemo(() => readLaunchSession(), []);
  const sessionId = useMemo(() => resolveClientSessionId(launchSession), [launchSession]);
  const isOperatorSession = Boolean(launchSession.token && launchSession.partnerCode);
  const safeCloseUrl = isSafeCloseUrl(launchSession.closeUrl) ? launchSession.closeUrl : null;

  const savedInitial = useMemo(() => readSavedSession(), []);
  const [username, setUsername] = useState(
    launchSession.username ||
      launchSession.userId ||
      (isOperatorSession ? 'player' : savedInitial?.username || 'vip_player')
  );
  const [player, setPlayer] = useState(null);
  const [walletReady, setWalletReady] = useState(false);
  const [syncingWallet, setSyncingWallet] = useState(false);
  const [opsSessionRequired, setOpsSessionRequired] = useState(false);
  const [sessionExpired, setSessionExpired] = useState(false);
  const [gameState, setGameState] = useState(null);
  const currency = launchSession.currency || gameState?.defaultCurrency || 'INR';
  const currencySymbol = getCurrencySymbol(currency);
  const [selectedChip, setSelectedChip] = useState(100);
  const [chipOffset, setChipOffset] = useState(0);
  const [betsMap, setBetsMap] = useState(isOperatorSession ? {} : savedInitial?.betsMap || {});
  const [betStack, setBetStack] = useState(isOperatorSession ? [] : savedInitial?.betStack || []);
  const [lastSpinBets, setLastSpinBets] = useState(
    isOperatorSession ? null : savedInitial?.lastSpinBets || null
  );

  const [lockedBetsMap, setLockedBetsMap] = useState({});
  const [bettingSubmitting, setBettingSubmitting] = useState(false);
  const [displayRemainingMs, setDisplayRemainingMs] = useState(15000);
  const [spinning, setSpinning] = useState(false);
  const [spinId, setSpinId] = useState(0);
  const [pendingResult, setPendingResult] = useState(null);
  const [lastResult, setLastResult] = useState(null);
  const [revealedPocket, setRevealedPocket] = useState(null);
  const [showResultPopup, setShowResultPopup] = useState(false);

  const [activeView, setActiveView] = useState('wide');
  const [muted, setMuted] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [activeDrawer, setActiveDrawer] = useState(null); // 'info' | 'racetrack' | 'stats' | 'favorites' | null
  const [showBetHistory, setShowBetHistory] = useState(
    () => typeof window !== 'undefined' && window.location.hash === '#/bet-history'
  );

  const betsMapRef = useRef(betsMap);
  betsMapRef.current = betsMap;
  const lockedBetsMapRef = useRef(lockedBetsMap);
  lockedBetsMapRef.current = lockedBetsMap;
  const usernameRef = useRef(username);
  usernameRef.current = username;
  const pendingResultRef = useRef(pendingResult);
  pendingResultRef.current = pendingResult;
  const revealedPocketRef = useRef(revealedPocket);
  revealedPocketRef.current = revealedPocket;
  const gameStateRef = useRef(gameState);
  gameStateRef.current = gameState;
  const spinningRef = useRef(spinning);
  spinningRef.current = spinning;
  const spinInFlightRef = useRef(false);
  const betInFlightRef = useRef(false);
  const pendingSpinIdRef = useRef(null);
  const lastWalletSyncAtRef = useRef(0);
  const lastAnimatedRoundRef = useRef(null);
  const lastCompletedRoundRef = useRef(null);
  const activeRoundNumRef = useRef(null);
  const autoSubmittedRoundRef = useRef(null);

  const roundPhase = gameState?.roundPhase || 'BETTING';
  const countdownSec = Math.max(0, Math.ceil(Number(displayRemainingMs ?? 0) / 1000));
  const bettingOpen = roundPhase === 'BETTING' && !spinning && walletReady && !sessionExpired;
  const visibleChips = useMemo(() => CHIPS.slice(chipOffset, chipOffset + 5), [chipOffset]);

  // Persist active bets, user & last spin bets across refreshes (standalone mode only)
  useEffect(() => {
    if (isOperatorSession || gameState?.opsEnabled) return;
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          username,
          betsMap,
          betStack,
          lastSpinBets,
        })
      );
    } catch {
      // ignore storage quota errors
    }
  }, [isOperatorSession, gameState?.opsEnabled, username, betsMap, betStack, lastSpinBets]);

  const loadData = useCallback(
    async (activeUser, skipWalletBoot = false, preserveError = false) => {
      try {
        if (!skipWalletBoot) {
          lastWalletSyncAtRef.current = Date.now();
        }
        const stateParams = new URLSearchParams();
        if (activeUser) stateParams.set('username', activeUser);
        if (launchSession.partnerCode) stateParams.set('partnerCode', launchSession.partnerCode);
        const statePromise = fetch(apiUrl(`/api/game/state?${stateParams.toString()}`));
        let playerPromise = null;

        if (isOperatorSession && !skipWalletBoot) {
          playerPromise = fetch(apiUrl('/api/game/session/boot'), {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              token: launchSession.token,
              partnerCode: launchSession.partnerCode,
              gid: launchSession.gid || gameStateRef.current?.defaultGid || null,
              gameCode: launchSession.gameCode || gameStateRef.current?.gameCode || null,
              username: activeUser,
              userId: launchSession.userId,
              currency: launchSession.currency || gameStateRef.current?.defaultCurrency || 'INR',
              lang: launchSession.lang,
              extsess: launchSession.extsess,
            }),
          });
        }

        const [stateRes, playerRes] = await Promise.all([
          statePromise,
          playerPromise || Promise.resolve(null),
        ]);

        let state = null;
        if (stateRes.ok) {
          state = await stateRes.json();
          setGameState(state);
          setDisplayRemainingMs(Number(state.phaseRemainingMs ?? 15000));

          if (state.recentSpins?.length > 0 && !revealedPocketRef.current) {
            setRevealedPocket(state.recentSpins[0].winningPocket);
          }

          if (state.roundPhase === 'BETTING') {
            if (activeRoundNumRef.current !== state.currentRoundNumber) {
              activeRoundNumRef.current = state.currentRoundNumber;
              autoSubmittedRoundRef.current = null;
              setShowResultPopup(false);
              setActiveView('wide');
            }
            if (Array.isArray(state.myCurrentRoundBets) && state.myCurrentRoundBets.length > 0) {
              const serverLocked = {};
              for (const b of state.myCurrentRoundBets) {
                const key = makeBetKey(b.betType, b.numbers);
                serverLocked[key] = {
                  betType: b.betType,
                  numbers: b.numbers,
                  stake: Number(serverLocked[key]?.stake || 0) + Number(b.stake || 0),
                };
              }
              setLockedBetsMap(serverLocked);
            } else {
              setLockedBetsMap({});
            }
          }

          if (
            state.roundPhase === 'SPINNING' &&
            state.activeSpin &&
            lastAnimatedRoundRef.current !== state.activeSpin.roundNumber
          ) {
            lastAnimatedRoundRef.current = state.activeSpin.roundNumber;
            const myRes = state.mySpinResult;
            const syncedSpin = myRes
              ? {
                  ...state.activeSpin,
                  totalStake: myRes.totalStake,
                  totalPayout: myRes.totalPayout,
                  netProfit: myRes.netProfit,
                  updatedBalance: myRes.updatedBalance,
                  betResults: myRes.betResults,
                }
              : {
                  ...state.activeSpin,
                  totalStake: 0,
                  totalPayout: 0,
                  netProfit: 0,
                  betResults: [],
                };

            const hadLocked = Object.keys(lockedBetsMapRef.current).length > 0;
            const hadDraft = Object.keys(betsMapRef.current).length > 0;
            if (hadLocked || hadDraft) {
              setLastSpinBets(hadLocked ? lockedBetsMapRef.current : betsMapRef.current);
            }
            setBetsMap({});
            setBetStack([]);
            pendingSpinIdRef.current = null;
            spinInFlightRef.current = true;
            setActiveDrawer(null);
            setShowResultPopup(false);
            setActiveView('wide');
            setSpinning(true);
            setPendingResult(syncedSpin);
            setSpinId((id) => id + 1);
            dealerVoice.announceBetsClosed();
          } else if (
            state.roundPhase === 'RESULT' &&
            state.activeSpin &&
            !spinningRef.current &&
            lastCompletedRoundRef.current !== state.activeSpin.roundNumber
          ) {
            lastCompletedRoundRef.current = state.activeSpin.roundNumber;
            setRevealedPocket(state.activeSpin.winningPocket);
          }
        }

        if (isOperatorSession) {
          if (playerRes) {
            const pData = await playerRes.json().catch(() => ({}));
            if (playerRes.ok) {
              setPlayer(pData);
              setWalletReady(true);
              setOpsSessionRequired(false);
              setSessionExpired(false);
              if (!preserveError) setErrorMsg('');
            } else {
              setWalletReady(false);
              if (isSessionExpiredResponse(playerRes.status, pData)) {
                setSessionExpired(true);
              }
              if (!preserveError) {
                setErrorMsg(pData.message || 'Unable to verify operator wallet balance.');
              }
            }
          }
        } else if (state?.opsEnabled) {
          setPlayer(null);
          setWalletReady(false);
          setOpsSessionRequired(true);
          if (!preserveError) {
            setErrorMsg('Operator session required. Please launch this game from the lobby.');
          }
        } else if (stateRes.ok && !skipWalletBoot) {
          const standaloneRes = await fetch(
            apiUrl(`/api/game/player/${encodeURIComponent(activeUser)}`)
          );
          const pData = await standaloneRes.json().catch(() => ({}));
          if (standaloneRes.ok) {
            setPlayer(pData);
            setWalletReady(true);
            setOpsSessionRequired(false);
            if (!preserveError) setErrorMsg('');
          } else {
            setWalletReady(false);
            if (!preserveError) {
              setErrorMsg(pData.message || 'Unable to load player wallet.');
            }
          }
        }
      } catch {
        if (isOperatorSession && !skipWalletBoot) {
          setWalletReady(false);
        }
        if (!preserveError) {
          setErrorMsg('Unable to reach game backend server.');
        }
      }
    },
    [isOperatorSession, launchSession]
  );

  const syncWalletBalance = useCallback(
    async (preserveError = false) => {
      if (spinningRef.current || spinInFlightRef.current) return;
      setSyncingWallet(true);
      try {
        await loadData(usernameRef.current, false, preserveError);
      } finally {
        setSyncingWallet(false);
      }
    },
    [loadData]
  );

  useEffect(() => {
    loadData(username, false);
  }, [username, loadData]);

  // Keep wallet synced when returning to the tab or window after external deposits/refunds
  useEffect(() => {
    const maybeSyncOnFocus = () => {
      if (document.visibilityState === 'hidden') return;
      if (spinningRef.current || spinInFlightRef.current || sessionExpired || opsSessionRequired) return;
      if (Date.now() - lastWalletSyncAtRef.current < 5000) return;
      loadData(usernameRef.current, false, true);
    };
    window.addEventListener('focus', maybeSyncOnFocus);
    document.addEventListener('visibilitychange', maybeSyncOnFocus);
    return () => {
      window.removeEventListener('focus', maybeSyncOnFocus);
      document.removeEventListener('visibilitychange', maybeSyncOnFocus);
    };
  }, [loadData, opsSessionRequired, sessionExpired]);

  // Dismiss result banner & smoothly return wheel camera to default wide view after reveal
  useEffect(() => {
    if (!showResultPopup) return;
    const timer = setTimeout(() => {
      setShowResultPopup(false);
      setActiveView('wide');
      dealerVoice.announcePlaceBets();
    }, 3600);
    return () => clearTimeout(timer);
  }, [showResultPopup]);

  const totalStake = useMemo(
    () => Object.values(betsMap).reduce((sum, b) => sum + b.stake, 0),
    [betsMap]
  );

  const lockedStake = useMemo(
    () => Object.values(lockedBetsMap).reduce((sum, b) => sum + b.stake, 0),
    [lockedBetsMap]
  );

  const combinedPlayerStake = totalStake + lockedStake;

  const displayBetsMap = useMemo(() => {
    const merged = {};
    for (const [k, v] of Object.entries(lockedBetsMap)) {
      merged[k] = { ...v };
    }
    for (const [k, v] of Object.entries(betsMap)) {
      if (merged[k]) {
        merged[k] = { ...v, stake: Number(merged[k].stake || 0) + Number(v.stake || 0) };
      } else {
        merged[k] = { ...v };
      }
    }
    return merged;
  }, [lockedBetsMap, betsMap]);

  // Smooth local countdown ticker between 800ms server state polls
  useEffect(() => {
    const id = setInterval(() => {
      setDisplayRemainingMs((prev) => Math.max(0, prev - 200));
    }, 200);
    return () => clearInterval(id);
  }, []);

  // Poll shared multiplayer table state continuously
  useEffect(() => {
    const id = setInterval(() => {
      if (document.visibilityState === 'hidden') return;
      loadData(usernameRef.current, true, true);
    }, 800);
    return () => clearInterval(id);
  }, [loadData]);

  const handlePlaceBet = (betType, numbers) => {
    if (!bettingOpen) return;
    if (gameState?.tableConfig && !gameState.tableConfig.tableOpen) {
      setErrorMsg('Table is currently closed for maintenance.');
      return;
    }
    setErrorMsg('');
    setShowResultPopup(false);
    setActiveView('wide');
    const key = makeBetKey(betType, numbers);
    casinoAudio.playChipClick();

    pendingSpinIdRef.current = null;
    setBetsMap((prev) => {
      const existing = prev[key];
      const nextStake = (existing ? existing.stake : 0) + selectedChip;
      return {
        ...prev,
        [key]: { betType, numbers, stake: nextStake },
      };
    });
    setBetStack((prev) => [...prev, { key, amount: selectedChip }]);
  };

  const handlePlaceQuickBets = (items) => {
    if (!bettingOpen) return;
    items.forEach(({ betType, numbers }) => handlePlaceBet(betType, numbers));
  };

  const handleUndo = () => {
    if (!bettingOpen || betStack.length === 0) return;
    const last = betStack[betStack.length - 1];
    casinoAudio.playChipClick();
    pendingSpinIdRef.current = null;
    setBetStack((prev) => prev.slice(0, -1));
    if (last.snapshot) {
      setBetsMap(last.snapshot);
      return;
    }
    setBetsMap((prev) => {
      const current = prev[last.key];
      if (!current) return prev;
      const remaining = current.stake - last.amount;
      if (remaining <= 0) {
        const copy = { ...prev };
        delete copy[last.key];
        return copy;
      }
      return { ...prev, [last.key]: { ...current, stake: remaining } };
    });
  };

  const handleClear = () => {
    if (!bettingOpen) return;
    casinoAudio.playChipClick();
    pendingSpinIdRef.current = null;
    setBetsMap({});
    setBetStack([]);
    setErrorMsg('');
  };

  const handleDouble = () => {
    if (!bettingOpen || totalStake === 0) return;
    casinoAudio.playChipClick();
    pendingSpinIdRef.current = null;
    setBetStack((prev) => [...prev, { snapshot: betsMapRef.current }]);
    setBetsMap((prev) => {
      const next = {};
      for (const [k, v] of Object.entries(prev)) {
        next[k] = { ...v, stake: v.stake * 2 };
      }
      return next;
    });
  };

  const handleRebet = () => {
    if (!bettingOpen || !lastSpinBets) return;
    casinoAudio.playChipClick();
    pendingSpinIdRef.current = null;
    setBetStack((prev) => [...prev, { snapshot: betsMapRef.current }]);
    setBetsMap(lastSpinBets);
    setErrorMsg('');
  };

  const handleLockRoundBet = useCallback(async () => {
    if (
      roundPhase !== 'BETTING' ||
      spinningRef.current ||
      betInFlightRef.current ||
      sessionExpired ||
      opsSessionRequired
    ) {
      return;
    }
    if ((isOperatorSession || gameStateRef.current?.opsEnabled) && !walletReady) {
      setErrorMsg('Wallet session is not ready.');
      return;
    }
    if (gameStateRef.current?.tableConfig && !gameStateRef.current.tableConfig.tableOpen) {
      setErrorMsg('Table is currently closed for maintenance.');
      return;
    }

    const currentBets = Object.values(betsMapRef.current);
    if (currentBets.length === 0) {
      if (Object.keys(lockedBetsMapRef.current).length > 0) {
        setErrorMsg('');
      } else {
        setErrorMsg('Place at least one bet on the table before locking.');
      }
      return;
    }

    if (!pendingSpinIdRef.current) {
      pendingSpinIdRef.current =
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID()
          : `bet-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    }
    const activeClientSpinId = pendingSpinIdRef.current;

    betInFlightRef.current = true;
    setBettingSubmitting(true);
    setActiveDrawer(null);
    setErrorMsg('');

    try {
      const res = await fetch(apiUrl('/api/game/bet'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-idempotency-key': activeClientSpinId,
        },
        body: JSON.stringify({
          username: usernameRef.current,
          clientSeed: 'monte-carlo-vip-seed',
          bets: currentBets.map((b) => ({
            betType: b.betType,
            numbers: b.numbers,
            stake: b.stake,
          })),
          token: launchSession.token,
          partnerCode: launchSession.partnerCode,
          gid: launchSession.gid || gameStateRef.current?.defaultGid || null,
          gameCode: launchSession.gameCode || gameStateRef.current?.gameCode || null,
          extsess: launchSession.extsess,
          userId: launchSession.userId,
          clientSpinId: activeClientSpinId,
          sessionId,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (isSessionExpiredResponse(res.status, data)) {
          setSessionExpired(true);
          setWalletReady(false);
          pendingSpinIdRef.current = null;
        } else if (res.status !== 502 && !data.retryable) {
          pendingSpinIdRef.current = null;
        }
        setErrorMsg(data.message || 'Unable to lock bet for this round.');
        loadData(usernameRef.current, true, true);
        return;
      }

      pendingSpinIdRef.current = null;
      const submittedDraft = { ...betsMapRef.current };
      setLastSpinBets(submittedDraft);
      setLockedBetsMap((prev) => {
        const merged = { ...prev };
        for (const [k, v] of Object.entries(submittedDraft)) {
          merged[k] = merged[k]
            ? { ...v, stake: Number(merged[k].stake || 0) + Number(v.stake || 0) }
            : { ...v };
        }
        return merged;
      });
      setBetsMap({});
      setBetStack([]);
      if (data.updatedBalance !== undefined && data.updatedBalance !== null) {
        setPlayer((prev) =>
          prev
            ? { ...prev, balance: data.updatedBalance }
            : { username: usernameRef.current, displayName: usernameRef.current, balance: data.updatedBalance }
        );
      }
      casinoAudio.playChipClick();
      loadData(usernameRef.current, true, true);
    } catch {
      setErrorMsg('Connection interrupted while locking bet. Retry safely.');
    } finally {
      betInFlightRef.current = false;
      setBettingSubmitting(false);
    }
  }, [isOperatorSession, launchSession, loadData, opsSessionRequired, roundPhase, sessionExpired, sessionId, walletReady]);

  // Auto-submit draft chips just before 15s round closes so players never miss a round
  useEffect(() => {
    if (roundPhase !== 'BETTING' || !bettingOpen) return;
    if (displayRemainingMs > 1100 || displayRemainingMs <= 0) return;
    const roundNum = gameState?.currentRoundNumber;
    if (!roundNum || autoSubmittedRoundRef.current === roundNum) return;
    if (Object.keys(betsMapRef.current).length === 0) return;

    autoSubmittedRoundRef.current = roundNum;
    handleLockRoundBet();
  }, [bettingOpen, displayRemainingMs, gameState?.currentRoundNumber, handleLockRoundBet, roundPhase]);

  const handleSpinComplete = useCallback(() => {
    spinInFlightRef.current = false;
    setSpinning(false);
    const res = pendingResultRef.current;
    if (res) {
      lastCompletedRoundRef.current = res.roundNumber;
      setLastResult(res);
      setRevealedPocket(res.winningPocket);
      setShowResultPopup(true);
      setLockedBetsMap({});
      // Authoritative balance update from shared round settlement
      if (res.updatedBalance !== undefined && res.updatedBalance !== null) {
        setPlayer((prev) =>
          prev
            ? { ...prev, balance: res.updatedBalance }
            : { username: usernameRef.current, displayName: usernameRef.current, balance: res.updatedBalance }
        );
      }
      dealerVoice.announceWinningNumber(
        res.winningPocket,
        res.pocketColor,
        res.totalPayout,
        currency
      );
      if (Number(res.totalPayout) > 0) {
        setTimeout(() => casinoAudio.playWinFanfare(), 320);
      }
      setPendingResult(null);
      loadData(usernameRef.current, isOperatorSession, true);
    }
  }, [currency, isOperatorSession, loadData]);

  // Safety guard: finalize spin & balance even if requestAnimationFrame is throttled in a background tab
  useEffect(() => {
    if (!spinning || !pendingResult) return;
    const timer = setTimeout(() => {
      if (pendingResultRef.current) {
        handleSpinComplete();
      }
    }, 10500);
    return () => clearTimeout(timer);
  }, [spinning, pendingResult, handleSpinComplete]);

  useEffect(() => {
    const onHashChange = () => {
      const next = window.location.hash === '#/bet-history';
      if (next && pendingResultRef.current) {
        handleSpinComplete();
      }
      setShowBetHistory(next);
      if (!next) {
        loadData(usernameRef.current, false, true);
      }
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, [handleSpinComplete, loadData]);

  const openBetHistory = useCallback(() => {
    if (pendingResultRef.current) {
      handleSpinComplete();
    }
    setActiveDrawer(null);
    if (typeof window !== 'undefined' && window.location.hash !== '#/bet-history') {
      window.location.hash = '#/bet-history';
    }
    setShowBetHistory(true);
  }, [handleSpinComplete]);

  const closeBetHistory = useCallback(() => {
    if (typeof window !== 'undefined' && window.location.hash === '#/bet-history') {
      window.location.hash = '';
    }
    setShowBetHistory(false);
    loadData(usernameRef.current, false, true);
  }, [loadData]);

  const handleTopUp = async () => {
    try {
      const res = await fetch(apiUrl(`/api/game/player/${encodeURIComponent(username)}/topup`), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ amount: 1000 }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Top-up failed');
      setPlayer(data);
      setErrorMsg('');
    } catch (err) {
      setErrorMsg(err.message);
    }
  };

  const toggleMute = () => {
    const next = !muted;
    casinoAudio.muted = next;
    dealerVoice.setMuted(next);
    setMuted(next);
  };

  const toggleDrawer = (name) => {
    casinoAudio.playChipClick();
    setActiveDrawer((prev) => (prev === name ? null : name));
  };

  const tableConfig = gameState?.tableConfig;
  const minDisplay = Number(tableConfig?.minBet ?? 1);
  const maxDisplay = Number(tableConfig?.maxBet ?? 5000);
  const latestSpin = gameState?.recentSpins?.[0];
  const latestNum = revealedPocket || latestSpin?.winningPocket || '1';
  const latestColor = getPocketColor(latestNum);
  const pocketCounts = gameState?.pocketCounts || {};
  const hotNumbers = (gameState?.hotNumbers || ['1', '0', '21', '22']).slice(0, 4);
  const coldNumbers = (gameState?.coldNumbers || ['36', '9', '2', '3']).slice(0, 4);

  if (showBetHistory) {
    return (
      <BetHistoryPage
        username={username}
        partnerCode={launchSession.partnerCode}
        sessionId={sessionId}
        currencySymbol={currencySymbol}
        onBack={closeBetHistory}
      />
    );
  }

  return (
    <div className="relative w-screen h-[100dvh] overflow-hidden bg-[#0b0a09] text-white flex flex-col select-none">
      {/* UPPER STAGE: Art Deco Wallpaper + Mahogany Table Surround + Large 3D Wheel */}
      <section className="relative h-[clamp(165px,42dvh,450px)] w-full shrink-0 overflow-hidden">
        <Suspense
          fallback={
            <div className="w-full h-full bg-[#070605] flex items-center justify-center">
              <div className="w-44 h-44 sm:w-56 sm:h-56 rounded-full border-4 border-[#d4b064]/25 bg-radial from-[#2b1309] via-[#120b08] to-[#070605] flex items-center justify-center shadow-2xl">
                <div className="w-8 h-8 rounded-full border-2 border-[#d4b064]/60 border-t-transparent animate-spin" />
              </div>
            </div>
          }
        >
          <RouletteWheel
            spinning={spinning && Boolean(pendingResult?.winningPocket)}
            targetPocket={pendingResult?.winningPocket}
            restingPocket={lastResult?.winningPocket || latestSpin?.winningPocket}
            spinId={spinId}
            spinDurationMs={8500}
            activeView={activeView}
            onActiveViewChange={setActiveView}
            onSpinComplete={handleSpinComplete}
          />
        </Suspense>

        {/* TOP-LEFT CASINO LOGO matching reference image */}
        <div className="pointer-events-none absolute top-2.5 left-3 sm:left-6 z-30 flex flex-col items-start select-none">
          <div className="flex items-center gap-1.5 ml-1 sm:ml-2 mb-0.5">
            <span className="h-[1.5px] w-4 sm:w-6 bg-gradient-to-r from-transparent via-[#e9c46a] to-[#fff2b2]" />
            <span className="text-[10px] sm:text-xs text-[#f8d778] leading-none -ml-2">▸</span>
            <span className="font-casino font-bold italic text-sm sm:text-xl tracking-wide text-[#fffaf0] drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)] leading-none">
              American
            </span>
            <span className="h-[1.5px] w-6 sm:w-10 bg-gradient-to-r from-[#fff2b2] via-[#e9c46a] to-transparent ml-0.5" />
          </div>
          <div className="flex items-center font-display font-extrabold text-xl sm:text-[32px] tracking-[0.04em] leading-none drop-shadow-[0_4px_10px_rgba(0,0,0,0.95)]">
            <span className="bg-gradient-to-b from-[#fff7d6] via-[#e6bd62] to-[#9b6a1c] bg-clip-text text-transparent">
              R
            </span>
            {/* Miniature Roulette Wheel replacing 'O' */}
            <svg
              viewBox="0 0 40 40"
              className="w-5 h-5 sm:w-8 sm:h-8 mx-[1px] drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)]"
              aria-hidden="true"
            >
              <circle cx="20" cy="20" r="18.5" fill="#18120c" stroke="#e5bd60" strokeWidth="2.4" />
              <circle cx="20" cy="20" r="14.5" fill="none" stroke="#9b6a1c" strokeWidth="1" />
              <g>
                <path d="M20,20 L20,5.5 A14.5,14.5 0 0,1 30.2,9.8 Z" fill="#b91c1c" />
                <path d="M20,20 L30.2,9.8 A14.5,14.5 0 0,1 34.5,20 Z" fill="#111317" />
                <path d="M20,20 L34.5,20 A14.5,14.5 0 0,1 30.2,30.2 Z" fill="#b91c1c" />
                <path d="M20,20 L30.2,30.2 A14.5,14.5 0 0,1 20,34.5 Z" fill="#15803d" />
                <path d="M20,20 L20,34.5 A14.5,14.5 0 0,1 9.8,30.2 Z" fill="#111317" />
                <path d="M20,20 L9.8,30.2 A14.5,14.5 0 0,1 5.5,20 Z" fill="#b91c1c" />
                <path d="M20,20 L5.5,20 A14.5,14.5 0 0,1 9.8,9.8 Z" fill="#111317" />
                <path d="M20,20 L9.8,9.8 A14.5,14.5 0 0,1 20,5.5 Z" fill="#15803d" />
              </g>
              <circle cx="20" cy="20" r="7.5" fill="#2b170a" stroke="#e5bd60" strokeWidth="1.2" />
              <line x1="20" y1="13" x2="20" y2="27" stroke="#f7dc88" strokeWidth="1.6" />
              <line x1="13" y1="20" x2="27" y2="20" stroke="#f7dc88" strokeWidth="1.6" />
              <circle cx="20" cy="20" r="2.6" fill="#fde68a" />
            </svg>
            <span className="bg-gradient-to-b from-[#fff7d6] via-[#e6bd62] to-[#9b6a1c] bg-clip-text text-transparent">
              ULETTE
            </span>
          </div>
        </div>

        {/* PROMINENT STAGE ROUND COUNTDOWN TIMER (Top-Left below logo) */}
        {(() => {
          const phaseDuration =
            roundPhase === 'BETTING' ? 15000 : roundPhase === 'SPINNING' ? 9000 : 3500;
          const pct = Math.max(0, Math.min(1, Number(displayRemainingMs ?? 0) / phaseDuration));
          const r = 21;
          const circ = 2 * Math.PI * r;
          const dashOffset = circ * (1 - pct);
          const urgent = roundPhase === 'BETTING' && countdownSec <= 4;
          const strokeColor =
            roundPhase !== 'BETTING'
              ? '#fbbf24'
              : urgent
                ? '#f43f5e'
                : '#22c55e';

          return (
            <div
              className={`pointer-events-none absolute top-14 sm:top-[76px] left-3 sm:left-6 z-30 flex items-center gap-2.5 sm:gap-3 rounded-2xl border backdrop-blur-md px-2.5 py-2 sm:px-3.5 sm:py-2.5 shadow-[0_14px_34px_rgba(0,0,0,0.8)] ${
                urgent
                  ? 'border-rose-400/70 bg-rose-950/75'
                  : roundPhase === 'BETTING'
                    ? 'border-[#cfa854]/60 bg-black/70'
                    : 'border-amber-400/60 bg-black/75'
              }`}
            >
              <div className="relative w-11 h-11 sm:w-[54px] sm:h-[54px] shrink-0 flex items-center justify-center">
                <svg viewBox="0 0 52 52" className="w-full h-full -rotate-90">
                  <circle
                    cx="26"
                    cy="26"
                    r={r}
                    fill="rgba(0,0,0,0.45)"
                    stroke="rgba(255,255,255,0.14)"
                    strokeWidth="4"
                  />
                  <circle
                    cx="26"
                    cy="26"
                    r={r}
                    fill="none"
                    stroke={strokeColor}
                    strokeWidth="4"
                    strokeLinecap="round"
                    strokeDasharray={circ}
                    strokeDashoffset={dashOffset}
                    style={{ transition: 'stroke-dashoffset 180ms linear, stroke 200ms ease' }}
                  />
                </svg>
                <span
                  className={`absolute font-mono-num font-extrabold text-sm sm:text-base leading-none ${
                    urgent
                      ? 'text-rose-200 animate-pulse'
                      : roundPhase === 'BETTING'
                        ? 'text-white'
                        : 'text-amber-300'
                  }`}
                >
                  {countdownSec}s
                </span>
              </div>

              <div className="min-w-[84px] sm:min-w-[126px]">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono-num text-[10px] sm:text-[11px] font-bold tracking-wider text-[#fde68a] uppercase">
                    Round #{gameState?.currentRoundNumber ?? 1}
                  </span>
                </div>
                <p
                  className={`text-[11px] sm:text-xs font-extrabold tracking-wider uppercase leading-tight mt-0.5 ${
                    urgent
                      ? 'text-rose-300'
                      : roundPhase === 'BETTING'
                        ? 'text-emerald-300'
                        : 'text-amber-300'
                  }`}
                >
                  {roundPhase === 'BETTING'
                    ? urgent
                      ? 'Closing Soon'
                      : 'Place Bets'
                    : roundPhase === 'SPINNING'
                      ? 'No More Bets'
                      : `Winner ${revealedPocket || latestNum}`}
                </p>
                <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-white/15">
                  <div
                    className={`h-full rounded-full transition-all duration-200 ${
                      urgent
                        ? 'bg-rose-500'
                        : roundPhase === 'BETTING'
                          ? 'bg-emerald-400'
                          : 'bg-amber-400'
                    }`}
                    style={{ width: `${Math.round(pct * 100)}%` }}
                  />
                </div>
                {(Number(gameState?.currentRoundPoolTotal ?? 0) > 0 || lockedStake > 0) && (
                  <p className="mt-1 font-mono-num text-[9px] sm:text-[10px] text-slate-200 leading-none">
                    Pool {currencySymbol}{formatMoney(gameState?.currentRoundPoolTotal ?? 0)}
                    {gameState?.currentRoundPlayerCount ? ` · ${gameState.currentRoundPlayerCount}P` : ''}
                  </p>
                )}
              </div>
            </div>
          );
        })()}

        {/* TOP-RIGHT HUD PILL + HOT/COLD GLASS PANEL */}
        <div className="absolute top-2.5 right-2.5 sm:right-5 z-30 flex flex-col items-end gap-1.5">
          <div className="flex items-center gap-2">
            {launchSession.username && (
              <div className="hidden sm:flex items-center gap-1.5 rounded-full border border-[#cfa854]/40 bg-black/60 backdrop-blur-md px-2.5 py-1 text-[11px] font-medium text-[#fde68a] shadow-lg">
                <span>{launchSession.username}</span>
              </div>
            )}
            <div
              className={`flex items-center gap-2 rounded-full border backdrop-blur-md px-3 py-1 shadow-lg ${
                roundPhase === 'BETTING'
                  ? countdownSec <= 4
                    ? 'border-amber-400/75 bg-amber-950/75 text-amber-200 animate-pulse'
                    : 'border-emerald-400/55 bg-emerald-950/65 text-emerald-200'
                  : 'border-rose-400/60 bg-rose-950/70 text-rose-200'
              }`}
            >
              <span className="font-mono-num text-[10px] sm:text-[11px] font-bold uppercase tracking-wider">
                R#{gameState?.currentRoundNumber ?? 1}
              </span>
              <span className="text-[10px] sm:text-[11px] font-semibold uppercase tracking-wider">
                {roundPhase === 'BETTING'
                  ? `BETS ${countdownSec}s`
                  : roundPhase === 'SPINNING'
                    ? 'SPINNING'
                    : 'RESULT'}
              </span>
              {Number(gameState?.currentRoundPoolTotal ?? 0) > 0 && (
                <span className="hidden md:inline font-mono-num text-[10px] text-amber-200/90 border-l border-white/20 pl-2">
                  POOL {currencySymbol}{formatMoney(gameState.currentRoundPoolTotal)}
                  {gameState?.currentRoundPlayerCount ? ` (${gameState.currentRoundPlayerCount}P)` : ''}
                </span>
              )}
            </div>
            <div className="flex items-center gap-2.5 rounded-full border border-white/15 bg-black/60 backdrop-blur-md px-3 py-1 shadow-lg">
              <span className="hidden xs:inline sm:inline text-[10px] sm:text-[11px] font-semibold tracking-[0.14em] uppercase text-slate-200">
                American Roulette
              </span>
              <span
                className={`font-mono-num font-bold text-xs sm:text-sm leading-none ${latestColor === 'RED'
                  ? 'text-[#ef4444]'
                  : latestColor === 'GREEN'
                    ? 'text-[#22c55e]'
                    : 'text-white'
                  }`}
              >
                {latestNum}
              </span>
            </div>
            <button
              type="button"
              onClick={openBetHistory}
              disabled={spinning}
              title={spinning ? 'Wait for spin to finish' : 'Bet History'}
              aria-label="Bet History"
              className="h-7 sm:h-8 rounded-full border border-[#cfa854]/55 bg-black/60 backdrop-blur-md hover:bg-[#cfa854]/25 disabled:opacity-45 text-[#fde68a] px-2.5 flex items-center gap-1.5 text-[11px] font-semibold transition cursor-pointer shadow-lg"
            >
              <History className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Bet History</span>
            </button>
            <button
              type="button"
              onClick={toggleMute}
              title={muted ? 'Unmute audio' : 'Mute audio'}
              className="w-7 h-7 sm:w-8 sm:h-8 rounded-full border border-white/15 bg-black/60 backdrop-blur-md hover:bg-black/80 text-white flex items-center justify-center transition cursor-pointer shadow-lg"
            >
              {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
            </button>
            {(isOperatorSession || safeCloseUrl) && (
              <button
                type="button"
                onClick={() => exitGame(safeCloseUrl)}
                title="Return to Lobby"
                aria-label="Return to Lobby"
                className="w-7 h-7 sm:w-8 sm:h-8 rounded-full border border-[#cfa854]/55 bg-black/60 backdrop-blur-md hover:bg-[#cfa854]/25 text-[#fde68a] flex items-center justify-center transition cursor-pointer shadow-lg"
              >
                <Home className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="hidden sm:block w-[188px] md:w-[206px] rounded-xl border border-white/15 bg-black/60 backdrop-blur-md px-3 py-2.5 shadow-[0_12px_32px_rgba(0,0,0,0.75)]">
            <div className="flex items-center justify-center gap-1.5 text-[10px] font-bold tracking-[0.14em] text-white uppercase mb-2">
              <span className="text-xs leading-none" aria-hidden="true">🔥</span>
              <span>HOT NUMBERS</span>
            </div>
            <div className="grid grid-cols-4 gap-1.5">
              {hotNumbers.map((num, i) => {
                const c = getPocketColor(num);
                return (
                  <div key={`${num}-${i}`} className="flex flex-col items-center">
                    <span
                      className={`w-7 h-7 md:w-8 md:h-8 rounded-full border-2 bg-[#101214]/90 flex items-center justify-center font-mono-num text-[11px] md:text-xs font-bold shadow-md ${getRingClass(
                        c
                      )}`}
                    >
                      {num}
                    </span>
                    <span className="mt-1 font-mono-num text-[10px] font-semibold text-slate-200 leading-none">
                      {pocketCounts[num] ?? 0}
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="border-t border-white/12 my-2" />

            <div className="flex items-center justify-center gap-1.5 text-[10px] font-bold tracking-[0.14em] text-white uppercase mb-2">
              <span className="text-xs leading-none text-sky-300" aria-hidden="true">❄️</span>
              <span>COLD NUMBERS</span>
            </div>
            <div className="grid grid-cols-4 gap-1.5">
              {coldNumbers.map((num, i) => {
                const c = getPocketColor(num);
                return (
                  <div key={`${num}-${i}`} className="flex flex-col items-center">
                    <span
                      className={`w-7 h-7 md:w-8 md:h-8 rounded-full border-2 bg-[#101214]/90 flex items-center justify-center font-mono-num text-[11px] md:text-xs font-bold shadow-md ${getRingClass(
                        c
                      )}`}
                    >
                      {num}
                    </span>
                    <span className="mt-1 font-mono-num text-[10px] font-semibold text-slate-200 leading-none">
                      {pocketCounts[num] ?? 0}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Floating Winning Result Fan Overlay positioned neatly over lower divider so zoomed wheel stays visible */}
        {showResultPopup && lastResult && (
          <div className="pointer-events-none absolute inset-x-0 bottom-1 z-40 flex items-end justify-center">
            <Suspense fallback={null}>
              <WinningFanPopup
                result={lastResult}
                visible={showResultPopup}
                currency={currency}
                onClose={() => {
                  setShowResultPopup(false);
                  setActiveView('wide');
                }}
              />
            </Suspense>
          </div>
        )}
      </section>

      {/* SCULPTED WALNUT & BRASS TABLE DIVIDER RAIL */}
      <div className="relative z-30 h-[9px] w-full shrink-0 table-divider-rail" />

      {/* LOWER STAGE: Emerald Green Baize Casino Felt + Perspective Grid + Single-Line Bottom Bar */}
      <main className="relative flex-1 min-h-0 casino-felt flex flex-col justify-between px-2.5 sm:px-5 py-1.5 sm:py-2 overflow-hidden">
        {/* Discrete Status / Error Banner (only if triggered) */}
        {(errorMsg || (isOperatorSession && !walletReady)) && (
          <div className="absolute top-1.5 left-1/2 -translate-x-1/2 z-40 flex items-center gap-2 rounded-full border border-rose-500/50 bg-rose-950/90 px-4 py-0.5 text-[11px] font-medium text-rose-200 shadow-xl">
            <span>{errorMsg || 'Connecting wallet session...'}</span>
            {isOperatorSession && !walletReady && errorMsg && (
              <button
                type="button"
                onClick={() => loadData(username, false)}
                className="rounded-full bg-amber-400/20 border border-amber-300/40 px-2 py-0.5 text-[10px] font-semibold text-amber-200 hover:bg-amber-400/30 cursor-pointer"
              >
                Retry
              </button>
            )}
          </div>
        )}

        {/* Mobile Compact Balance / Limit Strip (< md) */}
        <div className="flex md:hidden items-center justify-between text-[10px] font-mono-num text-slate-200 px-1 shrink-0">
          <span>
            MIN {currencySymbol}{formatMoney(minDisplay)} • MAX {currencySymbol}{formatMoney(maxDisplay)}
          </span>
          <span className="text-[#fde68a] font-semibold">
            BAL {currencySymbol}{formatMoney(player?.balance)}
            {lockedStake > 0 ? ` | LOCKED ${currencySymbol}${formatMoney(lockedStake)}` : ''}
            {totalStake > 0 ? ` | DRAFT ${currencySymbol}${formatMoney(totalStake)}` : ''}
          </span>
        </div>

        {/* Desktop/Tablet Floating Left Limits & Balance (matching reference image) */}
        <div className="hidden md:grid grid-cols-[auto_auto] gap-x-3 gap-y-0.5 md:absolute md:left-5 md:bottom-[64px] z-20 pointer-events-none text-[11px] leading-snug tracking-wide">
          <span className="text-[10px] uppercase text-[#d4b064] font-semibold">MIN</span>
          <span className="font-mono-num font-semibold text-white/95">
            {currencySymbol}{formatMoney(minDisplay)}
          </span>

          <span className="text-[10px] uppercase text-[#d4b064] font-semibold">MAX</span>
          <span className="font-mono-num font-semibold text-white/95">
            {currencySymbol}{formatMoney(maxDisplay)}
          </span>

          <span className="text-[10px] uppercase text-[#d4b064] font-semibold self-baseline mt-0.5">BALANCE</span>
          <span className="font-mono-num font-bold text-sm text-[#fff3c4] self-baseline mt-0.5">
            {currencySymbol}{formatMoney(player?.balance)}
            {lockedStake > 0 ? (
              <span className="ml-2 text-[11px] font-semibold text-emerald-300">
                (LOCKED {currencySymbol}{formatMoney(lockedStake)})
              </span>
            ) : null}
            {totalStake > 0 ? (
              <span className="ml-2 text-[11px] font-semibold text-amber-300">
                ({lockedStake > 0 ? '+' : ''}DRAFT {currencySymbol}{formatMoney(totalStake)})
              </span>
            ) : null}
          </span>
        </div>

        {/* CENTER 3D PERSPECTIVE BETTING FELT */}
        <div className="flex-1 min-h-0 flex items-center justify-center w-full max-w-[1320px] mx-auto">
          <BettingTable
            betsMap={displayBetsMap}
            onPlaceBet={handlePlaceBet}
            winningPocket={revealedPocket}
            disabled={!bettingOpen}
          />
        </div>

        {/* RESPONSIVE BOTTOM CONTROL BAR */}
        <div className="relative z-30 shrink-0 w-full flex flex-wrap md:flex-nowrap items-center justify-between gap-y-1.5 gap-x-1.5 sm:gap-3 pt-1 pb-0.5">
          {/* LEFT: 4 Dark Gold-Rimmed Round Utility Buttons */}
          <div className="order-2 md:order-1 flex-1 md:flex-initial md:mr-auto flex items-center justify-start gap-1 sm:gap-2 md:gap-2.5 min-w-0">
            {[
              {
                id: 'info',
                title: 'Table Info & Account',
                icon: <span className="font-serif italic font-bold text-xs sm:text-base leading-none">i</span>,
              },
              {
                id: 'racetrack',
                title: 'Racetrack Call Bets',
                icon: (
                  <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 sm:w-4 sm:h-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                    <circle cx="5" cy="7" r="1.2" fill="currentColor" stroke="none" />
                    <line x1="9" y1="7" x2="19" y2="7" />
                    <circle cx="5" cy="12" r="1.2" fill="currentColor" stroke="none" />
                    <line x1="9" y1="12" x2="19" y2="12" />
                    <circle cx="5" cy="17" r="1.2" fill="currentColor" stroke="none" />
                    <line x1="9" y1="17" x2="19" y2="17" />
                  </svg>
                ),
              },
              {
                id: 'stats',
                title: 'Statistics & History',
                icon: (
                  <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 sm:w-4 sm:h-4" fill="currentColor">
                    <rect x="4" y="13" width="3.5" height="7" rx="0.8" />
                    <rect x="10.2" y="6" width="3.5" height="14" rx="0.8" />
                    <rect x="16.5" y="10" width="3.5" height="10" rx="0.8" />
                  </svg>
                ),
              },
              {
                id: 'favorites',
                title: 'Favorite Bets',
                icon: <Star className="w-3.5 h-3.5 sm:w-4 sm:h-4 fill-current" />,
              },
            ].map((btn) => (
              <button
                key={btn.id}
                type="button"
                onClick={() => toggleDrawer(btn.id)}
                title={btn.title}
                aria-label={btn.title}
                className={`w-[30px] h-[30px] sm:w-9 sm:h-9 md:w-10 md:h-10 rounded-full border flex items-center justify-center shadow-[0_4px_12px_rgba(0,0,0,0.75)] transition hover:scale-105 cursor-pointer shrink-0 ${activeDrawer === btn.id
                  ? 'border-[#fde68a] bg-[#cfa854] text-slate-950'
                  : 'border-[#cfa854]/60 bg-[#111513]/90 hover:bg-[#1b221e] text-white'
                  }`}
              >
                {btn.icon}
              </button>
            ))}
          </div>

          {/* CENTER: Realistic Chip Rack Carousel */}
          <div className="order-1 md:order-2 w-full md:w-auto flex items-center justify-center gap-1.5 sm:gap-2.5">
            <button
              type="button"
              onClick={() => setChipOffset((o) => Math.max(0, o - 1))}
              disabled={chipOffset === 0}
              aria-label="Previous chips"
              className="w-7 h-7 sm:w-8 sm:h-8 rounded-full border border-[#cfa854]/60 bg-[#111513]/85 text-white hover:bg-[#1f2622] disabled:opacity-40 flex items-center justify-center transition cursor-pointer shadow-md"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-1.5 sm:gap-2.5">
              {visibleChips.map((chip) => {
                const active = selectedChip === chip.value;
                return (
                  <button
                    key={chip.value}
                    type="button"
                    onClick={() => {
                      casinoAudio.playChipClick();
                      setSelectedChip(chip.value);
                    }}
                    title={`Select ${currencySymbol}${chip.label} chip`}
                    className={`relative rounded-full font-mono-num font-extrabold flex items-center justify-center transition-all duration-200 cursor-pointer ${active
                      ? 'w-11 h-11 sm:w-12 sm:h-12 text-xs sm:text-base scale-105 ring-2 ring-[#fde68a] shadow-[0_6px_18px_rgba(0,0,0,0.9)]'
                      : 'w-9 h-9 sm:w-10 sm:h-10 text-[10px] sm:text-xs opacity-95 hover:opacity-100 hover:-translate-y-0.5 shadow-[0_4px_10px_rgba(0,0,0,0.75)]'
                      }`}
                    style={{
                      backgroundColor: chip.bg,
                      border: `3.5px dashed ${chip.rim}`,
                      boxShadow: `inset 0 0 0 2.5px ${chip.inner}, 0 5px 12px rgba(0,0,0,0.8)`,
                      color: chip.text,
                    }}
                  >
                    <span className="drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]">{chip.label}</span>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setChipOffset((o) => Math.min(CHIPS.length - 5, o + 1))}
              disabled={chipOffset >= CHIPS.length - 5}
              aria-label="Next chips"
              className="w-7 h-7 sm:w-8 sm:h-8 rounded-full border border-[#cfa854]/60 bg-[#111513]/85 text-white hover:bg-[#1f2622] disabled:opacity-40 flex items-center justify-center transition cursor-pointer shadow-md"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* LOCK BET / LIVE ROUND BUTTON */}
          <button
            type="button"
            onClick={handleLockRoundBet}
            disabled={
              spinning ||
              roundPhase !== 'BETTING' ||
              bettingSubmitting ||
              !walletReady ||
              totalStake === 0
            }
            title={
              !walletReady
                ? 'Connecting wallet...'
                : roundPhase !== 'BETTING' || spinning
                  ? 'Round in progress — wait for next 15s round'
                  : totalStake > 0
                    ? `Lock bet (${currencySymbol}${formatMoney(totalStake)}) for Round #${gameState?.currentRoundNumber ?? 1}`
                    : lockedStake > 0
                      ? `Bet locked (${currencySymbol}${formatMoney(lockedStake)}) — waiting for ${countdownSec}s spin`
                      : `Place chips on the table (${countdownSec}s left)`
            }
            aria-label="Lock Bet for Shared Round"
            className={`order-3 md:order-4 relative w-[52px] h-[52px] sm:w-14 sm:h-14 -my-1 md:my-0 rounded-full border-2 flex flex-col items-center justify-center transition-transform cursor-pointer shrink-0 ${
              spinning || roundPhase !== 'BETTING' || bettingSubmitting
                ? 'border-[#fde68a]/70 bg-gradient-to-b from-[#3c2b10] via-[#241908] to-[#120c03] md:border-amber-400/60 md:from-[#253027] md:via-[#1b241d] md:to-[#111712] opacity-85 cursor-wait scale-95 shadow-[0_0_16px_rgba(234,179,8,0.35)]'
                : totalStake === 0
                  ? 'border-white/25 bg-[#161c18] text-slate-300 opacity-85'
                  : 'border-[#fef08a] ring-2 ring-[#b47b1c]/80 md:ring-0 bg-gradient-to-b from-[#fff3b0] via-[#e2b043] to-[#8a5a12] shadow-[0_0_24px_rgba(234,179,8,0.65),inset_0_2px_5px_rgba(255,255,255,0.8)] md:border-[#86efac] md:from-[#34d027] md:via-[#1ea117] md:to-[#0f6b0c] md:shadow-[0_0_20px_rgba(34,197,94,0.65),inset_0_2px_4px_rgba(255,255,255,0.45)] hover:scale-105 hover:brightness-110 active:scale-95'
            }`}
          >
            {spinning || bettingSubmitting ? (
              <svg viewBox="0 0 48 48" className="w-4 h-4 sm:w-5 sm:h-5">
                <path
                  d="M24 8 A16 16 0 1 1 10.5 32.5"
                  fill="none"
                  stroke="#fde68a"
                  strokeWidth="4"
                  strokeLinecap="round"
                  className="animate-spin origin-center"
                />
              </svg>
            ) : (
              <span className="font-mono-num text-xs sm:text-sm font-extrabold leading-none">
                {roundPhase === 'BETTING' ? `${countdownSec}s` : '•'}
              </span>
            )}
            <span
              className={`font-display md:font-sans text-[8px] sm:text-[9px] font-extrabold tracking-wider uppercase leading-none mt-0.5 ${
                spinning || roundPhase !== 'BETTING'
                  ? 'text-[#fde68a]'
                  : totalStake === 0
                    ? 'text-emerald-300'
                    : 'text-[#241503] md:text-white drop-shadow-[0_1px_0_rgba(255,248,210,0.55)] md:drop-shadow'
              }`}
            >
              {spinning || roundPhase !== 'BETTING'
                ? 'LIVE'
                : bettingSubmitting
                  ? 'WAIT'
                  : totalStake > 0
                    ? 'BET'
                    : lockedStake > 0
                      ? 'LOCKED'
                      : 'WAIT'}
            </span>
          </button>

          {/* RIGHT: Gold-Bordered Action Pill */}
          <div className="order-4 md:order-3 flex-1 md:flex-initial md:ml-auto md:mr-2 flex items-center justify-end min-w-0">
            <div className="flex items-center gap-0.5 sm:gap-1 rounded-full bg-black/65 border border-[#cfa854]/55 px-1 py-0.5 sm:px-1.5 sm:py-1 shadow-[0_6px_18px_rgba(0,0,0,0.75)]">
              <button
                type="button"
                onClick={handleDouble}
                disabled={!bettingOpen || totalStake === 0}
                title="Double all bets (2x)"
                className="w-7 h-7 sm:w-8 sm:h-8 rounded-full border border-white/15 bg-[#161a18] hover:bg-[#232a26] text-[#fde68a] disabled:opacity-40 font-mono-num text-[10px] sm:text-[11px] font-bold flex items-center justify-center transition cursor-pointer"
              >
                2x
              </button>
              <button
                type="button"
                onClick={handleUndo}
                disabled={!bettingOpen || betStack.length === 0}
                title="Undo last chip"
                className="w-7 h-7 sm:w-8 sm:h-8 rounded-full border border-white/15 bg-[#161a18] hover:bg-[#232a26] text-white disabled:opacity-40 flex items-center justify-center transition cursor-pointer"
              >
                <Undo2 className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
              </button>
              <button
                type="button"
                onClick={handleClear}
                disabled={!bettingOpen || totalStake === 0}
                title="Clear all bets"
                className="w-7 h-7 sm:w-8 sm:h-8 rounded-full border border-white/15 bg-[#161a18] hover:bg-[#232a26] text-white disabled:opacity-40 flex items-center justify-center transition cursor-pointer"
              >
                <X className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
              </button>
              <button
                type="button"
                onClick={handleRebet}
                disabled={!bettingOpen || !lastSpinBets}
                title="Rebet previous spin"
                className="w-7 h-7 sm:w-8 sm:h-8 rounded-full border border-white/15 bg-[#161a18] hover:bg-[#232a26] text-white disabled:opacity-40 flex items-center justify-center transition cursor-pointer"
              >
                <RotateCcw className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* FLOATING POPOVER DRAWERS FOR THE 4 UTILITY BUTTONS */}
        {activeDrawer === 'racetrack' && (
          <div className="absolute bottom-20 left-4 z-40 w-[350px] max-w-[92vw]">
            <Suspense fallback={null}>
              <RacetrackPanel onPlaceQuickBets={handlePlaceQuickBets} disabled={spinning} />
            </Suspense>
          </div>
        )}

        {activeDrawer === 'favorites' && (
          <div className="absolute bottom-20 left-4 z-40 w-[290px] rounded-2xl border border-white/15 bg-black/85 backdrop-blur-md p-3.5 shadow-2xl space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-amber-300">
                Favorite Bet Presets
              </span>
              <button
                type="button"
                onClick={() => setActiveDrawer(null)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {FAVORITE_PRESETS.map((preset) => (
              <button
                key={preset.name}
                type="button"
                disabled={spinning}
                onClick={() => {
                  handlePlaceQuickBets(preset.bets);
                  setActiveDrawer(null);
                }}
                className="w-full text-left rounded-xl border border-white/10 bg-white/5 hover:bg-emerald-700/35 px-3 py-2 text-xs font-medium text-slate-100 transition cursor-pointer"
              >
                {preset.name}
              </button>
            ))}
          </div>
        )}

        {activeDrawer === 'stats' && (
          <div className="absolute bottom-20 left-4 z-40 w-[340px] max-w-[92vw] rounded-2xl border border-white/15 bg-black/85 backdrop-blur-md p-4 shadow-2xl space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-amber-300">
                Recent Spins & Distribution
              </span>
              <button
                type="button"
                onClick={() => setActiveDrawer(null)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {(gameState?.recentSpins || []).slice(0, 16).map((s) => {
                const c = s.pocketColor || getPocketColor(s.winningPocket);
                return (
                  <span
                    key={s.roundNumber}
                    className={`w-7 h-7 rounded font-mono-num text-xs font-bold flex items-center justify-center ${c === 'GREEN'
                      ? 'bg-emerald-700 text-white'
                      : c === 'RED'
                        ? 'bg-[#a6221d] text-white'
                        : 'bg-[#121619] text-slate-100 border border-white/15'
                      }`}
                  >
                    {s.winningPocket}
                  </span>
                );
              })}
            </div>
            <div className="grid grid-cols-3 gap-2 text-center text-[11px] font-mono-num">
              <div className="rounded-lg bg-[#a6221d]/30 border border-red-400/25 py-1.5">
                RED: {gameState?.colorDistribution?.RED ?? 0}
              </div>
              <div className="rounded-lg bg-white/5 border border-white/15 py-1.5">
                BLACK: {gameState?.colorDistribution?.BLACK ?? 0}
              </div>
              <div className="rounded-lg bg-emerald-700/30 border border-emerald-400/25 py-1.5">
                0/00: {gameState?.colorDistribution?.GREEN ?? 0}
              </div>
            </div>
            <button
              type="button"
              onClick={openBetHistory}
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#cfa854]/55 bg-[#cfa854]/15 hover:bg-[#cfa854]/25 px-3 py-2 text-xs font-semibold text-[#fde68a] transition cursor-pointer"
            >
              <History className="w-3.5 h-3.5" />
              <span>View Full Bet History</span>
            </button>
          </div>
        )}

        {activeDrawer === 'info' && (
          <div className="absolute bottom-20 left-4 z-40 w-[340px] max-w-[92vw] rounded-2xl border border-white/15 bg-black/90 backdrop-blur-md p-4 shadow-2xl space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-amber-300">
                Table & Account
              </span>
              <button
                type="button"
                onClick={() => setActiveDrawer(null)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {isOperatorSession || gameState?.opsEnabled ? (
              <div className="rounded-lg bg-white/5 px-3 py-2 space-y-1">
                <div className="text-[10px] uppercase tracking-wider text-slate-400">
                  Active Player
                </div>
                <div className="text-sm font-semibold text-white">
                  {player?.displayName || username}
                </div>
                <div className="text-[10px] text-slate-400">
                  Partner: {launchSession.partnerCode || '—'} • Currency: {currency}
                </div>
              </div>
            ) : (
              <div className="space-y-1.5">
                <label className="text-[10px] uppercase tracking-wider text-slate-400">
                  Active Player
                </label>
                <select
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full rounded-lg border border-white/15 bg-black/70 px-2.5 py-1.5 text-xs text-white focus:border-amber-400 focus:outline-none"
                >
                  {DEMO_USERS.map((u) => (
                    <option key={u.username} value={u.username}>
                      {u.label}
                    </option>
                  ))}
                </select>
              </div>
            )}
            <div className="flex items-center justify-between rounded-lg bg-white/5 px-3 py-2">
              <div>
                <div className="text-[10px] uppercase text-slate-400">Balance</div>
                <div className="font-mono-num text-sm font-bold text-amber-300">
                  {currency} {formatMoney(player?.balance)}
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => syncWalletBalance(false)}
                  disabled={syncingWallet || spinning}
                  title="Sync authoritative balance"
                  className="inline-flex items-center gap-1 rounded-lg border border-[#cfa854]/45 bg-[#cfa854]/15 hover:bg-[#cfa854]/25 disabled:opacity-45 px-2.5 py-1.5 text-[11px] font-semibold text-[#fde68a] cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${syncingWallet ? 'animate-spin' : ''}`} />
                  <span>Sync</span>
                </button>
                {!isOperatorSession && !gameState?.opsEnabled && (
                  <button
                    type="button"
                    onClick={handleTopUp}
                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 px-2.5 py-1.5 text-[11px] font-semibold text-white cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" /> +1,000 {currency}
                  </button>
                )}
              </div>
            </div>
            <div className="text-[11px] text-slate-300 space-y-0.5 border-t border-white/10 pt-2">
              <div>Straight Up: 35:1 • Split: 17:1 • Street: 11:1</div>
              <div>Corner: 8:1 • Basket (0,00,1,2,3): 6:1 • Six Line: 5:1</div>
              <div>Dozens & Columns: 2:1 • Red/Black/Even/Odd/1-18/19-36: 1:1</div>
            </div>
          </div>
        )}
      </main>

      {/* SESSION EXPIRED / OPERATOR LAUNCH REQUIRED MODAL */}
      {(sessionExpired || opsSessionRequired) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="w-full max-w-sm rounded-2xl border border-[#cfa854]/55 bg-[#12110f] p-5 text-center shadow-2xl space-y-3">
            <h2 className="font-display text-lg font-bold text-[#fde68a]">
              {sessionExpired ? 'Session Expired' : 'Operator Session Required'}
            </h2>
            <p className="text-xs text-slate-300 leading-relaxed">
              {errorMsg ||
                (sessionExpired
                  ? 'Your gaming session is invalid or has expired. Please return to the lobby to relaunch.'
                  : 'This table requires an authenticated operator launch session (token and partner_code).')}
            </p>
            {(sessionExpired || safeCloseUrl) && (
              <button
                type="button"
                onClick={() => exitGame(safeCloseUrl)}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-[#fff3b0] via-[#e2b043] to-[#8a5a12] px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-[#241503] shadow-lg hover:brightness-110 transition cursor-pointer"
              >
                <Home className="w-4 h-4" />
                <span>Return to Lobby</span>
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
