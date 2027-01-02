// Built-in player: an <audio> element driven by a queue. The visualizer hears it through system audio
// (loopback) like any other app; while it plays the widget presents it as the source.
const Player = (() => {
  const el = document.getElementById('player');
  const queue = createQueue();
  const listeners = new Set();
  let cover = null, loadId = 0, errorsInRow = 0;

  const emit = () => listeners.forEach(fn => fn());

  async function load(track) {
    const id = ++loadId;
    // the small one from the list until the large one is read
    cover = track.cover && Library.coverUrl(track.cover);
    el.src = window.viz.fileUrl(track.path);
    play();
    emit();
    if (!track.cover) return;
    try {
      const large = await window.viz.musicCover(track.path);
      if (id === loadId && large) { cover = large; emit(); }
    } catch (e) {
      console.warn('cover not read:', track.path, e?.message || e);
    }
  }
  const start = track => { if (track) load(track); };

  function play() {
    el.play().catch(e => console.warn('play failed:', e.message));
  }

  function next({ auto = false } = {}) {
    const t = queue.next({ auto });
    if (t) load(t);
    else if (queue.current()) { el.pause(); el.currentTime = 0; } // end of the list with repeat off
  }

  function prev() {
    // like most players: first press restarts the track
    if (el.currentTime > 3) { el.currentTime = 0; return; }
    start(queue.prev());
  }

  el.addEventListener('playing', () => {
    errorsInRow = 0;
    audio.setSource('player');
    window.viz.playerPlaying(true);
    emit();
  });
  el.addEventListener('pause', () => {
    audio.setSource('system');
    window.viz.playerPlaying(false);
    emit();
  });
  el.addEventListener('ended', () => next({ auto: true }));
  el.addEventListener('error', () => {
    console.warn('cannot play:', queue.current()?.path);
    // skip broken files, but do not spin forever over a folder of them
    if (++errorsInRow < 5) next({ auto: true });
    else { errorsInRow = 0; emit(); }
  });

  return {
    onChange: fn => listeners.add(fn),
    playList(tracks, startIndex = 0) { start(queue.set(tracks, startIndex)); },
    next: () => next(),
    prev,
    toggle() {
      if (!queue.current()) return false; // caller decides what to start
      if (el.paused) play(); else el.pause();
      return true;
    },
    seek(frac) { if (el.duration) el.currentTime = Math.max(0, Math.min(1, frac)) * el.duration; },
    setVolume(v) { el.volume = v; },
    setShuffle(on) { queue.setShuffle(on); },
    setRepeat(r) { queue.setRepeat(r); },

    // the list being played changed on the disk or in the likes
    relist(tracks, find) { queue.replace(tracks, find); emit(); },
    // the tracks chosen by hand to play before the list goes on
    get queued() { return queue.queued; },
    queue(track) { queue.add(track); emit(); },
    unqueue(i) { queue.remove(i); emit(); },
    requeue(from, to) { queue.move(from, to); emit(); },
    playQueued(i) { start(queue.take(i)); },
    upcoming: n => queue.upcoming(n),
    // one of the upcoming: the list goes on from it
    playNow(track) { start(queue.jump(track)); },

    get track() { return queue.current(); },
    get cover() { return cover; },
    get playing() { return !el.paused; },
    get time() { return el.currentTime || 0; },
    get duration() { return el.duration || queue.current()?.duration || 0; },
  };
})();
