// Turns the analysis frames from the backend (system audio, WASAPI loopback, see src-tauri/src/audio.rs)
// into what the renderers use: smoothed auto-gained bands, a waveform, drum pulses, the melody and a dB level.
// The built-in player is heard through the speakers, so loopback covers it too; `source` only says
// which one the widget should present.
const BANDS = 96;
const audio = {
  bands: new Float32Array(BANDS),  // 0..1, smoothed
  wave: new Float32Array(512),     // -1..1, auto-gained
  kick: 0,                         // 0..1 pulses on drum hits (beat engine, src-tauri/src/beat.rs)
  snare: 0,
  hat: 0,
  melody: 0,                       // 0..1 loudness of everything that is not drums
  tone: 0,                         // 0..1 how high the melody sounds
  bpm: 0,
  confidence: 0,                   // 0..1 how sure the tempo is
  bass: 0,                         // 0..1 continuous low-end energy, fast envelope
  level: 0,                        // 0..1 overall loudness
  db: -Infinity,
  ready: false,                    // frames are arriving
  source: 'system',                // 'system' | 'player'
  error: null,                     // system capture problem
  // user settings: band gain, kick pulse height, 0..1 how slowly bars fall back
  config: { gain: 1, kick: 1, smoothing: 0.5 },
};

(() => {
  let frame = null, frameAt = 0, used = null;
  let bandPeak = 0.4, wavePeak = 0.1, lastTick = 0, lastBassAt = 0;
  const bassEnvelope = createBassEnvelope(), pulses = createPulses();

  window.viz.onAudio(f => {
    frame = f;
    frameAt = performance.now();
    // right away, not in the next display frame: two frames can arrive between two of those
    if (f.beat) pulses.frame(f.beat);
  });

  function tick(now) {
    const dt = Math.min(100, now - lastTick || 16);
    lastTick = now;
    // time-based decay so the pulses look the same at any frame rate
    pulses.tick(dt);
    audio.kick = pulses.kick * audio.config.kick;
    audio.snare = pulses.snare;
    audio.hat = pulses.hat;
    audio.melody = pulses.melody;
    audio.tone = pulses.tone;
    audio.bpm = pulses.bpm;
    audio.confidence = pulses.confidence;
    audio.ready = !!frame && now - frameAt < 1000;
    if (!audio.ready) {
      // decay to rest when there is no input
      for (let i = 0; i < BANDS; i++) audio.bands[i] *= 0.9;
      audio.wave.fill(0); audio.level *= 0.9; audio.bass *= 0.9; audio.db = -Infinity;
      return;
    }
    const fresh = frame !== used; // the display can refresh faster than frames arrive
    used = frame;

    // bands + slow auto-gain so quiet and loud tracks both fill the widget
    const raw = frame.bands;
    let frameMax = 0;
    for (let b = 0; b < BANDS; b++) frameMax = Math.max(frameMax, raw[b]);
    bandPeak = Math.max(frameMax, bandPeak * 0.997, 0.35);
    const release = 0.06 + 0.24 * (1 - audio.config.smoothing); // 0.5 -> 0.18, the old fixed value
    for (let b = 0; b < BANDS; b++) {
      const v = Math.min(1, raw[b] / bandPeak * audio.config.gain);
      const cur = audio.bands[b];
      audio.bands[b] = cur + (v - cur) * (v > cur ? 0.6 : release); // fast attack, slow release
    }

    // waveform auto-gain
    const W = frame.wave;
    let wMax = 0;
    for (let i = 0; i < W.length; i++) wMax = Math.max(wMax, Math.abs(W[i]));
    wavePeak = Math.max(wMax, wavePeak * 0.995, 0.02);
    for (let i = 0; i < audio.wave.length; i++) audio.wave[i] = (W[i] || 0) / wavePeak;

    audio.db = frame.rms > 0 ? 20 * Math.log10(frame.rms) : -Infinity;
    audio.level += (Math.min(1, frame.rms / Math.max(wavePeak * 0.5, 0.01)) - audio.level) * 0.3;

    // bass envelope from the raw low end (40..150 Hz), once per analysis frame: it is tuned per frame,
    // not per display refresh
    if (fresh) {
      audio.bass = bassEnvelope(frame.bass, Math.min(100, now - lastBassAt || 16));
      lastBassAt = now;
    }
  }

  audio.setSource = name => { audio.source = name; };
  audio.tick = tick;
})();
