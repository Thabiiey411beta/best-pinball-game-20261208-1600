// Sound for Neon Nova Pinball: every effect is synthesised with WebAudio, so
// the game ships no audio files and makes no network request. The context is
// created on the first user gesture; until then the game stays silent.
export function createSound() {
  let ctx = null;
  let muted = false;
  let lastPlay = 0;

  function ensure() {
    if (!ctx) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return null;
      ctx = new AudioContext();
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, seconds, type, gain, slideTo) {
    if (muted) return;
    const ac = ensure();
    if (!ac) return;
    const now = ac.currentTime;
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = type || 'square';
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + seconds);
    g.gain.setValueAtTime(gain || 0.12, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + seconds);
    osc.connect(g);
    g.connect(ac.destination);
    osc.start(now);
    osc.stop(now + seconds + 0.02);
  }

  function noise(seconds, gain) {
    if (muted) return;
    const ac = ensure();
    if (!ac) return;
    const now = ac.currentTime;
    const len = Math.floor(ac.sampleRate * seconds);
    const buffer = ac.createBuffer(1, len, ac.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ac.createBufferSource();
    src.buffer = buffer;
    const g = ac.createGain();
    g.gain.setValueAtTime(gain || 0.15, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + seconds);
    src.connect(g);
    g.connect(ac.destination);
    src.start(now);
  }

  return {
    unlock() {
      ensure();
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    flip() {
      tone(180, 0.06, 'square', 0.08, 320);
    },
    bumper() {
      tone(520, 0.09, 'sine', 0.16, 880);
    },
    sling() {
      tone(300, 0.07, 'triangle', 0.12, 520);
    },
    target() {
      tone(660, 0.08, 'square', 0.1, 660);
    },
    lane() {
      tone(740, 0.12, 'sine', 0.12, 1180);
    },
    ramp() {
      tone(440, 0.3, 'sine', 0.14, 1320);
    },
    jackpot() {
      tone(523, 0.12, 'square', 0.14);
      setTimeout(() => tone(659, 0.12, 'square', 0.14), 110);
      setTimeout(() => tone(784, 0.22, 'square', 0.16), 220);
    },
    launch() {
      noise(0.18, 0.12);
      tone(220, 0.18, 'sawtooth', 0.08, 660);
    },
    drain() {
      tone(330, 0.5, 'sawtooth', 0.12, 82);
    },
    save() {
      tone(587, 0.1, 'sine', 0.12);
      setTimeout(() => tone(880, 0.18, 'sine', 0.12), 100);
    },
    nova() {
      [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.14, 'square', 0.12), i * 90));
    },
    multiball() {
      [392, 523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.13, 'sawtooth', 0.1), i * 80));
    },
    over() {
      [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.25, 'triangle', 0.12), i * 160));
    },
    tick() {
      const now = Date.now();
      if (now - lastPlay < 90) return;
      lastPlay = now;
      tone(1200, 0.03, 'square', 0.05);
    },
  };
}
