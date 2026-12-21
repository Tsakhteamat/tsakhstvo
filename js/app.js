// ---------- Гарна адреса ----------
// Старі посилання й закешовані сторінки можуть вести на contacts.html чи index.html.
// Сторінка та сама, тож просто прибираємо «.html» з рядка адреси, без перезавантаження.
if (location.pathname.endsWith('.html')) {
    const cleanPath = location.pathname.replace(/(index)?\.html$/, '');
    history.replaceState(null, '', cleanPath + location.search + location.hash);
}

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

let driftHidden = false;   // головна вимикає фон, коли титулка повністю прогорнута (js/home.js)

function moveDrift(seconds) {
    if (driftHidden) return;
    for (const row of driftRows) {
        const cycle = (seconds / row.dataset.duration) % 1;
        // Друга половина рядка — копія першої, тому зсув від -50% до 0 зациклюється без стрибка
        row.style.transform = `translateX(${-50 + cycle * 50}%)`;
    }
}


// ---------- Анімація ----------
// Усе, що рухається, оновлюється одним таймером на 20 кадрів за секунду. CSS-анімації йшли б на 60,
// і браузер щоразу перемальовував би весь екран — від цього й гудів комп. Рух повільний, тож 20 вистачає.
// Сторінки додають свої кроки в animationTicks (головна — фантоми назви).
const ANIMATION_FPS = 20;
const animationStart = performance.now();
const animationTicks = [moveDrift];
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

function animate() {
    const seconds = (performance.now() - animationStart) / 1000;
    for (const tick of animationTicks) tick(seconds);
}

animate();
if (!reducedMotion) {
    setInterval(animate, 1000 / ANIMATION_FPS);
}

// ---------- Тексти uk / en ----------
const TEXTS = {
    uk: {
        dark: 'темна', light: 'світла', theme: 'Тема', lang: 'Мова',
        contact: 'написати мені', home: 'на головну',
        portfolio: 'портфоліо', projects: 'мої проєкти', about: 'про мене', sections: 'Розділи',
        prev: 'Попередній розділ', next: 'Наступний розділ', details: 'натисни для подробиць',
        soundOn: 'тапни, щоб увімкнути звук', soundOff: 'тапни, щоб вимкнути звук',
        soundOnLabel: 'Увімкнути звук', soundOffLabel: 'Вимкнути звук',
        contactsCall: 'зв\'язатись зі мною',
        contactsList: 'Контакти', close: 'закрити',
        viberHint: 'відскануй камерою телефона або у Viber', viberQrAlt: 'QR-код Viber',
        tagsLabel: 'Теги', resetTags: 'скинути все', activeFilters: 'активні фільтри:', noFilters: 'нічого не вибрано', removeTag: 'Прибрати тег', noVideos: 'з такими тегами відео немає',
        videoSoon: 'відео скоро з\'явиться', loadError: 'не вдалося завантажити відео, онови сторінку',
        allProjects: 'усі проєкти', shots: 'Скріни', shotPrev: 'назад', shotNext: 'далі',
        projectsError: 'не вдалося завантажити проєкти, онови сторінку',
        storyRole: 'моя роль', storyIdea: 'ідея', storyInspiration: 'натхнення', storyMaking: 'як робилось', storyNow: 'зараз',
        storyStub: 'Тут буде твій текст, два-три речення.',
    },
    en: {
        dark: 'dark', light: 'light', theme: 'Theme', lang: 'Language',
        contact: 'contact me', home: 'home',
        portfolio: 'portfolio', projects: 'my projects', about: 'about me', sections: 'Sections',
        prev: 'Previous section', next: 'Next section', details: 'tap for details',
        soundOn: 'tap to turn the sound on', soundOff: 'tap to turn the sound off',
        soundOnLabel: 'Turn sound on', soundOffLabel: 'Turn sound off',
        contactsCall: 'get in touch',
        contactsList: 'Contacts', close: 'close',
        viberHint: 'scan it with your phone camera or in Viber', viberQrAlt: 'Viber QR code',
        tagsLabel: 'Tags', resetTags: 'clear all', activeFilters: 'active filters:', noFilters: 'nothing selected', removeTag: 'Remove tag', noVideos: 'no videos with these tags',
        videoSoon: 'the video is coming soon', loadError: 'couldn\'t load the videos, refresh the page',
        allProjects: 'all projects', shots: 'Screenshots', shotPrev: 'back', shotNext: 'next',
        projectsError: 'couldn\'t load the projects, refresh the page',
        storyRole: 'my role', storyIdea: 'the idea', storyInspiration: 'inspiration', storyMaking: 'how it was made', storyNow: 'now',
        storyStub: 'Your text goes here, two or three sentences.',
    },
};

const root = document.documentElement;
const themeButton = document.getElementById('theme');
const langButton = document.getElementById('lang');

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
// Тексти з data-i18n перекладаються тут; решту сторінка оновлює сама через langHooks
const langHooks = [];

function text(key) {
    return TEXTS[root.lang][key];
}

function applyLang(lang) {
    root.lang = lang;
    for (const element of document.querySelectorAll('[data-i18n]')) {
        element.textContent = text(element.dataset.i18n);
    }
    for (const element of document.querySelectorAll('[data-i18n-label]')) {
        element.setAttribute('aria-label', text(element.dataset.i18nLabel));
    }
    for (const element of document.querySelectorAll('[data-i18n-alt]')) {
        element.alt = text(element.dataset.i18nAlt);
    }
    themeButton.setAttribute('aria-label', text('theme'));
    langButton.setAttribute('aria-label', text('lang'));
    markActive(langButton, lang);
    for (const hook of langHooks) hook();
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
