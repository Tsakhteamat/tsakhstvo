// The settings as the page sees them: what the backend said last, plus changes it has not confirmed yet,
// so a slider never jumps back to an older value. The user's own theme is edited here too: each change
// shows at once and is written to disk when the hand stops.
const MY_SKIN = 'my';
const skinOf = (s, id = s.skin) => s.skins.find(k => k.id === id);
const themeOf = (s, skin = s.skin, theme = s.theme) => skinOf(s, skin)?.themes.find(t => t.id === theme);

// "Моя", "Моя 2", "Моя 3"...
function freeName(themes) {
  for (let n = 1; ; n++) {
    const name = n > 1 ? `Моя ${n}` : 'Моя';
    if (!themes.some(t => t.name === name)) return name;
  }
}
// the packs with this theme in the user's own one, which only exists once it has a theme
function withMine(skins, theme) {
  const mine = skins.find(k => k.id === MY_SKIN) || { id: MY_SKIN, name: 'Мої теми', themes: [] };
  const known = mine.themes.some(t => t.id === theme.id);
  const next = { ...mine, themes: known ? mine.themes.map(t => (t.id === theme.id ? theme : t)) : [...mine.themes, theme] };
  return skins.includes(mine) ? skins.map(k => (k === mine ? next : k)) : [skins[0], next, ...skins.slice(1)];
}

function createStore({ update, saveTheme, deleteTheme, onError = () => {}, saveAfter = 250 }) {
  let saved = null, now = null, draft = null, timer = null, turn = 0;
  const waiting = new Map(), listeners = []; // setting -> { value, turn }

  function merge() {
    now = { ...saved };
    for (const [key, { value }] of waiting) now[key] = value;
    if (draft) {
      now.skins = withMine(saved.skins, draft.theme);
      if (draft.chosen) { now.skin = MY_SKIN; now.theme = draft.theme.id; }
    }
    listeners.forEach(f => f(now));
  }

  async function flush() {
    clearTimeout(timer);
    const sent = draft;
    if (!sent) return;
    try {
      await saveTheme(sent.theme);
      if (draft === sent) draft = null; // no newer change came meanwhile
    } catch (e) {
      if (draft === sent) { draft = null; merge(); }
      onError(e);
    }
  }

  return {
    get: () => now,
    get editing() { return !!draft; },
    onChange: f => listeners.push(f),
    receive(s) { saved = s; merge(); },
    flush,

    async set(patch) {
      const mine = ++turn;
      for (const [key, value] of Object.entries(patch)) waiting.set(key, { value, turn: mine });
      const leaves = 'theme' in patch && draft;
      if (leaves) draft.chosen = false;
      merge();
      try {
        // saving a theme also chooses it, so the choice has to come after
        if (leaves) await flush();
        await update(patch);
      } catch (e) {
        onError(e);
      }
      for (const key of Object.keys(patch)) if (waiting.get(key)?.turn === mine) waiting.delete(key);
    },

    // changes the current theme. One of the app or of an installed skin stays as it was: a copy is changed
    edit(change, { copy = now.skin !== MY_SKIN } = {}) {
      const theme = structuredClone(themeOf(now));
      if (copy) {
        theme.id = 'my-' + Date.now().toString(36) + (++turn).toString(36);
        theme.name = freeName(skinOf(now, MY_SKIN)?.themes || []);
        theme.style.vizPixel ??= now.pixel;
      }
      change?.(theme);
      if (draft && draft.theme.id !== theme.id) flush();
      draft = { theme, chosen: true };
      clearTimeout(timer);
      timer = setTimeout(flush, saveAfter);
      merge();
    },

    async remove() {
      const id = now.theme;
      clearTimeout(timer);
      draft = null;
      try { await deleteTheme(id); } catch (e) { onError(e); }
    },
  };
}

if (typeof module !== 'undefined') module.exports = { createStore, skinOf, themeOf, withMine, freeName };
