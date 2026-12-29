// Квести на аркушах щоденника. Обшук 27 грудня: дві дитячі картинки, на яких треба натапати докази зі списку. Кожен доказ відкриває одну букву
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
    // Папір під намальованим поверх іншого, щоб нижнє не просвічувало
    function clear(points) {
        c.fillStyle = '#F3EBDD';
        c.beginPath();
        points.forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](x, y));
        c.fill();
    }
    return { curve, lines, box, oval, shade, say, clear };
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
    length: CIPHER.flat().length,
    text: 'сьома догадка. кожен малюночок то буква, вони лишились там де докази. розгадую:',
    paint(c, random, { found, typed, writing, miss, right }) {
        const pen = hand(c, random);
        const letters = lettersOf(typed, flagPage.length);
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

// ---------- 29 грудня: переплутала букву в пошуку, і прийшов не той. За кожну одежину він каже загадку, відгадка схожа на букву ----------
const COAL = '#1C1220', FUR = '#4A3550', SKIN = '#8A5A2E';

// Одежа намальована навколо нуля, moved ставить її на місце
const moved = (points, x, y, size = 1, tilt = 0) => points.map(([u, v]) => [x + (u * Math.cos(tilt) - v * Math.sin(tilt)) * size, y + (u * Math.sin(tilt) + v * Math.cos(tilt)) * size]);

// Штриховка до самих країв. Крива між точками зрізає розмах удвічі, тому середні точки винесені вдвічі далі
function hatch({ curve }, from, to, step, sides, style) {
    const points = [];
    for (let y = from, i = 0; y <= to; y += step, i++) {
        const [left, right] = sides(y), middle = (left + right) / 2;
        const reach = (right - left) / 2 * (i && y + step <= to ? 1.8 : 0.8);
        points.push([middle + (i % 2 ? reach : -reach), y]);
    }
    curve(points, { width: 5, twice: false, by: 3, ...style });
}

function hat({ curve, oval, clear }, x, y, tilt) {
    const at = points => moved(points, x, y, 1, tilt);
    clear(at([[-70, 48], [-48, -14], [0, -54], [54, -42], [58, 48]]));
    curve(at([[-62, 34], [-40, -26], [4, -66], [58, -52], [82, -8]]), { color: RED, width: 6 });
    curve(at([[82, -8], [50, -16], [58, 34]]), { color: RED, width: 6 });
    curve(at([[-60, 24], [78, 16], [-66, 6], [80, -4], [-46, -14], [74, -24], [-20, -34], [50, -46]]), { color: RED, width: 5, twice: false });
    curve(at([[-74, 34], [0, 24], [72, 34], [72, 54], [0, 46], [-74, 54], [-74, 34]]), { width: 5 });
    oval(...at([[86, 4]])[0], 14, 14, { width: 5 });
}

function beard({ curve, clear }, x, y, tilt) {
    const at = points => moved(points, x, y, 1, tilt);
    clear(at([[-54, -40], [-54, 0], [-30, 44], [0, 60], [30, 44], [54, 0], [54, -40], [0, -34]]));
    curve(at([[-60, -50], [-62, 0], [-34, 50], [0, 70], [34, 50], [62, 0], [60, -50], [28, -34], [0, -42], [-28, -34], [-60, -50]]), { width: 5 });
    for (const u of [-38, -19, 0, 19, 38]) curve(at([[u, -24], [u + 6, 4], [u * 0.8 - 4, 36]]), { width: 3, twice: false });
}

function coat(pen, x, y, size) {
    const { curve, lines, box, clear } = pen;
    const at = points => moved(points, x, y, size);
    clear(at([[-56, -106], [-94, -20], [-104, 90], [0, 108], [104, 90], [94, -20], [56, -106]]));
    curve(at([[-58, -110], [-104, -20], [-116, 100], [0, 116], [116, 100], [104, -20], [58, -110]]), { color: RED, width: 6 });
    hatch(pen, y - 88 * size, y + 96 * size, 14, row => [x - (84 + (row - y) / size * 0.24) * size, x + (84 + (row - y) / size * 0.24) * size], { color: RED, width: 5 });
    lines(at([[-108, 22], [108, 22]]), { width: 8 });
    lines(at([[-110, 42], [110, 42]]), { width: 8 });
    const [[left, top]] = at([[-22, 14]]);
    box(left, top, 44 * size, 36 * size, { color: '#D0902A', width: 6 });
}

function sack(pen, x, y) {
    const { curve, clear } = pen;
    clear(moved([[-44, -60], [-64, 0], [-62, 58], [0, 72], [62, 58], [64, 0], [44, -60]], x, y));
    curve(moved([[-44, -62], [-72, 0], [-70, 62], [0, 78], [70, 62], [72, 0], [44, -62]], x, y), { color: SKIN, width: 5 });
    hatch(pen, y - 34, y + 62, 16, () => [x - 60, x + 60], { color: SKIN });
    curve(moved([[-48, -60], [0, -48], [48, -62]], x, y), { color: RED, width: 6 });
    curve(moved([[-44, -64], [-56, -90], [0, -78], [54, -94], [44, -64]], x, y), { color: SKIN, width: 5 });
}

function goat(pen, dressed) {
    const { curve, lines, oval } = pen;
    lines([[45, 836], [700, 830]]);
    // Зірка крейдою, на якій він стоїть, і свічки
    const star = Array.from({ length: 6 }, (_, i) => [350 + Math.sin(i * Math.PI * 4 / 5) * 190, 826 + Math.cos(i * Math.PI * 4 / 5) * 30]);
    lines(star, { color: VIOLET, width: 4 });
    oval(350, 826, 200, 34, { color: VIOLET, width: 4 });
    // Ноги з копитами
    for (const side of [-1, 1]) {
        curve([[350 + side * 26, 700], [350 + side * 62, 742], [350 + side * 34, 772], [350 + side * 44, 806]], { color: COAL, width: 13 });
        curve([[350 + side * 44 - 22, 828], [350 + side * 44 - 14, 802], [350 + side * 44 + 14, 802], [350 + side * 44 + 22, 828], [350 + side * 44 - 22, 828]], { color: COAL, width: 7 });
        lines([[350 + side * 44, 804], [350 + side * 44, 828]], { color: COAL, width: 4 });
    }
    // Тулуб і руки
    curve([[304, 520], [274, 590], [278, 690], [350, 724], [422, 690], [426, 590], [396, 520]], { color: COAL, width: 6 });
    hatch(pen, 530, 708, 10, y => [300 - Math.min(y - 530, 80) * 0.28, 400 + Math.min(y - 530, 80) * 0.28], { color: FUR, width: 7 });
    if (dressed.has(3)) coat(pen, 350, 612, 0.95);
    const sleeve = dressed.has(3) ? { color: RED, width: 17 } : { color: COAL, width: 13 };
    curve([[288, 548], [236, 586], [214, 640]], sleeve);
    curve([[412, 548], [464, 586], [494, 640]], sleeve);
    for (const [x, side] of [[210, -1], [498, 1]]) for (const u of [-10, 0, 10]) lines([[x, 646], [x + u + side * 4, 672]], { color: COAL, width: 5, twice: false });
    if (dressed.has(4)) sack(pen, 520, 748);
    // Роги й вуха
    for (const side of [-1, 1]) {
        curve([[350 + side * 26, 384], [350 + side * 74, 366], [350 + side * 104, 326], [350 + side * 92, 292]], { color: COAL, width: 12 });
        for (const [u, v] of [[52, 378], [76, 360], [94, 336]]) lines([[350 + side * u - 6, v - 9], [350 + side * u + 6, v + 7]], { color: GREY, width: 3, twice: false });
        curve([[350 + side * 50, 416], [350 + side * 104, 404], [350 + side * 124, 428], [350 + side * 54, 440]], { color: COAL, width: 6 });
    }
    // Морда
    curve([[298, 398], [306, 450], [326, 506], [350, 520], [374, 506], [394, 450], [402, 398], [350, 376], [298, 398]], { color: COAL, width: 6 });
    hatch(pen, 398, 506, 9, y => [306 + Math.max(y - 436, 0) * 0.34, 394 - Math.max(y - 436, 0) * 0.34], { color: FUR, width: 5 });
    for (const x of [326, 374]) {
        oval(x, 430, 12, 10, { color: '#F3EBDD', width: 13 });
        oval(x, 430, 14, 11, { color: RED, width: 4 });
        lines([[x - 7, 430], [x + 7, 430]], { color: RED, width: 6 });
    }
    for (const x of [340, 360]) oval(x, 488, 3, 3, { color: '#F3EBDD', width: 4 });
    if (dressed.has(2)) beard(pen, 350, 522, 0);
    else curve([[336, 520], [342, 552], [350, 572], [358, 552], [364, 520]], { color: COAL, width: 6 });
    if (dressed.has(1)) hat(pen, 350, 346, 0);
    // Свічки
    for (const x of [150, 566]) {
        if (x > 500 && dressed.has(4)) continue;        // тут уже стоїть мішок
        lines([[x - 11, 828], [x - 10, 776], [x + 10, 776], [x + 11, 828]], { width: 4 });
        curve([[x, 774], [x - 9, 756], [x, 736], [x + 9, 756], [x, 774]], { color: RED, width: 5 });
    }
}

// Де лежить одежина, як вона зветься і що він за неї каже
const CLOTHES = [
    { number: 1, x: 118, y: 404, r: 88, name: 'шапка', nameAt: [112, 496], lying: pen => hat(pen, 112, 404, -0.25), riddle: ['ПОЛОВИНА МІСЯЦЯ:', 'СПИНА ПРЯМА, ЖИВІТ КРУГЛИЙ'] },
    { number: 2, x: 596, y: 404, r: 84, name: 'борода', nameAt: [596, 512], lying: pen => beard(pen, 596, 408, 0.2), riddle: ['БЕЗ ПОЧАТКУ Й БЕЗ КІНЦЯ.', 'ОБВЕДИ КРЕЙДОЮ Й СТАНЬ ТУДИ'] },
    { number: 3, x: 112, y: 630, r: 94, name: 'шуба', nameAt: [92, 732], lying: pen => coat(pen, 112, 630, 0.62), riddle: ['ДВІ НОГИ, СПИНА ДУГОЮ.', 'ЗАЙДЕШ ПІД НЕЮ, НЕ ВИЙДЕШ'] },
    { number: 4, x: 622, y: 650, r: 92, name: 'мішок', nameAt: [638, 758], lying: pen => sack(pen, 622, 650), riddle: ['У ЦЕРКВІ ВІН СТОЇТЬ РІВНО.', 'Я ЛЮБЛЮ ДОГОРИ НОГАМИ'] },
];

// Що їй вибило в інтернеті. Її дописки червоні
export const searchPage = {
    paint(c, random) {
        const pen = hand(c, random);
        const { lines, box, oval, curve } = pen;
        const say = (text, x, y, size, color) => {
            c.fillStyle = color ?? PEN;
            c.font = `600 ${size}px "Caveat", cursive`;
            c.fillText(text, x, y);
            return c.measureText(text).width;
        };
        box(48, 96, 612, 720, { width: 5 });
        lines([[50, 146], [658, 144]]);
        for (const x of [80, 108, 136]) oval(x, 121, 8, 8, { color: x === 80 ? RED : GREY, width: 4 });
        box(78, 170, 552, 66, { width: 5 });
        say('сатана справжній де живе', 98, 216, 46);
        oval(590, 198, 13, 13, { width: 5 });
        lines([[600, 208], [614, 224]], { width: 6 });

        const meant = 82 + say('можливо, ви шукали: ', 82, 290, 40, GREY), wide = say('санта', meant, 290, 46);
        curve([0, 1, 2, 3, 4, 5, 6].map(i => [meant + wide * i / 6, 302 + (i % 2) * 7]), { color: RED, width: 4, twice: false });
        say('та я ж так і написала!!', 250, 342, 42, RED);

        [
            [400, 'сатана. офіційна сторінка', 'живе внизу, там де жарко', 'бо через камін ходе'],
            [530, 'що він любить', 'червоне, свічки і коли чемно просять', 'я чемна'],
            [660, 'як покликати', 'зірка на підлозі, свічки, чемний лист', 'крейда є'],
        ].forEach(([y, head, body, mine]) => {
            const wide = say(head, 82, y, 46, VIOLET);
            lines([[82, y + 8], [82 + wide, y + 6]], { color: VIOLET, width: 2.5, twice: false });
            say(body, 82, y + 40, 38);
            say(mine, 330, y + 80, 40, RED);
        });
        pen.say('червоний і все про всіх знає. точно він', 352, 868, 44, RED);
    },
};

export const goatPage = {
    evidence: CLOTHES,
    no: 'це не одяг',
    tell: ({ name, riddle }) => `${name}. ${riddle.join(' ').toLowerCase()}`,
    paint(c, random, { found, miss }) {
        const pen = hand(c, random);
        const last = CLOTHES.find(({ number }) => number === [...found].at(-1));
        const speech = last?.riddle ?? ['Я ПРИЙДУ. АЛЕ В ТАКОМУ ВИГЛЯДІ', 'МЕНЕ НЕ ВПУСТЯТЬ'];
        speech.forEach((line, i) => pen.say(line, 352, 156 + i * 46, 42, COAL));
        pen.curve([[90, 226], [220, 236], [330, 230], [350, 262], [372, 230], [500, 236], [620, 224]], { color: COAL, width: 4 });
        goat(pen, found);
        for (const { number, name, nameAt, lying } of CLOTHES) {
            if (found.has(number)) continue;
            lying(pen);
            pen.say(name, ...nameAt, 36, RED);
        }
        pen.say(found.size === CLOTHES.length ? 'тепер як настоящий' : 'наряжу його як має бути', 352, 890, 42, RED);
        if (miss) pen.say(miss.word, miss.x, miss.y, 44, RED, -0.12);
    },
};

export const riddlePage = {
    input: true,
    length: CLOTHES.length,
    text: 'він рота не відкриває, а я чую. каже намалюй кожну відгадку, вийде буква англійська',
    paint(c, random, { found, typed, writing, miss, right }) {
        const pen = hand(c, random);
        const letters = lettersOf(typed, riddlePage.length);
        CLOTHES.forEach(({ number, name, riddle }, i) => {
            const y = 456 + i * 94;
            const lines = found.has(number) ? riddle : [`(${name} ще лежить,`, 'тому мовчить)'];
            lines.forEach((line, k) => pen.say(line, 286, y + k * 38, 35, found.has(number) ? COAL : GREY));
            const next = writing && i === letters.length;       // сюди ляже наступна буква
            pen.curve([[566, y + 44], [630, y + 42]], { color: next ? RED : PEN, width: next ? 9 : 4, by: 1.5 });
            if (letters[i]) pen.say(letters[i], 598, y + 30, 80, RED);
        });
        if (right) {
            pen.say(`tsakh{${letters.slice(0, 3)}'${letters.slice(3)}}`, 330, 868, 62, RED);
            pen.oval(330, 850, 200, 42, { color: RED, width: 6, by: 5 }, 2.1);
        } else if (miss) pen.say(miss.word, 330, 868, 54, RED, -0.03);
    },
};

// ---------- 30 грудня: переписка. Він каже заблокувати всіх, хто бреше. Від кожного лишається буква, а скільки разів людина писала, така буква по рахунку ----------
const PAPER = '#F3EBDD';

// Рядок зліва, а не по центру. Повертає ширину
function note(c, text, x, y, size, color = PEN) {
    c.fillStyle = color;
    c.font = `600 ${size}px "Caveat", cursive`;
    c.fillText(text, x, y);
    return c.measureText(text).width;
}

function chatTop(c, pen) {
    pen.oval(92, 116, 28, 28, { color: COAL, width: 5 });
    for (const side of [-1, 1]) pen.curve([[92 + side * 12, 92], [92 + side * 30, 80], [92 + side * 26, 62]], { color: COAL, width: 6 });
    for (const x of [82, 102]) pen.oval(x, 114, 3, 3, { color: RED, width: 5 });
    note(c, 'сатана', 142, 114, 50, COAL);
    note(c, 'завжди в мережі', 142, 146, 32, RED);
    pen.lines([[46, 164], [660, 162]]);
}

// Повідомлення одне під одним: її справа, його зліва великими буквами
function chat(c, pen, y, messages) {
    for (const [mine, ...lines] of messages) {
        c.font = '600 38px "Caveat", cursive';
        const wide = Math.max(...lines.map(line => c.measureText(line).width)) + 36, high = lines.length * 40 + 16;
        const x = mine ? 656 - wide : 50;
        pen.box(x, y, wide, high, { color: mine ? VIOLET : COAL, width: 4 });
        lines.forEach((line, i) => note(c, line, x + 18, y + 38 + i * 40, 38, mine ? PEN : COAL));
        y += high + 16;
    }
}

export const chatPage = {
    paint(c, random) {
        const pen = hand(c, random);
        chatTop(c, pen);
        chat(c, pen, 184, [
            [true, 'добрий день це санта?'],
            [false, 'МАЙЖЕ'],
            [true, 'а ти прийдеш до мене?'],
            [false, 'САНТА НЕ ПРИЙДЕ.', 'ТИ СКЛАЛА НА НЬОГО СПИСОК'],
            [true, 'я ж просто провірить хотіла'],
            [false, 'А Я ВІДПОВІВ ОДРАЗУ'],
            [true, 'всі кажуть різне, хто бреше?'],
            [false, 'УСІ. ЗАБЛОКУЙ ЇХ'],
        ]);
        pen.say('він один мені відповідає', 352, 876, 44, RED);
    },
};

// Аватарки чатів, намальовані від центра кола радіусом 33
const FACE = { width: 3.5, by: 1 };
function eyes({ oval }, y = -2, style = FACE) {
    for (const x of [-9, 9]) oval(x, y, 1.5, 2, { ...style, width: 4 });
}
function cat(pen, c, color) {
    c.fillStyle = color;
    c.globalAlpha = 0.4;
    c.beginPath();
    [[-21, 19], [-24, -6], [-21, -24], [-9, -14], [9, -14], [21, -24], [24, -6], [21, 19], [0, 24]].forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](x, y));
    c.fill();
    c.globalAlpha = 1;
    pen.curve([[-22, 20], [-25, -6], [-22, -27], [-9, -14], [9, -14], [22, -27], [25, -6], [22, 20], [0, 26], [-22, 20]], { ...FACE, color, width: 4.5 });
    eyes(pen, -1, { ...FACE, color });
    pen.curve([[-5, 9], [0, 12], [5, 9]], { ...FACE, color });
    for (const side of [-1, 1]) for (const y of [7, 13]) pen.curve([[side * 12, y], [side * 29, y - 2]], { ...FACE, color, width: 2, twice: false });
}
const FACES = {
    anton(pen, c) {
        const fill = (points, color) => {
            c.fillStyle = color;
            c.beginPath();
            points.forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](x, y));
            c.fill();
        };
        const HAIR = '#3B2160';
        fill([[-17, -22], [-31, -21], [-25, -14], [-29, 8], [-26, 25], [-12, 27], [12, 27], [25, 24], [28, 8], [31, 1], [25, -8], [23, -25], [12, -21], [0, -26]], HAIR);
        fill([[-14, -8], [14, -8], [15, 5], [9, 15], [1, 20], [-8, 15], [-14, 5]], PAPER);
        fill([[-16, -10], [-13, 4], [-9, -6], [-5, 1], [-1, -8], [5, -1], [8, -7], [13, 4], [16, -10]], HAIR);
        for (const x of [-7, 8]) {
            pen.curve([[x - 5, 1], [x, -2], [x + 5, 1]], { ...FACE, color: COAL });
            pen.oval(x, 4, 2, 2.5, { ...FACE, color: VIOLET, by: 0.5 });
        }
        pen.curve([[-5, 11], [1, 14], [6, 11]], { ...FACE, color: COAL, width: 2.5, by: 0.5 });
        pen.curve([[3, 14], [4, 18], [6, 13]], { ...FACE, color: RED, by: 0.5 });
        pen.lines([[17, -9], [24, -3]], { ...FACE, color: PAPER, width: 2.5, by: 0.5 });       // заколка-хрестик
        pen.lines([[24, -9], [17, -3]], { ...FACE, color: PAPER, width: 2.5, by: 0.5 });
    },
    maman(pen) {
        pen.oval(0, 0, 15, 18, FACE);
        eyes(pen);
        pen.curve([[-5, 9], [0, 12], [5, 9]], { ...FACE, color: RED });
        for (const side of [-1, 1]) pen.curve([[0, -21], [side * 21, -16], [side * 20, 8], [side * 25, 23]], { ...FACE, color: VIOLET, width: 7 });
    },
    batya(pen) {
        pen.oval(0, 0, 18, 21, FACE);
        eyes(pen, -4);
        pen.curve([[-15, 11], [-7, 5], [0, 8], [7, 5], [15, 11]], { ...FACE, color: COAL, width: 7 });
    },
    lord(pen) {
        pen.oval(0, 8, 15, 16, FACE);
        eyes(pen, 6);
        pen.curve([[-5, 16], [5, 16]], FACE);
        pen.lines([[-18, -9], [-20, -28], [-9, -18], [0, -30], [9, -18], [20, -28], [18, -9], [-18, -9]], { ...FACE, color: RED });
    },
    corn(pen) {
        pen.oval(0, -4, 12, 23, { ...FACE, color: SKIN });
        for (const x of [-5, 4]) pen.curve([[x, -21], [x + 1, 12]], { ...FACE, color: SKIN, width: 2.5 });
        for (const y of [-14, -5, 4]) pen.curve([[-11, y], [11, y]], { ...FACE, color: SKIN, width: 2.5 });
        for (const side of [-1, 1]) pen.curve([[0, 28], [side * 21, 18], [side * 20, -8]], { ...FACE, width: 4.5 });
    },
    babia(pen) {
        pen.oval(0, 0, 14, 16, FACE);
        eyes(pen);
        pen.curve([[-4, 8], [4, 8]], FACE);
        pen.curve([[-9, 22], [-23, 8], [-17, -18], [0, -27], [17, -18], [23, 8], [9, 22]], { ...FACE, color: RED, width: 6 });
        for (const side of [-1, 1]) pen.curve([[0, 20], [side * 12, 29]], { ...FACE, color: RED, width: 5 });
    },
    kurva: (pen, c) => cat(pen, c, '#66636C'),
    podorozhnyk: (pen, c) => cat(pen, c, '#6F4526'),
};

// Емодзі замість тексту, від лівого краю рядка
const EMOJI = '#E0A92E', TINY = { color: COAL, width: 2.5, by: 0.5 };
function like(pen, c) {
    const thumb = [[9, 2], [16, -5], [18, -17], [25, -16], [25, -4], [38, -3], [36, 14], [14, 15], [9, 12]];
    c.fillStyle = EMOJI;
    c.beginPath();
    thumb.forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](x, y));
    c.fill();
    pen.lines([...thumb, thumb[0]], TINY);
    for (const y of [3, 9]) pen.curve([[27, y], [37, y]], { ...TINY, width: 2 });
    pen.box(1, 0, 7, 15, TINY);
}
function smiles(pen, c) {
    for (let i = 0; i < 5; i++) {
        const x = 14 + i * 34;
        c.fillStyle = EMOJI;
        c.beginPath();
        c.arc(x, 0, 14, 0, Math.PI * 2);
        c.fill();
        pen.oval(x, 0, 14, 14, TINY);
        for (const side of [-5, 5]) {
            if (i === 2 && side > 0) pen.curve([[x + 2, -4], [x + 8, -4]], TINY);        // підморгує
            else pen.oval(x + side, -4, 1, 1.5, TINY);
        }
        pen.curve([[x - 8, 3], [x, 11], [x + 8, 3]], TINY);
        if (i % 2) pen.lines([[x - 8, 3], [x + 8, 3]], TINY);       // сміється
    }
}

// Чати як у месенджері. Блокнеш людину, і замість аватарки лишається кружечок з буквою
const CHATS = [
    { number: 1, name: 'Anton barabass', face: 'anton', wrote: 'його нема лол', letter: 'e', times: 6 },
    { number: 2, name: 'Маман', face: 'maman', wrote: 'хвате кормить курву', letter: 'o', times: 4 },
    { number: 3, name: 'Батя', face: 'batya', wrote: like, letter: 'a', times: 1 },
    { number: 4, name: 'Лорд Веріті', face: 'lord', wrote: smiles, letter: 'n', times: 2 },
    { number: 5, name: 'Брат кукурузнік', face: 'corn', wrote: 'цукерки не я з\'їв', letter: 'y', times: 3 },
    { number: 6, name: 'Бабія', face: 'babia', wrote: 'батя буде пізно', letter: 'n', times: 5 },
    { number: 7, name: 'Курва', face: 'kurva', wrote: 'мяу', keep: 'киць не дам!!' },
    { number: 8, name: 'Подорожник', face: 'podorozhnyk', wrote: 'мяу мяу', keep: 'киць не дам!!' },
].map((chat, i) => ({ ...chat, x: 352, y: 200 + i * 82, high: 40 }));
const LIARS = CHATS.filter(chat => !chat.keep);
const BLOCKED = [RED, VIOLET, PEN, RED, VIOLET, PEN];      // колір кружечка

export const chatsPage = {
    evidence: CHATS,
    no: 'мимо',
    tell: ({ name, letter, times }) => `${name}: заблоковано. На аватарці буква ${letter}, повідомлень було ${times}`,
    paint(c, random, { found, miss }) {
        const pen = hand(c, random);
        pen.say('мої чати', 352, 132, 54, RED);
        for (const { number, name, face, wrote, letter, times, y } of CHATS) {
            const gone = found.has(number);
            pen.lines([[146, y + 41], [652, y + 40]], { color: GREY, width: 2, twice: false });
            c.save();
            c.translate(92, y);
            if (gone) {
                c.fillStyle = BLOCKED[number - 1];
                c.beginPath();
                c.arc(0, 0, 34, 0, Math.PI * 2);
                c.fill();
                pen.say(letter, 0, 15, 62, PAPER);
            } else {
                FACES[face](pen, c);
                pen.oval(0, 0, 34, 34, { color: GREY, width: 2.5, by: 1 });
            }
            c.restore();
            note(c, name, 146, y - 3, 44, gone ? GREY : PEN);
            if (gone) note(c, 'заблоковано', 146, y + 29, 34, RED);
            else if (typeof wrote === 'string') note(c, wrote, 146, y + 29, 34, GREY);
            else {
                c.save();
                c.translate(148, y + 21);
                wrote(pen, c);
                c.restore();
            }
            if (times) {
                pen.oval(610, y, 25, 25, { color: RED, width: 4 });
                pen.say(String(times), 610, y + 14, 42, RED);
            }
        }
        pen.say(found.size < LIARS.length ? 'блокую хто бреше' : 'лишились тільки він і киці', 352, 876, 44, RED);
        if (miss) {
            c.font = '600 48px "Caveat", cursive';
            const wide = c.measureText(miss.word).width / 2 + 14;
            c.fillStyle = PAPER;
            c.fillRect(530 - wide, miss.y - 42, wide * 2, 58);       // праворуч, щоб не закрити ім'я
            pen.say(miss.word, 530, miss.y, 48, RED, -0.04);
        }
    },
};

export const sendPage = {
    input: true,
    length: LIARS.length,
    paint(c, random, { found, typed, writing, miss, right }) {
        const pen = hand(c, random);
        const letters = lettersOf(typed, sendPage.length);
        chatTop(c, pen);
        chat(c, pen, 190, [
            [true, 'всьо, я всіх заблокувала'],
            [false, 'ВІД КОЖНОГО ЛИШИЛАСЬ БУКВА.', 'ХТО СКІЛЬКИ ПИСАВ,', 'ТАКА ВОНА Й ПО РАХУНКУ'],
            [false, 'СКЛАДИ І НАДІШЛИ МЕНІ'],
        ]);
        for (let i = 0; i < sendPage.length; i++) {
            const x = 104 + i * 99;
            const next = writing && i === letters.length;       // сюди ляже наступна буква
            pen.curve([[x - 34, 648], [x + 34, 646]], { color: next ? RED : PEN, width: next ? 9 : 4, by: 1.5 });
            if (letters[i]) pen.say(letters[i], x, 634, 92, RED);
            pen.oval(x, 690, 22, 22, { color: RED, width: 4 });
            pen.say(String(i + 1), x, 703, 38, RED);
        }
        if (right) {
            pen.say(`tsakh{${letters}}`, 352, 822, 66, RED);
            pen.oval(352, 802, 230, 48, { color: RED, width: 6, by: 5 }, 2.1);
        } else if (miss) pen.say(miss.word, 352, 822, 54, RED, -0.03);
        else if (found.size < LIARS.length) pen.say(`заблокувала ${found.size} з ${LIARS.length}`, 352, 822, 46);
    },
};

// Що було під пальцем: доказ або null. Рядок списку (high) ловить на всю ширину
export const evidenceAt = (page, x, y) => page.evidence.find(spot => spot.high ? Math.abs(y - spot.y) < spot.high : Math.hypot(x - spot.x, y - spot.y) < spot.r) ?? null;

const LOOKALIKE = { е: 'e', с: 'c', а: 'a', о: 'o', і: 'i', х: 'x', к: 'k', т: 't', м: 'm', ѕ: 's' };

// Самі букви: без обгортки tsakh{…}, пробілів і розділових знаків. Українські двійники стають латинськими
const lettersOf = (typed, length) => typed.toLowerCase().replace(/^\s*tsakh\{/, '').replace(/[а-яіѕ]/g, letter => LOOKALIKE[letter] ?? letter).replace(/[^\p{L}]/gu, '').slice(0, length);

export const isFull = (typed, length) => lettersOf(typed, length).length === length;

// Відповідь у коді лише хешем
export async function isAnswer(day, typed, answer, length) {
    if (!isFull(typed, length)) return false;
    const bytes = text => new TextEncoder().encode(text);
    const key = await crypto.subtle.importKey('raw', bytes(lettersOf(typed, length)), 'PBKDF2', false, ['deriveBits']);
    const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: bytes(`box-${day}`), iterations: 200000 }, key, 256);
    return Array.from(new Uint8Array(bits), byte => byte.toString(16).padStart(2, '0')).join('') === answer;
}
