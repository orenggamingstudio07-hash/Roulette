import { casinoAudio } from './sound';

/**
 * Live Dealer Voice Announcer using Web Speech API (speechSynthesis).
 * Strictly prioritizes real-sounding neural/natural professional female voices
 * (e.g. Sonia, Ava, Emma, Aria, Libby, Google UK English Female, Serena, Samantha)
 * with warm, poised casino croupier pacing and studio mic cues.
 */
class DealerVoice {
  constructor() {
    this.muted = false;
    this.selectedVoice = null;
    this.isNeuralVoice = false;
    this.lastBetAcceptedAt = 0;
    this.pendingTimer = null;
    this.unlocked = false;
    this.onCaption = null;

    if (typeof window !== 'undefined') {
      const unlock = () => {
        this.unlocked = true;
        if ('speechSynthesis' in window) {
          try {
            window.speechSynthesis.resume();
          } catch {
            // ignore
          }
        }
        window.removeEventListener('pointerdown', unlock);
        window.removeEventListener('keydown', unlock);
      };
      window.addEventListener('pointerdown', unlock, { passive: true });
      window.addEventListener('keydown', unlock, { passive: true });

      if ('speechSynthesis' in window) {
        const handleVoices = () => this._pickBestVoice();
        handleVoices();
        if (typeof window.speechSynthesis.addEventListener === 'function') {
          window.speechSynthesis.addEventListener('voiceschanged', handleVoices);
        } else {
          window.speechSynthesis.onvoiceschanged = handleVoices;
        }
      }
    }
  }

  _scoreVoice(v) {
    const name = (v.name || '').toLowerCase();
    const lang = (v.lang || '').toLowerCase();

    if (!lang.startsWith('en')) return -2000;

    let score = 0;

    // Strictly reject male voices whenever any female voice is available
    const isMale =
      /\b(male|david|mark|ravi|ryan|brian|andrew|guy|daniel|oliver|arthur|george|thomas|liam|william|christopher|eric|roger|steffan|prabhat|connor|james|wayne|luke|mitchell|alex|fred|jorge)\b/.test(
        name
      );
    if (isMale) score -= 500;

    // Strongly reward natural / neural / studio / premium female voices
    if (/natural|neural|online|wavenet|studio/.test(name)) score += 160;
    if (/premium|enhanced/.test(name)) score += 95;

    // Top-tier poised, warm female croupier voices (UK/US/Commonwealth)
    if (/(sonia|ava multilingual|emma multilingual|ava|libby|aria|jenny)/.test(name)) score += 90;
    if (/google uk english female/.test(name)) score += 85;
    if (/(serena|kate|samantha|allison|victoria|clara|natasha|neerja|karen|moira|tessa)/.test(name)) {
      score += 65;
    }
    if (/google us english/.test(name)) score += 55;
    if (/(female|woman|heera|zira|hazel|susan|catherine)/.test(name)) score += 45;

    // Prefer refined British/US casino diction
    if (lang === 'en-gb' || lang === 'en_gb') score += 28;
    else if (lang === 'en-us' || lang === 'en_us') score += 20;
    else if (lang === 'en-in' || lang === 'en-au' || lang === 'en-ca') score += 12;

    // Slight preference for older desktop voices only as fallback
    if (/(espeak|compact)/.test(name)) score -= 60;
    if (/(zira|heera)/.test(name)) score -= 10;
    if (v.localService === false) score += 20;

    return score;
  }

  _pickBestVoice() {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const voices = window.speechSynthesis.getVoices() || [];
    if (voices.length === 0) return;

    const enVoices = voices.filter((v) => v.lang && v.lang.toLowerCase().startsWith('en'));
    const pool = enVoices.length > 0 ? enVoices : voices;

    let best = pool[0];
    let bestScore = -Infinity;
    for (const v of pool) {
      const s = this._scoreVoice(v);
      if (s > bestScore) {
        bestScore = s;
        best = v;
      }
    }

    this.selectedVoice = best;
    const n = (best?.name || '').toLowerCase();
    this.isNeuralVoice = /natural|neural|online|wavenet|studio|premium|enhanced|google/.test(n);
  }

  setCaptionListener(cb) {
    this.onCaption = cb;
  }

  setMuted(muted) {
    this.muted = muted;
    if (muted) {
      if (this.pendingTimer) {
        clearTimeout(this.pendingTimer);
        this.pendingTimer = null;
      }
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    }
  }

  isSpeaking() {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return false;
    return window.speechSynthesis.speaking;
  }

  speak(text, { interrupt = false, rate = 0.95, pitchOffset = 0, cue = null } = {}) {
    if (this.onCaption) {
      this.onCaption(text);
    }

    if (this.muted || typeof window === 'undefined' || !('speechSynthesis' in window)) {
      return;
    }

    if (!this.selectedVoice) {
      this._pickBestVoice();
    }

    if (cue) {
      casinoAudio.playDealerCue(cue);
    }

    // Preserve natural timbre on neural female voices; smooth local desktop voices slightly
    const basePitch = this.isNeuralVoice ? 1.0 : 0.96;
    const finalPitch = Math.max(0.85, Math.min(1.12, basePitch + pitchOffset));
    const finalRate = this.isNeuralVoice ? rate : Math.min(0.95, rate);

    const runSpeak = () => {
      try {
        const synth = window.speechSynthesis;
        if (synth.paused) {
          synth.resume();
        }
        const utter = new SpeechSynthesisUtterance(text);
        if (this.selectedVoice) {
          utter.voice = this.selectedVoice;
        }
        utter.lang = this.selectedVoice?.lang || 'en-GB';
        utter.rate = finalRate;
        utter.pitch = finalPitch;
        utter.volume = 1.0;
        synth.speak(utter);
      } catch {
        // Ignore speech synthesis errors on restricted browsers
      }
    };

    if (this.pendingTimer) {
      clearTimeout(this.pendingTimer);
      this.pendingTimer = null;
    }

    if (interrupt) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
      this.pendingTimer = setTimeout(runSpeak, cue ? 95 : 55);
    } else if (cue) {
      this.pendingTimer = setTimeout(runSpeak, 80);
    } else {
      runSpeak();
    }
  }

  announcePlaceBets() {
    if (this.isSpeaking()) return;
    this.speak('Place your bets, please.', { interrupt: false, rate: 0.95, cue: 'call' });
  }

  announceBetAccepted(secondsLeft) {
    if (typeof secondsLeft === 'number' && secondsLeft < 4) return;
    const now = Date.now();
    if (now - this.lastBetAcceptedAt < 5000) return;
    this.lastBetAcceptedAt = now;
    this.speak('Bet accepted.', {
      interrupt: false,
      rate: 0.96,
    });
  }

  announceLastBets() {
    if (this.isSpeaking()) return;
    this.speak('Last bets, please.', { interrupt: false, rate: 0.96 });
  }

  announceBetsClosed() {
    this.speak('No more bets. Good luck.', {
      interrupt: true,
      rate: 0.94,
      cue: 'call',
    });
  }

  announceWinningNumber(pocket, color, totalPayout, currency = 'INR') {
    const spokenPocket =
      pocket === '00' ? 'Double zero' : pocket === '0' ? 'Zero' : `Number ${pocket}`;
    const spokenColor = color ? color.toLowerCase() : '';
    const payoutNum = Number(totalPayout || 0);

    if (payoutNum > 0) {
      const formatted =
        Math.round(payoutNum) === payoutNum
          ? Math.round(payoutNum).toLocaleString('en-US')
          : payoutNum.toFixed(2);
      const code = String(currency || 'INR').toUpperCase();
      const unit =
        code === 'INR'
          ? 'rupees'
          : code === 'USD'
          ? 'dollars'
          : code === 'EUR'
          ? 'euros'
          : code === 'GBP'
          ? 'pounds'
          : code;
      this.speak(
        `${spokenPocket}, ${spokenColor}! Congratulations, you win ${formatted} ${unit}!`,
        { interrupt: true, rate: 0.94, pitchOffset: 0.02, cue: 'win' }
      );
    } else {
      this.speak(`${spokenPocket}, ${spokenColor}.`, {
        interrupt: true,
        rate: 0.93,
        cue: 'call',
      });
    }
  }
}

export const dealerVoice = new DealerVoice();
