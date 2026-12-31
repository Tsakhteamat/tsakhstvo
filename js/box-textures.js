// Малюнки для кімнати й записок. Усе малюється на полотні, без окремих картинок
import * as THREE from 'three';

const PHRASE = 'Tsakh te amat';

// Однакова «випадковість» щоразу: кімната не змінюється від перезавантаження
export function seeded(seed) {
    return () => {
        seed = (seed * 16807) % 2147483647;
        return seed / 2147483647;
    };
}

export function paint(width, height, draw) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    draw(canvas.getContext('2d'), width, height);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 8;
    return texture;
}

// ---------- Вівтар ----------
export function slate() {
    return paint(1024, 1024, (c, w, h) => {
        const random = seeded(51);
        c.fillStyle = '#2A2233';
        c.fillRect(0, 0, w, h);
        for (let k = 0; k < 240; k++) {
            const x = random() * w, y = random() * h, r = 30 + random() * 150;
            const spot = c.createRadialGradient(x, y, 0, x, y, r);
            const tone = random() < 0.6 ? '6, 3, 12' : '110, 92, 140';
            spot.addColorStop(0, `rgba(${tone}, .13)`);
            spot.addColorStop(1, `rgba(${tone}, 0)`);
            c.fillStyle = spot;
            c.fillRect(x - r, y - r, r * 2, r * 2);
        }
        for (let k = 0; k < 14000; k++) {
            c.fillStyle = random() < 0.5 ? 'rgba(0, 0, 0, .2)' : 'rgba(205, 190, 235, .07)';
            const size = 1 + random() * 2.5;
            c.fillRect(random() * w, random() * h, size, size);
        }
        c.lineCap = 'round';
        for (let k = 0; k < 16; k++) {
            let x = random() * w, y = random() * h, angle = random() * 7;
            c.strokeStyle = `rgba(4, 1, 8, ${0.35 + random() * 0.4})`;
            c.lineWidth = 1 + random() * 2;
            c.beginPath();
            c.moveTo(x, y);
            for (let i = 0; i < 14; i++) {
                angle += (random() - 0.5) * 0.9;
                c.lineTo(x += Math.cos(angle) * 18, y += Math.sin(angle) * 18);
            }
            c.stroke();
        }
    });
}

// Світні лінії на чорному: йдуть у emissiveMap
function carve(c, draw) {
    for (const [width, alpha, blur] of [[16, 0.25, 26], [7, 1, 10]]) {
        c.lineWidth = width;
        c.globalAlpha = alpha;
        c.shadowBlur = blur;
        c.strokeStyle = c.fillStyle = c.shadowColor = '#FFFFFF';
        draw();
    }
    c.globalAlpha = 1;
}

export const STAR = 0.8;            // радіус пентаграми відносно радіуса стільниці

// Лице Бафомета: роги йдуть у верхні вершини зірки, вуха в бічні, борода в нижню.
// Описана права половина, ліва — її дзеркало. Одиниця — радіус зірки
const GOAT = new Path2D(`
    M0-.27 C.04-.27 .07-.26 .1-.24 C.13-.46 .3-.56 .54-.74 C.47-.5 .36-.36 .23-.19
    M.13-.36 L.24-.27 M.19-.45 L.31-.36 M.27-.53 L.39-.46 M.36-.61 L.45-.57
    M.23-.19 C.27-.14 .27-.1 .26-.06 C.44-.1 .68.06 .87.27 C.64.29 .4.22 .24.08
    M.33.03 C.48.05 .62.12 .74.23
    M.26-.06 C.27.06 .23.16 .2.25 C.16.38 .14.46 .12.55 C.09.63 .04.65 0 .65
    M.03.0 C.1-.06 .17-.08 .24-.05
    M.06.06 C.1 0 .17-.01 .22.02 C.18.09 .11.1 .06.06 M.11.045 L.175.035
    M.04.12 C.05.3 .06.4 .09.49 M.025.55 C.04.5 .08.49 .1.53 M0 .58 L0 .62
    M.12.57 C.13.7 .07.82 0 .93 M.07.65 C.08.74 .04.8 .02.86 M0 .67 L0 .8`);

function goatFace(c, radius) {
    const width = c.lineWidth;
    c.lineCap = c.lineJoin = 'round';
    for (const side of [1, -1]) {
        c.save();
        c.scale(radius * side, radius);
        c.lineWidth = width * 0.8 / radius;
        c.stroke(GOAT);
        c.restore();
    }
    c.lineJoin = 'miter';
}

export function pentagram() {
    return paint(2048, 2048, (c, w) => {
        c.fillStyle = '#000000';
        c.fillRect(0, 0, w, w);
        c.translate(w / 2, w / 2);
        const radius = w / 2 * STAR;
        c.lineJoin = 'miter';
        carve(c, () => {
            for (const r of [radius, radius * 1.17]) {
                c.beginPath();
                c.arc(0, 0, r, 0, Math.PI * 2);
                c.stroke();
            }
            // Перевернута: одна вершина дивиться на того, хто стоїть перед вівтарем
            c.beginPath();
            for (let i = 0; i < 5; i++) {
                const angle = Math.PI / 2 + i * Math.PI * 4 / 5;
                c[i ? 'lineTo' : 'moveTo'](Math.cos(angle) * radius, Math.sin(angle) * radius);
            }
            c.closePath();
            c.stroke();
            goatFace(c, radius);
        });
        // Напис по колу між двома кільцями
        c.shadowBlur = 8;
        c.font = `600 ${radius * 0.13}px "Grenze Gotisch"`;
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        const ring = `${PHRASE.toUpperCase()} × `.repeat(5);
        [...ring].forEach((letter, i) => {
            c.save();
            c.rotate(-i / ring.length * Math.PI * 2);     // літери стоять до того, хто дивиться ззовні
            c.fillText(letter, 0, radius * 1.085);
            c.restore();
        });
    });
}

export function invertedCross() {
    return paint(256, 512, (c, w, h) => {
        c.fillStyle = '#000000';
        c.fillRect(0, 0, w, h);
        c.lineCap = 'round';
        carve(c, () => {
            c.beginPath();
            c.moveTo(w / 2, h * 0.18);
            c.lineTo(w / 2, h * 0.8);
            c.moveTo(w * 0.3, h * 0.6);
            c.lineTo(w * 0.7, h * 0.6);
            c.stroke();
        });
    });
}

export function glowDot() {
    return paint(128, 128, (c, w) => {
        const glow = c.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
        glow.addColorStop(0, 'rgba(255, 255, 255, 1)');
        glow.addColorStop(0.25, 'rgba(255, 255, 255, .35)');
        glow.addColorStop(1, 'rgba(255, 255, 255, 0)');
        c.fillStyle = glow;
        c.fillRect(0, 0, w, w);
    });
}

export function stone() {
    return paint(1024, 1024, (c, w, h) => {
        const random = seeded(33);
        const rows = 8;
        const height = h / rows;
        c.fillStyle = '#0D0518';
        c.fillRect(0, 0, w, h);
        for (let row = 0; row < rows; row++) {
            const width = w / 4;
            for (let k = -1; k < 5; k++) {
                const x = k * width + (row % 2) * width / 2;
                c.fillStyle = `hsl(${262 + random() * 18}, ${16 + random() * 12}%, ${25 + random() * 13}%)`;
                c.beginPath();
                c.roundRect(x + 5, row * height + 5, width - 10, height - 10, 12);
                c.fill();
            }
        }
        for (let k = 0; k < 9000; k++) {
            c.fillStyle = random() < 0.5 ? 'rgba(0, 0, 0, .16)' : 'rgba(220, 200, 255, .07)';
            const size = 1 + random() * 4;
            c.fillRect(random() * w, random() * h, size, size);
        }
    });
}

// ---------- Записки: сторінки, вирвані зі щоденника ----------
const PAGE = { width: 768, height: 1024, line: 62, top: 150, margin: 150 };
const INK = '#2B2170';
const HAND = '"Caveat", cursive';

// Аркуш у лінійку. Край біля пружини рваний, на звороті він з іншого боку
function page(c, random, tornRight) {
    const { width: w, height: h, line, top, margin } = PAGE;
    c.save();
    if (tornRight) {
        c.translate(w, 0);
        c.scale(-1, 1);
    }
    c.beginPath();
    c.moveTo(w - 6, 6);
    c.lineTo(w - 6, h - 6);
    c.lineTo(34, h - 6);
    // Дірки від пружини: деякі вирвані аж до краю
    const holes = 17;
    const step = (h - 12) / holes;
    for (let i = 0; i < holes; i++) {
        const y = h - 6 - i * step;
        const edge = () => 16 + random() * 24;
        c.lineTo(edge(), y - step * 0.12);
        c.lineTo(edge(), y - step * 0.28);
        if (random() < 0.75) {
            c.lineTo(edge(), y - step * 0.36);
            c.arc(52, y - step * 0.55, 13, Math.PI * 0.8, Math.PI * 1.2, true);
        }
        c.lineTo(edge(), y - step * 0.8);
    }
    c.lineTo(30, 6);
    c.closePath();
    c.clip();

    c.fillStyle = '#F3EBDD';
    c.fillRect(0, 0, w, h);
    for (let k = 0; k < 22; k++) {
        const x = random() * w, y = random() * h, r = 60 + random() * 220;
        const spot = c.createRadialGradient(x, y, 0, x, y, r);
        spot.addColorStop(0, `rgba(150, 110, 70, ${0.03 + random() * 0.06})`);
        spot.addColorStop(1, 'rgba(150, 110, 70, 0)');
        c.fillStyle = spot;
        c.fillRect(0, 0, w, h);
    }
    c.fillStyle = 'rgba(80, 95, 190, .5)';
    for (let y = top; y < h - 20; y += line) c.fillRect(0, y, w, 2.5);
    c.fillStyle = 'rgba(215, 45, 70, .65)';
    c.fillRect(margin - 22, 0, 3, h);

    // Зім'ятість: тонкі заломи, з одного боку світлі, з іншого темні
    for (let k = 0; k < 9; k++) {
        const x = random() * w, y = random() * h, angle = random() * Math.PI, size = 120 + random() * 380;
        for (const [shift, color] of [[0, 'rgba(90, 65, 50, .14)'], [3, 'rgba(255, 255, 255, .4)']]) {
            c.strokeStyle = color;
            c.lineWidth = 2.5;
            c.beginPath();
            c.moveTo(x + shift, y + shift);
            c.lineTo(x + shift + Math.cos(angle) * size, y + shift + Math.sin(angle) * size);
            c.stroke();
        }
    }
    c.restore();
}

// Рядки «від руки»: кожен стоїть на лінійці з ледь іншим нахилом
function write(c, random, text, { row, size, left, right, crossed }) {
    c.fillStyle = INK;
    c.font = `600 ${size}px ${HAND}`;
    const lines = [], strikes = [];         // strikes — рядки пунктів списку, для яких знайдено доказ
    for (const paragraph of text.split('\n')) {
        const done = crossed?.has(parseInt(paragraph));
        lines.push('');
        for (const word of paragraph.split(' ')) {
            const longer = `${lines.at(-1)} ${word}`.trim();
            if (c.measureText(longer).width > right - left) lines.push(word);
            else lines[lines.length - 1] = longer;
            strikes[lines.length - 1] = done;
        }
    }
    const rows = Math.ceil(size / PAGE.line / 1.25);
    lines.forEach((line, i) => {
        c.save();
        c.translate(left + random() * 10, PAGE.top + (row + i * rows) * PAGE.line - 6);
        c.rotate((random() - 0.6) * 0.025);
        c.fillText(line, 0, 0);
        if (strikes[i]) {
            c.strokeStyle = '#C01030';
            c.lineWidth = 5;
            c.lineCap = 'round';
            c.beginPath();
            c.moveTo(-8, -size * 0.2 + random() * 8);
            c.quadraticCurveTo(c.measureText(line).width / 2, -size * 0.34, c.measureText(line).width + 10, -size * 0.2 - random() * 8);
            c.stroke();
        }
        c.restore();
    });
}

const plural = days => days === 1 ? 'день' : days < 5 ? 'дні' : 'днів';

// Відлік на сторінці. Аркуш малюємо раз, щосекунди поверх нього міняємо лише цифри
export function countdownPage(day) {
    // Удвічі менша за інші: лежить далеко, а щосекунди їде на відеокарту
    const width = PAGE.width / 2, height = PAGE.height / 2;
    const blank = document.createElement('canvas');
    blank.width = width;
    blank.height = height;
    blank.getContext('2d').scale(0.5, 0.5);
    page(blank.getContext('2d'), seeded(day * 101), false);
    const place = { left: PAGE.margin, right: PAGE.width - 20 };
    let c = null;
    const texture = paint(width, height, context => { c = context; });
    c.scale(0.5, 0.5);
    let shown = null;

    function show(left) {
        const seconds = Math.max(Math.ceil(left / 1000), 0);
        if (seconds === shown) return false;
        shown = seconds;
        const random = seeded(day * 57);        // той самий нахил щоразу, щоб рядки не стрибали
        c.clearRect(0, 0, PAGE.width, PAGE.height);
        c.drawImage(blank, 0, 0, PAGE.width, PAGE.height);
        if (seconds === 0) {
            write(c, random, 'відкрито', { ...place, row: 6, size: 190 });
        } else {
            const days = Math.floor(seconds / 86400);
            if (days) write(c, random, `${days} ${plural(days)}`, { ...place, row: 4, size: 190 });
            const two = value => String(value).padStart(2, '0');
            const clock = `${two(Math.floor(seconds / 3600) % 24)}:${two(Math.floor(seconds / 60) % 60)}:${two(seconds % 60)}`;
            // Кожна цифра на своєму місці, бо в рукописному шрифті вони різної ширини
            c.font = `600 215px ${HAND}`;
            c.textAlign = 'center';
            let x = PAGE.margin - 6;
            for (const sign of clock) {
                const step = sign === ':' ? 40 : 82;
                c.fillText(sign, x + step / 2, PAGE.top + 7 * PAGE.line - 6);
                x += step;
            }
            c.textAlign = 'start';
            write(c, random, 'до відкриття', { ...place, row: 9, size: 120 });
        }
        texture.needsUpdate = true;
        return true;
    }
    return { texture, show };
}

// Аркуш щоденника. show(state) перемальовує його, коли щось знайдено або вписано
export function notePage(seed, content, back, next) {
    const { title, text, paint: draw } = content;
    let c = null, paper = null, used = 0;       // used — скільки «випадкових» чисел пішло на папір
    const texture = paint(PAGE.width, PAGE.height, context => { c = context; });

    function show(state) {
        const random = seeded(seed * 211);          // той самий почерк щоразу, щоб рядки не стрибали
        c.clearRect(0, 0, PAGE.width, PAGE.height);
        if (paper) {
            // Папір щоразу той самий, а намалювати його довго: на аркуші, де щось тягнуть, рух смикався б
            c.drawImage(paper, 0, 0);
            for (let i = 0; i < used; i++) random();
        } else {
            page(c, () => { used++; return random(); }, true);
            paper = document.createElement('canvas');
            paper.width = PAGE.width;
            paper.height = PAGE.height;
            paper.getContext('2d').drawImage(texture.image, 0, 0);
        }
        const place = { left: 50, right: PAGE.width - PAGE.margin + 8 };
        if (title) write(c, random, title, { ...place, row: 1, size: 88 });
        if (text) write(c, random, text, { ...place, row: title ? 2.5 : 1, size: 60, crossed: state.found });
        draw?.(c, random, state);
        if (back) arrow(c, random, 190, 70);
        if (next) arrow(c, random, 470, 590);
        texture.needsUpdate = true;
    }
    return { texture, show };
}

// Стрілка внизу сторінки, обведена кілька разів червоною ручкою
function arrow(c, random, from, to) {
    const y = PAGE.height - 50, side = Math.sign(to - from);
    const near = value => value + (random() - 0.5) * 9;
    c.strokeStyle = '#B80F2E';
    c.lineCap = c.lineJoin = 'round';
    for (let i = 0; i < 3; i++) {
        c.lineWidth = 4 + random() * 2.5;
        c.beginPath();
        c.moveTo(near(from), near(y));
        c.quadraticCurveTo((from + to) / 2, near(y - 12), near(to), near(y));
        c.moveTo(near(to - side * 34), near(y - 25));
        c.lineTo(near(to), near(y));
        c.lineTo(near(to - side * 32), near(y + 23));
        c.stroke();
    }
}

// Чистий бік аркуша: його видно, коли листок лежить під іншим
export function blankPage() {
    return paint(PAGE.width / 2, PAGE.height / 2, c => {
        c.scale(0.5, 0.5);
        page(c, seeded(7), false);
    });
}
