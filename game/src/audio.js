// Starlight Survey — sound, synthesised live.
// One job: every beep and sweep from one WebAudio context. No audio files,
// no network; the mute key silences all of it.

export function createAudio() {
  return {
    ctx: null,
    muted: false,
    lastTick: 0,
  };
}

function ensureContext(audio) {
  if (audio.ctx) {
    if (audio.ctx.state === 'suspended') audio.ctx.resume();
    return audio.ctx;
  }
  const Ctor = window.AudioContext || window.webkitAudioContext;
  if (!Ctor) return null;
  audio.ctx = new Ctor();
  return audio.ctx;
}

function blip(audio, freq, duration, type, gainValue, slideTo) {
  if (audio.muted) return;
  const ctx = ensureContext(audio);
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type || 'sine';
  osc.frequency.setValueAtTime(freq, ctx.currentTime);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + duration);
  gain.gain.setValueAtTime(gainValue || 0.06, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + duration);
}

export function sfxThrust(audio) {
  if (audio.muted) return;
  const ctx = ensureContext(audio);
  if (!ctx) return;
  const now = ctx.currentTime;
  if (now - (audio.lastThrust || 0) < 0.12) return;
  audio.lastThrust = now;
  blip(audio, 90, 0.1, 'sawtooth', 0.015, 70);
}

export function sfxScanTick(audio, progress) {
  const now = performance.now();
  if (now - audio.lastTick < 260) return;
  audio.lastTick = now;
  blip(audio, 520 + progress * 420, 0.09, 'sine', 0.045);
}

export function sfxDiscovery(audio) {
  blip(audio, 523, 0.16, 'triangle', 0.09);
  window.setTimeout(() => blip(audio, 659, 0.16, 'triangle', 0.09), 110);
  window.setTimeout(() => blip(audio, 784, 0.28, 'triangle', 0.09), 220);
}

export function sfxPickup(audio) {
  blip(audio, 880, 0.12, 'sine', 0.07, 1320);
}

export function sfxAlarm(audio) {
  blip(audio, 220, 0.22, 'square', 0.05, 180);
}

export function sfxBump(audio) {
  blip(audio, 140, 0.18, 'sawtooth', 0.08, 60);
}

export function sfxWin(audio) {
  const notes = [523, 659, 784, 1047];
  notes.forEach((freq, i) => {
    window.setTimeout(() => blip(audio, freq, 0.3, 'triangle', 0.09), i * 140);
  });
}

export function toggleMute(audio) {
  audio.muted = !audio.muted;
  return audio.muted;
}
