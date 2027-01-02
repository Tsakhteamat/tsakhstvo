// Steady pixels. The visual is drawn on a small canvas and copied to the visible one with every "pixel"
// exactly k screen dots wide. When the widget is resized, pixels are added at the edges; the ones already
// there keep their size and place. (CSS scaling would stretch them by a fraction and they would wobble.)

// how many pixels of k dots cover a place of W x H dots; an even height keeps the middle line on a pixel edge
function pixelGrid(W, H, k) {
  return { w: Math.max(1, Math.ceil(W / k)), h: 2 * Math.max(1, Math.ceil(H / k / 2)) };
}
// where the small picture goes: its left edge stays put; it is centered, or stands on the bottom edge
function pixelOffset(H, h, k, bottom) {
  return bottom ? H - h * k : Math.round((H - h * k) / 2);
}

// The visual as the line of the track: what is still ahead, right of part (0..1), takes one color.
// ground: a row of pixels along the bottom, for a visual that leaves nothing to see in silence
function paintAhead(x, w, h, part, { ahead, ground }) {
  x.globalCompositeOperation = 'destination-over';
  if (ground) { x.fillStyle = ground; x.fillRect(0, h - 1, w, 1); }
  x.globalCompositeOperation = 'source-atop';
  const from = Math.round(w * part);
  x.fillStyle = ahead;
  x.fillRect(from, 0, w - from, h);
  x.globalCompositeOperation = 'source-over';
}

function createSurface(canvas) {
  const low = document.createElement('canvas'), lowCtx = low.getContext('2d'), ctx = canvas.getContext('2d');
  let W = 0, H = 0, k = 1, bottom = false;

  function copy() {
    if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
    else ctx.clearRect(0, 0, W, H);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(low, 0, pixelOffset(H, low.height, k, bottom), low.width * k, low.height * k);
  }
  function measure() {
    W = Math.max(1, Math.round(canvas.offsetWidth * devicePixelRatio));
    H = Math.max(1, Math.round(canvas.offsetHeight * devicePixelRatio));
  }
  // between two frames of the visual the last picture is only copied again, never stretched
  new ResizeObserver(() => { measure(); copy(); }).observe(canvas);
  measure();

  return {
    // px: size of a pixel in CSS px; paint(ctx, w, h, wide) draws the visual; floor: it stands on the bottom edge
    draw(px, mode, paint, floor = false) {
      k = Math.max(1, Math.round(px * devicePixelRatio));
      const { w, h } = pixelGrid(W, H, k);
      if (low.width !== w || low.height !== h) { low.width = w; low.height = h; }
      const wide = w / h > 3.2 && mode !== 'bars';
      bottom = wide || floor || mode === 'particles';
      paint(lowCtx, w, h, wide);
      copy();
    },
  };
}

if (typeof module !== 'undefined') module.exports = { pixelGrid, pixelOffset, paintAhead };
