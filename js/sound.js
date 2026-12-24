/**
 * Web Audio API 기반 경쾌한 게임 효과음 엔진 (외부 오디오 파일 불필요)
 */
window.CHO4_SOUND = (function () {
  let ctx = null;

  function ensureCtx() {
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) ctx = new AudioCtx();
    }
    if (ctx && ctx.state === "suspended") ctx.resume();
    return ctx;
  }

  function isEnabled() {
    return window.CHO4_STORAGE && window.CHO4_STORAGE.getState().soundEnabled !== false;
  }

  function playTone(freq, startOffset, duration, type = "sine", gainVal = 0.14) {
    if (!isEnabled()) return;
    const c = ensureCtx();
    if (!c) return;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, c.currentTime + startOffset);
    gain.gain.setValueAtTime(0.001, c.currentTime + startOffset);
    gain.gain.exponentialRampToValueAtTime(gainVal, c.currentTime + startOffset + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, c.currentTime + startOffset + duration);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(c.currentTime + startOffset);
    osc.stop(c.currentTime + startOffset + duration + 0.02);
  }

  return {
    correct() {
      playTone(523.25, 0, 0.14, "triangle", 0.16);   // C5
      playTone(659.25, 0.09, 0.16, "triangle", 0.16); // E5
      playTone(783.99, 0.18, 0.24, "triangle", 0.18); // G5
    },
    wrong() {
      playTone(300, 0, 0.16, "sine", 0.14);
      playTone(230, 0.14, 0.24, "sine", 0.14);
    },
    levelUp() {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((n, i) => playTone(n, i * 0.1, 0.26, "triangle", 0.18));
    },
    click() {
      playTone(640, 0, 0.05, "sine", 0.06);
    },
    reward() {
      [587.33, 739.99, 880, 1174.66].forEach((n, i) => playTone(n, i * 0.08, 0.22, "sine", 0.15));
    }
  };
})();
