// ---------- Фон «Tsakh te amat» ----------
// Рядки на різній «глибині»: дальні дрібніші, тьмяніші й повільніші.
// Кожна фраза — окремий шматок з невеликим зсувом і нахилом, щоб виглядало «від руки», але читалось.
const tilt = document.createElement('div');
tilt.className = 'tilt';
document.getElementById('drift').appendChild(tilt);

const PHRASE = 'Tsakh te amat';
const ROWS = 36;                           // шар удвічі більший за екран, тому рядків багато
const rand = (min, max) => min + Math.random() * (max - min);

for (let i = 0; i < ROWS; i++) {
    const depth = (i % 3) / 2;             // 0 — далеко, 1 — близько
    const row = document.createElement('div');
    row.className = 'row';

    for (let k = 0; k < 20; k++) {
        const word = document.createElement('span');
        word.className = 'word';
        word.textContent = PHRASE;
        word.style.marginRight = rand(0.3, 0.8) + 'em';
        word.style.transform = `translateY(${rand(-0.3, 0.3)}em) rotate(${rand(-5, 5)}deg)`;
        row.appendChild(word);
    }
    // Друга половина — точна копія першої, щоб петля руху (зсув на -50%) не смикалась
    [...row.children].forEach(w => row.appendChild(w.cloneNode(true)));

    row.style.top = (i / ROWS * 100) + '%';
    row.style.marginLeft = -rand(0, 12) + 'em';  // рядки зсунуті один щодо одного, без рівних стовпчиків
    row.style.fontSize = (0.9 + depth * 1.3) + 'rem';
    // Тут прозорість для світлої теми; у темній весь шар додатково приглушений через --drift-k
    row.dataset.opacity = (0.08 + depth * 0.16) * 2.4;
    row.style.opacity = row.dataset.opacity;
    row.dataset.duration = 480 - depth * 200;   // секунд на один повний цикл
    tilt.appendChild(row);
}

// Рух рядків рахується в спільному таймері нижче (див. «Анімація»)
const driftRows = [...tilt.children];

let driftHidden = false;   // фон вимкнений, коли титулка повністю прогорнута (див. «Затемнення»)

function moveDrift(seconds) {
    if (driftHidden) return;
    for (const row of driftRows) {
        const cycle = (seconds / row.dataset.duration) % 1;
        // Друга половина рядка — копія першої, тому зсув від -50% до 0 зациклюється без стрибка
        row.style.transform = `translateX(${-50 + cycle * 50}%)`;
    }
}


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

// ---------- Анімація ----------
// Фон і фантоми рухаються одним таймером на 20 кадрів за секунду. CSS-анімації йшли б на 60,
// і браузер щоразу перемальовував би весь екран — від цього й гудів комп. Рух повільний, тож 20 вистачає.
const ANIMATION_FPS = 20;
const animationStart = performance.now();

function animate() {
    const seconds = (performance.now() - animationStart) / 1000;
    moveDrift(seconds);
    movePhantoms(seconds);
}

animate();
if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    setInterval(animate, 1000 / ANIMATION_FPS);
}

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

layoutRing();
addEventListener('resize', layoutRing);

// ---------- Тексти uk / en ----------
const TEXTS = {
    uk: {
        dark: 'темна', light: 'світла', theme: 'Тема', lang: 'Мова',
        contact: 'написати мені',
        portfolio: 'портфоліо', projects: 'мої проєкти', about: 'про мене', sections: 'Розділи',
        prev: 'Попередній розділ', next: 'Наступний розділ', details: 'натисни для подробиць',
        soundOn: 'тапни, щоб увімкнути звук', soundOff: 'тапни, щоб вимкнути звук',
        soundOnLabel: 'Увімкнути звук', soundOffLabel: 'Вимкнути звук',
    },
    en: {
        dark: 'dark', light: 'light', theme: 'Theme', lang: 'Language',
        contact: 'contact me',
        portfolio: 'portfolio', projects: 'my projects', about: 'about me', sections: 'Sections',
        prev: 'Previous section', next: 'Next section', details: 'tap for details',
        soundOn: 'tap to turn the sound on', soundOff: 'tap to turn the sound off',
        soundOnLabel: 'Turn sound on', soundOffLabel: 'Turn sound off',
    },
};

const root = document.documentElement;
const themeButton = document.getElementById('theme');
const langButton = document.getElementById('lang');
const heroVideo = document.getElementById('hero-video');
const soundHint = document.getElementById('sound-hint');

// Підсвічує в перемикачі той варіант, що зараз увімкнений
function markActive(button, value) {
    for (const option of button.querySelectorAll('[data-value]')) {
        option.classList.toggle('is-active', option.dataset.value === value);
    }
}

// Вибір теми й мови запам'ятовується; без нього — як у системі / браузері
function saved(key, allowed, fallback) {
    const value = localStorage.getItem(key);
    return allowed.includes(value) ? value : fallback;
}

// ---------- Мова ----------
function text(key) {
    return TEXTS[root.lang][key];
}

function updateSoundTexts() {
    soundHint.textContent = text(heroVideo.muted ? 'soundOn' : 'soundOff');
    heroVideo.setAttribute('aria-label', text(heroVideo.muted ? 'soundOnLabel' : 'soundOffLabel'));
}

function applyLang(lang) {
    root.lang = lang;
    for (const element of document.querySelectorAll('[data-i18n]')) {
        element.textContent = text(element.dataset.i18n);
    }
    themeButton.setAttribute('aria-label', text('theme'));
    langButton.setAttribute('aria-label', text('lang'));
    document.querySelector('.sections').setAttribute('aria-label', text('sections'));
    labelTurns();
    markActive(langButton, lang);
    updateSoundTexts();
}

applyLang(saved('lang', ['uk', 'en'], navigator.language.startsWith('uk') ? 'uk' : 'en'));
showFront();   // після мови: підписи біля кнопок беруть тексти з TEXTS

langButton.addEventListener('click', () => {
    const next = root.lang === 'uk' ? 'en' : 'uk';
    applyLang(next);
    localStorage.setItem('lang', next);
});

// ---------- Тема ----------
function applyTheme(theme) {
    root.dataset.theme = theme;
    markActive(themeButton, theme);
}

const systemTheme = matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
applyTheme(saved('theme', ['light', 'dark'], systemTheme));

// Плавний перехід вмикаємо лише після першого кадру, щоб при завантаженні тема не «перетікала»
requestAnimationFrame(() => requestAnimationFrame(() => root.classList.add('theme-ready')));

themeButton.addEventListener('click', () => {
    const next = root.dataset.theme === 'light' ? 'dark' : 'light';
    applyTheme(next);
    localStorage.setItem('theme', next);
});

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
