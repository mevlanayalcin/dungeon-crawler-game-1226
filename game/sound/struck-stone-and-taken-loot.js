// Sounds made on the spot with WebAudio, no files: a struck blow, a hurt, a low grunt when a monster
// takes something up, a crash for a smash and a falling tone for the stair.

let ctx = null;

function tone(freq, dur, type = 'sine', gain = 0.12, slide = 0) {
  if (!ctx) return;
  const t = ctx.currentTime;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(ctx.destination);
  o.start(t);
  o.stop(t + dur);
}

function noise(dur, gain = 0.15) {
  if (!ctx) return;
  const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
  const d = buf.getChannelData(0);
  let s = 7;
  for (let i = 0; i < d.length; i++) { s = (s * 16807) % 2147483647; d[i] = ((s / 2147483647) * 2 - 1) * (1 - i / d.length); }
  const src = ctx.createBufferSource(), g = ctx.createGain();
  src.buffer = buf;
  g.gain.value = gain;
  src.connect(g).connect(ctx.destination);
  src.start();
}

export function wakeSound() {
  if (!ctx && window.AudioContext) ctx = new AudioContext();
}

export function soundFor(events) {
  for (const e of events) {
    if (e.type === 'hit') e.to === 'player' ? tone(120, 0.25, 'sawtooth', 0.1, -60) : tone(300, 0.12, 'square', 0.07, -140);
    else if (e.type === 'pickup') tone(90, 0.4, 'triangle', 0.14, 40);
    else if (e.type === 'smash') noise(0.35, 0.2);
    else if (e.type === 'death') tone(200, 0.5, 'sawtooth', 0.08, -150);
    else if (e.type === 'blast') noise(0.5, 0.16);
  }
}

export function stairSound() {
  tone(440, 0.9, 'sine', 0.08, -330);
}
