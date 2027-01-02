// Демо Hellvizer на сайті. Інтерфейс поруч — справжній, з програми (тека renderer, версія VERSION).
// Тут те, що в програмі робить Rust: місце й розмір віджета, налаштування, теми, музика і звук.
// Нічого не зберігається: після перезавантаження сторінки демо починається спочатку.
//
// Сторінка сайту дає window.hellvizerStage (js/hellvizer-demo.js); без неї демо займає все своє вікно.
(() => {
    const VERSION = '0.3.0-alpha.5';
    const stage = (parent !== window && parent.hellvizerStage) || {
        measure: () => ({ w: innerWidth, h: innerHeight, slot: { x: 40, y: 40, w: 510, h: 510 } }),
        hits() {}, ready() {}, sound() {},
    };

    // ---------- Поки демо не видно, воно не малює ----------
    const nextFrame = window.requestAnimationFrame.bind(window);
    let visible = true, waiting = [];
    window.requestAnimationFrame = (callback) => (visible ? nextFrame(callback) : waiting.push(callback));

    // ---------- Події ----------
    const listeners = {};
    const emit = (name, payload) => queueMicrotask(() => (listeners[name] || []).forEach((f) => f({ payload })));
    const note = (text) => Controls.note(text);

    // ---------- Форми, як у layouts.rs ----------
    const FORMS = {
        panel: { size: [640, 192], min: [540, 180], max: [1100, 310], openH: 580, openMin: 400, openMax: 820, wing: 0 },
        canvas: { size: [510, 510], min: [500, 380], max: [1000, 780], openH: 580, openMin: 440, openMax: 780, wing: 0 },
        wings: { size: [330, 572], min: [330, 420], max: [620, 780], openH: 572, openMin: 420, openMax: 780, wing: 318 },
    };
    const MINI = { w: 550, min: 500, max: 1000, h: 54 };
    const WINDOW = { w: 1080, h: 660, minW: 640, minH: 480 };
    const EDGE = 8;
    const clamp = (v, min, max) => Math.max(min, Math.min(max, v));

    const defaults = {
        skin: 'pixel', theme: 'wallpaper', mode: 'bars', layout: 'canvas', format: 'widget',
        alwaysOnTop: true, clickThrough: false, closeToTray: true, musicFolders: ['C:\\Музика'],
        volume: 0.8, shuffle: false, repeat: 'all', barWidth: 'normal', menu: 'black', fps: 60,
        opacity: 0.8, pixel: 3, sensitivity: 1, kick: 1, smoothing: 0.5, mediaSource: '', rest: 'cover', seenVersion: VERSION,
    };
    const STYLE = { font: 'plain', border: 0, borderStyle: 'solid', corners: 'layout', radius: 14, glow: 0 };
    const RANGES = { opacity: [0.3, 1], pixel: [2, 7], sensitivity: [0.5, 2], kick: [0, 1.5], smoothing: [0, 1] };

    let settings = { ...defaults, volume: 0 };   // браузер дозволяє почати самому лише без звуку
    let skins = [], full = false, moved = false, geometry = null;
    let positions = {}, sizes = {};
    const key = () => (settings.format === 'widget' ? settings.layout : settings.format);
    const wings = (pages) => {
        const { wing } = FORMS[settings.layout];
        return [pages === 'music' || pages === 'both' ? wing : 0, pages === 'settings' || pages === 'both' ? wing : 0];
    };

    function view() {
        return {
            ...settings, format: full ? 'full' : settings.format, openAtLogin: false, defaults, ranges: RANGES, skins,
            layouts: Object.keys(FORMS), geometry, version: VERSION, audioError: null,
        };
    }
    const tell = () => emit('settings', view());

    function area() {
        const { w, h } = stage.measure();
        return { w, h };
    }
    const oneBox = (format, box) => ({
        format, form: settings.layout, window: { x: 0, y: 0, w: innerWidth, h: innerHeight },
        closed: box, music: box, settings: box, both: box,
    });

    function place() {
        if (full) return oneBox('full', { x: 0, y: 0, w: innerWidth, h: innerHeight });
        const a = area(), form = FORMS[settings.layout], at = positions[key()], size = sizes[key()];
        if (settings.format === 'mini') {
            const w = Math.min(size?.w || MINI.w, a.w);
            return oneBox('mini', { x: clamp(at.x, 0, a.w - w), y: clamp(at.y, 0, a.h - MINI.h), w, h: MINI.h });
        }
        if (settings.format === 'window') {
            const w = Math.min(size?.w || WINDOW.w, a.w - 2 * EDGE), h = Math.min(size?.h || WINDOW.h, a.h - 2 * EDGE);
            return oneBox('window', { x: clamp(at.x, 0, Math.max(0, a.w - w)), y: clamp(at.y, 0, Math.max(0, a.h - h)), w, h });
        }
        const w = Math.min(size?.w || form.size[0], a.w), h = size?.h || form.size[1];
        // за край сцени віджет не виходить, інакше на телефоні його було б не дістати
        const closed = { x: clamp(at.x, 0, a.w - w), y: clamp(at.y, 0, Math.max(0, a.h - h)), w, h };
        const openH = Math.min(form.wing ? h : size?.openH || form.openH, a.h - 2 * EDGE);
        const y = Math.max(0, Math.min(closed.y, a.h - EDGE - openH));
        const open = (pages) => {
            const [left, right] = wings(pages), width = w + left + right;
            return { x: Math.max(0, Math.min(closed.x - left, a.w - width)), y, w: width, h: openH };
        };
        return {
            format: 'widget', form: settings.layout, window: { x: 0, y: 0, w: a.w, h: a.h },
            closed, music: open('music'), settings: open('settings'), both: open('both'),
        };
    }
    // інша форма з'являється на місці попередньої
    function settle(old) {
        if (positions[key()]) return;
        const a = area(), form = FORMS[settings.layout];
        const w = { mini: MINI.w, window: WINDOW.w }[settings.format] || form.size[0];
        const h = { mini: MINI.h, window: WINDOW.h }[settings.format] || form.size[1];
        positions[key()] = {
            x: clamp(old.x + (old.w - w) / 2, EDGE, Math.max(EDGE, a.w - EDGE - w)),
            y: clamp(old.y, EDGE, Math.max(EDGE, a.h - EDGE - h)),
        };
    }
    function arrange() {
        geometry = place();
        emit('geometry', geometry);
    }
    // на початку віджет стоїть там, де на сторінці був скрін
    function home() {
        const { slot } = stage.measure();
        positions = { canvas: { x: slot.x, y: slot.y } };
        sizes = { canvas: { w: clamp(slot.w, FORMS.canvas.min[0], FORMS.canvas.max[0]), h: clamp(slot.h, FORMS.canvas.min[1], FORMS.canvas.max[1]), openH: FORMS.canvas.openH } };
        moved = false;
    }

    function setFormat(format) {
        const old = geometry.closed;
        if (format === 'full') {
            full = true;
            // iPhone не вміє на весь екран — тоді віджет займає всю сцену
            const asked = document.documentElement.requestFullscreen?.();
            if (asked) asked.then(arrange, arrange);
            else arrange();
        } else {
            full = false;
            if (document.fullscreenElement) document.exitFullscreen();
            if (format) settings.format = format;
            settle(old);
            arrange();
        }
        tell();
    }
    document.addEventListener('fullscreenchange', () => {
        if (document.fullscreenElement) return arrange();
        full = false;
        arrange();
        tell();
    });
    function replace() {
        if (!geometry) return;
        if (!moved && !full && settings.format === 'widget' && settings.layout === 'canvas') home();
        arrange();
    }
    addEventListener('resize', replace);

    // ---------- Перетягування ----------
    let press = null;
    addEventListener('pointerdown', (e) => { press = e; }, true);
    function drag(pages) {
        // пальцем віджет тягнеться лише за шапку, решта гортає сторінку
        if (full || !press || press.pointerType === 'touch' && !press.target.closest('#top, #names, #cover, #handle')) return;
        const from = press, box = geometry[pages], id = from.pointerId;
        let started = false;
        const move = (e) => {
            if (e.pointerId !== id) return;
            const dx = e.clientX - from.clientX, dy = e.clientY - from.clientY;
            if (!started) {
                if (Math.hypot(dx, dy) < 4) return;
                started = moved = true;
                document.getElementById('w').setPointerCapture(id);
                stage.hits(null);
            }
            const left = settings.format === 'widget' ? wings(pages)[0] : 0;
            positions[key()] = { x: box.x + dx + left, y: box.y + dy };
            arrange();
        };
        const end = (e) => {
            if (e.pointerId !== id) return;
            removeEventListener('pointermove', move, true);
            removeEventListener('pointerup', end, true);
            removeEventListener('pointercancel', end, true);
            if (started) arrange();
        };
        addEventListener('pointermove', move, true);
        addEventListener('pointerup', end, true);
        addEventListener('pointercancel', end, true);
    }

    // ---------- Музика: уривок на 30 секунд, а не ціла пісня ----------
    const ROOT = 'C:\\Музика\\Cynthoni\\';
    const tracks = [{
        path: ROOT + 'track.m4a', title: 'Endlessly Dying Machine', artist: 'Cynthoni', album: 'LIFELESS MISERY', albumArtist: 'Cynthoni',
        disc: null, number: 1, duration: 30, cover: 'track.jpg', size: 1, modified: 1,
    }];
    const pcm = new Map();   // назва файла -> { data, rate }
    async function decode(name) {
        if (pcm.has(name)) return;
        pcm.set(name, null);
        const file = await (await fetch('media/' + name)).arrayBuffer();
        const sound = await new OfflineAudioContext(1, 1, 44100).decodeAudioData(file);
        const data = sound.getChannelData(0).slice();
        for (let c = 1; c < sound.numberOfChannels; c++) sound.getChannelData(c).forEach((v, i) => { data[i] += v; });
        for (let i = 0; i < data.length; i++) data[i] /= sound.numberOfChannels;
        pcm.set(name, { data, rate: sound.sampleRate });
    }
    // качається одразу, не чекаючи на інтерфейс
    const decoded = decode('track.m4a').catch((e) => console.warn('звук не прочитався:', e));
    function listen() {
        const player = document.getElementById('player');
        const step = createAnalyzer(44100);
        let last = 0;
        (function tick(now) {
            requestAnimationFrame(tick);
            if (now - last < 15) return;   // як у програмі, розбір раз на 16 мс
            last = now;
            const name = player.src.split('/').pop(), sound = pcm.get(name);
            const on = sound && !player.paused;
            emit('audio', step(on ? sound.data : null, on ? Math.floor(player.currentTime * sound.rate) : 0, now || 0));
        })(0);
    }
    function applyVolume() {
        const player = document.getElementById('player');
        player.muted = settings.volume === 0;
        stage.sound(!player.muted);
    }

    // ---------- Команди інтерфейсу ----------
    const MY = 'my';
    const onlyInApp = () => note('У демо цього немає, але в програмі працює');
    const commands = {
        get_view: () => view(),
        update_settings({ patch }) {
            const old = geometry.closed, { layout } = settings;
            settings = { ...settings, ...patch };
            if (settings.layout !== layout) { settle(old); arrange(); }
            if ('volume' in patch) applyVolume();
            tell();
        },
        ready() {},
        set_hit_rects: ({ rects }) => stage.hits(rects[0][2] > 1e4 ? null : rects[0]),
        set_format_cmd: ({ format }) => setFormat(format),
        drag_start: ({ pages }) => drag(pages),
        resize_begin({ pages }) {
            const a = area(), box = geometry[pages], form = FORMS[settings.layout];
            let min, max;
            if (settings.format === 'mini') [min, max] = [[MINI.min, MINI.h], [MINI.max, MINI.h]];
            else if (settings.format === 'window') [min, max] = [[WINDOW.minW, WINDOW.minH], [a.w, a.h]];
            else {
                const side = wings(pages).reduce((x, y) => x + y), shut = pages === 'closed';
                min = [form.min[0] + side, shut ? form.min[1] : form.openMin];
                max = [form.max[0] + side, shut ? form.max[1] : form.openMax];
            }
            return {
                min: [Math.min(min[0], box.w), Math.min(min[1], box.h)],
                max: [Math.max(box.w, Math.min(max[0], a.w - EDGE - box.x)), Math.max(box.h, Math.min(max[1], a.h - EDGE - box.y))],
            };
        },
        resize_end({ pages, w, h }) {
            const form = FORMS[settings.layout], old = sizes[key()] || { h: form.size[1], openH: form.openH };
            const side = settings.format === 'widget' ? wings(pages).reduce((x, y) => x + y) : 0;
            const shut = settings.format !== 'widget' || pages === 'closed' || form.wing;
            sizes[key()] = { ...old, w: w - side, [shut ? 'h' : 'openH']: h };
            moved = true;
            arrange();
        },
        // у програмі хрестик ховає віджет у трей, а тут він повертається на своє місце
        close_cmd() {
            const w = document.getElementById('w');
            w.style.visibility = 'hidden';
            setTimeout(() => {
                Shell.pages.forEach(togglePage);
                settings.format = 'widget';
                settings.layout = 'canvas';
                home();
                arrange();
                tell();
                w.style.visibility = '';
            }, 900);
        },
        show_menu() {},
        set_login_cmd() {
            onlyInApp();
            setTimeout(tell, 50);   // перемикач повертається назад
        },

        save_my_theme({ theme }) {
            const mine = skins.find((s) => s.id === MY) || { ...skins[0], id: MY, name: 'Мої теми', builtin: false, editable: true, themes: [] };
            const known = mine.themes.some((t) => t.id === theme.id);
            const next = { ...mine, themes: known ? mine.themes.map((t) => (t.id === theme.id ? theme : t)) : [...mine.themes, theme] };
            skins = [skins[0], next];
            Object.assign(settings, { skin: MY, theme: theme.id });
            tell();
            return theme.id;
        },
        delete_my_theme({ id }) {
            const mine = skins.find((s) => s.id === MY), left = mine.themes.filter((t) => t.id !== id);
            skins = left.length ? [skins[0], { ...mine, themes: left }] : [skins[0]];
            if (settings.theme === id) Object.assign(settings, left.length ? { theme: left[0].id } : { skin: 'pixel', theme: 'wallpaper' });
            tell();
        },
        delete_skin: onlyInApp,
        import_skin: onlyInApp,
        export_my_skin: onlyInApp,

        player_playing() {},
        music_library: () => ({
            library: { folders: [{ path: 'C:\\Музика', count: tracks.length, available: true }], tracks },
            reading: null, liked: [], covers: 'covers',
        }),
        music_look() {},
        add_music_cmd: onlyInApp,
        remove_music_cmd: onlyInApp,
        music_cover: ({ file }) => 'media/' + tracks.find((t) => t.path === file).cover,
        music_like() {},
        media_now: () => null,
        media_cmd() {},
        update_look: () => ({ version: null, loading: null }),
        update_now() {},
    };
    const skinReady = fetch('media/skin.json').then((r) => r.json()).then((pack) => {
        skins = [{ ...pack, builtin: true, editable: false, themes: pack.themes.map((t) => ({ ...t, style: { ...STYLE, ...t.style } })) }];
        home();
        geometry = place();
    });
    window.__TAURI__ = {
        core: {
            invoke: async (name, args = {}) => { await skinReady; return commands[name](args); },
            convertFileSrc: (path) => 'media/' + path.split('\\').pop(),
        },
        event: { listen: (name, f) => { (listeners[name] ||= []).push(f); } },
    };

    // ---------- Миша ----------
    document.documentElement.addEventListener('pointerenter', () => emit('hover', true));
    document.documentElement.addEventListener('pointerleave', () => emit('hover', false));
    // у програмі коліщатко міняє гучність, а тут гортає сторінку
    addEventListener('wheel', (e) => { if (!e.target.closest?.('#page')) e.stopImmediatePropagation(); }, { capture: true, passive: true });

    // ---------- Початок ----------
    addEventListener('load', async () => {
        const player = document.getElementById('player');
        player.muted = true;
        listen();
        await Library.ready;
        await decoded;
        await stage.ready();   // спершу поява, потім музика
        Player.playList(Library.tracks);
        // Заборонено автозапуск або людина просила менше руху: віджет чекає на «грати» одразу зі звуком.
        // Дивимось саме на відмову браузера, бо пауза буває й тоді, коли демо просто поза екраном
        const wait = () => commands.update_settings({ patch: { volume: defaults.volume } });
        if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
            player.pause();
            wait();
        } else {
            player.play().catch((e) => { if (e.name === 'NotAllowedError') wait(); });
            if (!visible) hold();
        }
    });

    // ---------- Для сторінки ----------
    let paused = false;
    function hold() {
        const player = document.getElementById('player');
        if (player.muted && !player.paused) { paused = true; player.pause(); }
    }
    let pointing = 0;
    window.demo = {
        replace,
        // показує на віджеті те, про що підказка: блимає перше з переліченого, що зараз видно
        point(selectors) {
            clearInterval(pointing);
            document.querySelectorAll('.pointed').forEach((el) => el.classList.remove('pointed'));
            const target = selectors.map((s) => document.querySelector(s)).find((el) => el?.checkVisibility());
            if (!target) return;
            Shell.wake();
            pointing = setInterval(Shell.wake, 500);   // доки блимає, кнопки не ховаються
            target.classList.add('pointed');
            setTimeout(() => { clearInterval(pointing); target.classList.remove('pointed'); }, 2400);
        },
        toggleSound() {
            commands.update_settings({ patch: { volume: settings.volume ? 0 : defaults.volume } });
            if (settings.volume && !Player.playing) Player.toggle();
        },
        // поза екраном демо без звуку спиняється зовсім, а зі звуком лише не малює
        setVisible(on) {
            if (on === visible) return;
            visible = on;
            if (!on) hold();
            if (!on) return;
            if (paused) { paused = false; document.getElementById('player').play().catch(() => {}); }
            waiting.splice(0).forEach((f) => nextFrame(f));
        },
    };
})();
