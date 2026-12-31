// СПОЙЛЕР. Викладати 31 грудня разом із js/box-finale.js.
// Після фрази: кімната гасне (js/box.js), далі models/dream.mp4 — червоний сон, темрява, а під музику зелені кадри: від вікна до лиця у світлі екрана.
// Телефон засвітився: на його екрані «2026 recap», дотик веде крізь нього до назви
import { ink, neon } from './box-neon.js';
import { filmCanvas } from './box-paint.js';
import { loadTune, playFear, playTune } from './box-scene.js';

// Секунди у відео й у музиці, розкладка кадрів у cut.py
const DARK = 6.9, TRACK = 9.6, LIT = TRACK + 38.4;
const DIVE = 1.35;                  // за скільки пірнаємо в екран без музики. З нею — рівно до удару дропу, поки звучить тег назви
const TITLE = 'Tsakh_project: Ekstaasi';
const COLD = '#B9B0FF', RED = '#E01232';        // назва
const PULSE = 0.4;                  // удар дропу
// Перша частина дропу, 32 удари: емоція, її колір, скільки ударів висить, як сильно труситься
const FEELINGS = [
    ['love', '#FF2E63', 1, 0], ['thrill', '#00E5A8', 1, 0.6], ['fear', '#8A4DFF', 1, 1], ['comfort', '#FFC58A', 1, 0],
    ['rage', '#FF2A12', 1, 1], ['calm', '#3FE0D0', 1, 0], ['shock', '#FFF35C', 1, 1], ['grief', '#3B6BFF', 1, 0],
    ['joy', '#FFD23F', 1, 0.2], ['regret', '#7C93A6', 1, 0], ['desire', '#FF1F9B', 1, 0.2], ['hope', '#6BFF8A', 1, 0],
    ['courage', '#FF7A1F', 1, 0.2], ['boredom', '#8C8C9A', 1, 0], ['wonder', '#FF5CF0', 1, 0.2], ['nostalgia', '#D9A066', 1, 0],
    ['envy', '#B4F000', 1, 0.2], ['panic', '#FF6A00', 1, 1], ['shame', '#FF8A73', 1, 0], ['pride', '#FFB000', 1, 0],
    ['doubt', '#93A9C2', 1, 0.4], ['bliss', '#FFB3EC', 1, 0], ['guilt', '#A8683C', 1, 0.4], ['trust', '#35B8FF', 1, 0],
    ['hate', '#E00024', 1, 1], ['longing', '#7F86FF', 1, 0], ['awe', '#9FFFF0', 1, 0], ['disgust', '#8DB600', 1, 0.6],
    ['tenderness', '#FF9EBB', 1, 0], ['madness', '#C02BFF', 1, 1], ['ecstasy', '#FFFFFF', 2, 0.6],
];
const STARTS = FEELINGS.map((_, i) => PULSE * FEELINGS.slice(0, i).reduce((sum, [, , beats]) => sum + beats, 0));
const FELT = 32 * PULSE;
// Друга частина, ще 32 удари: питання складається по слову на 8 ударів, а на кожен удар дата. true — та, яку має помітити
const QUESTION = ['but', 'but is', 'but is this', 'but is this real?'];
const DATES = [
    ['1 January'], ['9 February'], ['6 March', true], ['19 April'], ['26 May', true], ['8 June'], ['21 June', true], ['30 July'],
    ['16 August', true], ['19 August'], ['23 August'], ['30 August'], ['3 September'], ['8 September'], ['13 September'], ['18 September'],
    ['22 September', true], ['29 September'], ['6 October'], ['13 October'], ['20 October'], ['27 October'], ['4 November'], ['11 November'],
    ['17 November', true], ['22 November'], ['29 November'], ['5 December'], ['12 December'], ['20 December'], ['27 December'], ['31 December', true],
];
const ASKED = FELT + 32 * PULSE;
// Третя частина: сім статів по 4 удари — підпис, число, підпис зникає, число зникає. Останнє число висить до збивки (удари 30–32):
// двічі рветься на шматки, а на третьому бас у треку мовчить і стає темно
const STATS = [
    ['first contact', '300 days'], ['between us', '63 km'], ['on foot', '14 hours'], ['dates', 'lost count'],
    ['together', '137 days'], ['messages sent', '232 000+'], ['next', '2027'],
];
const COUNTED = ASKED + 32 * PULSE, TORN = 29;
// Четверта частина. 16 ударів вихору: емоції, дати й числа, усі вже були вище
const WHIRL = [
    'love', '6 March', '300 days', 'fear', '26 May', '63 km', 'hope', '21 June', 'lost count',
    'desire', '16 August', '137 days', 'madness', '22 September', '232 000+', '17 November',
];
// Далі слово на удар: відповідь на питання, привітання, удар темряви й останні три. true — зі спалахом
const ANSWER = [
    ['yes'], ['I'], ['swear', true], ['honestly', true], ['this'], ['is'], ['all'], ['real', true],
    ['happy'], ['new'], ['year', true], null, ['I'], ['love'], ['you'],
];
const HUSH = WHIRL.length + ANSWER.indexOf(null);
const END = COUNTED + 31 * PULSE;               // на останньому ударі тег, і лишається назва
const LIFT = END + 3.4, LIFTING = 1.8;          // далі вона підіймається, а під нею картки
const CARDS = ['неонова', 'зелена, з котом', 'лист', 'червона, з цапом', 'коробка'];
const GREEN = '#8CFFAA', DEEP = '#12B544';      // телефон

const wait = seconds => new Promise(done => setTimeout(done, seconds * 1000));
const element = (tag, name, parent) => {
    const node = document.createElement(tag);
    node.className = name;
    parent.append(node);
    return node;
};

let film = null;
// Відео вантажимо заздалегідь цілим, щоб сцена не спинилась посередині
export const prepare = () => film ??= loadTune().catch(console.warn).then(() => fetch('models/dream.mp4'))
    .then(response => {
        if (!response.ok) throw new Error(`сон: ${response.status}`);
        return response.blob();
    })
    .then(blob => {
        const video = document.createElement('video');
        video.playsInline = true;
        video.muted = true;         // музика грає окремо: під телефоном вона ходить колом
        video.preload = 'auto';
        video.src = URL.createObjectURL(blob);
        return video;
    })
    .catch(error => {
        film = null;
        throw error;
    });

// after — за скільки секунд згасне кімната під нами
export async function dream({ after, quiet, onDark }) {
    const [video] = await Promise.all([prepare(), wait(after)]);
    const hint = document.getElementById('hint');
    const stage = element('section', 'dream', document.body), frame = element('div', 'dream-frame', stage);
    onDark();
    frame.append(filmCanvas(video, 'dream-film'));
    hint.textContent = 'сон';
    await video.play();
    const music = await playTune(() => video.currentTime);
    let phone = null, ending = null;
    const follow = () => {
        const now = video.currentTime, heard = music?.heard();
        // Сховали вкладку, і відео спинилось, а музика ні
        if (heard < video.duration && Math.abs(heard - now) > 0.15 && !video.seeking) video.currentTime = heard;
        if (now >= DARK) ending ??= prepareEnding(frame, LIT - now);
        if (now >= LIT) phone ??= lightUp(stage, frame, hint, quiet, music, ending);
        if (!video.ended && frame.isConnected) requestAnimationFrame(follow);
    };
    follow();
}

// ---------- Телефон ----------

// Напис, наче обведений тремкою рукою: рядки пікселів з'їжджають, як контури у відео. Три варіанти міняються по колу
function scrawl(width, height, paint) {
    const clean = new OffscreenCanvas(width, height);
    paint(clean.getContext('2d'));
    return [0, 1, 2].map(variant => {
        const sheet = new OffscreenCanvas(width, height), c = sheet.getContext('2d');
        const strip = Math.max(Math.round(height / 260), 1), sway = height / 300;
        for (let y = 0; y < height; y += strip) {
            const at = y / height * 70 + variant * 31;
            c.drawImage(clean, 0, y, width, strip, sway * (Math.sin(at) + Math.sin(at * 2.7 + variant)) * 0.6, y, width, strip);
        }
        return sheet.transferToImageBitmap();       // готова картинка на відеокарті: полотно перезаливалось би щокадру
    });
}

// late — за скільки секунд він засвітиться, щоб годинник на ньому не відстав
function phoneScreen(frame, late) {
    const { width: around } = frame.getBoundingClientRect(), sharp = 2 * Math.min(devicePixelRatio, 1.5);     // з запасом, бо в нього наїжджає камера
    const width = Math.round(around * 0.22 * sharp), height = Math.round(around * 0.625 * 0.779 * sharp);      // як .dream-phone у box.css
    const u = width / 100;
    const now = new Date(Date.now() + late * 1000);
    const outline = (c, text, y, size, thick) => {
        c.font = `600 ${size * u}px Caveat, cursive`;
        c.lineWidth = thick * u;
        c.strokeText(text, 49 * u, y * u);
    };
    const prepareInk = (c, color, glow) => {
        c.textAlign = 'center';
        c.lineJoin = c.lineCap = 'round';
        c.strokeStyle = c.shadowColor = c.fillStyle = color;
        c.shadowBlur = glow * u;
    };
    const recap = c => {
        outline(c, '2026', 110, 46, 1);
        outline(c, 'recap', 139, 37, 0.9);
        c.font = `600 ${12.5 * u}px Caveat, cursive`;
        TITLE.split(' ').forEach((line, i) => c.fillText(line, 50 * u, (160 + 12 * i) * u));
        c.beginPath();
        c.moveTo(44 * u, 184 * u);
        c.lineTo(59 * u, 193 * u);
        c.lineTo(44 * u, 202 * u);
        c.closePath();
        c.stroke();
    };
    const cold = scrawl(width, height, c => {
        prepareInk(c, GREEN, 3.5);
        // Справжні година й дата: сон закінчився, на телефоні те, що й у неї
        c.font = `600 ${22 * u}px Caveat, cursive`;
        c.fillText(now.toLocaleTimeString('uk', { hour: '2-digit', minute: '2-digit' }), 50 * u, 36 * u);
        c.font = `600 ${9.5 * u}px Caveat, cursive`;
        c.fillText(now.toLocaleDateString('uk', { day: 'numeric', month: 'long' }), 50 * u, 48 * u);
        recap(c);
        recap(c);
    });
    const deep = scrawl(width, height, c => {
        prepareInk(c, DEEP, 2);
        recap(c);
    });
    const canvas = document.createElement('canvas');
    [canvas.width, canvas.height] = [width, height];
    const paint = neon(canvas, true);
    return { canvas, paint, width, height, cold: cold.map(sheet => paint.picture(sheet)), deep: deep.map(sheet => paint.picture(sheet)), middle: 135 * u };
}

function lightUp(stage, frame, hint, quiet, music, ending) {
    const phone = element('button', 'dream-phone', frame);
    phone.type = 'button';
    phone.setAttribute('aria-label', '2026 recap');
    music?.soften();
    const { canvas, paint, width, height, cold, deep, middle } = ending.phone;
    phone.append(canvas);
    const began = performance.now();
    let frameId = 0;
    const draw = now => {
        frameId = requestAnimationFrame(draw);
        // Бас у колі вступає за дві соті після удару, гуде чверть секунди й мовчить до наступного: так само дихає екран
        const seconds = music ? music.heard() - TRACK : (now - began) / 1000, inBeat = (seconds % PULSE + PULSE) % PULSE;
        const pulse = quiet ? 0.4 : inBeat < 0.07 ? Math.max((inBeat - 0.015) / 0.055, 0) : Math.exp(-(inBeat - 0.07) * 7);
        const step = quiet ? 0 : Math.floor(now / 90);
        const sheet = (made, size, strength, add) => paint.image(made, width / 2 * (1 - size), middle * (1 - size), width * size, height * size, strength, add);
        paint.clear(width, height, INK.black);
        // Темніше відлуння позаду ліній: на удар розлітається, далі збирається
        for (let k = 1; k < 5; k++) sheet(deep[(step + k) % 3], 1.02 + 0.07 * pulse + 0.075 * k * (0.25 + pulse), (0.22 + 0.4 * pulse) / k, true);
        sheet(cold[step % 3], 1 + 0.07 * pulse, phone.matches(':hover') ? 1 : 0.6 + 0.4 * pulse);
        frame.style.scale = 1 + 0.014 * pulse;
    };
    draw(began);

    hint.textContent = 'телефон: 2026 recap';
    phone.addEventListener('click', () => {
        const touched = performance.now(), sinceHit = music?.drop() ?? (() => (performance.now() - touched) / 1000 - DIVE);
        phone.disabled = true;
        cancelAnimationFrame(frameId);
        dive({ stage, frame, hint, quiet, ending, sinceHit, loud: music ? 0.35 : 0.75 });
    }, { once: true });
    phone.focus({ preventScroll: true });
    return phone;
}

// ---------- Крізь екран ----------

const FEELING_INKS = FEELINGS.map(([, color]) => ({ pure: ink(color), title: ink(color, 0.6), near: ink(color, 0.45), body: ink(color, 0.12) }));
const INK = { red: ink(RED), cold: ink(COLD), title: ink('#F8F3FF'), flash: ink('#CFC8FF'), night: ink('#05010C'), doubt: ink('#0D0208'), dim: ink('#8F86C9'), black: [0, 0, 0] };

// Усе для телефона й дропу готуємо в темряві після сну: пізніше на це немає часу
function prepareEnding(frame, late) {
    const canvas = document.createElement('canvas'), paint = neon(canvas);
    canvas.className = 'dream-end';
    const ending = { canvas, paint, words: [], phone: null, fit, word: i => ending.words[i] ??= paint.lettering(...ending.texts[i]) };
    let timer = 0;
    // Назва й слова під розмір вікна, слова по одному
    function fit() {
        clearInterval(timer);
        [ending.title, ...ending.words].forEach(old => old && paint.free(old.sheet));
        const sharp = Math.min(devicePixelRatio, 1.5, 1920 / innerWidth);
        const width = canvas.width = Math.round(innerWidth * sharp), height = canvas.height = Math.round(innerHeight * sharp);
        ending.title = paint.lettering(TITLE, Math.min(width * 0.074, height * 0.16));
        const size = Math.min(width * 0.13, height * 0.3), asking = Math.min(width * 0.115, height * 0.24);
        ending.texts = [
            ...FEELINGS.map(([word]) => [word, size]),
            ...QUESTION.map(words => [words, asking]),
            ...DATES.map(([date, ours]) => [date, size * (ours ? 0.92 : 0.66)]),
            ...STATS.map(([label]) => [label, Math.min(asking, width * 1.8 / label.length)]),
            ...STATS.map(([, number]) => [number, Math.min(width * Math.min(0.18, 1.55 / number.length), height * 0.38)]),
            ...ANSWER.map(answer => [answer?.[0] ?? ' ', Math.min(width * Math.min(0.26, 1.6 / (answer?.[0].length ?? 9)), height * 0.5)]),
        ];
        ending.words = [];
        let next = 0;
        timer = setInterval(() => next < ending.texts.length ? ending.word(next++) : clearInterval(timer), 28);
    }
    let resized = 0;
    addEventListener('resize', () => {
        clearTimeout(resized);
        resized = setTimeout(ending.fit, 200);
    });
    fit();
    ending.phone = phoneScreen(frame, late);
    return ending;
}

// Картка року в п'яти виглядах, images/recap. Клік скачує
function showCards(stage) {
    const row = element('div', 'dream-cards', stage);
    CARDS.forEach((look, i) => {
        const card = element('a', '', row), picture = element('img', '', card);
        card.href = picture.src = `images/recap/${i + 1}.jpg`;
        card.download = `Tsakh_project Ekstaasi ${i + 1}.jpg`;
        card.style.setProperty('--turn', i);
        picture.alt = `2026 recap, ${look}: скачати`;
        picture.draggable = false;
    });
    element('p', 'dream-take', stage).textContent = 'забери собі';
}

function dive({ stage, frame, hint, quiet, ending, sinceHit, loud }) {
    const length = -sinceHit();         // стільки пірнаємо, далі удар
    playFear('dive', loud, { take: 0, exact: true });
    const { canvas, paint } = ending;
    // Наїзд теж малюємо самі: коли браузер збільшував шар із відео, кадри сипались
    const screen = frame.querySelector('.dream-phone canvas'), around = frame.getBoundingClientRect(), glass = screen.getBoundingClientRect();
    const picture = paint.picture(frame.querySelector('.dream-film')), phone = paint.picture(screen);
    frame.remove();
    stage.append(canvas);
    const title = element('p', 'dream-title', stage);
    title.textContent = hint.textContent = TITLE;
    function zoom(share, width, height) {
        const sharp = width / innerWidth, box = ({ x, y, width, height }) => [x, y, width, height].map(side => side * sharp);
        paint.camera(1 + 7 * share ** 3, width / 2, height / 2);
        paint.image(picture, ...box(around));
        paint.image(phone, ...box(glass));
        paint.camera(1, 0, 0);
    }

    let drawn = -1, cards = false;
    CARDS.forEach((_, i) => new Image().src = `images/recap/${i + 1}.jpg`);      // щоб у кінці з'явились одразу

    // Рамки екранів летять назустріч: спершу як телефон, ближче вже як екран, на який вона дивиться.
    // Далі лишаються тлом: під емоції підступають на кожен удар, під питання відмотуються назад, а після тегу складаються туди, звідки прилетіли
    function tunnel(seconds, width, height, color) {
        const after = seconds - length, beats = Math.max(after / PULSE, 0), stride = Math.floor(beats) + 1 - (1 - beats % 1) ** 3;
        const gone = after < 0 ? 5 * (seconds / length) ** 2.6 : 5 + 3.2 * (1 - Math.exp(-after * 1.4)) + 0.4 * Math.min(stride, 32) - 0.5 * Math.min(Math.max(stride - 32, 0), 32) + 0.4 * Math.min(Math.max(stride - 64, 0), 32)
                + 0.8 * Math.min(Math.max(stride - 96, 0), 31) - 3 * (1 - Math.exp(-Math.max(after - END, 0) * 0.9));
        const stay = quiet ? 0 : 0.5 * Math.exp(-Math.max(after - END, 0) * 1.1);
        const seen = Math.min(seconds / length, 1) * (stay + (1 - stay) * Math.exp(-Math.max(after, 0) * 1.1));
        if (seen < 0.01) return;
        for (let i = 0; i < 9; i++) {
            const depth = (i + gone) % 9, tall = height * 0.05 * 1.62 ** depth, open = Math.min(Math.max((tall / height - 0.25) / 0.9, 0), 1);
            const wide = tall * (0.462 + (width / height - 0.462) * open * open);
            if (after < 0 && tall < height * 0.78 && depth > gone + 5) continue;
            const jitter = () => (Math.random() - 0.5) * tall * 0.008;
            paint.ring((width - wide) / 2 + jitter(), (height - tall) / 2 + jitter(), wide, tall, tall * 0.055, Math.max(tall / 260, 1), color ?? (i % 3 === 1 ? INK.red : INK.cold), seen * Math.min(depth / 3, 1));
        }
    }

    // Рядок і сім його відлунь; spread(k) — наскільки більше k-те, ближчі два світліші
    function letters(row, x, y, spread, strength, far, near, body, solid) {
        for (let k = 6; k >= 0; k--) paint.line(row, x, y, 1 + spread(k), k > 1 ? far : near, strength(k), quiet ? 0 : (drawn + k) % 3);
        paint.body(row, x, y, body, solid);
    }

    // since — скільки секунд рядок уже є, gone — скільки його вже нема: розлітається контурами й гасне
    function flare(row, x, y, since, gone, pure, near) {
        const burst = quiet ? 0 : Math.exp(-since * 9), left = gone < 0 ? 1 : quiet ? 0 : Math.exp(-gone * 11), apart = gone < 0 ? 0 : 0.5 * (1 - Math.exp(-gone * 9));
        if (left < 0.02) return;
        letters(row, x, y, k => (0.025 + 0.2 * burst + apart) * k ** 1.2, k => left * (k ? 0.75 / k + 0.25 * burst : 1), pure, near, INK.title, gone < 0 ? 1 : 0);
    }

    function stats(count, inBeat, width, height) {
        const labels = FEELINGS.length + QUESTION.length + DATES.length, numbers = labels + STATS.length, last = STATS.length - 1;
        const now = Math.min(count >> 2, last), phase = count - now * 4, up = height * 0.27, low = height * 0.62, ago = beats => inBeat + beats * PULSE;
        const number = (i, since, gone) => flare(ending.word(numbers + i), width / 2, low, since, gone, INK.cold, INK.title);
        if (count >= TORN) {
            // Збивка: усі числа року разом, розкидані по екрану, а останнє рветься посередині
            const hit = count - TORN, fade = Math.exp(-inBeat * 5);
            if (hit === 2) {
                if (!quiet) for (let k = 0; k < 4; k++) paint.line(ending.word(numbers + last), width / 2, height / 2, Math.max(1 - inBeat * 2.6, 0.02) * (1 + k * 0.05), INK.red, 0.5 * fade / (k + 1), (drawn + k) % 3);
                return;
            }
            const chance = i => (Math.sin((i + 1) * 127.1 + (hit + 1) * 311.7) * 43758.5453 % 1 + 1) % 1;
            if (!quiet) for (let i = 0; i < last; i++) paint.line(ending.word(numbers + i), width * (0.1 + 0.8 * chance(i)), height * (0.1 + 0.8 * chance(i + 20)), 0.5 + 1.3 * chance(i + 40) + inBeat, i % 2 ? INK.red : INK.cold, 0.9 * fade, (drawn + i) % 3);
            const jolt = () => quiet ? 0 : (Math.random() - 0.5) * height * 0.05 * (hit + 1);
            letters(ending.word(numbers + last), width / 2 + jolt(), low + (height / 2 - low) * (hit + 1) / 2 + jolt(), k => (0.05 + (0.25 + 0.2 * hit) * fade) * k ** 1.2, k => k ? 0.9 / k : 1, INK.red, INK.cold, INK.title, 0.9 - 0.4 * hit);
            return;
        }
        // Поки перший підпис сам, під ним ще висить остання дата
        if (count < 2) flare(ending.word(labels - 1), width / 2, low, ago(count + 1), count ? inBeat : -1, INK.red, INK.cold);
        if (phase < 3) flare(ending.word(labels + now), width / 2, up, ago(phase), phase < 2 ? -1 : inBeat, INK.red, INK.cold);
        if (phase > 0) number(now, ago(phase - 1), phase < 3 || now === last ? -1 : inBeat);
    }

    // Вихор і слова по одному. Те, що вже пролетіло, ще миготить контурами по всьому екрану
    function answer(at, inBeat, width, height) {
        if (at === HUSH) return;
        const answers = ending.texts.length - ANSWER.length, find = text => ending.texts.findIndex(([known]) => known === text);
        const color = text => FEELINGS.find(([word]) => word === text)?.[1], tint = text => color(text) ? ink(color(text)) : / [A-Z]/.test(text) ? INK.red : INK.cold;
        const chance = i => (Math.sin((i + 1) * 127.1) * 43758.5453 % 1 + 1) % 1, whirling = at < WHIRL.length;
        if (!quiet && at < WHIRL.length + 8) for (let k = 1; k < 6 && k <= at; k++) {
            const turn = at - k, text = WHIRL[turn % WHIRL.length], age = (inBeat / PULSE + k - 1) / 5;
            paint.line(ending.word(find(text)), width * (0.08 + 0.84 * chance(turn)), height * (0.08 + 0.84 * chance(turn + 50)), 0.45 + 0.6 * chance(turn + 90) + 0.9 * age, tint(text), 0.75 * (1 - age), (drawn + k) % 3);
        }
        if (whirling) {
            const text = WHIRL[at], pure = tint(text);
            paint.glow(width / 2, height / 2, width * 0.6, pure, 0.12 + 0.3 * Math.exp(-inBeat * 6));
            flare(ending.word(find(text)), width / 2, height / 2, inBeat, -1, pure, color(text) ? ink(color(text), 0.45) : INK.cold);
            return;
        }
        const [text, loud] = ANSWER[at - WHIRL.length], last = at > HUSH, pure = last ? ink(color('love')) : at < WHIRL.length + 8 ? INK.red : INK.cold;
        paint.glow(width / 2, height / 2, width * (last ? 0.42 : 0.6), pure, 0.18 + (loud ? 0.5 : 0.25) * Math.exp(-inBeat * 5));
        flare(ending.word(answers + at - WHIRL.length), width / 2, height / 2, inBeat, -1, pure, text === 'love' ? ink(color('love'), 0.45) : INK.cold);
    }

    function draw(now) {
        requestAnimationFrame(draw);
        const after = sinceHit() + (quiet ? length : 0), seconds = after + length;
        // Коли все осіло, досить і дванадцяти кадрів на секунду
        const step = Math.floor(now / 85);
        if (after > LIFT + LIFTING + 0.2 && step === drawn) return;
        drawn = step;
        const { width, height } = canvas;
        // Частини рахуємо за номером удару, а не за секундами: інакше на стику вони розходяться на похибку заокруглення
        const beat = Math.floor(after / PULSE + 1e-6), inBeat = Math.max(after - beat * PULSE, 0), push = Math.min(inBeat / 0.05, 1);
        const asking = beat >= 32 && beat < 64, counting = beat >= 64 && beat < 96, answering = beat >= 96 && beat < 127, over = beat >= 127;
        paint.clear(width, height, after < 0 ? INK.black : asking ? INK.doubt : INK.night);
        if (after < 0) zoom(Math.max(seconds / length, 0), width, height);

        const turn = after < 0 || beat >= 32 ? -1 : STARTS.findLastIndex(at => at <= after), feeling = FEELINGS[turn], inks = FEELING_INKS[turn];
        const since = after - STARTS[turn], fresh = quiet ? 0 : Math.exp(-since * 9);
        // Камера: на кожен удар рвучко ближче й м'яко назад, але щоразу трохи не до кінця. Під питання так само відступає
        const punch = push < 1 ? push : Math.exp(-(inBeat - 0.05) * 7);
        const count = counting ? beat - 64 : -1, at = answering ? beat - 96 : -1;
        const [date, ours] = asking ? DATES[beat - 32] : [], word = asking ? (beat - 32) >> 3 : -1, sinceWord = after - FELT - word * 8 * PULSE;
        const camera = after < 0 || quiet ? 1 : 1 + 0.0035 * Math.max(32 - Math.abs(beat + push - 32), 0) + (feeling ? 0.055 : ours ? 0.1 : date ? 0.035 : at >= 0 ? (at < WHIRL.length ? 0.09 : 0.14) : count < 0 ? 0 : count >= TORN ? 0.22 : count % 4 === 1 ? 0.12 : 0.03) * punch;
        paint.camera(camera, width / 2, height * 0.45);
        if (feeling) paint.glow(width / 2, height * 0.6, width * 0.55, inks.pure, 0.1 + 0.1 * fresh);
        if (asking) paint.glow(width / 2, height * 0.6, width * 0.6, INK.red, ours ? 0.16 + 0.4 * Math.exp(-inBeat * 6) : 0.1);
        if (counting && count < TORN + 2) paint.glow(width / 2, height * 0.6, width * 0.6, INK.cold, 0.1 + (count % 4 === 1 || count >= TORN ? 0.3 * Math.exp(-inBeat * 6) : 0));
        if (count !== TORN + 2 && at < HUSH) tunnel(Math.max(seconds, 0), width, height, inks?.pure ?? (asking ? INK.dim : null));
        if (after < 0) return;
        if (answering) {
            answer(at, inBeat, width, height);
            paint.camera(1, 0, 0);
            if (!quiet && ANSWER[at - WHIRL.length]?.[1]) paint.fill(width, height, INK.flash, 0.35 * Math.exp(-inBeat * 14));
            return;
        }
        if (counting) {
            stats(count, inBeat, width, height);
            paint.camera(1, 0, 0);
            if (!quiet && (count >= TORN || count % 4 === 1)) paint.fill(width, height, INK.flash, (count === TORN + 2 ? 0 : count >= TORN ? 0.45 : 0.25) * Math.exp(-inBeat * 14));
            return;
        }

        const rise = Math.min(Math.max((after - LIFT) / LIFTING, 0), 1), lift = quiet ? Math.ceil(rise) : rise * rise * (3 - 2 * rise), up = height * (over ? 0.5 - 0.37 * lift : 0.27);
        if (rise > 0.45 && !cards) {
            cards = true;
            showCards(stage);
        }
        if (lift) paint.camera(1 - 0.35 * lift, width / 2, up);

        // Спалах, і з нього контури назви злітаються докупи. Під слова вона піднята, під дати на її місці питання, а на останньому тегу вона одна посередині
        const jump = asking ? sinceWord : over ? Math.max(after - END, 0) : after;
        const far = quiet ? 0 : (1 - Math.min(jump / (asking ? 0.7 : 2.2), 1)) ** 3, breath = 0.5 + 0.5 * Math.sin(seconds * 1.1);
        const kick = !over && !quiet ? Math.exp(-inBeat * 8) : 0;
        // Питання світиться само і б'ється разом із датами, щоб вони його не перекрикували
        if (asking) paint.glow(width / 2, height * 0.27, width * (0.26 + 0.07 * word), INK.red, 0.45 + 0.35 * Math.max(kick, far));
        letters(asking ? ending.word(FEELINGS.length + word) : ending.title, width / 2, up,
            k => (0.012 + 0.012 * breath + (asking ? 0.03 : 0.012) * kick + far * (asking ? 0.14 : 0.34)) * k ** 1.25,
            k => (asking ? 1 : Math.min(jump * 2.5, 1)) * (k ? (asking ? 0.95 : 0.5) / k + far * 0.25 : asking ? 1 : 0.9),
            inks?.pure ?? INK.red, inks?.title ?? INK.cold, INK.title, asking ? 1 : jump / 0.5);
        if (asking) {
            // Чужі дні миготять тьмяно, наші спалахують на весь екран
            const burst = quiet ? 0 : Math.exp(-inBeat * 9);
            letters(ending.word(FEELINGS.length + QUESTION.length + beat - 32), width / 2, height * 0.62,
                k => ((ours ? 0.03 : 0.012) + (ours ? 0.2 : 0.05) * burst) * k ** 1.2,
                k => ours ? (k ? 0.7 / k + 0.25 * burst : 1) : (k ? 0.3 / k : 1),
                ours ? INK.red : INK.dim, ours ? INK.cold : INK.dim, ours ? INK.title : INK.dim, ours ? 1 : 0.3);
        }
        if (feeling) {
            const [, , beats, shake] = feeling, jolt = () => quiet ? 0 : (Math.random() - 0.5) * shake * height * 0.022;
            letters(ending.word(turn), width / 2 + jolt(), height * 0.62 + jolt(),
                k => (0.02 + 0.13 * fresh) * k ** 1.2 + 0.05 * since / (beats * PULSE) * k / 6,
                k => k ? 0.6 / k + 0.2 * fresh : 1,
                inks.pure, inks.near, inks.body, 1);
        }
        paint.camera(1, 0, 0);
        paint.fill(width, height, INK.flash, 0.85 * Math.exp(-jump * 5) * (asking ? 0 : 1));
        if (ours && !quiet) paint.fill(width, height, INK.flash, 0.3 * Math.exp(-inBeat * 14));
    }
    requestAnimationFrame(draw);
    return wait(length);
}
