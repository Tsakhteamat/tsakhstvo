// Каракулі четвертого квесту: фейковий, що ходить по листку, і кинджал у подарунку. Усе накалякано ручкою, і лінії весь час тремтять,
// бо кожен малюнок має кілька варіантів, що міняються
const COAL = '#120A18', RED = '#B80D2B', BLUE = '#2B2170', PAPER = '#F3EBDD';
export const VARIANTS = 3;
export const dice = seed => () => (seed = seed * 16807 % 2147483647) / 2147483647;

// Зафарбовано ручкою туди-сюди під кутом, з вильотами за край
function scrawl(pen, random, shape, { angle = 0.3, step = 11, over = 7, ...style }) {
    const cos = Math.cos(angle), sin = Math.sin(angle), turned = shape.map(([x, y]) => [x * cos + y * sin, y * cos - x * sin]);
    const rows = turned.map(([, y]) => y), points = [];
    for (let y = Math.min(...rows) + 2, i = 0; y < Math.max(...rows); y += step * (0.7 + random() * 0.6), i++) {
        const hits = [];
        turned.forEach(([x1, y1], k) => {
            const [x2, y2] = turned[(k + 1) % turned.length];
            if ((y1 <= y) !== (y2 <= y)) hits.push(x1 + (y - y1) / (y2 - y1) * (x2 - x1));
        });
        if (hits.length < 2) continue;
        const x = i % 2 ? Math.max(...hits) + (random() - 0.4) * over : Math.min(...hits) - (random() - 0.4) * over;
        points.push([x * cos - y * sin, x * sin + y * cos]);
    }
    if (points.length > 2) pen.lines(points, { twice: false, by: 1.5, width: 4, ...style });
}
const closed = shape => [...shape, shape[0]];
const fill = (c, shape, color) => {
    c.fillStyle = color;
    c.beginPath();
    shape.forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](x, y));
    c.fill();
};
// Кучері: петлі одна за одною
function curls(pen, random, from, to, size, style) {
    const count = Math.max(Math.round(Math.hypot(to[0] - from[0], to[1] - from[1]) / size * 9), 9), points = [];
    for (let i = 0; i <= count; i++) {
        const t = i / count, a = i * 0.9;
        points.push([from[0] + (to[0] - from[0]) * t + Math.cos(a) * size * 0.75, from[1] + (to[1] - from[1]) * t + Math.sin(a) * size * (0.7 + random() * 0.4)]);
    }
    pen.curve(points, { twice: false, by: 1.5, width: 3, ...style });
}

// ---------- Фейковий по шматках ----------
// cut — шматок вирізаний, тоді під лініями є папір. mood: mouth і eyes
export const COAT = {
    shape: [[-54, -98], [48, -106], [70, -20], [100, 88], [4, 98], [-106, 90], [-80, -14]],
    draw(pen, c, random) {
        scrawl(pen, random, this.shape, { color: RED, angle: 0.5, step: 12, width: 5 });
        scrawl(pen, random, this.shape, { color: RED, angle: -0.7, step: 21, width: 4 });
        pen.lines(closed(this.shape), { color: COAL, width: 5 });
        scrawl(pen, random, [[-88, 14], [82, 6], [90, 34], [-92, 42]], { color: COAL, angle: 1.4, step: 7, width: 5, over: 12 });
        for (const [x, y] of [[-4, -72], [2, -38], [-2, 62]]) for (const r of [8, 5]) pen.oval(x, y, r, r, { color: COAL, width: 5, by: 2 }, 1.6);
        curls(pen, random, [-104, 92], [100, 90], 11, { color: COAL });
    },
};
export const arm = (side, watch) => ({
    shape: [[-13, -92], [15, -92], [18, -30], [12, 44], [34, 100], [20, 112], [0, 108], [-22, 112], [-36, 92], [-14, 44], [-19, -26]],
    draw(pen, c, random) {
        const sleeve = [[-13, -90], [14, -92], [19, -28], [11, 40], [-14, 42], [-19, -26]];
        scrawl(pen, random, sleeve, { color: RED, angle: 0.5 * side, step: 9, width: 5 });
        pen.lines(closed(sleeve), { color: COAL, width: 5 });
        // Пальці задовгі, і їх забагато
        for (const [x, y, u, v] of [[-20, 72, -36, 94], [-10, 80, -23, 110], [-1, 82, -3, 116], [8, 80, 14, 112], [15, 74, 27, 104], [17, 62, 38, 84]]) {
            pen.lines([[x * 0.35, 46], [x, y], [u, v]], { color: COAL, width: 5, by: 2 });
        }
        curls(pen, random, [-18, 42], [18, 42], 8, { color: COAL });
        if (!watch) return;
        fill(c, Array.from({ length: 10 }, (_, i) => [Math.cos(i * 0.63) * 15, 12 + Math.sin(i * 0.63) * 15]), PAPER);
        pen.oval(0, 12, 16, 16, { color: COAL, width: 5, by: 2 }, 2.2);
        pen.lines([[8, 15], [0, 12], [-2, 1]], { color: COAL, width: 3.5 });
    },
});
export const leg = side => ({
    shape: [[-26, -88], [26, -86], [22, 22], [40 * side, 54], [84 * side, 64], [86 * side, 88], [-36 * side, 90], [-24 * side, 26]],
    draw(pen, c, random) {
        for (const x of [-22, -5, 14]) pen.lines([[x, -84], [x + 4, -30], [x + 1, 28]], { color: BLUE, width: 3 });
        for (const y of [-68, -44, -20, 6]) pen.lines([[-25, y], [24, y + 5]], { color: BLUE, width: 3 });
        pen.lines([[-26, -88], [-22, -20], [-24, 28]], { color: COAL, width: 5 });
        pen.lines([[25, -88], [27, -26], [22, 28]], { color: COAL, width: 5 });
        const boot = [[-28, 24], [27, 22], [36, 52], [78, 62], [84, 86], [-34, 88]].map(([x, y]) => [x * side, y]);
        scrawl(pen, random, boot, { color: COAL, angle: 0.4 * side, step: 6, width: 6 });
        scrawl(pen, random, boot, { color: COAL, angle: -0.8 * side, step: 9, width: 5 });
        pen.lines(closed(boot), { color: COAL, width: 6 });
    },
});

// Обличчя ціле, половинки вирізає face(side). Одне око більше за друге
const EYES = { '-1': [-36, 6, 21], 1: [35, 2, 16] };
export const face = side => ({
    shape: side < 0 ? [[-38, -52], [40, -58], [40, 60], [-20, 56], [-42, 22], [-58, 4], [-44, -14]] : [[-40, -58], [36, -54], [42, -12], [60, 2], [44, 24], [22, 56], [-40, 60]],
    draw(pen, c, random, { eyes }) {
        c.save();
        c.beginPath();
        c.rect(side < 0 ? -110 : -40, -130, 150, 260);
        c.clip();
        c.translate(-side * 40, 0);
        const whole = [[-76, -52], [-30, -60], [30, -57], [76, -54], [82, -12], [78, 26], [58, 58], [0, 66], [-56, 58], [-80, 26], [-83, -10]];
        pen.curve(closed(whole), { color: COAL, width: 5, by: 4 });
        for (const s of [-1, 1]) {
            pen.curve([[s * 80, -14], [s * 98, -20], [s * 100, 6], [s * 88, 24], [s * 79, 16]], { color: COAL, width: 5 });
            const [x, y, r] = EYES[s];
            // Обведено стільки разів, що папір майже протерся
            pen.oval(x, y, r, r * 1.05, { color: COAL, width: 4, by: 3 }, 4.2);
            pen.curve([[x - r - 4, y + r + 6], [x, y + r + 13], [x + r + 2, y + r + 5]], { color: COAL, width: 3 });
            pen.curve([[x - r - 2, y + r + 13], [x, y + r + 19], [x + r - 2, y + r + 11]], { color: COAL, width: 3 });
            pen.lines([[x - s * 16, y - r - 7], [x + s * 20, y - r - (eyes === 'alive' ? 19 : 11)]], { color: COAL, width: 7 });
            if (eyes === 'dead') for (const k of [-1, 1]) pen.lines([[x - 12, y - 12 * k], [x + 12, y + 12 * k]], { color: RED, width: 7 });
        }
        pen.lines([[0, -18], [-9, 30], [8, 34]], { color: COAL, width: 5 });
        c.restore();
    },
});
// Зіниця окремо, бо вона бігає
export function pupil(pen, side, { x = 0, y = 0, shut = false, red = false }) {
    const [ex, ey, r] = EYES[side], at = ex - side * 40;
    if (shut) return pen.lines([[at - r, ey - 2], [at, ey + 4], [at + r, ey - 1]], { color: COAL, width: 6 });
    pen.oval(at + x * r * 0.5, ey + y * r * 0.5, 3, 3, { color: red ? RED : COAL, width: red ? 9 : 7, by: 1 }, 1.3);
}

export const BEARD = {
    shape: [[-74, -48], [0, -40], [74, -48], [84, -8], [56, 34], [26, 48], [4, 74], [-22, 50], [-54, 38], [-84, -6]],
    draw(pen, c, random, { mouth, cut }) {
        if (!cut) fill(c, [[-60, -34], [0, -34], [60, -34], [66, -6], [44, 26], [2, 56], [-44, 28], [-66, -4]], 'rgba(243, 235, 221, .8)');
        pen.lines(closed(this.shape), { color: COAL, width: 4, by: 5 });
        for (const [y, w] of [[-34, 66], [22, 52], [38, 26]]) curls(pen, random, [-w, y], [w, y + 3], 12, { color: COAL });
        for (const s of [-1, 1]) curls(pen, random, [s * 68, -26], [s * 50, 14], 11, { color: COAL });
        if (mouth === 'scream') {
            const hole = [[-22, -20], [0, -27], [23, -19], [26, 4], [14, 22], [-8, 24], [-26, 6]];
            scrawl(pen, random, hole, { color: COAL, angle: 0.2, step: 5, width: 6 });
            scrawl(pen, random, hole, { color: COAL, angle: 1.3, step: 7, width: 5 });
            for (let x = -16; x < 18; x += 8) fill(c, [[x - 3.6, -21 + Math.abs(x) * 0.1], [x + 3.6, -21 + Math.abs(x) * 0.1], [x + random() * 2, -9]], PAPER);
        } else {
            pen.curve([[-40, -22], [-24, -4], [0, 4], [26, -5], [42, -24]], { color: RED, width: 6 });
            for (let x = -28; x <= 30; x += 9) pen.lines([[x, -14 + Math.abs(x) * -0.12], [x + 1, 6 - Math.abs(x) * 0.34]], { color: COAL, width: 2.5 });
        }
    },
};
export const HAT = {
    shape: [[-78, 56], [-52, 0], [-14, -52], [14, -76], [30, -50], [48, 2], [80, 54]],
    draw(pen, c, random) {
        scrawl(pen, random, [[-74, 42], [-48, 0], [-8, -52], [16, -52], [44, 2], [74, 42]], { color: RED, angle: 0.4, step: 10, width: 5 });
        scrawl(pen, random, [[-74, 42], [-48, 0], [-8, -52], [16, -52], [44, 2], [74, 42]], { color: RED, angle: -0.9, step: 19, width: 4 });
        pen.lines([[-78, 46], [-50, 0], [-8, -54], [18, -54], [46, 0], [78, 44]], { color: COAL, width: 5 });
        for (const r of [15, 10, 5]) pen.oval(8, -66, r, r, { color: COAL, width: 3, by: 3 }, 1.6);
        for (const y of [48, 58]) curls(pen, random, [-80, y], [80, y - 2], 11, { color: COAL });
    },
};

// Де різано, там червоним по краю, і воно стікає
export function rip(pen, random, [[x1, y1], [x2, y2]]) {
    const long = Math.hypot(x2 - x1, y2 - y1), u = (y2 - y1) / long, v = -(x2 - x1) / long, points = [];
    for (let d = 0, i = 0; d <= long; d += 7, i++) {
        const off = (i % 2 ? 1 : -1) * (4 + random() * 7);
        points.push([x1 + (x2 - x1) * d / long + u * off, y1 + (y2 - y1) * d / long + v * off]);
    }
    pen.lines(points, { color: RED, width: 4, twice: false, by: 1.5 });
    for (const t of [0.16, 0.5, 0.82]) {
        const x = x1 + (x2 - x1) * t, y = y1 + (y2 - y1) * t;
        pen.curve([[x, y], [x + 2, y + 10], [x, y + 16 + (t * 53 % 1) * 26]], { color: RED, width: 4 });
    }
}

// ---------- Кинджал у подарунку ----------
const gifts = [];

// Серце завширшки 32 і заввишки 29 одиниць, вістрям донизу. at — кут, 0 — западина вгорі, PI — вістря
const heartAt = (at, x, y, size) => [x + size * 16 * Math.sin(at) ** 3, y - size * (13 * Math.cos(at) - 5 * Math.cos(2 * at) - 2 * Math.cos(3 * at) - Math.cos(4 * at))];
const heart = (x, y, size) => Array.from({ length: 48 }, (_, i) => heartAt(i * TURN / 48, x, y, size));

function drawGift(pen, c, random) {
    // Темрява: калякано так довго, що ручка порвала папір
    const night = [[40, 48], [660, 40], [668, 880], [34, 886]];
    for (const [angle, step] of [[0.35, 11], [-0.5, 12], [1.2, 14], [0.05, 17]]) scrawl(pen, random, night, { color: COAL, angle, step, width: 8, over: 34 });

    // Коробка-серце, трохи згори: під краєм видно стінку
    const [x, y] = [350, 428], side = heart(x, y + 52, 16.6), rim = heart(x, y, 16.6), inside = heart(x, y + 6, 14.2);
    fill(c, side, PAPER);
    pen.curve(closed(side), { color: COAL, width: 8 });
    for (let i = 9; i <= 39; i++) pen.lines([rim[i], side[i]], { color: i % 3 ? COAL : RED, width: i % 3 ? 4 : 7 });
    fill(c, rim, PAPER);
    pen.curve(closed(rim), { color: COAL, width: 9 });
    fill(c, inside, '#3A0410');
    for (const [angle, step, color] of [[0.4, 9, RED], [-0.6, 10, RED], [1.3, 13, '#7C0A1E'], [0.1, 15, '#E2183A']]) scrawl(pen, random, inside, { color, angle, step, width: 7, over: 6 });
    pen.curve(closed(inside), { color: COAL, width: 8 });

    // Кинджал хвилястий, як справжній, вістрям до вістря серця
    c.save();
    c.translate(338, 420);
    c.rotate(0.12);
    c.scale(1.12, 1.12);
    const wave = (v, wide) => 9 * Math.sin((v + 30) / 26) * Math.min((v + 40) / 60, 1) + wide * (1 - Math.max(v - 90, 0) / 105);
    const down = [-34, -10, 14, 38, 62, 86, 110, 134, 158, 178];
    const blade = [...down.map(v => [wave(v, -23), v]), [0, 196], ...down.toReversed().map(v => [wave(v, 23), v])];
    fill(c, blade.map(([u, v]) => [u * 1.6, v * 1.05]), COAL);
    fill(c, blade, PAPER);
    pen.curve(closed(blade), { color: COAL, width: 6, by: 1.5 });
    pen.curve(down.map(v => [wave(v, 0), v]), { color: COAL, width: 4 });
    for (const v of down.slice(0, -2)) pen.lines([[wave(v, 5), v], [wave(v + 12, 17), v + 14]], { color: COAL, width: 3 });
    for (const [u, v, long] of [[-12, 70, 34], [1, 112, 30], [9, 84, 40]]) pen.curve([[u, v], [u + 2, v + long / 2], [u, v + long]], { color: RED, width: 5 });
    const guard = [[-92, -82], [-66, -50], [0, -36], [66, -52], [92, -86]];
    pen.curve(guard, { color: PAPER, width: 27, twice: false });
    pen.curve(guard, { color: COAL, width: 17 });
    const grip = [[-13, -50], [13, -50], [15, -142], [-14, -142]];
    fill(c, grip.map(([u, v]) => [u * 1.5, v]), PAPER);
    scrawl(pen, random, grip, { color: COAL, angle: 0.35, step: 7, width: 6 });
    pen.lines(closed(grip), { color: COAL, width: 5 });
    fill(c, Array.from({ length: 10 }, (_, i) => [Math.cos(i * TURN / 10) * 27, -160 + Math.sin(i * TURN / 10) * 27]), PAPER);
    for (const size of [21, 14, 7]) pen.oval(0, -160, size, size, { color: RED, width: 7, by: 3 }, 2);
    pen.oval(0, -160, 27, 27, { color: COAL, width: 5 }, 2.2);
    c.restore();

    // З темряви коробку тримають. Пальці задовгі
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) {
        const [u, v] = heartAt(1.18 + i * 0.27, 0, 0, 16.6), long = Math.hypot(u, v), nx = u / long * s, ny = v / long;
        const on = (far, off = 0) => [x + u * s + nx * far - ny * off, y + v + ny * far + nx * off];
        const finger = [on(84 - i * 3, -20 * s), on(38, -10 * s), on(-14, 2), on(-50 - i % 2 * 8, 14 * s)];
        pen.curve(finger, { color: PAPER, width: 23, twice: false });
        pen.curve(finger, { color: COAL, width: 15 });
    }
    // Бірка
    c.save();
    c.translate(560, 836);
    c.rotate(-0.08);
    fill(c, [[-96, -40], [84, -44], [88, 22], [-92, 26]], PAPER);
    pen.lines([[-96, -40], [84, -44], [88, 22], [-92, 26], [-96, -40]], { color: COAL, width: 5 });
    pen.say('від санти', -4, 6, 46, RED);
    c.restore();
}
const TURN = Math.PI * 2;

// variant міняється, тож усе тремтить
export function paintGift(c, makePen, variant) {
    if (!gifts[variant]) {
        const canvas = document.createElement('canvas');
        canvas.width = 768;
        canvas.height = 1024;
        const ink = canvas.getContext('2d'), random = dice(900 + variant);
        drawGift(makePen(ink, random), ink, random);
        gifts[variant] = canvas;
    }
    c.drawImage(gifts[variant], 0, 0);
}

// Відео на полотні: на самому <video> браузер показує поверх кадру свою кнопку «картинка в картинці»
export function filmCanvas(video, name) {
    const canvas = document.createElement('canvas'), c = canvas.getContext('2d');
    canvas.className = name;
    let running = false;
    const draw = () => {
        if (video.readyState < 2) return;
        if (canvas.width !== video.videoWidth) [canvas.width, canvas.height] = [video.videoWidth, video.videoHeight];
        c.drawImage(video, 0, 0);
    };
    let last = 0;
    const loop = (now = 0) => {
        // На екрані 120 Гц досить кожного другого разу: у відео 60 кадрів.
        if (now - last > 10 || !now) {
            draw();
            last = now;
        }
        running = !video.paused && !video.ended;
        if (running) requestAnimationFrame(loop);
    };
    video.addEventListener('playing', () => running || loop());
    video.addEventListener('seeked', draw);
    video.addEventListener('ended', draw);
    return canvas;
}
