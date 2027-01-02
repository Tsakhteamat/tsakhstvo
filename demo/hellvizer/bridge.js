// window.viz: the API the pages use, on top of Tauri (the backend is src-tauri/src/main.rs).
// Kept in the same shape the Electron preload had, so the pages barely changed.
(() => {
  const T = window.__TAURI__;
  const invoke = T.core.invoke;
  const on = (name, cb) => T.event.listen(name, e => cb(e.payload));

  window.viz = {
    onSettings(cb) {
      on('settings', cb);
      invoke('get_view').then(cb);
    },
    update: patch => invoke('update_settings', { patch }),
    menu: () => invoke('show_menu'),
    dragStart: pages => invoke('drag_start', { pages }),
    ready: () => invoke('ready'),
    // regions that take the mouse; everywhere else clicks go through to the desktop. open: a page is open
    setHitRects: (rects, open) => invoke('set_hit_rects', { rects, open }),
    onHover: cb => on('hover', cb),
    // 'widget', 'mini', 'window' or 'full'; null = out of the whole screen, back to what was before
    setFormat: format => invoke('set_format_cmd', { format }),
    // where the widget sits inside its window, closed and with a page open (src-tauri/src/layouts.rs)
    onGeometry: cb => on('geometry', cb),
    resizeBegin: pages => invoke('resize_begin', { pages }),
    resizeEnd: (pages, w, h) => invoke('resize_end', { pages, w, h }),
    close: () => invoke('close_cmd'),
    onAudio: cb => on('audio', cb),

    // the menu asks for a page: 'music' or 'settings'
    onOpenPage: cb => on('open-page', cb),
    setLogin: on => invoke('set_login_cmd', { on }),

    // themes: "Мої теми" and installed skin packs
    saveMyTheme: theme => invoke('save_my_theme', { theme }),
    deleteMyTheme: id => invoke('delete_my_theme', { id }),
    deleteSkin: id => invoke('delete_skin', { id }),
    importSkin: () => invoke('import_skin'),
    exportMySkin: ({ name, author, license }) => invoke('export_my_skin', { name, author, license }),
    onSkinResult: cb => on('skin-result', cb),

    // player
    onPlayerCmd: cb => on('player-cmd', cb),
    playerPlaying: playing => invoke('player_playing', { playing }),

    // music library
    library: () => invoke('music_library'),
    onLibrary: cb => on('library', cb),
    onReading: cb => on('library-reading', cb),
    // asks for another look at the folders; what changed comes as events
    lookAtMusic: () => invoke('music_look'),
    addMusic: () => invoke('add_music_cmd'),
    removeMusic: path => invoke('remove_music_cmd', { path }),
    musicCover: file => invoke('music_cover', { file }),
    like: (path, on) => invoke('music_like', { path, on }),
    // tracks and covers come straight from the disk through the asset protocol (scope = the music folders)
    fileUrl: path => T.core.convertFileSrc(path),

    // a newer version of the app: { version, loading }, both null when there is none
    onUpdate: cb => on('update', cb),
    updateLook: () => invoke('update_look'),
    updateNow: () => invoke('update_now'),

    // other players through Windows media controls (SMTC)
    onMedia(cb) {
      on('media', cb);
      invoke('media_now').then(cb);
    },
    mediaCmd: (action, value) => invoke('media_cmd', { action, value: value ?? null }),
  };
})();
