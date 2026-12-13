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

// ---------- Тема ----------
// Вибір запам'ятовується; без нього — як у системі.
const root = document.documentElement;
const themeButton = document.getElementById('theme');

function applyTheme(theme) {
    root.dataset.theme = theme;
    themeButton.setAttribute('aria-pressed', theme === 'light');
}

const savedTheme = localStorage.getItem('theme');
const systemTheme = matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
applyTheme(savedTheme === 'light' || savedTheme === 'dark' ? savedTheme : systemTheme);

// Плавний перехід вмикаємо лише після першого кадру, щоб при завантаженні тема не «перетікала»
requestAnimationFrame(() => requestAnimationFrame(() => root.classList.add('theme-ready')));

themeButton.addEventListener('click', () => {
    const next = root.dataset.theme === 'light' ? 'dark' : 'light';
    applyTheme(next);
    localStorage.setItem('theme', next);
});
