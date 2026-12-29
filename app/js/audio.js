/* ChessyOS v1 — Procedural Web Audio Engine (zero external audio files) */
(function (global) {
  let ctx = null;
  let muted = localStorage.getItem('chessyos_muted') === '1';
  let rainNode = null;
  let rainGain = null;

  function ensureCtx() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function tone(freq, dur = 0.08, type = 'square', vol = 0.08, slideTo = null) {
    if (muted) return;
    const ac = ensureCtx();
    if (!ac) return;
    const now = ac.currentTime;
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), now + dur);
    }
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(vol, now + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(g);
    g.connect(ac.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  const ChessyAudio = {
    isMuted: () => muted,
    toggleMute() {
      muted = !muted;
      localStorage.setItem('chessyos_muted', muted ? '1' : '0');
      if (muted && rainGain) rainGain.gain.value = 0;
      else if (!muted && rainGain) rainGain.gain.value = 0.14;
      return muted;
    },
    unlock: ensureCtx,
    blip(pitch = 620) {
      tone(pitch + Math.random() * 90, 0.035, 'square', 0.03);
    },
    confirm() {
      tone(523.25, 0.07, 'triangle', 0.08);
      setTimeout(() => tone(659.25, 0.07, 'triangle', 0.08), 65);
      setTimeout(() => tone(783.99, 0.14, 'triangle', 0.09), 130);
    },
    lock() {
      const notes = [392, 523.25, 659.25, 783.99, 1046.5];
      notes.forEach((n, i) => setTimeout(() => tone(n, 0.12, 'triangle', 0.08), i * 85));
    },
    pop(pitchFactor = 1) {
      tone(320 * pitchFactor, 0.065, 'sine', 0.16, 100 * pitchFactor);
    },
    click(high = false) {
      tone(high ? 1100 : 620, 0.025, 'triangle', 0.09, 260);
    },
    clack() {
      tone(190, 0.03, 'square', 0.05, 80);
      setTimeout(() => tone(920, 0.018, 'triangle', 0.05, 420), 10);
    },
    chime(idx = 0) {
      const pentatonic = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66];
      const f = pentatonic[idx % pentatonic.length];
      tone(f, 0.55, 'sine', 0.09);
    },
    win() {
      tone(523.25, 0.08, 'square', 0.07);
      setTimeout(() => tone(659.25, 0.08, 'square', 0.07), 70);
      setTimeout(() => tone(783.99, 0.08, 'square', 0.07), 140);
      setTimeout(() => tone(1046.5, 0.18, 'triangle', 0.09), 210);
    },
    lose() {
      tone(290, 0.14, 'sawtooth', 0.07, 190);
      setTimeout(() => tone(210, 0.22, 'sawtooth', 0.07, 110), 120);
    },
    tick(urgent = false) {
      tone(urgent ? 880 : 520, 0.03, 'square', urgent ? 0.05 : 0.025);
    },
    setRain(on) {
      if (!on) {
        if (rainNode) {
          try { rainNode.stop(); } catch (_) {}
          rainNode.disconnect();
          rainNode = null;
          rainGain = null;
        }
        return;
      }
      if (rainNode) return;
      const ac = ensureCtx();
      if (!ac) return;
      const bufferSize = ac.sampleRate * 2;
      const buffer = ac.createBuffer(1, bufferSize, ac.sampleRate);
      const data = buffer.getChannelData(0);
      let lastOut = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        data[i] = (lastOut + 0.04 * white) / 1.04;
        lastOut = data[i];
        data[i] *= 2.4;
      }
      const src = ac.createBufferSource();
      src.buffer = buffer;
      src.loop = true;

      const filter = ac.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 1100;

      const g = ac.createGain();
      g.gain.value = muted ? 0 : 0.14;

      src.connect(filter);
      filter.connect(g);
      g.connect(ac.destination);
      src.start();
      rainNode = src;
      rainGain = g;
    }
  };

  global.ChessyAudio = ChessyAudio;
})(window);
