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
    updateReel();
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

// ---------- Прев'ю в картці «портфоліо» ----------
// Три смуги на фоні картки, кожна по черзі крутить свою частину найкращих відео.
// Грають лише тоді, коли картка спереду і коло на екрані, інакше на паузі, щоб не вантажити комп
const reelCard = document.getElementById('portfolio-reels').closest('.card');
const reels = [...document.querySelectorAll('#portfolio-reels video')].map((element) => ({ element, clips: [], index: 0 }));
let ringVisible = false;

const REEL_SPEED = 0.75;   // трохи сповільнені, щоб на фоні не мельтешило

function showReelClip(reel) {
    const clip = reel.clips[reel.index];
    reel.element.src = clip.preview;
    reel.element.poster = clip.poster;
    reel.element.playbackRate = REEL_SPEED;   // нове джерело скидає швидкість, тому ставимо щоразу
    reel.element.defaultPlaybackRate = REEL_SPEED;
}

// Грає одна смуга за раз: доиграла — показує наступне своє відео на паузі, а естафету бере наступна смуга
let activeReel = 0;

function updateReel() {
    const playing = ringVisible && reelCard.classList.contains('is-front');
    reels.forEach((reel, i) => {
        reel.element.classList.toggle('is-active', i === activeReel);   // решта затемнені
        if (reel.clips.length === 0) return;
        if (playing && i === activeReel) reel.element.play().catch(() => {});   // автозапуск може заборонити браузер — тоді лишається постер
        else reel.element.pause();
    });
}

reels.forEach((reel, i) => {
    reel.element.addEventListener('ended', () => {
        reel.index = (reel.index + 1) % reel.clips.length;
        showReelClip(reel);
        activeReel = (i + 1) % reels.length;
        updateReel();
    });
});

new IntersectionObserver(([entry]) => {
    ringVisible = entry.isIntersecting;
    updateReel();
}).observe(ring);

fetch('data/videos.json')
    .then((response) => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        return response.json();
    })
    .then((data) => {
        // найкращі роздаємо по смугах по черзі: 1-ше, 4-те, 7-ме — у першу і так далі
        data.videos.filter((video) => video.tags.includes('best'))
            .forEach((video, i) => reels[i % reels.length].clips.push(video));
        for (const reel of reels) {
            if (reel.clips.length > 0) showReelClip(reel);
        }
        updateReel();
    })
    .catch((error) => console.error('Не вдалося завантажити data/videos.json:', error));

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
