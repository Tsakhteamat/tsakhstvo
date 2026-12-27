// Тихий фон сторінки, свій для кожного вигляду коробки: від затишного каміна до глибокого гулу.
// Рахується кодом, грає по колу без шва
import { RATE, TAU, reverb, seeded, strike, thump } from './box-music.js';

const LENGTH = 40, FADE = 5;        // секунди: коло і запас, яким кінець перетікає в початок
const COUNT = LENGTH * RATE;
const CEILING = 0.28;               // вище фон не стрибає

// loud — середня гучність у дБ. notes — далекі зубчики скриньки, у півтонах від до. beats — ударів серця за коло
const MOODS = [
    { loud: -31, fire: 1, wind: 0.3, drone: [[65.4, 0.4], [98, 0.35], [130.8, 0.25]], breath: 0, beats: 0, creaks: 0, notes: [] },
    { loud: -30, fire: 0.8, wind: 0.6, drone: [[65.4, 0.5], [98, 0.3], [116.5, 0.25]], breath: 0, beats: 0, creaks: 0, notes: [16] },
    { loud: -29, fire: 0.6, wind: 0.8, drone: [[55, 0.6], [58.3, 0.35], [82.4, 0.3], [116.5, 0.25]], breath: 0.1, beats: 0, creaks: 1, notes: [15] },
    { loud: -28, fire: 0.45, wind: 0.9, drone: [[46.2, 0.7], [49, 0.5], [69.3, 0.4], [98, 0.3], [138.6, 0.15]], breath: 0.25, beats: 8, creaks: 1, notes: [9] },
    { loud: -27, fire: 0.35, wind: 1, drone: [[41.2, 0.8], [43.6, 0.7], [58.3, 0.5], [87.3, 0.35], [92.5, 0.3], [138.6, 0.2]], breath: 0.4, beats: 10, creaks: 1, notes: [6, 1] },
];

// Шум у смузі, яка повільно пливе. Кінець змішано з початком, тому на колі не чути стику
function drift(random, low, high, narrow, swell) {
    const extra = FADE * RATE;
    const raw = new Float32Array(COUNT + extra);
    const phases = [random(), random(), random()];
    let soft = 0, band = 0;
    for (let i = 0; i < raw.length; i++) {
        const turn = TAU * i / COUNT;
        const wave = 0.5 + 0.25 * Math.sin(turn * 2 + phases[0] * TAU) + 0.25 * Math.sin(turn * 5 + phases[1] * TAU);
        const tune = 2 * Math.sin(Math.PI * (low + (high - low) * wave) / RATE);
        band += tune * (random() * 2 - 1 - soft - narrow * band);
        soft += tune * band;
        raw[i] = band * (1 - swell + swell * wave ** 2);
    }
    const out = raw.slice(0, COUNT);
    for (let i = 0; i < extra; i++) {
        const t = i / extra * Math.PI / 2;
        out[i] = raw[i] * Math.sin(t) + raw[COUNT + i] * Math.cos(t);
    }
    return out;
}

// Окремі звуки пишемо з хвостом за межу кола, а хвіст повертаємо на початок
const wrap = long => {
    const out = long.slice(0, COUNT);
    for (let i = COUNT; i < long.length; i++) out[i - COUNT] += long[i];
    return out;
};

export function renderAmbience(stage) {
    const mood = MOODS[stage];
    const random = seeded(4001 + stage);
    const tail = COUNT + 6 * RATE;
    const sides = [0, 1].map(() => new Float32Array(COUNT));

    // Далеко: зубчики, скрип заліза, серце
    const far = new Float32Array(tail);
    mood.notes.forEach((note, i) => {
        const hz = 261.6 * 2 ** (note / 12), at = 3 + i * (LENGTH - 5) / mood.notes.length + 2 * random();
        strike(far, at, [[hz, 1, 0.9], [hz * 1.006, 0.6, 0.8], [hz * 6.27, 0.12, 0.06]], 0.07, random);
    });
    for (let i = 0; i < mood.creaks; i++) {
        const start = 1 + (i + random() * 0.7) * LENGTH / mood.creaks * 0.9, hz = 210 + 160 * random();
        for (let at = 0; at < 0.9; at += (0.7 + 0.6 * random()) / (26 + 40 * at)) {
            strike(far, start + at, [[hz * (1 + 0.2 * at), 1, 0.012], [hz * 2.7, 0.5, 0.008], [hz * 5.1, 0.2, 0.004]], 0.03 * Math.sin(at / 0.9 * Math.PI), random);
        }
    }
    const echo = reverb(far, 0.9).map(wrap);

    const pulse = new Float32Array(tail);
    for (let i = 0; i < mood.beats; i++) {
        thump(pulse, 0.4 + i * LENGTH / mood.beats, 78, 44, 0.12, 0.05);
        thump(pulse, 0.65 + i * LENGTH / mood.beats, 68, 40, 0.1, 0.03);
    }
    const heart = wrap(pulse);

    sides.forEach((side, s) => {
        const flame = drift(random, 90, 190, 0.9, 0.4);
        const wind = drift(random, 240, 620, 0.3, 0.45);
        const breath = mood.breath ? drift(random, 900, 1700, 0.4, 0.7) : null;
        // Частоти гулу кратні колу, тому він теж без шва
        const drone = mood.drone.map(([hz, level], i) => ({ step: TAU * Math.round(hz * LENGTH) / COUNT, sway: TAU * (1 + i % 3) / COUNT, turn: random() * TAU, level }));
        for (let i = 0; i < COUNT; i++) {
            let hum = 0;
            for (const { step, sway, turn, level } of drone) hum += Math.sin(step * i) * level * (0.65 + 0.35 * Math.sin(sway * i + turn));
            side[i] = flame[i] * 0.09 * mood.fire + wind[i] * 0.05 * mood.wind + hum * 0.022
                + echo[s][i] * 0.1 + heart[i] + (breath ? breath[i] * 0.02 * mood.breath : 0);
        }
    });

    let power = 0;
    for (const side of sides) for (const value of side) power += value * value;
    const level = 10 ** (mood.loud / 20) / Math.sqrt(power / COUNT / 2);
    return sides.map(side => side.map(value => Math.tanh(value * level / CEILING) * CEILING));
}

// Один тріск поліна: сухий клац, глухий удар і дрібна луна топки
export function renderSnap(number) {
    const random = seeded(7001 + number);
    const dry = new Float32Array(Math.round(0.7 * RATE));
    const hz = 700 + 900 * random();
    strike(dry, 0.001, [[hz, 1, 0.0022], [hz * 1.9, 0.8, 0.0012], [hz * 3.7, 0.5, 0.0007], [hz * 0.22, 0.9, 0.012]], 1, random);
    for (let at = 0.012 + 0.02 * random(), loud = 0.35; loud > 0.06; at += 0.01 + 0.035 * random(), loud *= 0.6) {
        strike(dry, at, [[hz * (1.5 + random()), 1, 0.0009], [hz * 4, 0.5, 0.0005]], loud, random);
    }
    const sides = reverb(dry, 0.55).map(wet => wet.map((value, i) => dry[i] + value * 0.35));
    const peak = sides[0].reduce((most, value) => Math.max(most, Math.abs(value)), 0);
    return sides.map(side => side.map((value, i) => value / peak * 0.14 * Math.min((side.length - i) / 4000, 1)));
}
