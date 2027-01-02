// The settings page of the widget: "Вигляд", "Звук" and "Інше", and what is new in the versions. Every control writes straight to the
// settings (store.js), so the widget itself is the preview.
const SettingsPage = (() => {
  const { h, live, icon, label, note, slider, choice, toggle, field, sure, songs } = Controls;
  const root = document.getElementById('settings');
  const get = key => () => Settings.get()[key];
  const set = key => value => Settings.set({ [key]: value });
  const range = key => { const [min, max] = Settings.get().ranges[key]; return { min, max, get: get(key), set: set(key) }; };

  // ---------- trying on: a tile under the mouse shows on the widget before it is chosen ----------
  const tried = { mode: null, theme: null }; // theme: { skin, theme }
  let onTry = () => {};
  function tryOn(patch) { Object.assign(tried, patch); onTry(); }

  // ---------- tiles with a live visual ----------
  const canvases = new Map(); // canvas -> { surface, px, mode(), paint(ctx, w, h, wide, t) }, the ones on the page
  const seen = new Set();     // of them, the ones scrolled into view
  const watcher = new IntersectionObserver(list => list.forEach(e => (e.isIntersecting ? seen.add(e.target) : seen.delete(e.target))), { root });
  function onCanvas(picture) {
    const c = h('canvas');
    canvases.set(c, { surface: null, ...picture });
    watcher.observe(c);
    return c;
  }
  function picture(mode, colors) {
    const { draw } = createDraw();
    return onCanvas({ px: 2, mode, paint: (x, w, height, wide, t) => draw(x, w, height, mode(), wide, colors(), t) });
  }
  function dropPictures(box) {
    for (const c of box.querySelectorAll('canvas')) { watcher.unobserve(c); canvases.delete(c); seen.delete(c); }
  }
  function draw(t) {
    for (const c of seen) {
      const p = canvases.get(c);
      p.surface ||= createSurface(c);
      p.surface.draw(p.px, p.mode(), (x, w, height, wide) => p.paint(x, w, height, wide, t));
    }
  }
  function tile({ name, pic, isOn, wear, choose }) {
    const b = h('button', { class: 'tile' }, h('div', { class: 'pic' }, pic), h('span', null, name));
    if (wear) {
      b.onpointerenter = () => tryOn(wear);
      b.onpointerleave = () => tryOn({ mode: null, theme: null });
    }
    b.onclick = () => choose(b.firstElementChild);
    return isOn ? live(b, () => b.setAttribute('aria-pressed', isOn())) : b;
  }

  // ---------- "Вигляд" ----------
  const MODES = [['bars', 'Бари'], ['wave', 'Хвиля'], ['particles', 'Жар']];
  const curMode = () => tried.mode || Settings.get().mode;
  const modeTiles = () => h('div', { class: 'tiles modes' }, MODES.map(([id, name]) => tile({
    name, pic: picture(() => id, () => Look.colors), isOn: () => Settings.get().mode === id, wear: { mode: id },
    choose: () => { tried.mode = null; Settings.set({ mode: id }); },
  })));

  let shownSkin = null, worn = ''; // whose themes are listed, and the skin in use: not always the same one
  const isMine = () => Settings.get().skin === MY_SKIN;
  const skins = () => {
    const all = Settings.get().skins, mine = all.find(k => k.id === MY_SKIN);
    return [all[0], mine || { id: MY_SKIN, name: 'Мої теми', themes: [] }, ...all.slice(1).filter(k => k !== mine)];
  };
  const listedSkin = () => skins().find(k => k.id === shownSkin) || skins()[0];

  // a tile wears the corners and the frame of its theme, scaled down
  function dress(c, { colors, style: st }) {
    const r = Math.round(st.radius / 2.4), b = Math.min(3, Math.ceil(st.border * 0.6));
    Object.assign(c.style, {
      background: colors.bg,
      borderRadius: st.corners === 'round' ? r + 'px' : st.corners === 'layout' ? '' : '0',
      clipPath: st.corners === 'cut' ? cutPolygon(r) : '',
      outline: b ? `${b}px ${st.borderStyle} ${colors.accent}` : '', outlineOffset: -b + 'px',
    });
  }
  function themeTile(skin, { id, name }) {
    const theme = () => themeOf(Settings.get(), skin, id);
    const c = picture(curMode, () => drawColors(theme().colors));
    live(c, () => { if (theme()) dress(c, theme()); });
    return tile({
      name, pic: c, wear: { theme: { skin, theme: id } },
      isOn: () => Settings.get().skin === skin && Settings.get().theme === id,
      choose(pic) {
        tried.theme = null;
        if (Settings.get().skin === skin && Settings.get().theme === id) return;
        Look.ring(pic, theme().colors.accent);
        Settings.set({ skin, theme: id });
      },
    });
  }
  function skinBox() {
    let drawn = '';
    const names = h('div', { class: 'packs' }), themes = h('div', { class: 'tiles themes' });
    const add = h('button', { class: 'word', onclick: () => window.viz.importSkin() }, 'Додати з файлу');
    const box = h('div', null, h('div', { class: 'skins' },
      h('h3', null, label('Скін', 'Скін це набір тем. Тема міняє кольори, кути, рамку, світіння і шрифт назви треку.')), names, add), themes);
    return live(box, () => {
      const s = Settings.get();
      if (s.skin !== worn) { worn = s.skin; shownSkin = worn; }
      const skin = listedSkin();
      const key = JSON.stringify([skin.id, skins().map(k => [k.id, k.name]), skin.themes.map(t => [t.id, t.name])]);
      if (key === drawn) return;
      drawn = key;
      dropPictures(themes);
      names.replaceChildren(...skins().map(k => h('button', { class: 'word', 'aria-pressed': k.id === skin.id, onclick: () => { shownSkin = k.id; refresh(); } }, k.name)));
      themes.replaceChildren(...skin.themes.map(t => themeTile(skin.id, t)),
        ...(skin.id === MY_SKIN ? [tile({ name: 'Нова', pic: icon('plus'), choose: () => Settings.edit(null, { copy: true }) })] : []));
      themes.lastElementChild?.querySelector('.icon')?.parentElement.classList.add('new');
      if (tried.theme) tryOn({ theme: null }); // its tile is gone and cannot tell that the mouse left
    });
  }

  // small drawings of the forms (settings.css)
  const FORMS = [['panel', 'Панель'], ['canvas', 'Полотно'], ['wings', 'Крила']];
  function formTiles() {
    const box = h('div', { class: 'tiles forms' }, FORMS.map(([id, name]) => tile({
      name, pic: h('div', { class: 'screen ' + id }, h('i'), h('i'), h('i')),
      isOn: () => Settings.get().layout === id, choose: () => Settings.set({ layout: id }),
    })));
    let worn = null;
    return live(box, () => {
      const id = Settings.get().layout;
      // another form gives the page another height, what was just clicked stays in view
      if (worn && worn !== id) requestAnimationFrame(() => box.scrollIntoView({ block: 'nearest' }));
      worn = id;
    });
  }

  // ---------- "Розширено": the user's own theme ----------
  const current = () => themeOf(Settings.get());
  const styleOf = key => () => current().style[key];
  const setStyle = key => value => Settings.edit(t => { t.style[key] = value; });
  const PICKS = [['bg', 'Фон'], ['accent', 'Головний колір'], ['accent2', 'Другий колір'], ['text', 'Текст']];
  const px = v => (v ? v + ' px' : 'Немає');
  const when = (row, visible) => live(h('div', null, row), function () { row.parentElement.hidden = !visible(); });

  function colorPicks() {
    return h('div', { class: 'colors' }, PICKS.map(([key, name]) => {
      const input = h('input', { type: 'color', 'aria-label': name });
      input.oninput = () => Settings.edit(t => { t.colors = derivePalette({ ...t.colors, [key]: input.value.toUpperCase() }); });
      return h('label', null, live(input, () => { input.value = current().colors[key].toLowerCase(); }), h('span', null, name));
    }));
  }
  const styleControls = () => [
    choice({ name: 'Кути', options: [['layout', 'Звичайні'], ['square', 'Прямі'], ['cut', 'Зрізані'], ['round', 'Круглі']], get: styleOf('corners'), set: setStyle('corners') }),
    when(slider({ name: 'Розмір кутів', min: 4, max: 24, step: 1, show: px, get: styleOf('radius'), set: setStyle('radius') }), () => ['cut', 'round'].includes(current().style.corners)),
    slider({ name: 'Рамка', min: 0, max: 6, step: 1, show: px, get: styleOf('border'), set: setStyle('border') }),
    when(choice({
      name: 'Лінія рамки', options: [['solid', 'Суцільна'], ['dashed', 'Пунктир'], ['double', 'Подвійна']], get: styleOf('borderStyle'),
      // two lines need room for the gap between them
      set: v => Settings.edit(t => { t.style.borderStyle = v; if (v === 'double') t.style.border = Math.max(3, t.style.border); }),
    }), () => current().style.border > 0),
    slider({ name: 'Світіння', min: 0, max: 1, step: 0.05, show: v => (v ? Math.round(v * 100) + '%' : 'Немає'), get: styleOf('glow'), set: setStyle('glow') }),
    choice({ name: 'Шрифт назви треку', options: [['plain', 'Звичайний'], ['mono', 'Моно'], ['pixelify', 'Піксельний']], get: styleOf('font'), set: setStyle('font') }),
  ];
  function themeName() {
    const row = field({ name: 'Назва теми', max: 40, onInput: v => Settings.edit(t => { t.name = v.trim() || 'Без назви'; }) });
    live(row.input, () => { if (row.input !== document.activeElement && isMine()) row.input.value = current().name; });
    return row;
  }
  // a skin to share says what it is called, who made it and what others may do with it
  function shareBox() {
    const name = field({ name: 'Назва скіна', max: 40, value: 'Мої теми' }), author = field({ name: 'Автор', max: 40 });
    const license = field({ name: 'Ліцензія', max: 40, value: 'CC-BY-4.0', hint: 'Що іншим можна робити з твоїми темами. CC-BY-4.0 дозволяє все, якщо вказати автора.' });
    const save = h('button', { class: 'plain' }, 'Зберегти файл');
    const form = h('div', { hidden: true }, name, author, license, save);
    save.onclick = async () => {
      const [n, a, l] = [name, author, license].map(r => r.input.value.trim());
      if (!n || !a || !l) return note('Заповни назву, автора й ліцензію, без них скін не збережеться.');
      await Settings.flush();
      window.viz.exportMySkin({ name: n, author: a, license: l });
    };
    const open = h('button', { class: 'plain', onclick: () => { form.hidden = !form.hidden; } }, 'Зберегти мої теми як скін');
    return h('div', null, open, form);
  }
  function removeSkin() {
    const { id } = listedSkin();
    window.viz.deleteSkin(id).then(() => { shownSkin = Settings.get().skin; refresh(); }, e => note('Скін не видалився: ' + e));
  }
  const installed = () => { const k = listedSkin(); return !k.builtin && k.id !== MY_SKIN; };
  const themeTools = () => [
    when(themeName(), isMine),
    when(sure(() => 'Видалити тему', () => Settings.remove()), isMine),
    when(shareBox(), () => listedSkin().id === MY_SKIN && listedSkin().themes.length > 0),
    when(sure(() => `Видалити скін «${listedSkin().name}»`, removeSkin), installed),
  ];

  function pixelSize() {
    // a theme that brings its own size keeps it to itself; otherwise the size is the user's, for all themes
    const change = v => (isMine() || current().style.vizPixel != null ? setStyle('vizPixel')(v) : Settings.set({ pixel: v }));
    return slider({ ...range('pixel'), name: 'Розмір пікселя', step: 1, show: px, get: () => current().style.vizPixel ?? Settings.get().pixel, set: change });
  }
  let advanced = false;
  function lookPage() {
    const more = h('div', { class: 'more' },
      pixelSize(),
      choice({ name: 'Товщина барів', hint: 'Діє лише на візуал «Бари».', options: [['thin', 'Тонкі'], ['normal', 'Звичайні'], ['wide', 'Широкі']], get: get('barWidth'), set: set('barWidth') }),
      slider({ ...range('opacity'), name: 'Прозорість фону', hint: 'Що більше, то краще крізь віджет видно робочий стіл.', flip: true, show: v => Math.round((1 - v) * 100) + '%' }),
      choice({ name: 'Фон меню', hint: 'На чому лежать музика й налаштування в Крилах, у вікні й на весь екран. Колір береться з теми.', options: [['black', 'Чорний'], ['soft', 'Ледь помітний'], ['color', 'Кольоровий']], get: get('menu'), set: set('menu') }),
      h('div', { class: 'set' }, label('Своя тема', 'Зміниш колір чи стиль готової теми, і в «Моїх темах» з’явиться її копія. Сама тема лишиться як була.')),
      colorPicks(), styleControls(), themeTools());
    const fold = h('div', { class: 'fold' }, more);
    const button = h('button', { class: 'advanced' }, 'Розширено', icon('down'));
    const show = () => { fold.classList.toggle('open', advanced); fold.inert = !advanced; button.setAttribute('aria-expanded', advanced); };
    button.onclick = () => { advanced = !advanced; show(); if (advanced) follow(button); };
    show();
    return h('div', { class: 'scroll look' }, h('h3', null, 'Візуал'), modeTiles(), skinBox(), h('h3', null, 'Форма віджета'), formTiles(), button, fold, resetButton(['mode', 'skin', 'theme', 'pixel', 'barWidth', 'opacity', 'menu']));
  }
  // scrolls along while the section unfolds, so what opens is in view
  function follow(button) {
    const box = button.parentElement, since = performance.now(), from = box.scrollTop;
    const way = button.getBoundingClientRect().top - box.getBoundingClientRect().top;
    const step = () => {
      const k = Math.min(1, (performance.now() - since) / 480);
      box.scrollTop = from + way * (1 - (1 - k) ** 3);
      if (k < 1 && advanced && box.isConnected) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  // ---------- "Звук" ----------
  const soundPage = () => h('div', { class: 'scroll' },
    slider({ ...range('sensitivity'), name: 'Чутливість до звуку', hint: 'Наскільки високо стрибають бари. Додай, якщо музика тиха. Зменш, якщо все впирається в стелю.' }),
    slider({ ...range('kick'), name: 'Реакція на бочку', hint: 'Бочка це низький удар, що тримає ритм. Більше значення, і «Жар» сильніше на нього відгукується. Удари шукає маленька нейромережа: на брейкорі вона влучає найкраще, на інших жанрах може помилятись.' }),
    slider({ ...range('smoothing'), name: 'Плавність руху', hint: 'Менше, і бари падають різко. Більше, і вони опускаються повільно.' }),
    resetButton(['sensitivity', 'kick', 'smoothing']));

  // ---------- "Інше" ----------
  const Updates = createUpdate(window.viz, e => note('Не оновилося: ' + (e?.message || e)));
  const updateWord = document.getElementById('update'), newsWord = document.getElementById('news');
  let unread = false;
  updateWord.onclick = () => Updates.go();
  Updates.onChange(({ version, loading }) => {
    updateWord.hidden = !version;
    updateWord.textContent = loading == null ? 'Оновити' : loading + '%';
    updateWord.title = version ? 'Нова версія ' + version : '';
    tellNews();
    if (root.isConnected) refresh();
  });
  // after an update a word in the top row leads to what is new, until it has been read. A version that waits to
  // be installed has that place first
  function tellNews(s) {
    if (s) unread = s.seenVersion !== s.version;
    newsWord.hidden = !!Updates.state.version || !unread;
  }
  newsWord.onclick = () => {
    if (!Shell.has('settings')) togglePage('settings');
    open('news');
  };
  function versionRow() {
    const word = h('button', { class: 'word', onclick: () => Updates.go() });
    live(word, () => { word.textContent = Updates.text; });
    return h('div', { class: 'set' }, label('Версія ' + Settings.get().version, 'Нові версії програма бере зі своєї сторінки на GitHub. Встановлює лише тоді, коли натиснеш, і сама відкриється знову.'),
      h('div', { class: 'choices' }, h('button', { class: 'word', onclick: () => open('news') }, 'Що нового'), word));
  }
  const KEYS = [['Пробіл', 'Грати або пауза'], ['← →', 'На 5 секунд'], ['1 2 3', 'Візуал'], ['T', 'Наступна тема'], ['P', 'Музика'], ['Ctrl F', 'Пошук музики'], ['S', 'Налаштування'], ['Esc', 'Згорнути']];
  function folders() {
    const list = h('div');
    const rows = live(list, () => {
      const known = new Map(Library.folders.map(f => [f.path, f]));
      list.replaceChildren(...(Settings.get().musicFolders || []).map(path => {
        const f = known.get(path), remove = h('button', { class: 'remove', title: 'Прибрати зі списку', 'aria-label': 'Прибрати зі списку ' + path, onclick: () => window.viz.removeMusic(path) });
        Icons.set(remove, 'close');
        return h('div', { class: 'folder' }, h('span', { class: 'path', title: path }, path),
          h('span', { class: 'v' }, !f ? 'Дивлюся…' : f.available ? songs(f.count) : 'Недоступна'), remove);
      }));
    });
    window.viz.lookAtMusic();
    return h('div', { class: 'folders' },
      h('div', { class: 'set' }, label('Папки з музикою', 'Треки з усіх папок ідуть одним списком. Хрестик прибирає папку зі списку, самі файли лишаються на диску.'),
        h('button', { class: 'word', onclick: () => window.viz.addMusic() }, 'Додати папку')), rows);
  }
  function keyList() {
    const state = h('span', { class: 'v' }, 'Показати');
    const list = h('div', { hidden: true }, KEYS.map(([k, what]) => h('div', { class: 'set' }, h('span', { class: 'v' }, k), h('span', { class: 'v' }, what))));
    const row = h('button', { class: 'set', onclick: () => { list.hidden = !list.hidden; state.textContent = list.hidden ? 'Показати' : 'Сховати'; } },
      label('Гарячі клавіші', 'Працюють, коли віджет активний. Спершу клікни по ньому.'), state);
    return [row, list];
  }
  const otherPage = () => h('div', { class: 'scroll' },
    folders(),
    choice({ name: 'Що видно без мишки', hint: 'Забираєш мишку з віджета, і зайве зникає. Тут вибираєш, що лишиться. Повернеш мишку, і все з’явиться знову.', options: [['cover', 'Трек і кнопки'], ['clean', 'Лише візуал']], get: get('rest'), set: set('rest') }),
    toggle({ name: 'Поверх усіх вікон', hint: 'Для віджета й міні-бара. Вікно й весь екран поводяться, як звичайна програма.', get: get('alwaysOnTop'), set: set('alwaysOnTop') }),
    toggle({ name: 'Не реагувати на мишку', hint: 'Коли закриєш налаштування, кліки проходитимуть крізь віджет на те, що під ним. У вікні й на весь екран не діє. Вимкнути можна в меню значка Hellvizer біля годинника.', get: get('clickThrough'), set: set('clickThrough') }),
    toggle({ name: 'Хрестик ховає в трей', hint: 'Програма працює далі, а клік по її значку біля годинника повертає віджет. Вимкни, і хрестик закриватиме її зовсім. Вийти завжди можна з меню значка.', get: get('closeToTray'), set: set('closeToTray') }),
    toggle({ name: 'Запускати разом з Windows', get: get('openAtLogin'), set: set('openAtLogin') }),
    choice({ name: 'Кадрів на секунду', hint: '30 менше навантажує комп’ютер, 60 виглядає плавніше. «Без меж» малює так часто, як оновлюється монітор.', options: [[30, '30'], [60, '60'], [0, 'Без меж']], get: get('fps'), set: set('fps') }),
    keyList(),
    versionRow(),
    resetButton(['rest', 'alwaysOnTop', 'clickThrough', 'closeToTray', 'openAtLogin', 'fps']));

  // ---------- "Що нового": every version is a few bars, the higher the more it matters (changelog.js) ----------
  const GO = {
    mini: ['Спробувати', () => window.viz.setFormat('mini')],
    look: ['Вибрати', () => open('look')],
    other: ['Налаштувати', () => open('other')],
  };
  const GROW_MS = 420, still = matchMedia('(prefers-reduced-motion: reduce)');
  function versionBars(weight, isOn = () => false) {
    let since = null;
    const c = onCanvas({
      px: 3, mode: () => 'particles', // stands on the bottom edge
      paint(x, w, height, wide, t) {
        since ??= still.matches ? -Infinity : t;
        const T = Look.colors, on = isOn(), color = on ? null : c.closest('button:hover') ? T.accent : T.dim;
        paintVersion(x, w, height, weight, {
          ramp: T.ramp, color, cap: on ? T.peak : color,
          grown: i => 1 - (1 - Math.max(0, Math.min(1, (t - since) / GROW_MS - i * 0.06))) ** 3,
        });
      },
    });
    return c;
  }
  function newsPage() {
    let shown = CHANGELOG.at(-1);
    const text = h('div', { class: 'scroll look' });
    const spectrum = h('div', { class: 'versions' }, CHANGELOG.map(v => {
      const b = h('button', { title: WEIGHTS[v.weight], onclick: () => { shown = v; show(); } }, versionBars(v.weight, () => shown === v), h('span', null, v.version.split('-').at(-1)));
      return live(b, () => b.setAttribute('aria-pressed', shown === v));
    }), versionBars(0));
    // a plain wheel only goes up and down, and the row has no scrollbar
    spectrum.addEventListener('wheel', e => { spectrum.scrollLeft += e.deltaX || e.deltaY; }, { passive: true });
    function show() {
      text.replaceChildren(
        h('div', { class: 'about' }, h('h3', null, label(WEIGHTS[shown.weight], 'Що вищий бар, то важливіше оновлення.')), h('span', { class: 'v' }, shown.version)),
        ...shown.changes.map(({ name, text, go }) => h('div', { class: 'change' }, h('b', null, name), go && h('button', { class: 'word', onclick: GO[go][1] }, GO[go][0]), h('p', null, text))));
      text.scrollTop = 0;
      refresh();
    }
    show();
    requestAnimationFrame(() => { spectrum.scrollLeft = spectrum.scrollWidth; }); // the newest are at the end
    if (unread) Settings.set({ seenVersion: Settings.get().version });
    return h('div', { class: 'news' }, spectrum, text);
  }

  // ---------- back to the defaults, and once more to what was before ----------
  function resetButton(keys) {
    const pick = s => Object.fromEntries(keys.map(k => [k, s[k]]));
    let undo = null, wasDefault = true;
    const b = h('button', { class: 'plain', onclick: () => {
      const to = undo || Settings.get().defaults, next = undo ? null : pick(Settings.get());
      undo = next;
      Settings.set(pick(to));
    } });
    return live(b, () => {
      const s = Settings.get(), isDefault = keys.every(k => s[k] === s.defaults[k]);
      if (wasDefault && !isDefault) undo = null; // something was changed by hand since
      wasDefault = isDefault;
      b.textContent = undo ? 'Повернути як було' : 'Стандартні налаштування';
      b.disabled = isDefault && !undo;
    });
  }

  // ---------- the page ----------
  const SUBS = [['look', 'Вигляд', lookPage], ['sound', 'Звук', soundPage], ['other', 'Інше', otherPage]];
  let sub = 'look', last = 'look'; // what is open; the part to come back to
  const scrolled = {}; // how far down each part was left
  root.addEventListener('scroll', e => { if (sub === last && e.target.classList.contains('scroll')) scrolled[sub] = e.target.scrollTop; }, true);
  function refresh() { for (const e of root.querySelectorAll('.live')) e.refresh(); }
  function open(name = last) {
    close();
    if (name !== 'news') last = name;
    sub = document.getElementById('w').dataset.sub = name;
    const page = name === 'news' ? newsPage() : SUBS.find(([id]) => id === sub)[2]();
    root.replaceChildren(h('div', { class: 'subs' }, SUBS.map(([id, text]) => h('button', { class: 'word', 'aria-pressed': id === sub, onclick: () => open(id) }, text))), page);
    page.scrollTop = name === 'news' ? 0 : scrolled[name] || 0;
  }
  // nothing is tried on, drawn or hinted at any more; what was built stays to be seen while the widget folds up
  function close() {
    Controls.hideTip();
    canvases.clear(); seen.clear(); watcher.disconnect();
    tryOn({ mode: null, theme: null });
  }
  Library.onChange(what => { if (what === 'tracks') refresh(); });
  window.viz.onSkinResult(({ action, id, error }) => {
    if (error) return note((action === 'import' ? 'Скін не додався: ' : 'Файл не зберігся: ') + error);
    if (action === 'import') { shownSkin = id; refresh(); }
    note(action === 'import' ? 'Скін додано. Вибери в ньому тему.' : 'Файл скіна збережено.');
  });

  return { open, close, refresh, draw, tried, curMode, tellNews, onTry: f => { onTry = f; } };
})();
