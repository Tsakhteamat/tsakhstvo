// Parts of the settings pages. A control with `refresh` gets class "live": the page calls it whenever
// the settings change (settings.js).
const Controls = (() => {
  // h('div', { class: 'x', onclick }, child, 'text', null, [more])
  function h(tag, props, ...kids) {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(props || {})) {
      if (k === 'class') e.className = v;
      else if (k.startsWith('on') || k in e) e[k] = v;
      else e.setAttribute(k, v);
    }
    e.append(...kids.flat().filter(x => x != null && x !== false));
    return e;
  }
  const live = (el, refresh) => { el.classList.add('live'); el.refresh = refresh; refresh(); return el; };
  const icon = name => { const e = h('span', { class: 'icon' }); Icons.set(e, name); return e; };

  // ---------- hints ----------
  const body = document.getElementById('body');
  const tip = h('div', { class: 'tip', role: 'tooltip' });
  function showTip(at, text) {
    tip.textContent = text;
    if (!tip.isConnected) body.append(tip);
    const B = body.getBoundingClientRect(), A = at.getBoundingClientRect(), w = tip.offsetWidth, above = A.top - B.top - tip.offsetHeight - 6;
    tip.style.left = Math.max(10, Math.min(B.width - w - 10, A.left + A.width / 2 - B.left - w / 2)) + 'px';
    tip.style.top = (above > 8 ? above : A.bottom - B.top + 6) + 'px';
    tip.classList.add('on');
  }
  const hideTip = () => tip.classList.remove('on');
  // a name; the hint shows on its question mark
  function label(name, hint) {
    if (!hint) return h('span', { class: 'k' }, name);
    const q = icon('help');
    q.classList.add('q');
    q.onpointerenter = () => showTip(q, hint);
    q.onpointerleave = hideTip;
    return h('span', { class: 'k' }, name, q);
  }

  // ---------- what a change led to, for a few seconds at the bottom of the widget ----------
  const noteBox = h('div', { class: 'tip note', role: 'status' });
  let noteTimer = null;
  function note(text) {
    noteBox.textContent = text;
    if (!noteBox.isConnected) body.append(noteBox);
    noteBox.classList.add('on');
    clearTimeout(noteTimer);
    noteTimer = setTimeout(() => noteBox.classList.remove('on'), 5000);
  }

  // ---------- controls ----------
  // flip: the slider runs the other way than the value
  function slider({ name, hint = '', min, max, step = 0.01, show = v => Math.round(v * 100) + '%', flip = false, get, set }) {
    const value = h('span', { class: 'v' });
    const range = h('input', { type: 'range', min, max, step, 'aria-label': name, 'aria-description': hint });
    const turn = v => (flip ? Math.round((min + max - v) * 100) / 100 : v);
    range.oninput = () => set(turn(Number(range.value)));
    // without the focus the keys belong to the player again
    range.onpointerup = () => range.blur();
    return live(h('div', { class: 'set' }, label(name, hint), value, range), () => {
      const v = get();
      range.value = turn(v);
      value.textContent = show(v);
      range.style.setProperty('--fill', (Number(range.value) - min) / (max - min) * 100 + '%');
    });
  }
  function choice({ name, hint = '', options, get, set }) {
    const words = options.map(([v, text]) => h('button', { class: 'word', onclick: () => set(v) }, text));
    return live(h('div', { class: 'set', role: 'group', 'aria-label': name, 'aria-description': hint }, label(name, hint), h('div', { class: 'choices' }, words)),
      () => { const cur = get(); words.forEach((b, i) => b.setAttribute('aria-pressed', options[i][0] === cur)); });
  }
  function toggle({ name, hint = '', get, set }) {
    const value = h('span', { class: 'v' });
    const row = h('button', { class: 'set', 'aria-description': hint, onclick: () => set(!get()) }, label(name, hint), value);
    return live(row, () => {
      const on = !!get();
      row.setAttribute('aria-pressed', on);
      value.textContent = on ? 'Увімкнено' : 'Вимкнено';
    });
  }
  function field({ name, hint, value = '', max, onInput }) {
    const input = h('input', { type: 'text', class: 'field', maxLength: max, spellcheck: false, value, 'aria-label': name });
    input.oninput = () => onInput?.(input.value);
    input.onkeydown = e => { if (e.key === 'Enter') input.blur(); };
    const row = h('div', { class: 'set' }, label(name, hint), input);
    row.input = input;
    return row;
  }
  // deletes only on the second click; leaving the button takes the question back
  function sure(text, action) {
    let asked = false;
    const b = h('button', { class: 'plain' });
    const ask = on => { asked = on; b.textContent = on ? 'Точно видалити?' : text(); };
    b.onclick = () => { if (!asked) return ask(true); ask(false); action(); };
    b.onpointerleave = () => ask(false);
    return live(b, () => ask(asked));
  }

  // 1 трек, 2 треки, 5 треків
  function songs(n) {
    const d = n % 10, h = n % 100;
    return `${n} ${d === 1 && h !== 11 ? 'трек' : d >= 2 && d <= 4 && (h < 12 || h > 14) ? 'треки' : 'треків'}`;
  }

  return { h, live, icon, label, hideTip, note, slider, choice, toggle, field, sure, songs };
})();
