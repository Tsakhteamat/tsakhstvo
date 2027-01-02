// Fills any element with data-i="<name>" with that icon. Shapes on a 24x24 grid.
const Icons = (() => {
  const SOLID = {
    play: 'M6 3.5v17l15-8.5z', // widget.css morphs it into the pause
    next: 'M4 4v16l11-8zM16.5 4H20v16h-3.5z',
    prev: 'M20 4v16L9 12zM4 4h3.5v16H4z',
    shuffle: 'M17 3l5 4.5-5 4.5V9h-2.3l-7.4 9H2v-3h4l7.4-9H17zM2 6h5.3l2.3 2.8-1.9 2.4L6 9H2zM14.3 13.1l1.6 1.9H17v-3l5 4.5-5 4.5v-3h-2.5l-2.1-2.5z',
    heart: 'M12 20.5C5 15.5 2.5 12 2.5 8.500A5 5 0 0 1 12 6.300A5 5 0 0 1 21.5 8.500C21.5 12 19 15.5 12 20.500z',
    grow: 'M13 3h8v8h-3V8.100L8.100 18H11v3H3v-8h3v2.900L15.900 6H13z',
    repeat: 'M17 2l5 4.5-5 4.5V8H6v5H3V5h14zM7 22l-5-4.5L7 13v3h11v-5h3v8H7z',
  };
  const LINE = {
    close: 'M6 6l12 12M18 6L6 18',
    minimize: 'M5 12h14',
    full: 'M14 4h6v6M20 4l-6.500 6.500M10 20H4v-6M4 20l6.500-6.500',
    window: 'M4 5h16v14H4zM4 9.5h16',
    shrink: 'M20 10h-6V4M14 10l6.500-6.500M4 14h6v6M10 14l-6.500 6.500',
    more: 'M9 6l6 6-6 6',
    speaker: 'M4 9.5h3.5L12 5.5v13L7.5 14.5H4zM15.5 9c1.7 1.7 1.7 4.3 0 6M18 6.5c3 3 3 8 0 11',
    help: 'M21.5 12a9.5 9.5 0 1 1-19 0a9.5 9.5 0 0 1 19 0M9.2 9.6a2.8 2.8 0 1 1 4.2 2.45c-.9.55-1.4 1.05-1.4 2.05M12 17.2v.1',
    note: 'M9 18V5l11-2v13M9 18a3 3 0 1 1-6 0a3 3 0 0 1 6 0M20 16a3 3 0 1 1-6 0a3 3 0 0 1 6 0',
    gear: 'M10.3 5L10.5 2.3L13.5 2.3L13.7 5L15.7 5.8L17.8 4.1L19.9 6.2L18.2 8.3L19 10.3L21.7 10.5L21.7 13.5L19 13.7L18.2 15.7L19.9 17.8L17.8 19.9L15.7 18.2L13.7 19L13.5 21.7L10.5 21.7L10.3 19L8.3 18.2L6.2 19.9L4.1 17.8L5.8 15.7L5 13.7L2.3 13.5L2.3 10.5L5 10.3L5.8 8.3L4.1 6.2L6.2 4.1L8.3 5.8zM14.9 12a2.9 2.9 0 1 1-5.8 0a2.9 2.9 0 0 1 5.8 0',
    plus: 'M12 5v14M5 12h14',
    down: 'M5 9l7 7 7-7',
    find: 'M10.5 17a6.5 6.5 0 1 0 0-13a6.5 6.5 0 0 0 0 13M15.5 15.500L21 21',
    muted: 'M4 9.5h3.5L12 5.5v13L7.5 14.5H4zM16 9.5l5 5M21 9.5l-5 5',
  };

  function set(el, name) {
    if (el.dataset.icon === name) return;
    el.dataset.icon = name;
    el.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"${LINE[name] ? ' class="line"' : ''}><path d="${LINE[name] || SOLID[name]}"/></svg>`;
  }
  document.querySelectorAll('[data-i]').forEach(el => set(el, el.dataset.i));

  const still = matchMedia('(prefers-reduced-motion: reduce)');
  function move(el, frames, duration) {
    if (!still.matches) el.firstElementChild.animate(frames, { duration, easing: 'cubic-bezier(.3,.7,.2,1)' });
  }
  const MOVES = {
    // the arrow leaves in the direction it points and comes in from the other side
    slip: (el, dir) => move(el, [{ transform: 'none', opacity: 1 }, { transform: `translateX(${dir * 10}px)`, opacity: 0, offset: 0.42 },
      { transform: `translateX(${-dir * 10}px)`, opacity: 0, offset: 0.43 }, { transform: 'none', opacity: 1 }], 440),
    flip: el => move(el, [{ transform: 'scaleY(1)' }, { transform: 'scaleY(-1)' }, { transform: 'scaleY(1)' }], 460),
    turn: el => move(el, [{ transform: 'rotate(0)' }, { transform: 'rotate(360deg)' }], 520),
    dip: el => move(el, [{ transform: 'scale(1)' }, { transform: 'scale(.65)' }, { transform: 'scale(1)' }], 220),
  };
  return { set, ...MOVES };
})();
