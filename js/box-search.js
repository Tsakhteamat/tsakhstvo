// Обшук 27 грудня: дві дитячі картинки, на яких треба натапати докази зі списку. Кожен доказ відкриває одну букву
// шифру, яким дівчинка записала сьому догадку: малюночок доказу = буква. Аркуш 768×1024, координати в його пікселях
const PEN = '#2B2170', RED = '#C01030', VIOLET = '#7A55B8', GREY = '#5B5468';

// Рука дитини: лінія тремтить, і кожна проведена двічі
function hand(c, random) {
    const shake = (value, by = 3) => value + (random() - 0.5) * 2 * by;

    function curve(points, { color = PEN, width = 4, twice = true, by = 2.5 } = {}) {
        c.strokeStyle = color;
        c.lineCap = c.lineJoin = 'round';
        for (let pass = 0; pass < (twice ? 2 : 1); pass++) {
            const spots = points.map(([x, y]) => [shake(x, by), shake(y, by)]);
            c.lineWidth = width * (0.75 + random() * 0.4);
            c.globalAlpha = pass ? 0.6 : 0.95;
            c.beginPath();
            c.moveTo(...spots[0]);
            for (let i = 1; i < spots.length - 1; i++) {
                const [x, y] = spots[i], [nextX, nextY] = spots[i + 1];
                c.quadraticCurveTo(x, y, (x + nextX) / 2, (y + nextY) / 2);
            }
            c.lineTo(...spots.at(-1));
            c.stroke();
        }
        c.globalAlpha = 1;
    }
    // Ламана: кожен відрізок окремо, з ледь помітним прогином
    function lines(points, style) {
        for (let i = 1; i < points.length; i++) {
            const [x1, y1] = points[i - 1], [x2, y2] = points[i];
            curve([[x1, y1], [shake((x1 + x2) / 2, 4), shake((y1 + y2) / 2, 4)], [x2, y2]], style);
        }
    }
    const box = (x, y, w, h, style) => lines([[x, y], [x + w, y], [x + w, y + h], [x, y + h], [x, y]], style);
    function oval(x, y, rx, ry, style, turns = 1) {
        const from = random() * 6;
        const count = Math.round(14 * turns);
        curve(Array.from({ length: count + 1 }, (_, i) => {
            const angle = from + i / count * Math.PI * 2 * turns;
            return [x + Math.cos(angle) * rx, y + Math.sin(angle) * ry];
        }), style);
    }
    // Зафарбовано олівцем туди-сюди. sides(y) дає лівий і правий край
    function shade(from, to, step, sides, style) {
        const points = [];
        for (let y = from, i = 0; y <= to; y += step, i++) {
            const [left, right] = sides(y);
            points.push([i % 2 ? right - 5 : left + 5, y]);
        }
        curve(points, { width: 3.5, twice: false, by: 4, ...style });
    }
    function say(text, x, y, size = 40, color = PEN, tilt = 0) {
        c.save();
        c.translate(x, y);
        c.rotate(tilt);
        c.fillStyle = color;
        c.font = `600 ${size}px "Caveat", cursive`;
        c.textAlign = 'center';
        c.fillText(text, 0, 0);
        c.restore();
    }
    return { curve, lines, box, oval, shade, say };
}

function room(pen) {
    const { curve, lines, box, oval, shade, say } = pen;
    lines([[45, 812], [700, 806]]);
    // Камін із димарем
    lines([[95, 176], [95, 430]]);
    lines([[235, 176], [235, 430]]);
    box(48, 430, 240, 34);
    lines([[62, 464], [62, 812]]);
    lines([[274, 464], [274, 812]]);
    curve([[96, 812], [94, 640], [112, 572], [168, 552], [224, 574], [242, 640], [240, 812]]);
    for (let y = 212, i = 0; y < 420; y += 44, i++) {
        lines([[97, y], [233, y]], { width: 2.5, twice: false });
        lines([[i % 2 ? 142 : 188, y], [i % 2 ? 142 : 188, y + 42]], { width: 2.5, twice: false });
    }
    for (const [x, high, wide] of [[132, 104, 24], [170, 150, 30], [206, 96, 22]]) {
        curve([[x - wide, 790], [x - wide * 0.9, 790 - high * 0.45], [x + 3, 790 - high], [x + wide * 0.8, 790 - high * 0.5], [x + wide, 790]], { color: RED, width: 5 });
        shade(790 - high * 0.55, 788, 11, () => [x - wide * 0.6, x + wide * 0.6], { color: RED });
    }
    lines([[108, 800], [232, 790]], { width: 9 });
    lines([[110, 788], [228, 802]], { width: 9 });
    // Панчохи на полиці й годинник
    for (const x of [92, 240]) curve([[x - 12, 466], [x - 12, 510], [x - 32, 528], [x - 18, 544], [x + 12, 528], [x + 14, 466]], { color: RED });
    oval(386, 262, 48, 48);
    lines([[386, 262], [386, 228]], { width: 5 });
    lines([[386, 262], [372, 240]], { width: 5 });
    say('12', 386, 212 + 34, 22);
    // Столик: повна склянка й тарілка з крихтами
    oval(382, 650, 70, 17);
    lines([[382, 667], [382, 790]], { width: 6 });
    lines([[348, 808], [382, 786], [418, 806]], { width: 5 });
    lines([[346, 572], [352, 646], [388, 646], [394, 572]]);
    oval(370, 572, 24, 7);
    shade(586, 642, 9, y => [350 + (y - 586) * 0.05, 392 - (y - 586) * 0.05], { color: '#FFFFFF', width: 7 });
    lines([[349, 588], [391, 588]], { width: 2.5 });
    oval(424, 646, 25, 7);
    for (const [x, y] of [[416, 638], [428, 635], [434, 641]]) oval(x, y, 3, 2, { color: '#8A5A2E' });
    // Ялинка
    for (const [top, low, wide] of [[214, 372, 74], [318, 512, 104], [446, 684, 132]]) {
        curve([[568, top], [568 - wide * 0.5, (top + low) / 2], [568 - wide, low], [568 - wide * 0.4, low - 12], [568 + 8, low + 6], [568 + wide * 0.4, low - 12], [568 + wide, low], [568 + wide * 0.5, (top + low) / 2], [568, top]]);
        shade(top + 34, low - 14, 17, y => [568 - wide * (y - top) / (low - top) * 0.86, 568 + wide * (y - top) / (low - top) * 0.86], { color: VIOLET });
    }
    box(550, 686, 36, 60);
    lines([[568, 158], [580, 212], [540, 180], [597, 180], [556, 212], [568, 158]], { color: RED, width: 5 });
    for (const [x, y] of [[540, 330], [598, 352], [520, 470], [580, 446], [622, 484], [500, 632], [566, 610], [642, 640]]) oval(x, y, 11, 11, { color: RED, width: 5 });
    // Подарки. На передньому бірка
    box(612, 726, 78, 80);
    lines([[651, 726], [651, 806]], { color: RED, width: 6 });
    box(466, 718, 112, 90);
    lines([[522, 718], [522, 808]], { color: RED, width: 6 });
    curve([[522, 716], [492, 688], [488, 712], [522, 716], [552, 686], [558, 710], [522, 716]], { color: RED, width: 5 });
    curve([[566, 730], [600, 700], [640, 694], [644, 722], [608, 738], [566, 730]], { width: 3 });
    say('від санти', 612, 722, 19, PEN, -0.1);
    // Кіт
    curve([[296, 806], [292, 768], [304, 744], [300, 722], [310, 732], [322, 732], [332, 720], [330, 746], [340, 772], [336, 806]], { color: GREY });
    curve([[338, 800], [362, 792], [356, 764]], { color: GREY });
    say('подорожник', 318, 838, 26);
}

function house(pen) {
    const { curve, lines, box, oval, shade, say } = pen;
    curve([[45, 838], [220, 826], [420, 842], [700, 828]]);
    // Стіни, дах під снігом
    lines([[120, 520], [122, 832]]);
    lines([[596, 520], [594, 834]]);
    lines([[66, 532], [358, 288], [652, 532], [66, 532]]);
    curve([[70, 520], [140, 446], [220, 388], [300, 322], [358, 276], [420, 326], [500, 384], [580, 450], [650, 520]], { color: '#FFFFFF', width: 15 });
    curve([[62, 512], [140, 434], [220, 376], [300, 308], [358, 262], [420, 312], [500, 372], [580, 438], [658, 512]], { width: 3 });
    // Димар, з нього стирчить швабра
    box(474, 250, 74, 122);
    for (const y of [280, 312, 344]) lines([[476, y], [546, y]], { width: 2.5, twice: false });
    lines([[508, 252], [538, 146]], { color: '#8A5A2E', width: 7 });
    curve([[512, 146], [540, 134], [566, 152]], { width: 8 });
    for (let i = 0; i < 6; i++) lines([[516 + i * 9, 144 + Math.abs(i - 2.5) * 2], [512 + i * 11, 112]], { color: GREY, width: 3.5 });
    // Вікно, за ним мама з листом
    box(168, 584, 170, 158);
    curve([[222, 742], [218, 690], [234, 668], [262, 668], [280, 690], [280, 742]], { color: VIOLET });
    oval(248, 640, 22, 25);
    curve([[226, 662], [220, 624], [240, 606], [266, 610], [276, 632], [272, 662]], { color: '#6A3A22', width: 7 });
    oval(241, 640, 2, 2, { width: 5 });
    oval(256, 640, 2, 2, { width: 5 });
    curve([[242, 652], [249, 655], [256, 652]], { color: RED, width: 3 });
    box(262, 686, 56, 44, { width: 3 });
    for (const y of [698, 708, 718]) lines([[269, y], [310, y]], { width: 2, twice: false });
    say('мама', 252, 776, 32);
    // Двері з вінком
    box(420, 622, 108, 210);
    oval(474, 684, 26, 26, { color: VIOLET, width: 8 }, 2);
    oval(510, 736, 5, 5, { width: 4 });
    // Місяць, зірки, олень і сніговик
    oval(136, 220, 46, 46, {}, 1.2);
    for (const [x, y] of [[240, 178], [318, 214], [620, 190], [656, 300], [84, 330]]) {
        lines([[x - 9, y], [x + 9, y]], { width: 3 });
        lines([[x, y - 10], [x, y + 10]], { width: 3 });
    }
    oval(640, 806, 34, 32);
    oval(640, 752, 24, 23);
    lines([[640, 754], [668, 760]], { color: '#D0602A', width: 5 });
    curve([[60, 836], [62, 786], [50, 756], [84, 752], [102, 760], [98, 796], [100, 836]], { color: '#6A3A22' });
    oval(60, 726, 15, 17, { color: '#6A3A22' });
    lines([[52, 710], [40, 684], [30, 690]], { color: '#6A3A22', width: 3 });
    lines([[68, 710], [80, 682], [92, 690]], { color: '#6A3A22', width: 3 });
    oval(56, 736, 4, 3, { color: RED, width: 5 });
}

// Малюночки шифру, за номерами доказів. Координати від -0.5 до 0.5
const SIGNS = {
    1: [[[0.42, -0.5], [-0.12, 0.16]], [[-0.34, 0.02], [0.08, 0.3]], [[-0.34, 0.04], [-0.5, 0.32]], [[-0.2, 0.12], [-0.34, 0.44]], [[-0.06, 0.22], [-0.16, 0.5]], [[0.08, 0.3], [0.02, 0.5]]],
    2: [[[0, 0.5], [-0.36, 0.32], [-0.32, -0.02], [-0.04, -0.5], [0.08, -0.16], [0.24, -0.22], [0.38, 0.2], [0.22, 0.46], [0, 0.5]], [[0, 0.44], [-0.12, 0.26], [0.02, 0.06], [0.14, 0.28], [0, 0.44]]],
    3: [[[-0.32, -0.46], [-0.22, 0.48]], [[-0.22, 0.48], [0.22, 0.48]], [[0.22, 0.48], [0.32, -0.46]], [[-0.32, -0.46], [0.32, -0.46]], [[-0.28, -0.14], [0, -0.08], [0.28, -0.14]]],
    4: [[[-0.42, -0.14], [0.42, -0.14]], [[0.42, -0.14], [0.4, 0.48]], [[0.4, 0.48], [-0.4, 0.48]], [[-0.4, 0.48], [-0.42, -0.14]], [[0, -0.14], [0, 0.48]], [[0, -0.14], [-0.34, -0.3], [-0.2, -0.52], [0, -0.14], [0.2, -0.52], [0.34, -0.3], [0, -0.14]]],
    5: [[[0, -0.04], [-0.24, 0.06], [-0.14, 0.42], [0, 0.5], [0.14, 0.42], [0.24, 0.06], [0, -0.04]], [[-0.12, 0], [-0.24, -0.26], [-0.2, -0.5]], [[-0.22, -0.24], [-0.46, -0.34]], [[0.12, 0], [0.24, -0.26], [0.2, -0.5]], [[0.22, -0.24], [0.46, -0.34]]],
    6: [[[-0.48, -0.3], [0.48, -0.3]], [[0.48, -0.3], [0.48, 0.34]], [[0.48, 0.34], [-0.48, 0.34]], [[-0.48, 0.34], [-0.48, -0.3]], [[-0.48, -0.3], [0, 0.08]], [[0, 0.08], [0.48, -0.3]]],
};

function sign(pen, number, x, y, size, color = PEN) {
    for (const stroke of SIGNS[number]) pen.curve(stroke.map(([u, v]) => [x + u * size, y + v * size]), { color, width: 4, by: 0.8 });
}

// Сьома догадка: які малюночки стоять у кожному слові
const CIPHER = [[1, 2, 3, 4, 2, 5, 4], [4, 6, 1, 4]];
const LENGTH = CIPHER.flat().length;

// Букви ключа намальовані рукою, а не шрифтом. Від 0 до 1
const MARKS = [
    [[0.14, 0.56], [0.5, 0.53], [0.84, 0.44], [0.74, 0.14], [0.42, 0.06], [0.14, 0.34], [0.14, 0.72], [0.42, 0.97], [0.86, 0.82]],
    [[0.3, 0.62], [0.62, 0.34], [0.72, -0.1], [0.52, -0.3], [0.38, 0], [0.38, 0.66], [0.52, 0.97], [0.78, 0.84]],
    [[0.82, 0.2], [0.56, 0.02], [0.24, 0.18], [0.32, 0.42], [0.68, 0.56], [0.8, 0.8], [0.5, 1], [0.16, 0.84]],
    [[0.5, 0.06], [0.18, 0.24], [0.12, 0.62], [0.36, 0.96], [0.7, 0.9], [0.88, 0.54], [0.76, 0.18], [0.5, 0.06]],
    [[0, 0.08], [0.04, 0.5], [0.04, 0.96], [0.08, 0.4], [0.28, 0.08], [0.46, 0.3], [0.48, 0.96], [0.52, 0.4], [0.72, 0.08], [0.92, 0.3], [0.96, 0.96]],
    [[0.14, 0.08], [0.18, 0.5], [0.18, 0.96], [0.24, 0.42], [0.5, 0.08], [0.78, 0.26], [0.84, 0.96]],
];

// Доказ: номер зі списку, де він на малюнку, що дівчинка пише поруч, яка в нього буква і де стоїть «малюночок = буква»
const ROOM = [
    { number: 2, x: 168, y: 700, r: 100, note: 'гаряче!', noteAt: [168, 604], mark: 3, at: [168, 664] },
    { number: 3, x: 388, y: 612, r: 72, note: 'не випив', noteAt: [390, 536], mark: 4, at: [382, 464] },
    { number: 4, x: 586, y: 744, r: 92, note: 'мамине «в»', noteAt: [590, 662], mark: 0, at: [578, 590] },
];
const HOUSE = [
    { number: 1, x: 516, y: 200, r: 92, note: 'дед не влізе', noteAt: [318, 186], mark: 2, at: [318, 238] },
    { number: 5, x: 288, y: 436, r: 118, note: 'чисто, ні одної какашки', noteAt: [354, 516], mark: 5, at: [290, 432] },
    { number: 6, x: 252, y: 668, r: 98, note: 'вона все знала', noteAt: [262, 812], mark: 1, at: [386, 668], tall: true },
];

// Рядок ключа: малюночок = буква. tall — стовпчиком, де вузько
function keyLine(c, pen, { number, mark, at: [x, y], tall }) {
    const size = 48, gap = tall ? 58 : 56;
    const [stepX, stepY] = tall ? [0, gap] : [gap, 0];
    const wide = size / 2 + stepX + 10, high = size / 2 + stepY + 10;
    c.fillStyle = 'rgba(243, 235, 221, .9)';
    c.fillRect(x - wide, y - high, wide * 2, high * 2);
    sign(pen, number, x - stepX, y - stepY, size);
    for (const side of [-6, 6]) pen.curve([[x - 12, y + side], [x + 12, y + side]], { color: RED, by: 1 });
    pen.curve(smooth(MARKS[mark]).map(([u, v]) => [x + stepX + (u - 0.5) * size, y + stepY + (v - 0.5) * size]), { color: RED, width: 7, by: 0.8 });
}

const scene = (title, draw, evidence) => ({
    evidence,
    paint(c, random, { found, miss }) {
        const pen = hand(c, random);
        pen.say(title, 300, 126, 50, RED);
        draw(pen);
        pen.say('обвожу все підозріле', 352, 882, 40, RED);
        for (const spot of evidence) {
            const { number, x, y, r, note, noteAt } = spot;
            if (!found.has(number)) continue;
            pen.oval(x, y, r, r * 0.92, { color: RED, width: 5, by: 5 }, 2.1);
            // Під написом підтерто, щоб читався поверх малюнка
            c.font = '600 38px "Caveat", cursive';
            const wide = c.measureText(note).width / 2 + 8;
            c.fillStyle = 'rgba(243, 235, 221, .86)';
            c.fillRect(noteAt[0] - wide, noteAt[1] - 30, wide * 2, 42);
            pen.say(note, ...noteAt, 38, RED);
            keyLine(c, pen, spot);
        }
        if (miss) pen.say(miss.word, miss.x, miss.y, 44, RED, -0.12);
    },
});

function smooth(points) {
    const spots = [points[0], ...points, points.at(-1)], out = [];
    for (let i = 1; i < spots.length - 2; i++) {
        for (let t = 0; t < 1; t += 0.2) {
            out.push([0, 1].map(k => {
                const [a, b, c, d] = [spots[i - 1][k], spots[i][k], spots[i + 1][k], spots[i + 2][k]];
                return 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3);
            }));
        }
    }
    return [...out, points.at(-1)];
}

export const roomPage = scene('обшук: наша хата', room, ROOM);
export const housePage = scene('обшук: на дворі', house, HOUSE);

// Сьомий пункт списку, на двох рядках після «7.»
export function drawCipher(c, random, { right }) {
    const pen = hand(c, random);
    CIPHER.forEach((word, row) => {
        const y = 562 + row * 62;
        word.forEach((number, i) => sign(pen, number, 126 + i * 62, y, 42));
        if (right) pen.curve([[96, y + 4], [200, y - 4], [104 + word.length * 62, y]], { color: RED, width: 5, twice: false });
    });
}

// Останній аркуш: під кожним малюночком пишуть його букву
export const flagPage = {
    input: true,
    text: 'сьома догадка. кожен малюночок то буква, вони лишились там де докази. розгадую:',
    paint(c, random, { found, typed, writing, miss, right }) {
        const pen = hand(c, random);
        const letters = lettersOf(typed);
        let i = 0;
        CIPHER.forEach((word, row) => word.forEach((number, column) => {
            const x = 96 + column * 84, y = 462 + row * 176;
            sign(pen, number, x, y, 56);
            const next = writing && i === letters.length;       // сюди ляже наступна буква
            pen.curve([[x - 28, y + 106], [x + 28, y + 104]], { color: next ? RED : PEN, width: next ? 9 : 4, by: 1.5 });
            if (letters[i]) pen.say(letters[i], x, y + 94, 76, RED);
            i++;
        }));
        if (right) {
            pen.say(`tsakh{${CIPHER.map((word, row) => letters.slice(row * CIPHER[0].length, row * CIPHER[0].length + word.length)).join('_')}}`, 352, 838, 62, RED);
            pen.oval(352, 820, 296, 50, { color: RED, width: 6, by: 5 }, 2.1);
        } else if (miss) pen.say(miss.word, 352, 838, 54, RED, -0.05);
        else pen.say(`доказів: ${found.size} з ${ROOM.length + HOUSE.length}`, 352, 838, 46);
    },
};

// Що було під пальцем: доказ або null
export const evidenceAt = (page, x, y) => page.evidence.find(spot => Math.hypot(x - spot.x, y - spot.y) < spot.r) ?? null;

const LOOKALIKE = { е: 'e', с: 'c', а: 'a', о: 'o', і: 'i', х: 'x', к: 'k', т: 't', м: 'm', ѕ: 's' };

// Самі букви: без обгортки tsakh{…}, пробілів і розділових знаків. Українські двійники стають латинськими
const lettersOf = typed => typed.toLowerCase().replace(/^\s*tsakh\{/, '').replace(/[а-яіѕ]/g, letter => LOOKALIKE[letter] ?? letter).replace(/[^\p{L}]/gu, '').slice(0, LENGTH);

export const isFull = typed => lettersOf(typed).length === LENGTH;

// Відповідь у коді лише хешем
export async function isAnswer(day, typed, answer) {
    if (!isFull(typed)) return false;
    const bytes = text => new TextEncoder().encode(text);
    const key = await crypto.subtle.importKey('raw', bytes(lettersOf(typed)), 'PBKDF2', false, ['deriveBits']);
    const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: bytes(`box-${day}`), iterations: 200000 }, key, 256);
    return Array.from(new Uint8Array(bits), byte => byte.toString(16).padStart(2, '0')).join('') === answer;
}
