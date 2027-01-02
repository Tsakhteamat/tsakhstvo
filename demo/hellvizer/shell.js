// The widget as an object on the desktop: its form and place inside the window, pulling the corner,
// dragging, outline, open pages, and what fades while nobody touches it.
const Shell = (() => {
  const W = document.getElementById('w'), body = document.getElementById('body'), frame = document.getElementById('frame'), grip = document.getElementById('grip');
  let geo = null, look = null, resizing = null, onFormat = null;
  const pages = new Set(); // open ones: 'music', 'settings'; both at once only in the wings and in a wide enough window

  // ---------- place ----------
  const state = () => (pages.size > 1 ? 'both' : [...pages][0] || 'closed'); // as layouts.rs calls them
  const box = () => geo[state()];
  function put({ x, y, w, h }) {
    Object.assign(W.style, { left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px' });
    if (!pages.size) W.style.setProperty('--closed-h', h + 'px');
    if (W.dataset.layout !== 'stage') return;
    if (pages.size > 1 && !roomForBoth(w)) { pages.delete('music'); showPages(); }
    const { paper, bar } = stageAt(w, geo.format, pages.size);
    W.style.setProperty('--paper', paper + 'px');
    W.dataset.bar = bar;
  }
  const roomForBoth = (w = box().w) => W.dataset.layout === 'wings' || W.dataset.layout === 'stage' && stageAt(w, geo.format, 2).both;
  function place(animate) {
    if (!geo || resizing) return;
    W.classList.toggle('anim', !!animate);
    W.style.setProperty('--closed-h', geo.closed.h + 'px');
    put(box());
    reportHits();
  }
  // The window ignores the mouse except over these places; the backend watches the cursor (hover_loop).
  // While the corner is pulled the mouse can be anywhere.
  function reportHits() {
    const b = box();
    window.viz.setHitRects([resizing ? [0, 0, 1e5, 1e5] : [b.x, b.y, b.w, b.h]], pages.size > 0);
  }
  function setGeometry(g) {
    const from = geo;
    geo = g;
    // the form is only for the widget: the mini bar looks the same in all of them, and so do the window and the whole screen
    const layout = { mini: 'mini', window: 'stage', full: 'stage' }[g.format] || g.form;
    if (from && (W.dataset.layout !== layout || from.format !== g.format)) change();
    W.dataset.format = g.format;
    W.dataset.layout = layout;
    if (pages.size > 1 && !roomForBoth()) { pages.delete('music'); showPages(); }
    place(false);
    if (from?.format !== g.format) onFormat?.(g.format);
  }
  window.viz.onGeometry(setGeometry);
  // Another form or format has its own place on the screen, and the window and its page never move in the same
  // instant: the widget goes out and comes back there.
  function change() {
    W.classList.remove('anim');
    W.animate([{ opacity: 0 }, { opacity: 0, offset: 0.3 }, { opacity: 1 }], { duration: 300, easing: 'ease-out' });
  }

  function showPages() {
    // data-shown stays when the page closes: it is still seen while the widget folds up
    if (pages.size) { W.dataset.open = [...pages].join(' '); W.dataset.shown = [...pages].at(-1); } else delete W.dataset.open;
    document.querySelectorAll('[data-page]').forEach(b => b.setAttribute('aria-expanded', pages.has(b.dataset.page)));
  }
  // opens a page or closes the open one
  function toggle(name) {
    if (!pages.delete(name)) {
      if (!roomForBoth()) pages.clear();
      pages.add(name);
    }
    showPages();
    place(geo?.format !== 'mini'); // the bar has one size: a page only goes away with the old format
    wake();
  }

  // ---------- outline ----------
  function paintFrame() {
    if (!look) return;
    const { shape } = look, cut = shape.kind === 'cut', r = shape.radius;
    body.style.borderRadius = cut ? '0' : r + 'px';
    body.style.clipPath = cut ? cutPolygon(r) : '';
    W.style.setProperty('--border', shape.border + 'px');
    W.style.setProperty('--grip-in', (cut ? r / 2 : r > 14 ? r * 0.25 : 0) + 'px');
    frame.innerHTML = frameSvg(W.offsetWidth, W.offsetHeight, shape, look.colors);
  }
  new ResizeObserver(paintFrame).observe(W);

  // ---------- pulling the corner ----------
  grip.addEventListener('pointerdown', async e => {
    if (e.button !== 0 || resizing) return;
    const from = { ...box() }, start = { x: e.clientX, y: e.clientY };
    grip.setPointerCapture(e.pointerId);
    resizing = { from, w: from.w, h: from.h, limits: null };
    W.classList.remove('anim');
    reportHits();
    const clamp = (v, i) => Math.max(resizing.limits.min[i], Math.min(resizing.limits.max[i], v));
    const move = m => {
      if (!resizing?.limits) return;
      resizing.w = Math.round(clamp(from.w + m.clientX - start.x, 0));
      resizing.h = Math.round(clamp(from.h + m.clientY - start.y, 1));
      put({ ...from, w: resizing.w, h: resizing.h });
    };
    const end = () => {
      if (!resizing) return;
      grip.removeEventListener('pointermove', move);
      const { w, h } = resizing;
      resizing = null;
      window.viz.resizeEnd(state(), w, h); // the answer is a new geometry
      wake();
    };
    grip.addEventListener('pointermove', move);
    grip.addEventListener('lostpointercapture', end, { once: true });
    const limits = await window.viz.resizeBegin(state());
    if (resizing) resizing.limits = limits;
  });

  // ---------- dragging ----------
  W.addEventListener('pointerdown', e => {
    if (e.button !== 0 || geo.format === 'full' || e.target.closest('button, input, #progress, #grip, #page')) return;
    // the visual of the mini bar moves the track, so the bar itself is only moved by its handle
    if (geo.format === 'mini' && !e.target.closest('#handle')) return;
    window.viz.dragStart(state());
  });

  // ---------- rest ----------
  let hovered = false, restTimer = null, restSince = Infinity;
  const REST_AFTER = 1200, STILL_AFTER = 3000; // ms: the mouse left / the mouse does not move
  function rest() {
    const busy = resizing || pages.size || document.querySelector(':focus-visible') || (hovered && document.querySelector('#w :is(button, input, #progress):hover'));
    if (busy) restTimer = setTimeout(rest, 700);
    else { W.classList.add('quiet'); restSince = performance.now(); }
  }
  function wake() {
    W.classList.remove('quiet');
    restSince = Infinity;
    clearTimeout(restTimer);
    restTimer = setTimeout(rest, hovered ? STILL_AFTER : REST_AFTER);
  }
  window.viz.onHover(on => { hovered = on; wake(); });
  for (const name of ['pointermove', 'pointerdown', 'wheel', 'keydown']) window.addEventListener(name, wake, { passive: true });

  return {
    toggle, wake,
    has: name => pages.has(name),
    get pages() { return [...pages]; },
    get format() { return geo?.format || 'widget'; },
    onFormat(cb) { onFormat = cb; },
    // how long the widget has been left alone, ms; 0 = it is not
    get restedFor() { return Math.max(0, performance.now() - restSince); },
    setLook(next) {
      look = next;
      for (const [name, v] of Object.entries(lookVars(look))) document.documentElement.style.setProperty('--' + name, v);
      W.classList.toggle('sharp', look.sharp);
      paintFrame();
    },
    setRest(what) { W.dataset.rest = what; },
    // from the settings, for the start: later changes come as events. Zeros = the window is not placed yet
    setGeometry(g) { if (!geo && g?.window.w) setGeometry(g); },
  };
})();
