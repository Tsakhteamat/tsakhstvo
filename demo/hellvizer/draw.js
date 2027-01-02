// Pixel renderers. Everything is drawn on a small canvas that pixels.js copies enlarged, so every "pixel"
// here is a chunky square on screen. wide: a long low canvas, where the wave looks different.
// Each canvas needs a painter of its own: peaks and embers live on from frame to frame.
const barSize = { stride: 3, w: 2 }; // bar spacing / width in canvas pixels, set from settings
function createDraw() {
  const peaks = new Float32Array(2048); // one per bar; the whole of a wide screen has ~700

  const rampColor = (T, v) => T.ramp[Math.max(0, Math.min(T.ramp.length - 1, Math.floor(v * T.ramp.length)))];
  // bass at index 0 -> map a position 0..1 to a band, skipping the very top where little happens
  const bandAt = f => audio.bands[Math.min(BANDS - 1, Math.floor(f * BANDS * 0.82))];

  function px(x, X, Y, c, s = 1) { x.fillStyle = c; x.fillRect(Math.round(X), Math.round(Y), s, s); }

  function line(x, x0, y0, x1, y1, c) {
    x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
    const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
    let err = dx + dy;
    x.fillStyle = c;
    for (;;) {
      x.fillRect(x0, y0, 1, 1);
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * err;
      if (e2 >= dy) { err += dy; x0 += sx; }
      if (e2 <= dx) { err += dx; y0 += sy; }
    }
  }

  // ---------- BARS ----------
  // mirrored up/down around a center line, or standing on the bottom edge (floor): then only the upper half
  // is there, twice as high, and the lower one falls outside of the canvas
  function bars(x, w, h, wide, T, t, floor) {
    const { stride: S, w: BW } = barSize, n = Math.floor(w / S);
    const mid = floor ? h : Math.round(h / 2), maxH = mid * 0.95;
    for (let i = 0; i < n; i++) {
      const v = bandAt(i / n);
      const bh = Math.max(1, Math.round(v * maxH));
      for (let y = 0; y < bh; y++) {
        x.fillStyle = rampColor(T, y / maxH);
        x.fillRect(i * S, mid - 1 - y, BW, 1);
        x.fillRect(i * S, mid + y, BW, 1);
      }
      peaks[i] = Math.max(peaks[i] - 0.25, bh);
      x.fillStyle = T.peak;
      x.fillRect(i * S, Math.round(mid - 2 - peaks[i]), BW, 1);
      x.fillRect(i * S, Math.round(mid + 1 + peaks[i]), BW, 1);
    }
  }

  // ---------- WAVE ----------
  function wave(x, w, h, wide, T) {
    const W = audio.wave;
    if (wide) {
      // dim spectrum behind the line
      const n = Math.floor(w / 3);
      for (let i = 0; i < n; i++) {
        const k = i < n / 2 ? i : n - 1 - i, bh = Math.round(bandAt(k / (n / 2)) * h * 0.85);
        x.fillStyle = T.dim;
        for (let y = 0; y < bh; y += 2) x.fillRect(i * 3, h - 1 - y, 2, 1);
      }
    }
    const mid = h / 2, amp = h * 0.42;
    let py = null;
    for (let X = 0; X < w; X++) {
      const v = Math.max(-1, Math.min(1, W[Math.floor(X / w * W.length)]));
      const Y = mid + v * amp;
      // glow copy offset by one pixel in the second accent
      if (py !== null) line(x, X - 1, py + 1, X, Y + 1, T.accent2);
      if (py !== null) line(x, X - 1, py, X, Y, rampColor(T, 0.55 + Math.abs(v) * 0.5));
      py = Y;
    }
  }

  // ---------- PARTICLES ("Жар") ----------
  // embers rising from the bottom. Kick -> a burst of embers and a glow along the bottom (the main hit),
  // snare -> a faint line sweeping up, hats -> a few single sparks, melody -> more embers between the hits
  // and a wind that sways them
  const embers = [], lines = []; // ember { x, y, vx, vy, life 1 -> 0, age s }, line { y, life, k }
  let carry = 0, lastKick = 0, lastSnare = 0, lastHat = 0, lastT = 0;
  const rnd = (a, b) => a + Math.random() * (b - a);
  function spawn(w, h, vy, n) {
    for (let i = 0; i < n && embers.length < 400; i++) {
      embers.push({ x: rnd(0, w), y: h - 1, vx: rnd(-6, 6), vy: -vy * rnd(0.6, 1.2), life: 1, age: rnd(0.8, 1.6) });
    }
  }
  function particlesMode(x, w, h, wide, T, t) {
    const dt = Math.min(100, t - lastT || 16);
    lastT = t;
    const strip = w / h > 3, scale = h / 100; // speeds are set for a 100 px tall canvas
    carry += dt / 1000 * (strip ? 8 : 6 + audio.melody * 18);
    spawn(w, h, (strip ? 14 : 16) * scale, Math.floor(carry));
    carry %= 1;
    if (audio.kick > lastKick + 0.15) spawn(w, h, (strip ? 70 : 110) * scale, Math.round(12 + audio.kick * 45));
    lastKick = audio.kick;
    if (audio.snare > lastSnare + 0.1) lines.push({ y: h - 1, life: 1, k: audio.snare });
    lastSnare = audio.snare;

    // glow along the bottom with the kick
    const gh = Math.max(1, Math.round(h * (0.06 + audio.kick * 0.45)));
    const g = x.createLinearGradient(0, h, 0, h - gh);
    g.addColorStop(0, T.accent); g.addColorStop(1, T.accent + '00');
    x.globalAlpha = Math.min(1, 0.2 + audio.kick * 0.8);
    x.fillStyle = g; x.fillRect(0, h - gh, w, gh);
    x.globalAlpha = 1;

    const wind = Math.sin(t / 1300) * (4 + audio.tone * 14) * scale;
    for (let i = embers.length - 1; i >= 0; i--) {
      const e = embers[i];
      e.x += (e.vx * scale + wind) * dt / 1000;
      e.y += e.vy * dt / 1000;
      e.vy *= Math.exp(-dt / 900);
      e.life -= dt / 1000 / e.age;
      if (e.life <= 0 || e.y < -2) { embers.splice(i, 1); continue; }
      px(x, e.x, e.y, e.life > 0.8 ? '#FFFFFF' : e.life > 0.5 ? T.peak : e.life > 0.25 ? T.accent : T.accent2);
    }
    for (let i = lines.length - 1; i >= 0; i--) {
      const l = lines[i];
      l.y -= dt / 1000 * h * 3;
      l.life -= dt / 330;
      if (l.life <= 0 || l.y < 0) { lines.splice(i, 1); continue; }
      x.globalAlpha = l.life * 0.5 * l.k;
      x.fillStyle = T.peak; x.fillRect(0, Math.round(l.y), w, 1);
      x.globalAlpha = 1;
    }
    if (audio.hat > lastHat + 0.3) {
      for (let i = 0; i < Math.round(audio.hat * 3); i++) embers.push({ x: rnd(0, w), y: rnd(0, h), vx: 0, vy: -4 * scale, life: 0.9, age: 0.12 });
    }
    lastHat = audio.hat;
  }

  const MODES = { bars, wave, particles: particlesMode };

  // played: 0..1 when the visual also shows the place in the track; floor: the bars stand on the bottom edge
  function draw(x, w, h, mode, wide, T, t, { played = null, floor = false } = {}) {
    x.clearRect(0, 0, w, h);
    (MODES[mode] || bars)(x, w, h, wide, T, t, floor);
    if (played != null) paintAhead(x, w, h, played, { ahead: T.dim, ground: mode === 'particles' && T.accent });
  }

  // spinning pixel vinyl, used when there is no cover art
  function cover(x, T, spin, s) {
    const m = (s - 1) / 2, R = s / 2 - 0.1;
    x.clearRect(0, 0, s, s);
    const cols = [T.ramp[0], T.ramp[1], T.ramp[2], T.dim];
    for (let i = 0; i < s; i++) for (let j = 0; j < s; j++) {
      const dx = i - m, dy = j - m, d = Math.hypot(dx, dy);
      if (d > R) continue;
      let c;
      if (d < R * 0.26) c = T.void;
      else if (d > R - 1) c = T.peak;
      else {
        const a = (Math.atan2(dy, dx) + spin) / (Math.PI * 2);
        c = cols[((Math.floor(a * 8) % 4) + 4) % 4];
      }
      x.fillStyle = c; x.fillRect(i, j, 1, 1);
    }
  }

  return { draw, cover };
}
