const MODE_ORDER = ['bars', 'wave', 'particles'];
// bar size in visual pixels, per the "bar width" setting
const BAR_GEOMETRY = { thin: { stride: 2, w: 1 }, normal: { stride: 3, w: 2 }, wide: { stride: 5, w: 4 } };
const REPEAT_NEXT = { off: 'all', all: 'one', one: 'off' };
const REPEAT_TITLE = { off: 'Повтор вимкнено', all: 'Повторюється весь список', one: 'Повторюється цей трек' };
const REPEAT_SMTC = ['off', 'one', 'all']; // as Windows counts them, see media.rs

const $ = id => document.getElementById(id);
const all = act => document.querySelectorAll(`[data-act="${act}"]`);
const W = $('w');
let settings = null; // until the first ones arrive the window is hidden and nothing is drawn
const Settings = createStore({
  // everything is a setting to the page, but starting with Windows is kept by Windows
  async update({ openAtLogin, ...rest }) {
    if (openAtLogin != null) await window.viz.setLogin(openAtLogin);
    if (Object.keys(rest).length) await window.viz.update(rest);
  },
  saveTheme: window.viz.saveMyTheme,
  deleteTheme: window.viz.deleteMyTheme,
  onError: e => Controls.note('Не збереглося: ' + (e?.message || e)),
});

const fmt = s => (s > 0 && isFinite(s) ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}` : '0:00');
const cycle = (list, cur) => list[(list.indexOf(cur) + 1) % list.length];

// ---------- settings -> UI ----------
let shown = false;
const TRY_MS = 340, CHOOSE_MS = 520; // how long another theme flows in: under the mouse, chosen
// the chosen theme, or the one whose tile is under the mouse
function showLook() {
  if (!settings) return;
  const { skin, theme } = SettingsPage.tried.theme || settings;
  const ms = SettingsPage.tried.theme ? TRY_MS : Settings.editing ? 0 : CHOOSE_MS;
  const data = themeOf(settings, skin, theme) || themeOf(settings); // a tried one can be gone with its skin
  Look.show(themeLook(data, settings, Shell.format), skin + '/' + theme, ms);
}
SettingsPage.onTry(showLook);
Shell.onFormat(format => {
  if (format === 'mini') Shell.pages.forEach(togglePage); // it has no room for them
  for (const [id, there, back] of [['window', 'Відкрити у вікні', 'Повернути у віджет'], ['full', 'На весь екран', 'Вийти з усього екрана']]) {
    const b = document.querySelector(`#top [data-format="${id}"]`), on = id === format;
    b.setAttribute('aria-pressed', on);
    b.title = b.ariaLabel = on ? back : there;
    if (id === 'full') Icons.set(b, on ? 'shrink' : 'full');
  }
  showLook();
});

function applySettings(s) {
  const prev = settings;
  settings = s;
  showLook();
  Object.assign(barSize, BAR_GEOMETRY[s.barWidth]);
  audio.config.gain = s.sensitivity;
  audio.config.kick = s.kick;
  audio.config.smoothing = s.smoothing;
  Shell.setRest(s.rest);
  $('close').title = $('close').ariaLabel = s.closeToTray ? 'Сховати в трей' : 'Закрити Hellvizer';
  Shell.setGeometry(s.geometry);
  SettingsPage.tellNews(s);

  Player.setVolume(s.volume);
  Player.setShuffle(!!s.shuffle);
  Player.setRepeat(s.repeat);
  if (prev && String(prev.musicFolders) !== String(s.musicFolders)) MusicPage.paint();
  if (Shell.has('settings')) SettingsPage.refresh();
  renderTrack();
  // wait a frame so the CSS has sized everything
  if (!shown) requestAnimationFrame(() => { shown = true; window.viz.ready(); });
}

// ---------- what is shown: own player, another app's player (SMTC) or system audio ----------
let media = null, showing = 'system', lastActive = 'player';
let reported = null, asked = {}, askedTimer = null;
const external = () => showing === 'external';
function setMedia() {
  media = reported && { ...reported, ...asked };
  renderTrack();
}
window.viz.onMedia(m => {
  if (m?.id !== reported?.id) asked = {};
  reported = m;
  setMedia();
});
// Sets shuffle, repeat or volume of the other player and shows it at once. Players confirm late, so for a
// moment their reports do not count; after that what they say is true, also when they refused.
function ask(name, value) {
  asked = { ...asked, [name]: value };
  clearTimeout(askedTimer);
  askedTimer = setTimeout(() => { asked = {}; setMedia(); }, 1500);
  window.viz.mediaCmd(name, Number(value));
  setMedia();
}

function renderTrack() {
  if (!settings) return;
  ({ shown: showing, last: lastActive } = pickSource({ playerTrack: !!Player.track, playerPlaying: Player.playing, media, last: lastActive }));
  const ext = external(), t = Player.track;
  const playing = ext ? media.playing : Player.playing;
  W.classList.toggle('track', ext || !!t);
  W.classList.toggle('playing', playing);
  all('toggle').forEach(b => { b.title = playing ? 'Пауза' : 'Грати'; });

  if (ext) names(media.title || media.app, media.artist || media.app, media.cover);
  else if (t) names(t.title, t.artist, Player.cover);
  else {
    const error = audio.error || settings.audioError;
    names('Звук комп’ютера', error ? 'Не вдалося захопити звук: ' + error : '', null);
  }

  const shuffle = ext ? media.shuffle : settings.shuffle;
  all('shuffle').forEach(b => {
    b.classList.toggle('unavailable', shuffle == null);
    b.setAttribute('aria-pressed', !!shuffle);
    b.title = shuffle ? 'Перемішування увімкнено' : 'Перемішування вимкнено';
  });
  const repeat = repeatNow();
  all('repeat').forEach(b => {
    b.classList.toggle('unavailable', repeat == null);
    b.classList.toggle('one', repeat === 'one');
    b.setAttribute('aria-pressed', !!repeat && repeat !== 'off');
    b.title = REPEAT_TITLE[repeat] || '';
  });
  renderVolume();
}
function names(title, artist, cover) {
  $('title').textContent = $('title').title = title;
  $('artist').textContent = $('artist').title = artist || '';
  Cover.set(cover || null);
}
const repeatNow = () => (!external() ? settings.repeat : media.repeat == null ? null : REPEAT_SMTC[media.repeat] || 'off');
Player.onChange(renderTrack);

// ---------- volume of whatever is shown; null = it has none (system audio, an app without a mixer entry) ----------
const slider = document.querySelector('#slider input');
let beforeMute = 0.8, volumeTimer = null, turned = 0;
const currentVolume = () => (external() ? media.volume : Player.track ? settings.volume : null);
function setVolume(v) {
  v = Math.round(Math.max(0, Math.min(1, v)) * 100) / 100;
  if (external()) {
    if (media.volume != null) ask('volume', v);
    return;
  }
  Settings.set({ volume: v });
}
function renderVolume() {
  // while the slider is held, an older confirmation must not pull it back
  const held = slider.matches(':active'), v = held ? Number(slider.value) : currentVolume();
  $('volume').classList.toggle('none', v == null);
  if (v == null) return;
  if (!held) slider.value = v;
  slider.style.setProperty('--fill', v * 100 + '%');
  Icons.set($('speaker'), v > 0 ? 'speaker' : 'muted');
  $('speaker').title = v > 0 ? 'Вимкнути звук' : 'Увімкнути звук';
  $('speaker').setAttribute('aria-label', $('speaker').title);
}
slider.addEventListener('input', () => setVolume(Number(slider.value)));
// without the focus the keys belong to the player again
slider.addEventListener('pointerup', () => slider.blur());
$('speaker').addEventListener('click', () => {
  const v = currentVolume();
  if (v > 0) beforeMute = v;
  setVolume(v > 0 ? 0 : beforeMute);
  Icons.dip($('speaker'));
});
W.addEventListener('wheel', e => {
  if (e.target.closest('#page')) return; // lists scroll
  e.preventDefault();
  const v = currentVolume();
  if (v == null) return;
  // one notch (100) is 5%; a fast spin comes as one big step, a touchpad as many tiny ones
  turned -= e.deltaY / 100 * 0.05;
  if (Math.abs(turned) >= 0.01) { setVolume(v + turned); turned = 0; }
  $('volume').classList.add('show');
  clearTimeout(volumeTimer);
  volumeTimer = setTimeout(() => $('volume').classList.remove('show'), 1100);
}, { passive: false });

// ---------- actions ----------
const ANIMATE = {
  next: b => Icons.slip(b, 1),
  prev: b => Icons.slip(b, -1),
  shuffle: (b, on) => (on ? Icons.flip(b) : Icons.dip(b)),
  repeat: (b, on) => (on ? Icons.turn(b) : Icons.dip(b)),
};
const animate = (name, on) => all(name).forEach(b => ANIMATE[name](b, on));

function act(name) {
  const ext = external();
  switch (name) {
    case 'toggle':
      if (ext) window.viz.mediaCmd('toggle');
      else if (!Player.toggle()) MusicPage.start().then(any => { if (!any && !Shell.has('music')) togglePage('music'); });
      break;
    case 'next': ext ? window.viz.mediaCmd('next') : Player.next(); animate('next'); break;
    case 'prev': ext ? window.viz.mediaCmd('prev') : Player.prev(); animate('prev'); break;
    case 'shuffle': {
      const on = !(ext ? media.shuffle : settings.shuffle);
      if (ext) ask('shuffle', on);
      else Settings.set({ shuffle: on });
      animate('shuffle', on);
      break;
    }
    case 'repeat': {
      const next = REPEAT_NEXT[repeatNow()];
      if (ext) ask('repeat', REPEAT_SMTC.indexOf(next));
      else Settings.set({ repeat: next });
      animate('repeat', next !== 'off');
      break;
    }
  }
}
window.viz.onPlayerCmd(act);

// opens a page, or closes it when it is open
function togglePage(name) {
  if (Shell.format === 'mini' && !Shell.has(name)) window.viz.setFormat('widget');
  const had = Shell.pages;
  Shell.toggle(name);
  const came = id => Shell.has(id) && !had.includes(id);
  if (had.includes('settings') && !Shell.has('settings')) SettingsPage.close();
  if (came('settings')) SettingsPage.open();
  if (came('music')) MusicPage.open();
}
window.viz.onOpenPage(name => { if (!Shell.has(name)) togglePage(name); });
// on the canvas the name of the track opens the music; a pull by the name moves the widget and its page
// with it, so only the place on the screen tells a pull from a click
let pressed = null;
$('names').addEventListener('pointerdown', e => { pressed = { x: e.screenX, y: e.screenY }; });
$('names').addEventListener('click', e => {
  if (W.dataset.layout === 'canvas' && pressed && Math.hypot(e.screenX - pressed.x, e.screenY - pressed.y) < 5) togglePage('music');
});

document.addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.act) act(b.dataset.act);
  else if (b.dataset.page) togglePage(b.dataset.page);
  // the button of the format it is in leads back; out of the whole screen to the one it was entered from
  else if (b.dataset.format) window.viz.setFormat(b.dataset.format !== Shell.format ? b.dataset.format : Shell.format === 'full' ? null : 'widget');
  else if (b.id === 'close') window.viz.close();
});
// buttons never take focus, otherwise Space would both "press" the focused button and toggle playback
document.addEventListener('mousedown', e => { if (e.target.closest('button')) e.preventDefault(); });
document.addEventListener('contextmenu', e => { e.preventDefault(); window.viz.menu(); });

// ---------- position in the track ----------
let scrub = null; // 0..1 while the line is held; the player only jumps when it is let go
const canSeek = () => (external() ? media.canSeek && media.duration > 0 : Player.duration > 0);
const duration = () => (external() ? media.duration : Player.track ? Player.duration : 0);
const position = () => (external() ? mediaTime(media, Date.now()) : Player.time);
function seek(sec) {
  if (!external()) return Player.seek(sec / Player.duration);
  // move the line now, the player catches up
  reported = { ...reported, position: sec, updatedAt: Date.now() };
  setMedia();
  window.viz.mediaCmd('seek', sec);
}
const line = $('progress');
const fraction = e => { const r = line.getBoundingClientRect(); return Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)); };
// in the mini bar the visual is the line, and a mark under the mouse shows where a click would jump
const aim = $('aim');
function aimAt(part) {
  line.style.setProperty('--aim', part * 100 + '%');
  aim.classList.toggle('left', part > 0.6); // no room for the time on the right
  aim.firstElementChild.textContent = fmt(part * duration());
}
line.addEventListener('pointerdown', e => {
  if (e.button !== 0 || !canSeek()) return;
  line.setPointerCapture(e.pointerId);
  line.classList.add('held');
  scrub = fraction(e);
  renderTime();
});
line.addEventListener('pointermove', e => {
  aimAt(fraction(e));
  if (scrub != null) { scrub = fraction(e); renderTime(); }
});
line.addEventListener('pointerup', () => { if (scrub != null) seek(scrub * duration()); scrub = null; renderTime(); });
line.addEventListener('pointercancel', () => { scrub = null; });
line.addEventListener('lostpointercapture', () => line.classList.remove('held'));
// 0..1, null = the length is not known
function played() {
  const d = duration();
  return d > 0 ? Math.min(1, scrub ?? position() / d) : null;
}

function renderTime() {
  const d = duration(), c = scrub != null ? scrub * d : position();
  W.classList.toggle('seekable', !!canSeek());
  line.firstElementChild.style.width = (played() || 0) * 100 + '%';
  // next to the speaker, or at the ends of the line (widget.css)
  $('t-cur').textContent = line.querySelector('.cur').textContent = fmt(c);
  $('t-end').textContent = line.querySelector('.end').textContent = fmt(d);
}

document.addEventListener('keydown', e => {
  if (e.ctrlKey && e.code === 'KeyF') {
    e.preventDefault();
    if (!Shell.has('music')) togglePage('music');
    MusicPage.focus();
    return;
  }
  if (e.target.matches('input[type="text"]')) { if (e.key === 'Escape') e.target.blur(); return; }
  const n = Number(e.key);
  if (n >= 1 && n <= MODE_ORDER.length) Settings.set({ mode: MODE_ORDER[n - 1] });
  else if (e.key === 'Escape') Shell.format === 'full' ? window.viz.setFormat(null) : Shell.pages.forEach(togglePage);
  else if (e.key === ' ') { e.preventDefault(); act('toggle'); }
  else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
    if (e.target.matches('input') || !canSeek()) return;
    seek(Math.max(0, Math.min(duration(), position() + (e.key === 'ArrowRight' ? 5 : -5))));
  }
  // e.code, not e.key: the shortcuts must also work with the Ukrainian layout on
  else if (e.code === 'KeyT') Settings.set({ skin: settings.skin, theme: cycle(skinOf(settings).themes.map(t => t.id), settings.theme) });
  else if (e.code === 'KeyP') togglePage('music');
  else if (e.code === 'KeyS') togglePage('settings');
});

// ---------- main loop ----------
const main = { surface: createSurface($('viz')), draw: createDraw().draw }, rest = { surface: createSurface($('rest')), draw: createDraw().draw };
const FADED = 750, TILES_EVERY = 30; // ms: the interface has faded out / between two pictures on the settings tiles
let lastText = 0, spin = 0, lastSource = audio.source, lastFrame = 0, lastTiles = 0;
// on the canvas the look settings, which have visuals of their own, lie where the visual is (widget.css)
const covered = () => W.dataset.layout === 'canvas' && Shell.has('settings') && W.dataset.sub === 'look';
function visual({ surface, draw }, t, part) {
  const mode = SettingsPage.curMode(), floor = W.dataset.layout === 'stage'; // there the bars stand on the row with the buttons
  surface.draw(Math.max(1, Look.now.pixel), mode, (x, w, h, wide) => draw(x, w, h, mode, wide, Look.colors, t, { played: part, floor }), floor);
}
function frame(t) {
  requestAnimationFrame(frame);
  // FPS cap: skip display refreshes until a frame is due (2 ms slack for rAF jitter)
  if (!settings || settings.fps && t - lastFrame < 1000 / settings.fps - 2) return;
  lastFrame = t;
  audio.tick(t);
  const alone = settings.rest === 'clean' ? Shell.restedFor : 0;
  if (alone) visual(rest, t);
  if (alone < FADED && !covered()) visual(main, t, W.dataset.layout === 'mini' ? played() : null);
  if (Shell.has('settings') && t - lastTiles > TILES_EVERY) { lastTiles = t; SettingsPage.draw(t); }
  spin += 0.01 + audio.level * 0.06;
  Cover.tick(Look.colors, spin);
  if (audio.source !== lastSource) { lastSource = audio.source; renderTrack(); }
  if (t - lastText > 120) { lastText = t; renderTime(); }
}

Settings.onChange(applySettings);
window.viz.onSettings(Settings.receive);
requestAnimationFrame(frame);
