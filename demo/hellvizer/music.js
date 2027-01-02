// The music page of the widget: search, all tracks, albums, liked ones and the queue.
// A click on a track plays the list it stands in from there on.
const MusicPage = (() => {
  const { h, icon, note } = Controls;
  const root = document.getElementById('music');
  const VIEWS = [['all', 'Усе'], ['albums', 'Альбоми'], ['liked', 'Улюблене'], ['queue', 'Черга']];
  const UPCOMING = 6, PORTION = 60; // tracks after the queue / rows built at a time while scrolling
  let view = 'all', album = null, query = ''; // album: its key
  let playing = { view: 'all', album: null }; // the list the player goes through

  const fmt = s => (s > 0 ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}` : '');
  const albumOf = key => Library.albums.find(a => a.key === key);
  function listOf({ view, album }) {
    if (view === 'liked') return Library.liked;
    return (view === 'albums' && albumOf(album)?.tracks) || Library.tracks;
  }

  // ---------- playing ----------
  function play(track) {
    // search only finds: after the found track the whole list goes on
    playing = view === 'liked' || (view === 'albums' && album) ? { view, album } : { view: 'all', album: null };
    const list = listOf(playing);
    Player.playList(list, Math.max(0, list.indexOf(track)));
  }
  // nothing was chosen yet: all the music
  async function start() {
    await Library.ready;
    const list = Library.tracks;
    playing = { view: 'all', album: null };
    if (list.length) Player.playList(list, Settings.get().shuffle ? Math.floor(Math.random() * list.length) : 0);
    return list.length > 0;
  }

  // ---------- rows ----------
  const button = (name, title, onclick, cls = '') => {
    const b = h('button', { class: 'ic ' + cls, title, 'aria-label': title, onclick });
    Icons.set(b, name);
    return b;
  };
  function cover(name) {
    const box = h('span', { class: 'cov' });
    if (name) box.append(h('img', { loading: 'lazy', src: Library.coverUrl(name), decoding: 'async', alt: '', draggable: false, onerror: e => e.target.remove() }));
    return box;
  }
  const text = (title, sub) => h('div', { class: 't' }, h('div', { class: 'ttl', title }, title), h('div', { class: 'art' }, sub));
  function line(onclick, ...parts) {
    return h('div', { class: 'row', onclick: e => { if (!e.target.closest('button')) onclick(); } }, ...parts);
  }
  function heart(track) {
    const b = button('heart', '', () => {
      const on = !Library.isLiked(track.path);
      if (on) Icons.dip(b);
      Library.like(track.path, on).catch(e => note('Не збереглося: ' + (e?.message || e)));
    });
    b.refresh = () => {
      const on = Library.isLiked(track.path);
      b.className = 'ic heart' + (on ? ' liked' : ' off');
      b.title = b.ariaLabel = on ? 'Прибрати з улюбленого' : 'В улюблене';
    };
    b.refresh();
    return b;
  }
  function trackRow(track, onclick = () => play(track)) {
    const r = line(onclick, cover(track.cover), text(track.title, track.artist), heart(track),
      button('plus', 'Додати в чергу', () => { Player.queue(track); note(`«${track.title}» у черзі`); }, 'off'), h('span', { class: 'd' }, fmt(track.duration)));
    r.dataset.path = track.path;
    return r;
  }
  function queuedRow(track, i) {
    const r = line(() => Player.playQueued(i), cover(track.cover), text(track.title, track.artist), heart(track),
      button('close', 'Прибрати з черги', () => Player.unqueue(i), 'off'), h('span', { class: 'd' }, fmt(track.duration)));
    r.dataset.queued = '';
    r.onpointerdown = e => { if (e.button === 0 && !e.target.closest('button')) pull(e, r, i); };
    return r;
  }
  function albumRow(a) {
    return line(() => { album = a.key; list.scrollTop = 0; paint(); }, cover(a.cover), text(a.name, a.artist), h('span', { class: 'd' }, a.tracks.length));
  }

  // ---------- a queued track is pulled to another place ----------
  let pulling = false;
  function pull(start, row, from) {
    const rows = [...list.querySelectorAll('[data-queued]')], height = row.offsetHeight, scrolled = list.scrollTop;
    let to = from, y = start.clientY, frame = 0;
    const show = () => {
      const by = y - start.clientY + list.scrollTop - scrolled;
      to = Math.max(0, Math.min(rows.length - 1, from + Math.round(by / height)));
      row.style.transform = `translateY(${by}px)`;
      // the others make room
      rows.forEach((r, k) => { if (r !== row) r.style.transform = `translateY(${k > from && k <= to ? -height : k < from && k >= to ? height : 0}px)`; });
    };
    // at the edges the list scrolls along
    const roll = () => {
      const box = list.getBoundingClientRect(), way = y < box.top + 20 ? -5 : y > box.bottom - 20 ? 5 : 0;
      if (way) { list.scrollTop += way; show(); }
      frame = requestAnimationFrame(roll);
    };
    const move = e => {
      y = e.clientY;
      if (!pulling) {
        if (Math.abs(y - start.clientY) < 5) return;
        pulling = true;
        row.setPointerCapture(start.pointerId);
        row.classList.add('pulled');
        list.classList.add('pulling');
        roll();
      }
      show();
    };
    const end = e => {
      removeEventListener('pointermove', move);
      removeEventListener('pointerup', end);
      removeEventListener('pointercancel', end);
      cancelAnimationFrame(frame);
      if (!pulling) return;
      // the click that may follow belongs to the pull
      const swallow = c => c.stopPropagation();
      addEventListener('click', swallow, true);
      setTimeout(() => {
        removeEventListener('click', swallow, true);
        pulling = false;
        list.classList.remove('pulling');
        if (e.type === 'pointerup' && to !== from) Player.requeue(from, to);
        else paint();
      });
    };
    addEventListener('pointermove', move);
    addEventListener('pointerup', end);
    addEventListener('pointercancel', end);
  }

  // ---------- the page ----------
  const input = h('input', { type: 'text', placeholder: 'Знайти музику', 'aria-label': 'Пошук музики', spellcheck: false, oninput: () => {
    query = input.value;
    if (view === 'queue') view = 'all';
    list.scrollTop = 0;
    paint();
  } });
  const views = h('div', { class: 'views' }), list = h('div', { class: 'list' });
  root.append(h('label', { class: 'find' }, icon('find'), input), views, list);

  const word = (words, onclick) => h('button', { onclick }, words);
  const say = (...parts) => () => h('div', { class: 'say' }, ...parts);
  const go = id => { view = id; album = null; list.scrollTop = 0; paint(); };
  // what the list consists of: a function for every row, called when the row comes near
  function content() {
    const { reading, folders, tracks } = Library, head = [];
    if (!Settings.get().musicFolders?.length) return [say('Тут з’являться твої треки. ', word('Додати папку з музикою', window.viz.addMusic))];
    if (reading) head.push(say(reading[1] ? `Читаю назви й обкладинки: ${reading[0]} з ${reading[1]}` : 'Дивлюся, що є в папках…'));
    else if (!tracks.length) {
      const away = folders.length && folders.every(f => !f.available);
      return [say(away ? 'Папка з музикою зараз недоступна. ' : 'У вибраних папках немає треків. ', word('Додати папку з музикою', window.viz.addMusic))];
    }
    if (view === 'queue') {
      const queued = Player.queued, next = Player.upcoming(UPCOMING);
      if (!queued.length) head.push(say('Черга порожня. Натисни плюс біля треку, і він зіграє наступним.'));
      const rows = [...head, ...queued.map((t, i) => () => queuedRow(t, i))];
      if (next.length) rows.push(say(queued.length ? 'Потім підуть. Рядки черги можна перетягувати.' : 'Поки що далі за списком:'));
      return [...rows, ...next.map(t => () => trackRow(t, () => Player.playNow(t)))];
    }
    if (view === 'albums' && !album && !query.trim()) return [...head, ...Library.albums.map(a => () => albumRow(a))];
    const open = view === 'albums' && album ? albumOf(album) : null;
    if (open) head.push(say(word('Усі альбоми', () => go('albums')), ' / ' + open.name));
    const found = searchTracks(listOf({ view, album }), query);
    if (!found.length && !reading) {
      if (query.trim()) head.push(say(`За запитом «${query.trim()}» нічого немає. `, word('Очистити пошук', () => { input.value = query = ''; paint(); })));
      else head.push(say('Тут поки порожньо. Натисни серце біля треку.'));
    }
    return [...head, ...found.map(t => () => trackRow(t))];
  }

  let rest = [];
  function fill() {
    while (rest.length && list.scrollHeight - list.scrollTop - list.clientHeight < 600) list.append(...rest.splice(0, PORTION).map(f => f()));
  }
  list.addEventListener('scroll', fill, { passive: true });
  const visible = () => Shell.has('music');
  function paint() {
    if (!visible() || pulling) return;
    if (view === 'albums' && album && !albumOf(album)) album = null; // its files are gone
    const n = Player.queued.length;
    views.replaceChildren(...VIEWS.map(([id, name]) => h('button', { class: 'word', 'aria-pressed': view === id, onclick: () => go(id) }, name + (id === 'queue' && n ? ' ' + n : ''))));
    const top = list.scrollTop;
    rest = content();
    // as many rows as it takes to stay at the same place
    const built = [];
    do built.push(...rest.splice(0, PORTION).map(f => f())); while (rest.length && built.length * 40 < top + list.clientHeight);
    list.replaceChildren(...built);
    list.scrollTop = top;
    fill();
    mark();
  }
  function mark() {
    const now = Player.track?.path;
    for (const r of list.querySelectorAll('.row')) r.classList.toggle('now', !!now && r.dataset.path === now);
  }

  let last = '';
  Player.onChange(() => {
    if (!visible()) return;
    const state = [Player.track?.path, ...Player.queued.map(t => t.path)].join('\n');
    if (state !== last) { last = state; paint(); } else mark();
  });
  Library.onChange(what => {
    // the player follows what came and went in the list it goes through
    if (what === 'tracks' || (what === 'liked' && playing.view === 'liked')) Player.relist(listOf(playing), Library.find);
    if (what === 'liked' && view !== 'liked') { for (const b of list.querySelectorAll('.heart')) b.refresh(); return; }
    paint();
  });

  return {
    start, paint,
    open() { window.viz.lookAtMusic(); paint(); },
    focus() { input.focus(); input.select(); },
  };
})();
