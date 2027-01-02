// The music library as the page sees it: tracks and folders from the backend (src-tauri/src/music.rs),
// albums made of them, search, liked tracks.
const dirOf = path => path.slice(0, Math.max(path.lastIndexOf('\\'), path.lastIndexOf('/')));
const low = s => s.trim().toLowerCase();

// the most frequent of the non-empty values and how many there are; null = all are empty
function mostly(values) {
  const n = new Map();
  for (const v of values) if (v) n.set(v, (n.get(v) || 0) + 1);
  let best = null;
  for (const [value, count] of n) if (!best || count > best.count) best = { value, count };
  return best && { ...best, of: [...n.values()].reduce((a, b) => a + b, 0) };
}

// Albums in the order of the library. A folder whose tagged tracks mostly name one album is that album
// whole, also its tracks with a cut off or missing tag; a folder without tags is an album called like the
// folder. In a folder of loose tracks each goes by its own tag, to the album's folder when there is one.
function albumsOf(tracks) {
  const dirs = new Map(), albums = new Map(), loose = [];
  for (const t of tracks) {
    const dir = dirOf(t.path);
    if (!dirs.has(dir)) dirs.set(dir, []);
    dirs.get(dir).push(t);
  }
  const album = (name, artist) => {
    const key = low(name) + '\n' + low(artist);
    if (!albums.has(key)) albums.set(key, { key, name, artist, whole: [], loose: [] });
    return albums.get(key);
  };
  for (const [dir, list] of dirs) {
    const main = mostly(list.map(t => t.album));
    if (main && main.count * 2 <= main.of) { loose.push(...list); continue; }
    // old tags end after 30 letters; a track with the full name knows better
    const name = main ? list.map(t => t.album).find(a => a.length > main.value.length && a.startsWith(main.value)) || main.value : dir.split(/[\\/]/).pop();
    const by = mostly(list.map(t => t.albumArtist)), artist = mostly(list.map(t => t.artist));
    album(name, by?.value || (!artist ? '' : artist.count * 2 > artist.of ? artist.value : 'Різні виконавці')).whole.push(...list);
  }
  const folders = [...albums.values()];
  for (const t of loose) {
    const same = folders.filter(a => low(a.name) === low(t.album));
    const home = same.length === 1 ? same[0] : album(t.album || 'Без альбому', t.album ? t.albumArtist || t.artist : '');
    home.loose.push(t);
  }
  return [...albums.values()].map(({ whole, loose, ...album }) => {
    // the same track also lying loose somewhere else is shown once
    const have = new Set(whole.map(t => low(t.title)));
    const list = [...whole, ...loose.filter(t => !have.has(low(t.title)))];
    if (list.every(t => t.number)) list.sort((a, b) => (a.disc || 1) - (b.disc || 1) || a.number - b.number);
    return { ...album, tracks: list, cover: list.find(t => t.cover)?.cover || null };
  });
}

// every word has to be somewhere in the title, the artist or the album
function searchTracks(tracks, query) {
  const words = low(query).split(/\s+/).filter(Boolean);
  return tracks.filter(t => { const s = low(`${t.title}\n${t.artist}\n${t.album}`); return words.every(w => s.includes(w)); });
}

function createLibrary(api) {
  let tracks = [], folders = [], reading = [0, 0], byPath = new Map(), albums = null, liked = new Set(), covers = '';
  const listeners = [];
  const tell = what => listeners.forEach(f => f(what));
  function take(lib) {
    tracks = lib.tracks;
    folders = lib.folders;
    byPath = new Map(tracks.map(t => [t.path, t]));
    albums = null;
  }
  const L = {
    get tracks() { return tracks; },
    get folders() { return folders; },
    // [read, all] while tags are being read, [0, 0] until the folders were looked at, null = all is read
    get reading() { return reading; },
    get albums() { return (albums ??= albumsOf(tracks)); },
    get liked() { return tracks.filter(t => liked.has(t.path)); },
    find: path => byPath.get(path),
    coverUrl: name => api.fileUrl(covers + '\\' + name),
    isLiked: path => liked.has(path),
    // f('tracks' | 'liked' | 'reading')
    onChange: f => listeners.push(f),
    // shows at once; when it could not be saved, the heart goes back and the error to the caller
    async like(path, on) {
      const turn = to => { to ? liked.add(path) : liked.delete(path); tell('liked'); };
      turn(on);
      try { await api.like(path, on); } catch (e) { turn(!on); throw e; }
    },
  };
  api.onLibrary(lib => { take(lib); tell('tracks'); });
  api.onReading(r => { reading = r; tell('reading'); });
  L.ready = api.library().then(r => {
    take(r.library);
    reading = r.reading;
    liked = new Set(r.liked);
    covers = r.covers;
    tell('tracks');
  });
  return L;
}

const Library = typeof window === 'undefined' ? null : createLibrary(window.viz);

if (typeof module !== 'undefined') module.exports = { albumsOf, searchTracks, createLibrary };
