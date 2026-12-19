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
    // Друга половина — точна копія першої, щоб петля анімації (зсув на -50%) не смикалась
    [...row.children].forEach(w => row.appendChild(w.cloneNode(true)));

    row.style.top = (i / ROWS * 100) + '%';
    row.style.marginLeft = -rand(0, 12) + 'em';  // рядки зсунуті один щодо одного, без рівних стовпчиків
    row.style.fontSize = (0.9 + depth * 1.3) + 'rem';
    // Тут прозорість для світлої теми; у темній весь шар додатково приглушений через --drift-k
    row.style.opacity = (0.08 + depth * 0.16) * 2.4;
    row.style.animationDuration = (480 - depth * 200) + 's';
    tilt.appendChild(row);
}

// ---------- Фантоми назви ----------
// Копії назви кружляють навколо неї з різним радіусом, швидкістю й напрямком
const title = document.getElementById('title');
const PHANTOMS = 5;
const titleText = title.textContent.trim();

for (let i = 0; i < PHANTOMS; i++) {
    const phantom = document.createElement('span');
    phantom.className = 'phantom';
    phantom.setAttribute('aria-hidden', 'true');
    phantom.textContent = titleText;
    phantom.style.setProperty('--r', rand(0.12, 0.3) + 'em');
    phantom.style.setProperty('--s', rand(0.96, 1.06));
    phantom.style.opacity = rand(0.15, 0.35);
    phantom.style.animationDuration = rand(5, 11) + 's';
    phantom.style.animationDelay = -rand(0, 11) + 's';   // щоб стартували з різних точок кола
    if (i % 2) phantom.style.animationDirection = 'reverse';
    title.prepend(phantom);
}

// ---------- Тексти uk / en ----------
const TEXTS = {
    uk: {
        dark: 'темна', light: 'світла', theme: 'Тема', lang: 'Мова',
        contact: 'написати мені',
        soundOn: 'тапни, щоб увімкнути звук', soundOff: 'тапни, щоб вимкнути звук',
        soundOnLabel: 'Увімкнути звук', soundOffLabel: 'Вимкнути звук',
    },
    en: {
        dark: 'dark', light: 'light', theme: 'Theme', lang: 'Language',
        contact: 'contact me',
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
    markActive(langButton, lang);
    updateSoundTexts();
}

applyLang(saved('lang', ['uk', 'en'], navigator.language.startsWith('uk') ? 'uk' : 'en'));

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
