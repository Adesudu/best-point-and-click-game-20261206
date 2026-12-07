// audio.js — every sound is synthesized with WebAudio; the game ships no
// audio files. Sea wash and wind run underneath, a music box picks out a
// slow D-minor tune, and each puzzle beat gets its own small noise.

let ctx = null;
let master = null;
let muted = false;
let ambienceNodes = null;
let musicTimer = null;
let nextNoteAt = 0;
let melodyStep = 0;

// A slow music-box line in D minor, one note every two seconds or so,
// with rests where the sea can be heard. Frequencies in Hz.
const MELODY = [
  587.33, 0, 698.46, 880.0, 0, 783.99, 698.46, 0,
  587.33, 0, 523.25, 587.33, 0, 440.0, 0, 0,
  466.16, 0, 587.33, 698.46, 0, 659.25, 587.33, 0,
  523.25, 0, 440.0, 392.0, 0, 440.0, 0, 0,
];

export function audioReady() {
  return ctx !== null;
}

export function isMuted() {
  return muted;
}

export function setMuted(value) {
  muted = value;
  if (master) master.gain.value = muted ? 0 : 0.9;
}

// Must be called from a user gesture; safe to call again.
export function startAudio() {
  if (ctx) {
    if (ctx.state === "suspended") ctx.resume();
    return;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.9;
  master.connect(ctx.destination);
  startAmbience();
  nextNoteAt = ctx.currentTime + 1.2;
  musicTimer = setInterval(scheduleMusic, 400);
}

function noiseBuffer(seconds) {
  const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * seconds), ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < data.length; i++) {
    // Pinkish noise: white noise through a one-pole lowpass sounds like sea.
    const white = Math.random() * 2 - 1;
    last = last * 0.94 + white * 0.06;
    data[i] = last * 3.2;
  }
  return buffer;
}

function startAmbience() {
  const sea = ctx.createBufferSource();
  sea.buffer = noiseBuffer(4);
  sea.loop = true;
  const seaFilter = ctx.createBiquadFilter();
  seaFilter.type = "lowpass";
  seaFilter.frequency.value = 520;
  const seaGain = ctx.createGain();
  seaGain.gain.value = 0.16;
  // Waves breathe: a slow LFO swells and drops the wash.
  const swell = ctx.createOscillator();
  swell.frequency.value = 0.09;
  const swellDepth = ctx.createGain();
  swellDepth.gain.value = 0.07;
  swell.connect(swellDepth).connect(seaGain.gain);
  sea.connect(seaFilter).connect(seaGain).connect(master);
  sea.start();
  swell.start();

  const wind = ctx.createBufferSource();
  wind.buffer = noiseBuffer(3);
  wind.loop = true;
  wind.playbackRate.value = 0.7;
  const windFilter = ctx.createBiquadFilter();
  windFilter.type = "bandpass";
  windFilter.frequency.value = 640;
  windFilter.Q.value = 0.6;
  const windGain = ctx.createGain();
  windGain.gain.value = 0.028;
  const gust = ctx.createOscillator();
  gust.frequency.value = 0.05;
  const gustDepth = ctx.createGain();
  gustDepth.gain.value = 0.02;
  gust.connect(gustDepth).connect(windGain.gain);
  wind.connect(windFilter).connect(windGain).connect(master);
  wind.start();
  gust.start();

  ambienceNodes = { seaGain, windGain, windFilter };
}

// The storm leans in as the night deepens: louder wind, higher whistle.
export function setStormLevel(level) {
  if (!ctx || !ambienceNodes) return;
  const t = ctx.currentTime;
  ambienceNodes.windGain.gain.linearRampToValueAtTime(0.028 + level * 0.05, t + 2);
  ambienceNodes.windFilter.frequency.linearRampToValueAtTime(640 + level * 500, t + 2);
  ambienceNodes.seaGain.gain.linearRampToValueAtTime(0.16 + level * 0.05, t + 2);
}

function scheduleMusic() {
  if (!ctx || muted) return;
  while (nextNoteAt < ctx.currentTime + 1.0) {
    const freq = MELODY[melodyStep % MELODY.length];
    if (freq > 0) musicBoxNote(freq, nextNoteAt);
    melodyStep++;
    nextNoteAt += 1.9;
  }
}

function musicBoxNote(freq, at) {
  const osc = ctx.createOscillator();
  osc.type = "sine";
  osc.frequency.value = freq;
  const overtone = ctx.createOscillator();
  overtone.type = "sine";
  overtone.frequency.value = freq * 3.01;
  const gain = ctx.createGain();
  const overtoneGain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.exponentialRampToValueAtTime(0.055, at + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + 2.6);
  overtoneGain.gain.setValueAtTime(0.012, at);
  overtoneGain.gain.exponentialRampToValueAtTime(0.0001, at + 0.7);
  osc.connect(gain).connect(master);
  overtone.connect(overtoneGain).connect(master);
  osc.start(at);
  overtone.start(at);
  osc.stop(at + 2.8);
  overtone.stop(at + 0.8);
}

function tone({ type = "sine", from, to, seconds, volume = 0.12, delay = 0 }) {
  if (!ctx || muted) return;
  const at = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  osc.type = type;
  osc.frequency.setValueAtTime(from, at);
  if (to) osc.frequency.exponentialRampToValueAtTime(Math.max(20, to), at + seconds);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.exponentialRampToValueAtTime(volume, at + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + seconds);
  osc.connect(gain).connect(master);
  osc.start(at);
  osc.stop(at + seconds + 0.05);
}

function noiseBurst({ seconds, volume = 0.1, filterFreq = 1200, type = "bandpass", delay = 0 }) {
  if (!ctx || muted) return;
  const at = ctx.currentTime + delay;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer(Math.max(0.2, seconds));
  const filter = ctx.createBiquadFilter();
  filter.type = type;
  filter.frequency.value = filterFreq;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.exponentialRampToValueAtTime(volume, at + 0.03);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + seconds);
  src.connect(filter).connect(gain).connect(master);
  src.start(at);
  src.stop(at + seconds + 0.05);
}

export const sfx = {
  click() {
    tone({ type: "triangle", from: 660, to: 520, seconds: 0.07, volume: 0.05 });
  },
  step() {
    noiseBurst({ seconds: 0.09, volume: 0.03, filterFreq: 300, type: "lowpass" });
  },
  pickup() {
    tone({ from: 880, seconds: 0.35, volume: 0.07 });
    tone({ from: 1318, seconds: 0.5, volume: 0.05, delay: 0.09 });
  },
  refuse() {
    tone({ type: "triangle", from: 220, to: 185, seconds: 0.22, volume: 0.06 });
  },
  unlock() {
    noiseBurst({ seconds: 0.08, volume: 0.12, filterFreq: 2600 });
    tone({ type: "square", from: 180, to: 90, seconds: 0.16, volume: 0.05, delay: 0.07 });
    tone({ from: 1046, seconds: 0.4, volume: 0.05, delay: 0.16 });
  },
  drawer() {
    noiseBurst({ seconds: 0.45, volume: 0.08, filterFreq: 420, type: "lowpass" });
  },
  wrenchTurn() {
    for (let i = 0; i < 3; i++) {
      noiseBurst({ seconds: 0.16, volume: 0.09, filterFreq: 900 + i * 220, delay: i * 0.28 });
      tone({ type: "sawtooth", from: 140 + i * 30, to: 90, seconds: 0.2, volume: 0.03, delay: i * 0.28 });
    }
  },
  pour() {
    for (let i = 0; i < 6; i++) {
      tone({
        type: "sine",
        from: 420 - i * 28,
        to: 240 - i * 18,
        seconds: 0.22,
        volume: 0.045,
        delay: i * 0.17,
      });
    }
    noiseBurst({ seconds: 1.1, volume: 0.035, filterFreq: 800, type: "lowpass" });
  },
  door() {
    tone({ type: "sawtooth", from: 110, to: 70, seconds: 0.5, volume: 0.035 });
    noiseBurst({ seconds: 0.3, volume: 0.05, filterFreq: 500, type: "lowpass", delay: 0.35 });
  },
  stairs() {
    for (let i = 0; i < 5; i++) {
      noiseBurst({ seconds: 0.1, volume: 0.05, filterFreq: 260, type: "lowpass", delay: i * 0.16 });
    }
  },
  catPurr() {
    if (!ctx || muted) return;
    const at = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = "sawtooth";
    osc.frequency.value = 52;
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 220;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(0.07, at + 0.2);
    gain.gain.setValueAtTime(0.07, at + 1.1);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + 1.6);
    const tremble = ctx.createOscillator();
    tremble.frequency.value = 24;
    const trembleDepth = ctx.createGain();
    trembleDepth.gain.value = 0.03;
    tremble.connect(trembleDepth).connect(gain.gain);
    osc.connect(filter).connect(gain).connect(master);
    osc.start(at);
    tremble.start(at);
    osc.stop(at + 1.7);
    tremble.stop(at + 1.7);
  },
  gull() {
    tone({ type: "sawtooth", from: 1450, to: 980, seconds: 0.32, volume: 0.022 });
    tone({ type: "sawtooth", from: 1380, to: 920, seconds: 0.3, volume: 0.018, delay: 0.38 });
  },
  lighterStrike() {
    noiseBurst({ seconds: 0.06, volume: 0.14, filterFreq: 3400 });
    noiseBurst({ seconds: 0.5, volume: 0.05, filterFreq: 900, type: "lowpass", delay: 0.08 });
  },
  lampWhoosh() {
    noiseBurst({ seconds: 1.6, volume: 0.16, filterFreq: 600, type: "lowpass" });
    tone({ from: 293.66, seconds: 2.4, volume: 0.06, delay: 0.25 });
    tone({ from: 440, seconds: 2.4, volume: 0.05, delay: 0.4 });
    tone({ from: 587.33, seconds: 2.8, volume: 0.05, delay: 0.55 });
    tone({ from: 880, seconds: 3.0, volume: 0.035, delay: 0.7 });
  },
  boatHorn() {
    tone({ type: "sawtooth", from: 98, seconds: 1.8, volume: 0.07 });
    tone({ type: "sawtooth", from: 147, seconds: 1.8, volume: 0.045 });
    tone({ type: "sawtooth", from: 98, seconds: 1.2, volume: 0.05, delay: 2.1 });
  },
  thunder() {
    noiseBurst({ seconds: 2.6, volume: 0.14, filterFreq: 110, type: "lowpass" });
  },
  objectiveLit() {
    tone({ from: 1046, seconds: 0.6, volume: 0.05 });
    tone({ from: 1568, seconds: 0.8, volume: 0.04, delay: 0.12 });
  },
};
