// Головна: фантоми назви, приглушення фону при прокрутці, коло розділів і відео.
// Спільне для всіх сторінок (фон, тема, мова, таймер анімації) — у js/app.js, він підключений раніше.

// ---------- Фантоми назви ----------
// Копії назви кружляють навколо неї з різним радіусом, швидкістю й напрямком
const title = document.getElementById('title');
const PHANTOMS = 5;
const titleText = title.textContent.trim();

const phantoms = [];

for (let i = 0; i < PHANTOMS; i++) {
    const phantom = document.createElement('span');
    phantom.className = 'phantom';
    phantom.setAttribute('aria-hidden', 'true');
    phantom.textContent = titleText;
    phantom.style.opacity = rand(0.15, 0.35);
    title.prepend(phantom);
    phantoms.push({
        element: phantom,
        radius: rand(0.12, 0.3),               // em
        scale: rand(0.96, 1.06),
        period: rand(5, 11),                   // секунд на коло
        phase: rand(0, 1),                     // щоб стартували з різних точок кола
        direction: i % 2 ? -1 : 1,
    });
}

// Коли назва поза екраном, фантоми не рахуємо
let titleVisible = true;
new IntersectionObserver(([entry]) => { titleVisible = entry.isIntersecting; }).observe(title);

// Кожен фантом іде по колу, лишаючись рівним (поворот туди й назад навколо назви)
function movePhantoms(seconds) {
    if (!titleVisible) return;
    for (const p of phantoms) {
        const angle = p.direction * ((seconds / p.period + p.phase) % 1) * 360;
        p.element.style.transform =
            `rotate(${angle}deg) translateX(${p.radius}em) rotate(${-angle}deg) scale(${p.scale})`;
    }
}

animationTicks.push(movePhantoms);

// ---------- Hellvizer на ниточці ----------
// Легенько гойдається там, де прив'язаний, а бари стрибають, як у самій програмі
const hang = document.getElementById('hang');
const hangBars = document.getElementById('hang-bars');
const hangContext = hangBars.getContext('2d');
const HANG_COLORS = ['#4F46FF', '#6A3DF0', '#BB33DB', '#F2A6FF', '#FFFFFF'];   // від середини до країв
const BAR = 4;                              // крок бара в пікселях полотна, з них один — просвіт
const BAND = 5;                             // висота однієї смуги кольору
const barCount = hangBars.width / BAR;

function moveHang(seconds) {
    if (!titleVisible) return;
    hang.style.setProperty('--swing', `${Math.sin(seconds * 1.3) * 1.8}deg`);

    const middle = hangBars.height / 2;
    const beat = Math.exp(-(seconds % .5) * 6);
    hangContext.clearRect(0, 0, hangBars.width, hangBars.height);
    for (let i = 0; i < barCount; i++) {
        const place = i / barCount;
        const wave = Math.sin(i * .9 + seconds * 5) * Math.sin(i * .37 - seconds * 3.1);
        const level = .3 + .22 * wave + beat * .5 * (1 - place);   // ліворуч низькі частоти, вони б'ють сильніше
        const height = Math.round(Math.min(Math.max(level, .1), 1) * (middle - 2));
        for (let from = 0; from < height; from += BAND) {
            const size = Math.min(BAND, height - from);
            hangContext.fillStyle = HANG_COLORS[Math.min(from / BAND, HANG_COLORS.length - 1)];
            hangContext.fillRect(i * BAR, middle - from - size, BAR - 1, size);
            hangContext.fillRect(i * BAR, middle + from, BAR - 1, size);
        }
    }
}

animationTicks.push(moveHang);
moveHang(0);   // при вимкненому русі лишається цей кадр

// ---------- Затемнення фону при прокрутці ----------
// Поки титулка їде вгору, фон темнішає, а написи «Tsakh te amat» плавно зникають.
// Коли титулка прогорнута повністю, написи вимикаються зовсім: малювати 36 рядків у кожному кадрі
// повороту кола карток дорого, а під затемненням їх і так не видно.
const dim = document.getElementById('dim');
const drift = document.getElementById('drift');
const DIM_MAX = 0.85;
let dimQueued = false;

function updateDim() {
    dimQueued = false;
    const progress = Math.min(scrollY / innerHeight, 1);
    dim.style.opacity = progress * DIM_MAX;

    driftHidden = progress >= 1;
    drift.style.visibility = driftHidden ? 'hidden' : '';
    for (const row of driftRows) {
        row.style.opacity = row.dataset.opacity * (1 - progress);
    }
}

addEventListener('scroll', () => {
    if (!dimQueued) {
        dimQueued = true;
        requestAnimationFrame(updateDim);
    }
}, { passive: true });
updateDim();

// ---------- Розділи по колу ----------
// Картки стоять на колі; поворот рахуємо кроками без обнулення, щоб коло завжди крутилось коротшим шляхом
const ring = document.getElementById('ring');
const cards = [...ring.querySelectorAll('.card')];
const STEP = 360 / cards.length;
let turn = 0;   // скільки кроків коло вже повернулось

function layoutRing() {
    const width = ring.offsetWidth;
    // радіус такий, щоб картки на колі не перетинались, але й не розлітались далеко
    const radius = Math.max(width / 2 / Math.tan(Math.PI / cards.length), width * 0.8);
    cards.forEach((card, i) => {
        card.style.transform = `rotateY(${i * STEP}deg) translateZ(${radius}px)`;
    });
    ring.style.transform = `translateZ(${-radius}px) rotateY(${-turn * STEP}deg)`;
    ring.dataset.radius = radius;
}

const cardAt = (offset) => cards[(((turn + offset) % cards.length) + cards.length) % cards.length];
const cardName = (card) => card.querySelector('.card-name').textContent;

function showFront() {
    const front = cardAt(0);
    cards.forEach((card) => {
        const isFront = card === front;
        card.classList.toggle('is-front', isFront);
        card.inert = !isFront;   // клікнути й перейти табом можна лише по передній
    });
    labelTurns();
    updateReels();
}

// Біля кожної кнопки підписано, який розділ вона поверне наперед
function labelTurns() {
    const prev = cardName(cardAt(-1));
    const next = cardName(cardAt(1));
    document.getElementById('ring-prev-label').textContent = prev;
    document.getElementById('ring-next-label').textContent = next;
    document.getElementById('ring-prev').setAttribute('aria-label', `${text('prev')}: ${prev}`);
    document.getElementById('ring-next').setAttribute('aria-label', `${text('next')}: ${next}`);
}

function turnRing(direction) {
    turn += direction;
    ring.style.transform = `translateZ(${-ring.dataset.radius}px) rotateY(${-turn * STEP}deg)`;
    showFront();
}

document.getElementById('ring-prev').addEventListener('click', () => turnRing(-1));
document.getElementById('ring-next').addEventListener('click', () => turnRing(1));

ring.parentElement.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowLeft') turnRing(-1);
    if (event.key === 'ArrowRight') turnRing(1);
});

// Свайп на телефоні: зсув пальцем більше 40px повертає коло
let swipeStart = null;
ring.parentElement.addEventListener('pointerdown', (event) => { swipeStart = event.clientX; });
ring.parentElement.addEventListener('pointerup', (event) => {
    if (swipeStart === null) return;
    const shift = event.clientX - swipeStart;
    swipeStart = null;
    if (Math.abs(shift) > 40) turnRing(shift < 0 ? 1 : -1);
});

// ---------- Прев'ю в картках «портфоліо» і «проєкти» ----------
// Три смуги на фоні картки, кожна по черзі крутить свої відео.
// Грають лише тоді, коли картка спереду і коло на екрані, інакше на паузі, щоб не вантажити комп
const reelGroups = [
    createReels('portfolio-reels', 0.75),   // трохи сповільнені, щоб на фоні не мельтешило
    createReels('projects-reels', 1),
];
const REEL_TURN = 6;   // секунд на одну смугу; прев'ю портфоліо коротші й закінчуються раніше
let ringVisible = false;

function createReels(id, speed) {
    const box = document.getElementById(id);
    const card = box.closest('.card');
    const reels = [...box.querySelectorAll('video')].map((element) => ({ element, clips: [], index: 0, startedAt: 0 }));
    let active = 0;

    function showClip(reel) {
        const clip = reel.clips[reel.index];
        reel.element.src = clip.video;
        reel.element.poster = clip.poster;
        reel.element.style.objectFit = clip.fit || '';
        reel.element.playbackRate = speed;   // нове джерело скидає швидкість, тому ставимо щоразу
        reel.element.defaultPlaybackRate = speed;
        reel.startedAt = 0;
    }

    // Грає одна смуга за раз, решта затемнені
    function update() {
        const playing = ringVisible && card.classList.contains('is-front');
        reels.forEach((reel, i) => {
            reel.element.classList.toggle('is-active', i === active);
            if (reel.clips.length === 0) return;
            if (playing && i === active) reel.element.play().catch(() => {});   // автозапуск може заборонити браузер — тоді лишається постер
            else reel.element.pause();
        });
    }

    // Дограла — показує наступне своє відео на паузі, а естафету бере наступна смуга.
    // Якщо відео в смуги одне, воно потім продовжиться з того ж місця
    function pass(reel) {
        reel.startedAt = reel.element.ended ? 0 : reel.element.currentTime;
        if (reel.clips.length > 1) {
            reel.index = (reel.index + 1) % reel.clips.length;
            showClip(reel);
        }
        active = (reels.indexOf(reel) + 1) % reels.length;
        update();
    }

    for (const reel of reels) {
        const isActive = () => reels[active] === reel;
        reel.element.addEventListener('ended', () => { if (isActive()) pass(reel); });
        reel.element.addEventListener('timeupdate', () => {
            if (isActive() && reel.element.currentTime - reel.startedAt > REEL_TURN) pass(reel);
        });
    }

    // Роздає відео по смугах по черзі: 1-ше, 4-те, 7-ме — у першу і так далі
    function setClips(clips) {
        clips.forEach((clip, i) => reels[i % reels.length].clips.push(clip));
        for (const reel of reels) {
            if (reel.clips.length > 0) showClip(reel);
        }
        update();
    }

    return { update, setClips };
}

function updateReels() {
    for (const group of reelGroups) group.update();
}

new IntersectionObserver(([entry]) => {
    ringVisible = entry.isIntersecting;
    updateReels();
}).observe(ring);

function loadClips(path, group, pick) {
    fetch(path)
        .then((response) => {
            if (!response.ok) throw new Error(`HTTP ${response.status}`);
            return response.json();
        })
        .then((data) => group.setClips(pick(data)))
        .catch((error) => console.error(`Не вдалося завантажити ${path}:`, error));
}

loadClips('data/videos.json', reelGroups[0], (data) => data.videos
    .filter((video) => video.tags.includes('best'))
    .map((video) => ({ video: video.preview, poster: video.poster })));
loadClips('data/projects.json', reelGroups[1], (projects) => projects);

layoutRing();
addEventListener('resize', layoutRing);

const heroVideo = document.getElementById('hero-video');

// ---------- Звук відео на головній ----------
// За замовчуванням вимкнений (інакше браузер не дасть автозапуск), вмикається тапом
function toggleSound() {
    heroVideo.muted = !heroVideo.muted;
    updateSoundTexts();
    if (heroVideo.paused) heroVideo.play();
}

heroVideo.addEventListener('click', toggleSound);
heroVideo.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        toggleSound();
    }
});

// Поза екраном відео не крутимо: декодування кадрів, яких ніхто не бачить, тільки гріє комп
new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting) heroVideo.play().catch(() => {});   // автозапуск може заборонити браузер — тоді лишаємо постер
    else heroVideo.pause();
}).observe(heroVideo);

// ---------- Тексти головної ----------
const soundHint = document.getElementById('sound-hint');

function updateSoundTexts() {
    soundHint.textContent = text(heroVideo.muted ? 'soundOn' : 'soundOff');
    heroVideo.setAttribute('aria-label', text(heroVideo.muted ? 'soundOnLabel' : 'soundOffLabel'));
}

langHooks.push(labelTurns, updateSoundTexts);
showFront();          // мова вже вибрана в js/app.js, тож підписи біля кнопок беруть правильні тексти
updateSoundTexts();
