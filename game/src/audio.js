// All sound is synthesized with WebAudio — no audio files, no network.
// The context is created lazily on the first user gesture.

let ctx = null;
let master = null;
let muted = false;

export function ensureAudio() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.5;
  master.connect(ctx.destination);
}

export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.5;
  return muted;
}

function tone(freq, dur, { type = 'sine', gain = 0.2, slideTo = null, delay = 0 } = {}) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noiseBurst(dur, { gain = 0.15, freq = 900, delay = 0 } = {}) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = freq;
  const g = ctx.createGain();
  g.gain.value = gain;
  src.connect(filter).connect(g).connect(master);
  src.start(t0);
}

export const sfx = {
  cast()    { noiseBurst(0.35, { gain: 0.12, freq: 1400 }); tone(620, 0.3, { type: 'sine', gain: 0.05, slideTo: 240 }); },
  splash()  { noiseBurst(0.28, { gain: 0.22, freq: 620 }); tone(210, 0.22, { gain: 0.08, slideTo: 90 }); },
  nibble()  { tone(880, 0.07, { type: 'triangle', gain: 0.1 }); },
  bite()    { tone(1180, 0.12, { type: 'triangle', gain: 0.2 }); tone(1560, 0.16, { type: 'triangle', gain: 0.18, delay: 0.09 }); noiseBurst(0.2, { gain: 0.16, freq: 800 }); },
  hook()    { tone(340, 0.18, { type: 'square', gain: 0.07, slideTo: 720 }); },
  reelTick(){ tone(1500 + Math.random() * 500, 0.03, { type: 'square', gain: 0.03 }); },
  surge()   { noiseBurst(0.4, { gain: 0.18, freq: 420 }); tone(140, 0.4, { gain: 0.1, slideTo: 70 }); },
  snap()    { noiseBurst(0.12, { gain: 0.3, freq: 2600 }); tone(900, 0.3, { type: 'sawtooth', gain: 0.06, slideTo: 120 }); },
  escape()  { tone(520, 0.4, { gain: 0.1, slideTo: 180 }); noiseBurst(0.3, { gain: 0.12, freq: 500, delay: 0.1 }); },
  catchFish(rarityStars = 1) {
    const base = [523, 659, 784, 1046, 1318];
    for (let i = 0; i < 2 + rarityStars; i++) {
      tone(base[Math.min(i, base.length - 1)], 0.34, { type: 'triangle', gain: 0.16, delay: i * 0.11 });
    }
    noiseBurst(0.45, { gain: 0.14, freq: 700 });
  },
  coin()    { tone(1568, 0.1, { type: 'square', gain: 0.05 }); tone(2093, 0.22, { type: 'square', gain: 0.05, delay: 0.07 }); },
  buy()     { tone(784, 0.12, { type: 'triangle', gain: 0.14 }); tone(1175, 0.24, { type: 'triangle', gain: 0.14, delay: 0.1 }); },
  denied()  { tone(196, 0.22, { type: 'square', gain: 0.06 }); },
  perfect() { tone(1318, 0.14, { type: 'triangle', gain: 0.16 }); tone(1760, 0.3, { type: 'triangle', gain: 0.16, delay: 0.1 }); },
  dayEnd()  { [392, 523, 659, 784].forEach((f, i) => tone(f, 0.6, { type: 'triangle', gain: 0.12, delay: i * 0.22 })); },
};
