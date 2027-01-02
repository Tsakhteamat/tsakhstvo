// What plays next: a list in order or shuffled, with repeat off / all / one, and in front of it the tracks
// the user queued by hand. Shuffle plays every track once per cycle; toggling it keeps the current track.
// Tracks are told apart by their path.
function createQueue(rand = Math.random) {
  let tracks = [], order = [], pos = -1, shuffle = false, repeat = 'all';
  let current = null, queued = []; // current is not order[pos] while a queued track plays

  function shuffled(indices, first) {
    const rest = indices.filter(i => i !== first);
    for (let i = rest.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [rest[i], rest[j]] = [rest[j], rest[i]];
    }
    return first == null ? rest : [first, ...rest];
  }

  function rebuild(currentIndex) {
    const all = tracks.map((_, i) => i);
    order = shuffle ? shuffled(all, currentIndex) : all;
    pos = currentIndex == null ? -1 : order.indexOf(currentIndex);
  }

  const at = p => (p >= 0 && p < order.length ? tracks[order[p]] : null);
  const go = p => { pos = p; return (current = at(pos)); };

  return {
    // the queued tracks stay and play after the new current one
    set(list, startIndex = 0) {
      tracks = list.slice();
      rebuild(tracks.length ? Math.min(Math.max(0, startIndex), tracks.length - 1) : null);
      return go(pos);
    },
    current: () => current,

    // auto = called because the track ended; only then "repeat one" replays it
    next({ auto = false } = {}) {
      if (auto && repeat === 'one' && current) return current;
      if (queued.length) return (current = queued.shift());
      if (!order.length) return null;
      if (pos + 1 < order.length) return go(pos + 1);
      if (repeat === 'off' && auto) return null;
      // wrap around (manual "next" on the last track also wraps)
      if (shuffle) order = shuffled(tracks.map((_, i) => i), null);
      return go(0);
    },

    prev() {
      if (!order.length) return null;
      // from a queued track back to the list where it was left
      if (current !== at(pos) && pos >= 0) return go(pos);
      return go(pos > 0 ? pos - 1 : repeat === 'off' ? 0 : order.length - 1);
    },

    // to a track of the list, the rest of the order stays
    jump(track) {
      const p = order.findIndex(i => tracks[i] === track);
      return p < 0 ? null : go(p);
    },

    // The list became another one while it plays (files or folders came and went). What still exists keeps
    // its place, new tracks of a shuffled list go anywhere after the current one. find(path) gives the
    // track as it is now, or nothing when it is gone; a current one that is gone may play to its end.
    replace(list, find) {
      const index = new Map(list.map((t, i) => [t.path, i]));
      const left = part => part.map(i => index.get(tracks[i].path)).filter(i => i != null);
      const played = left(order.slice(0, pos + 1)), ahead = left(order.slice(pos + 1));
      tracks = list.slice();
      if (shuffle) {
        const known = new Set([...played, ...ahead]);
        for (const i of index.values()) if (!known.has(i)) ahead.splice(Math.floor(rand() * (ahead.length + 1)), 0, i);
        order = [...played, ...ahead];
        pos = played.length - 1;
      } else {
        order = tracks.map((_, i) => i);
        pos = played.length ? played[played.length - 1] : -1;
      }
      queued = queued.map(t => find(t.path)).filter(Boolean);
      if (current) current = find(current.path) || current;
    },

    // ---------- queued by hand ----------
    get queued() { return queued; },
    add(track) { queued.push(track); },
    remove(i) { queued.splice(i, 1); },
    move(from, to) { queued.splice(to, 0, ...queued.splice(from, 1)); },
    take(i) { return (current = queued.splice(i, 1)[0] || current); },

    // the next n tracks of the list, as far as they are known: a shuffled list is shuffled anew at its end
    upcoming(n) {
      const wrapped = shuffle || repeat === 'off' ? [] : order.slice(0, Math.max(0, pos));
      return [...order.slice(pos + 1), ...wrapped].slice(0, n).map(i => tracks[i]);
    },

    setShuffle(on) {
      if (on === shuffle) return;
      shuffle = on;
      rebuild(pos >= 0 ? order[pos] : null);
    },
    setRepeat(r) { repeat = r; },
  };
}

if (typeof module !== 'undefined') module.exports = { createQueue };
