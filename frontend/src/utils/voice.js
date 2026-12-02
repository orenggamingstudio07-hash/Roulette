/**
 * Live Dealer Voice Announcer using Web Speech API (speechSynthesis).
 * Handles Chrome/Edge speechSynthesis quirks (cancel->speak delay, resume on pause,
 * natural/online voice prioritization, and user-gesture unlock).
 */
class DealerVoice {
  constructor() {
    this.muted = false;
    this.selectedVoice = null;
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
        const pickVoice = () => {
          const voices = window.speechSynthesis.getVoices() || [];
          if (voices.length === 0) return;

          // Strongly prefer natural neural voices (Edge Online Natural / Google)
          const enVoices = voices.filter((v) => v.lang && v.lang.toLowerCase().startsWith('en'));
          const pool = enVoices.length > 0 ? enVoices : voices;

          const priorityMatchers = [
            (v) => /natural/i.test(v.name) && /(aria|jenny|sonia|libby|emma|ava)/i.test(v.name),
            (v) => /natural/i.test(v.name),
            (v) => /google uk english female/i.test(v.name),
            (v) => /google us english/i.test(v.name),
            (v) => /(samantha|karen|serena|victoria|zira)/i.test(v.name),
            (v) => /female/i.test(v.name),
          ];

          for (const matchFn of priorityMatchers) {
            const found = pool.find(matchFn);
            if (found) {
              this.selectedVoice = found;
              return;
            }
          }
          this.selectedVoice = pool[0];
        };
        pickVoice();
        window.speechSynthesis.onvoiceschanged = pickVoice;
      }
    }
  }

  setCaptionListener(cb) {
    this.onCaption = cb;
  }

  setMuted(muted) {
    this.muted = muted;
    if (muted) {
      if (this.pendingTimer) clearTimeout(this.pendingTimer);
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    }
  }

  isSpeaking() {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return false;
    return window.speechSynthesis.speaking;
  }

  speak(text, { interrupt = false, rate = 0.96, pitch = 1.02 } = {}) {
    if (this.onCaption) {
      this.onCaption(text);
    }

    if (this.muted || typeof window === 'undefined' || !('speechSynthesis' in window)) {
      return;
    }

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
        utter.lang = this.selectedVoice?.lang || 'en-US';
        utter.rate = rate;
        utter.pitch = pitch;
        utter.volume = 0.95;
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
      // Small delay prevents Chromium from dropping an utterance queued synchronously after cancel()
      this.pendingTimer = setTimeout(runSpeak, 55);
    } else {
      runSpeak();
    }
  }

  announcePlaceBets() {
    this.speak('Place your bets, please.', { interrupt: true, rate: 0.96 });
  }

  announceBetAccepted(secondsLeft) {
    // Don't start a long phrase right before Bets Closed cuts it off
    if (typeof secondsLeft === 'number' && secondsLeft < 4) return;
    const now = Date.now();
    if (now - this.lastBetAcceptedAt < 5000) return;
    this.lastBetAcceptedAt = now;
    this.speak('Thank you for placing your bets. Your bet is accepted.', {
      interrupt: false,
      rate: 0.98,
    });
  }

  announceLastBets() {
    // Avoid interrupting "Your bet is accepted" if it is still speaking
    if (this.isSpeaking()) return;
    this.speak('Last bets, please.', { interrupt: false, rate: 1.0 });
  }

  announceBetsClosed() {
    this.speak('Bets are closed. No more bets.', { interrupt: true, rate: 0.95 });
  }

  announceWinningNumber(pocket, color, totalPayout) {
    const spokenPocket =
      pocket === '00' ? 'double zero' : pocket === '0' ? 'zero' : pocket;
    const spokenColor = color ? color.toLowerCase() : '';
    const payoutNum = Number(totalPayout || 0);

    if (payoutNum > 0) {
      const formatted =
        Math.round(payoutNum) === payoutNum
          ? String(Math.round(payoutNum))
          : payoutNum.toFixed(2);
      this.speak(
        `The winning number is ${spokenPocket}, ${spokenColor}. Congratulations, you win ${formatted} dollars!`,
        { interrupt: true, rate: 0.95 }
      );
    } else {
      this.speak(
        `The winning number is ${spokenPocket}, ${spokenColor}.`,
        { interrupt: true, rate: 0.95 }
      );
    }
  }
}

export const dealerVoice = new DealerVoice();
