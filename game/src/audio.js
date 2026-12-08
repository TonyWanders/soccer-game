// Sound: the small synthesized stadium (whistle, kicks, crowd, post).
import { G } from './state.js';

// ---------- sound: small synthesized stadium ----------
export let audio = null;
export function ensureAudio() {
  if (audio || G.muted) return;
  try { audio = new (window.AudioContext || window.webkitAudioContext)(); } catch { audio = null; }
}
export function tone(freq, dur, type, gain, slideTo) {
  if (!audio || G.muted) return;
  const t = audio.currentTime;
  const osc = audio.createOscillator();
  const g = audio.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(audio.destination);
  osc.start(t);
  osc.stop(t + dur);
}
export function noiseBurst(dur, gain, filterFreq) {
  if (!audio || G.muted) return;
  const t = audio.currentTime;
  const buffer = audio.createBuffer(1, Math.floor(audio.sampleRate * dur), audio.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  const src = audio.createBufferSource();
  src.buffer = buffer;
  const filter = audio.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = filterFreq;
  const g = audio.createGain();
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(filter).connect(g).connect(audio.destination);
  src.start(t);
}
export function sndWhistle(long) {
  if (!audio || G.muted) return;
  const t = audio.currentTime;
  const osc = audio.createOscillator();
  const g = audio.createGain();
  const lfo = audio.createOscillator();
  const lfoGain = audio.createGain();
  osc.type = 'square';
  osc.frequency.value = 2350;
  lfo.frequency.value = 38;
  lfoGain.gain.value = 260;
  lfo.connect(lfoGain).connect(osc.frequency);
  g.gain.setValueAtTime(0.045, t);
  g.gain.setValueAtTime(0.045, t + (long ? 0.75 : 0.28));
  g.gain.exponentialRampToValueAtTime(0.0001, t + (long ? 0.9 : 0.4));
  osc.connect(g).connect(audio.destination);
  osc.start(t); lfo.start(t);
  osc.stop(t + 1); lfo.stop(t + 1);
}
export function sndKick(power) { tone(120 - power * 40, 0.12, 'sine', 0.16 + power * 0.14, 45); noiseBurst(0.06, 0.05, 700); }
export function sndCheer() { noiseBurst(2.4, 0.22, 1100); noiseBurst(1.8, 0.14, 1800); tone(523, 0.5, 'triangle', 0.05); }
export function sndPost() { tone(1180, 0.5, 'sine', 0.12, 900); }
export function sndClick() { tone(660, 0.07, 'triangle', 0.06); }

export function silenceAudio() { audio = null; }
