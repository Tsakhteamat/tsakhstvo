// The look the widget wears right now. Another theme flows in: colors, corners, frame, glow and the size
// of the pixels change together. Everything else (a slider, an edited color) shows at once.
const Look = (() => {
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const ease = q => (q < 0.5 ? 4 * q ** 3 : 1 - (2 - 2 * q) ** 3 / 2);
  let now = null, colors = null, name = '', flow = null;

  function paint(look) {
    now = look;
    colors = drawColors(look.colors);
    Shell.setLook(look);
  }
  function step() {
    const q = Math.min(1, (performance.now() - flow.since) / flow.ms);
    const { from, to } = flow;
    if (q === 1) flow = null;
    paint(q < 1 ? blendLook(from, to, ease(q)) : to);
    if (flow) requestAnimationFrame(step);
  }

  return {
    get now() { return now; },
    get colors() { return colors; },
    // `id` names the theme: the look only flows (for ms) when it is another one than before
    show(look, id, ms) {
      const other = id !== name;
      name = id;
      if (other && ms && now && !still.matches) {
        if (!flow) requestAnimationFrame(step);
        flow = { from: now, to: look, since: performance.now(), ms };
      } else if (flow) flow.to = look;
      else paint(look);
    },
    // a click is answered by a ring of the theme's color that runs from its tile across the widget
    ring(tile, color) {
      if (still.matches) return;
      const body = document.getElementById('body'), B = body.getBoundingClientRect(), T = tile.getBoundingClientRect();
      const x = T.left + T.width / 2 - B.left, y = T.top + T.height / 2 - B.top;
      const d = 2.3 * Math.hypot(Math.max(x, B.width - x), Math.max(y, B.height - y));
      const ring = document.createElement('i');
      ring.className = 'ring';
      Object.assign(ring.style, { left: x - d / 2 + 'px', top: y - d / 2 + 'px', width: d + 'px', height: d + 'px' });
      ring.style.setProperty('--ring', color);
      body.append(ring);
      ring.animate([{ transform: 'scale(.04)', opacity: 0.55 }, { transform: 'scale(1)', opacity: 0 }],
        { duration: 850, easing: 'cubic-bezier(.2,.6,.3,1)' }).onfinish = () => ring.remove();
      tile.animate([{ transform: 'scale(1)' }, { transform: 'scale(.93)', offset: 0.3 }, { transform: 'none' }], { duration: 320, easing: 'ease-out' });
    },
  };
})();
