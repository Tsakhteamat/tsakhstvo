// Drum pulses for the renderers from the backend's beat engine (src-tauri/src/beat.rs). A pulse jumps
// up on a hit and decays over time. Its height is the hit's strength (0.6..1 from the drum network, how
// sure it is): a hit always shows. Hits are shown as they come, never predicted from the tempo: breakbeats
// put kicks off the beat, and a pulse on the beat clock lands where the track has none.
function createPulses({ kickMs = 140, snareMs = 180, hatMs = 80, melodyMs = 250 } = {}) {
  const p = { kick: 0, snare: 0, hat: 0, melody: 0, tone: 0, bpm: 0, confidence: 0 };
  let melodyTarget = 0, toneTarget = 0;

  // one frame of the beat engine
  p.frame = b => {
    if (b.kick > 0) p.kick = Math.max(p.kick, b.kick);
    if (b.snare > 0) p.snare = Math.max(p.snare, b.snare);
    if (b.hat > 0) p.hat = Math.max(p.hat, b.hat);
    melodyTarget = b.melody;
    toneTarget = b.tone;
    p.bpm = b.bpm;
    p.confidence = b.confidence;
  };

  // time-based decay (ms) so the pulses look the same at any frame rate; melody and tone glide
  p.tick = dt => {
    p.kick *= Math.exp(-dt / kickMs);
    p.snare *= Math.exp(-dt / snareMs);
    p.hat *= Math.exp(-dt / hatMs);
    const glide = 1 - Math.exp(-dt / melodyMs);
    p.melody += (melodyTarget - p.melody) * glide;
    p.tone += (toneTarget - p.tone) * glide;
  };
  return p;
}

// Continuous bass energy 0..1 for the renderers, from the same raw bass (one call per analysis frame).
// The raw value is in dB and comes from only a few FFT bins, so it is noisy frame to frame:
// - averaged over the last few frames;
// - measured between a fast-rising floor and the peak, because loud music keeps the dB value near
//   the top (dividing by the peak alone left the envelope stuck around 0.9);
// - never over less than `minRange` (about 20 dB), so on a quiet track noise is not blown up to
//   the full swing.
function createBassEnvelope({ average = 2, minRange = 0.3, attack = 0.5, release = 0.1, peakMs = 4000, floorMs = 800 } = {}) {
  const recent = [];
  let peak = 0.3, floor = null, env = 0;
  return function step(bass, dt) {
    recent.push(bass);
    if (recent.length > average) recent.shift();
    const x = recent.reduce((a, b) => a + b, 0) / recent.length;
    peak = Math.max(x, peak * Math.exp(-dt / peakMs), 0.3);
    floor = floor === null ? x : Math.min(x, floor + (peak - floor) * (1 - Math.exp(-dt / floorMs)));
    const v = Math.max(0, Math.min(1, (x - floor) / Math.max(minRange, peak - floor)));
    env += (v - env) * (v > env ? attack : release);
    return env;
  };
}

if (typeof module !== 'undefined') module.exports = { createPulses, createBassEnvelope };
