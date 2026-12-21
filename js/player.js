// Власне керування для відео. Використовує text() і root з js/app.js, він підключений раніше.
// Смуга часу — пульс: пройдена частина б'ється хвилею, поки відео грає, і вирівнюється на паузі.
const PLAYER_ICONS = {
    play: '<path d="M7 4 20 12 7 20Z"/>',
    pause: '<path d="M8 4v16M16 4v16"/>',
    sound: '<path d="M3 9v6h4l5 4V5L7 9Z"/><path d="M16 9a4 4 0 0 1 0 6M18.5 6a8 8 0 0 1 0 12"/>',
    muted: '<path d="M3 9v6h4l5 4V5L7 9Z"/><path d="M16 9.5l5 5M21 9.5l-5 5"/>',
    expand: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
    shrink: '<path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/>',
};
const PULSE_LENGTH = 170;   // px перед рискою, на яких видно хвилю
const PULSE_HEIGHT = 15;    // px найбільшого відхилення від лінії
const PLAYER_IDLE = 2500;   // мс без руху миші, після яких керування ховається

function formatTime(seconds) {
    const total = Math.floor(seconds) || 0;
    return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}

function savedVolume() {
    const value = parseFloat(localStorage.getItem('volume'));
    return value >= 0 && value <= 1 ? value : 1;
}

function createPlayer({ src, poster, onError }) {
    const player = document.createElement('div');
    player.className = 'player';
    player.innerHTML = `
        <video playsinline autoplay></video>
        <div class="player-controls">
            <div class="player-seek">
                <svg class="player-pulse" aria-hidden="true" fill="none" stroke-linecap="round" stroke-linejoin="round">
                    <path class="pulse-rest"/><path class="pulse-loaded"/><path class="pulse-glow"/><path class="pulse-played"/><path class="pulse-mark"/>
                </svg>
                <input type="range" min="0" max="1" step="any" value="0">
            </div>
            <div class="player-row">
                <button type="button" class="player-button player-toggle"></button>
                <span class="player-time"></span>
                <button type="button" class="player-button player-mute"></button>
                <div class="player-volume">
                    <div class="player-line"><i class="player-played"></i></div>
                    <input type="range" min="0" max="1" step="0.05">
                </div>
                <button type="button" class="player-button player-full"></button>
            </div>
        </div>`;

    const find = (selector) => player.querySelector(selector);
    const video = find('video');
    const seek = find('.player-seek input');
    const volume = find('.player-volume input');
    let dragging = false;
    let waiting = false;
    let idleTimer = 0;
    let frame = 0;
    let beat = 0;   // сила хвилі: 1 — грає, 0 — рівна лінія

    function setButton(selector, icon, label) {
        const button = find(selector);
        button.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${PLAYER_ICONS[icon]}</svg>`;
        button.setAttribute('aria-label', text(label));
    }

    // ---------- Що показано ----------
    function drawTime() {
        const duration = video.duration || 0;
        if (!dragging) seek.value = duration ? video.currentTime / duration : 0;
        const time = dragging ? seek.value * duration : video.currentTime;
        find('.player-time').textContent = `${formatTime(time)} / ${formatTime(duration)}`;
        seek.setAttribute('aria-valuetext', formatTime(time));

        // скільки вже завантажилось від поточного місця
        let loaded = 0;
        for (let i = 0; i < video.buffered.length; i++) {
            if (video.buffered.start(i) <= video.currentTime + .5) loaded = video.buffered.end(i);
        }
        drawPulse(Number(seek.value), duration ? loaded / duration : 0);
    }

    // Хвиля лише намальована, звук вона не слухає; від гучності залежить тільки її висота
    function drawPulse(at, loaded) {
        const { clientWidth: width, clientHeight: height } = find('.player-pulse');
        const middle = height / 2;
        const x = at * width;
        const time = performance.now() / 1000;
        const strength = beat * PULSE_HEIGHT * (video.muted ? .35 : .35 + .65 * video.volume);

        const start = Math.max(0, x - PULSE_LENGTH);
        let wave = `M0 ${middle}H${start.toFixed(1)}`;
        for (let i = start; i < x; i += 4) {
            const near = 1 - (x - i) / PULSE_LENGTH;   // що ближче до риски, то вища
            const shift = Math.sin(i * .9 + time * 14) * (.5 + .5 * Math.sin(i * .23 - time * 9));
            wave += `L${i.toFixed(1)} ${(middle + shift * near * near * strength).toFixed(1)}`;
        }
        wave += `L${x.toFixed(1)} ${middle}`;

        find('.pulse-rest').setAttribute('d', `M${x} ${middle}H${width}`);
        find('.pulse-loaded').setAttribute('d', `M${x} ${middle}H${Math.max(x, loaded * width)}`);
        find('.pulse-glow').setAttribute('d', wave);
        find('.pulse-played').setAttribute('d', wave);
        const half = dragging ? 18 : 13;
        find('.pulse-mark').setAttribute('d', `M${x + 2.5} ${middle - half}L${x - 2.5} ${middle + half}`);
    }

    // Поки відео грає, смуга рухається щокадру: подія timeupdate приходить лише 4 рази за секунду.
    // Після паузи цикл живе ще мить, щоб хвиля плавно вляглась. Сховане керування не малюємо
    function tick() {
        const target = video.paused || waiting || reducedMotion ? 0 : 1;
        beat += (target - beat) * .12;
        if (beat < .01) beat = 0;
        if (!player.classList.contains('is-idle')) drawTime();
        frame = player.isConnected && (!video.paused || beat > 0) ? requestAnimationFrame(tick) : 0;
    }

    function drawState() {
        player.classList.toggle('is-waiting', waiting);   // риска блимає, поки відео довантажується
        drawTime();
        setButton('.player-toggle', video.paused ? 'play' : 'pause', video.paused ? 'playerPlay' : 'playerPause');
        if (!video.paused && !frame) frame = requestAnimationFrame(tick);
        wake();
    }

    function drawVolume() {
        const level = video.muted ? 0 : video.volume;
        volume.value = level;
        find('.player-volume').style.setProperty('--at', level);
        setButton('.player-mute', level === 0 ? 'muted' : 'sound', level === 0 ? 'soundOnLabel' : 'soundOffLabel');
    }

    function drawFull() {
        const isFull = document.fullscreenElement === player;
        setButton('.player-full', isFull ? 'shrink' : 'expand', isFull ? 'playerShrink' : 'playerExpand');
    }

    // Керування видно після руху миші, тапу чи клавіші; на паузі й під час перетягування воно не ховається
    function wake() {
        player.classList.remove('is-idle');
        clearTimeout(idleTimer);
        idleTimer = setTimeout(() => {
            player.classList.toggle('is-idle', !video.paused && !dragging);
        }, PLAYER_IDLE);
    }

    // ---------- Дії ----------
    function toggle() {
        if (video.paused) video.play().catch(() => {});   // браузер може заборонити звук без тапу: лишиться пауза
        else video.pause();
    }

    function setVolume(level) {
        video.volume = Math.min(1, Math.max(0, level));
        video.muted = video.volume === 0;
        if (video.volume > 0) localStorage.setItem('volume', video.volume);
    }

    function toggleMute() {
        if (video.muted || video.volume === 0) {
            video.muted = false;
            if (video.volume === 0) video.volume = savedVolume() || 1;
        } else {
            video.muted = true;
        }
    }

    function toggleFull() {
        if (document.fullscreenElement) document.exitFullscreen();
        else if (player.requestFullscreen) player.requestFullscreen().catch(() => {});
        else video.webkitEnterFullscreen?.();   // айфон уміє на весь екран лише саме відео, зі своїм керуванням
    }

    function jump(seconds) {
        video.currentTime = Math.min(video.duration || 0, Math.max(0, video.currentTime + seconds));
        drawTime();
    }

    // ---------- Події ----------
    // Мишею клік по відео — пауза. Пальцем перший тап лише показує сховане керування
    let wasIdle = false;
    let isTouch = false;
    video.addEventListener('pointerdown', (event) => {
        wasIdle = player.classList.contains('is-idle');
        isTouch = event.pointerType === 'touch';
    });
    video.addEventListener('click', () => {
        if (isTouch && wasIdle) wake();
        else toggle();
    });
    video.addEventListener('dblclick', () => { if (!isTouch) toggleFull(); });
    player.addEventListener('pointermove', wake);
    player.addEventListener('pointerdown', wake);

    find('.player-toggle').addEventListener('click', toggle);
    find('.player-mute').addEventListener('click', toggleMute);
    find('.player-full').addEventListener('click', toggleFull);
    volume.addEventListener('input', () => setVolume(Number(volume.value)));

    seek.addEventListener('input', () => {
        dragging = true;
        video.currentTime = seek.value * (video.duration || 0);
        drawTime();
        drawState();
    });
    seek.addEventListener('change', () => {
        dragging = false;
        drawState();
    });

    const KEYS = {
        Space: toggle, KeyK: toggle, KeyM: toggleMute, KeyF: toggleFull,
        ArrowLeft: () => jump(-5), ArrowRight: () => jump(5),
        ArrowUp: () => setVolume(video.volume + .1), ArrowDown: () => setVolume(video.volume - .1),
    };
    // event.code, щоб клавіші працювали й з українською розкладкою
    function onKey(event) {
        if (!player.isConnected) return document.removeEventListener('keydown', onKey);
        wake();   // керування показуємо на будь-яку клавішу, щоб Tab не блукав по невидимих кнопках
        const action = KEYS[event.code];
        if (!action || event.ctrlKey || event.metaKey || event.altKey) return;
        if (event.code === 'Space' && event.target.closest?.('button')) return;   // пробіл натискає кнопку у фокусі
        event.preventDefault();
        action();
    }
    document.addEventListener('keydown', onKey);
    player.addEventListener('fullscreenchange', drawFull);

    for (const name of ['play', 'pause', 'ended']) video.addEventListener(name, () => { waiting = false; drawState(); });
    video.addEventListener('waiting', () => { waiting = true; drawState(); });
    video.addEventListener('playing', () => { waiting = false; drawState(); });
    for (const name of ['loadedmetadata', 'durationchange', 'progress', 'seeked']) video.addEventListener(name, drawTime);
    video.addEventListener('volumechange', drawVolume);
    video.addEventListener('error', onError);

    seek.setAttribute('aria-label', text('playerSeek'));
    volume.setAttribute('aria-label', text('playerVolume'));
    video.poster = poster;
    video.volume = savedVolume();
    video.src = src;
    drawTime();
    drawVolume();
    drawFull();
    drawState();
    new ResizeObserver(drawTime).observe(find('.player-pulse'));   // ширина відома лише після вставки, і міняється на весь екран
    return player;
}
