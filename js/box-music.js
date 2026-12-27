// Звук сцени, де коробка міняє вигляд: «Jingle Bells» музичної скриньки, глюк і темрява.
// Усе рахується тут, без аудіофайлів. Мелодія 1857 року, суспільне надбання.
// Рахує окремий потік, box-worker.js
export const TIMES = {              // секунди від початку сцени
    wind: 1.7,                      // починають крутити ключ, звук окремий: sounds/box-winding.flac
    away: 5.6,                      // коробка відлітає до вівтаря
    music: 6.3,
    grow: 7.9,                      // старий вигляд починає змінюватись новим
    grown: 15.6,
    glitch: 15.9,
    dark: 17.5,
    think: 18.0,                    // у темряві проступає думка дівчинки
    forget: 22.0,
    reveal: 22.7,
    end: 24.9,
};

export const RATE = 44100;
export const TAU = Math.PI * 2;
// Чим далі фаза, тим повільніше, нижче, брудніше. wow — плавання висоти в центах
const PHASES = [
    { beat: 0.31, slow: 0.05, shift: 0, wow: 7, minor: false, tone: 15000, drive: 1, crush: 0, room: 0.7, wet: 0.2, drone: 0.05, whisper: 0, strings: 0, heart: 0, shadow: 0 },
    { beat: 0.35, slow: 0.15, shift: -2, wow: 32, minor: false, tone: 5600, drive: 1.4, crush: 0, room: 0.78, wet: 0.24, drone: 0.12, whisper: 0.03, strings: 0, heart: 0, shadow: 0.12 },
    { beat: 0.42, slow: 0.3, shift: -5, wow: 48, minor: true, tone: 4200, drive: 1.9, crush: 0.15, room: 0.84, wet: 0.3, drone: 0.22, whisper: 0.08, strings: 0.05, heart: 0.4, shadow: 0.25 },
    { beat: 0.5, slow: 0.55, shift: -12, wow: 75, minor: true, tone: 3600, drive: 2.6, crush: 0.35, room: 0.87, wet: 0.36, drone: 0.3, whisper: 0.12, strings: 0.08, heart: 0.6, shadow: 0.4 },
];

// Приспів: [півтони від до, скільки чвертей]
const E = 4, F = 5, G = 7, D = 2, C = 0;
const TUNE = [
    [E, 1], [E, 1], [E, 2], [E, 1], [E, 1], [E, 2], [E, 1], [G, 1], [C, 1.5], [D, 0.5], [E, 4],
    [F, 1], [F, 1], [F, 1.5], [F, 0.5], [F, 1], [E, 1], [E, 1], [E, 0.5], [E, 0.5], [E, 1], [D, 1], [D, 1], [E, 1], [D, 2], [G, 2],
];
const CHORDS = [[0, 4, 7], [0, 4, 7], [0, 4, 7], [0, 4, 7], [5, 9, 12], [0, 4, 7], [2, 7, 11], [7, 11, 14]];

export function seeded(seed) {
    return () => {
        seed = (seed + 0x6D2B79F5) | 0;
        let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

const clamp = value => Math.min(Math.max(value, 0), 1);

// Шматки, на які розсипаються звук і картинка. Один розклад на обох, тому глючать разом
export function glitchSlices(phase) {
    const random = seeded(phase * 7919);
    const slices = [];
    for (let at = TIMES.glitch; at < TIMES.dark;) {
        const progress = (at - TIMES.glitch) / (TIMES.dark - TIMES.glitch);
        const length = Math.min((0.05 + random() * 0.17) * (1.15 - progress * 0.6), TIMES.dark - at);
        slices.push({ at, length, seed: random(), quiet: random() < 0.22, power: 0.35 + 0.65 * progress * (0.6 + 0.4 * random()) });
        at += length;
    }
    return slices;
}

// Кімната: шість гребінок і два всепропускні фільтри на канал
export function reverb(input, room) {
    return [0, 23].map(spread => {
        const out = new Float32Array(input.length);
        for (const size of [1116, 1188, 1277, 1356, 1422, 1557]) {
            const line = new Float32Array(size + spread);
            let at = 0, soft = 0;
            for (let i = 0; i < input.length; i++) {
                const echo = line[at];
                soft = echo * 0.72 + soft * 0.28;
                line[at] = input[i] + soft * room;
                out[i] += echo * 0.16;
                if (++at === line.length) at = 0;
            }
        }
        for (const size of [556, 225]) {
            const line = new Float32Array(size + spread);
            let at = 0;
            for (let i = 0; i < out.length; i++) {
                const echo = line[at];
                line[at] = out[i] + echo * 0.5;
                out[i] = echo - out[i];
                if (++at === line.length) at = 0;
            }
        }
        return out;
    });
}

// Удар по металу: набір власних частот деталі, кожна гасне зі своєю швидкістю
export function strike(out, at, modes, loud, random) {
    const start = Math.round(at * RATE);
    for (const [hz, level, fade] of modes) {
        const step = TAU * hz * (0.985 + 0.03 * random()) / RATE;
        const decay = Math.exp(-1 / (fade * RATE));
        const length = Math.min(Math.round(fade * 6 * RATE), out.length - start);
        let strength = loud * level * (0.75 + 0.5 * random());
        for (let i = 0; i < length; i++) {
            out[start + i] += Math.sin(step * i) * strength;
            strength *= decay;
        }
    }
}

// Тертя металу об метал: шум у смузі довкола hz. shape — гучність від початку (0) до кінця (1)
function scrape(out, at, seconds, hz, loud, shape, random) {
    const start = Math.round(at * RATE), length = Math.round(seconds * RATE);
    const tune = 2 * Math.sin(Math.PI * hz / RATE);
    let low = 0, band = 0;
    for (let i = 0; i < length; i++) {
        const high = random() * 2 - 1 - low - 0.5 * band;
        band += tune * high;
        low += tune * band;
        out[start + i] += band * loud * shape(i / length);
    }
}

// Сталевий зубчик, затиснутий з одного кінця: його другий обертон у 6.27 раза вищий, третій у 17.5.
// Від цих високих призвуків і йде «бляшаний» тембр, а не дзвіночок
const TINE = [[1, 1, 0.5], [1.004, 0.3, 0.42], [2.01, 0.09, 0.18], [6.27, 0.42, 0.055], [11.6, 0.14, 0.022], [17.55, 0.12, 0.012]];
const COMB = [[1730, 0.5, 0.012], [2910, 0.8, 0.009], [4480, 1, 0.006], [7150, 0.8, 0.004]];       // основа гребінця

// Штифт на валику чіпляє зубчик, шкребе й зривається. until — коли той самий зубчик зачеплять знову
function pluck(tone, metal, { at, note, loud, until = Infinity }, wow, random) {
    const base = 440 * 2 ** ((note - 69) / 12);
    const start = Math.round(at * RATE);
    const choke = Math.round((until - 0.026 - at) * RATE);          // новий штифт глушить зубчик, що ще дзвенить
    const drift = random() * TAU;
    const short = Math.min((1200 / base) ** 0.5, 1.5);              // високі зубчики коротші й гаснуть швидше
    for (const [ratio, level, fade] of TINE) {
        const hz = base * ratio;
        if (hz > 17000) continue;
        const length = Math.min(Math.round(fade * short * 5 * RATE), tone.length - start, choke + 260);
        const decay = Math.exp(-1 / (fade * short * RATE));
        let turn = 0, strength = loud * level;
        for (let i = 0; i < length; i++) {
            const cents = wow * Math.sin(TAU * 0.62 * (at + i / RATE) + drift * 0.3);
            turn += TAU * hz * (1 + cents * 0.000578) / RATE;
            tone[start + i] += Math.sin(turn) * strength * Math.min(i / 12, 1) * (i > choke ? 1 - (i - choke) / 260 : 1);
            strength *= decay;
        }
    }
    scrape(metal, at - 0.022, 0.022, 3400 + 1500 * random(), loud * 0.3, t => t * t, random);
    strike(metal, at, COMB, loud * 0.42, random);
    // Приглушений зубчик коротко деренчить об штифт
    if (until - at < 1.2) {
        for (let i = 0; i < 6; i++) strike(metal, until - 0.026 + i / Math.min(base, 1400) * 3, [[base * 2, 0.5, 0.002], [5200, 0.6, 0.0015]], loud * 0.2 * (1 - i / 7), random);
    }
}

// ---------- Заведення ----------
// У записах справжніх храповиків майже вся сила клацання вище 3 кГц, тому й дзенькає металом
const PAWL = [[1650, 0.1, 0.01], [3350, 0.6, 0.011], [4180, 0.9, 0.01], [5270, 1, 0.008], [6640, 0.9, 0.0065], [8350, 0.8, 0.005], [10900, 0.6, 0.0035]];

// Поки грає, під мелодією працює механізм: шестерні цокають, вітрячок регулятора шурхоче
function clockwork(metal, set, phase, random) {
    const from = TIMES.music - 0.3;
    strike(metal, from, PAWL, 0.3, random);                         // відпустили стопор
    let turn = 0, low = 0, band = 0, gear = 0;
    for (let i = Math.round(from * RATE); i < TIMES.dark * RATE; i++) {
        const seconds = i / RATE - from;
        const tired = clamp(seconds / (TIMES.dark - from));
        // Розганяється за третину секунди, далі слабне разом із пружиною
        const speed = clamp(seconds / 0.35) * (1 - set.slow * 0.6 * tired) * (0.31 / set.beat) * (1 + 0.02 * phase * Math.sin(seconds * 3.7));
        turn += 34 * speed / RATE;
        const high = random() * 2 - 1 - low - 0.7 * band;
        band += 0.33 * high;
        low += 0.33 * band;
        const wing = (0.5 + 0.5 * Math.cos(TAU * turn)) ** 6;
        metal[i] += band * (0.006 + 0.022 * wing) * speed * (1 + 0.35 * (phase - 1));
        if (Math.floor(turn / 3) > gear) {
            gear = Math.floor(turn / 3);
            const loud = (gear % 4 ? 0.022 : 0.045) * (0.6 + 0.8 * random()) * (1 + 0.4 * (phase - 1));
            strike(metal, i / RATE, [[2240, 0.7, 0.006], [3710, 1, 0.005], [6050, 0.7, 0.003], [610, 0.5, 0.01]], loud, random);
        }
    }
}

// Бляшанка довкола механізму: порожня жерсть підхоплює свої частоти й глушить низ
function tin(input) {
    const out = new Float32Array(input.length);
    for (const [hz, q, level] of [[395, 7, 0.55], [690, 9, 0.6], [1120, 10, 0.5], [1780, 11, 0.5], [2650, 12, 0.45], [3950, 12, 0.35], [5900, 10, 0.25]]) {
        const w = TAU * hz / RATE, alpha = Math.sin(w) / (2 * q), a0 = 1 + alpha;
        const b0 = alpha / a0, a1 = -2 * Math.cos(w) / a0, a2 = (1 - alpha) / a0;
        let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
        for (let i = 0; i < input.length; i++) {
            const y = b0 * (input[i] - x2) - a1 * y1 - a2 * y2;
            x2 = x1; x1 = input[i]; y2 = y1; y1 = y;
            out[i] += y * level;
        }
    }
    return out;
}

export function thump(out, at, from, to, fade, loud) {
    const start = Math.round(at * RATE);
    let turn = 0;
    const length = Math.min(Math.round(fade * 5 * RATE), out.length - start);
    for (let i = 0; i < length; i++) {
        const seconds = i / RATE;
        turn += TAU * (to + (from - to) * Math.exp(-seconds / 0.05)) / RATE;
        out[start + i] += Math.sin(turn) * loud * Math.exp(-seconds / fade) * Math.min(i / 60, 1);
    }
}

// phase — від 1 до 4. Повертає два канали
export function renderTrack(phase) {
    const set = PHASES[phase - 1];
    const random = seeded(phase * 1009);
    const size = Math.round((TIMES.end + 1.5) * RATE);
    const cut = Math.round(TIMES.dark * RATE);

    // Механізм
    const metal = new Float32Array(size);
    clockwork(metal, set, phase, random);

    // Мелодія
    const music = new Float32Array(size);
    const minor = note => set.minor && [4, 9, 11].includes(((note % 12) + 12) % 12) ? note - 1 : note;
    const total = (TIMES.glitch - TIMES.music) / set.beat;
    const when = beats => TIMES.music + beats * set.beat * (1 + set.slow * (beats / total) ** 2);
    const pins = [];                // штифти на валику: які зубчики й коли вони зачеплять
    const play = (beats, note, loud) => {
        const at = when(beats) + (random() - 0.5) * 0.012 + random() * 0.006 * phase;
        if (at > TIMES.dark - 0.05) return;
        const flat = phase > 1 && random() < 0.12 * phase ? -0.45 * random() * phase / 2 : 0;       // зубчик, що сів
        pins.push({ at, tooth: note, note: 84 + set.shift + minor(note) + flat, loud: loud * (0.85 + 0.3 * random()) });
        if (set.shadow) pins.push({ at: at + 0.012, tooth: note + 100, note: 78 + set.shift + minor(note), loud: loud * set.shadow });
    };
    let beats = 0;
    for (const [note, length] of TUNE) {
        play(beats, note, 0.26);
        beats += length;
    }
    CHORDS.forEach((chord, bar) => [[0, 0], [1, 1], [2, 2], [3, 1]].forEach(([beat, i]) => play(bar * 4 + beat, chord[i] - 12, 0.09)));
    pins.sort((a, b) => a.at - b.at);
    pins.forEach((pin, i) => {
        pin.until = pins.slice(i + 1).find(other => other.tooth === pin.tooth)?.at;
        pluck(music, metal, pin, set.wow * (pin.tooth > 90 ? 1.5 : 1), random);
    });

    // Під мелодією: гул, шепіт, струни, серце
    const under = new Float32Array(size);
    let low = 0, band = 0, breath = 0;
    for (let i = Math.round(TIMES.away * RATE); i < cut; i++) {
        const seconds = i / RATE;
        const swell = clamp((seconds - TIMES.away) / (TIMES.glitch - TIMES.away)) ** 1.5;
        let value = 0;
        for (const [hz, level] of [[43.6, 1], [46.2, 0.8], [65.4, 0.5], [92.5, 0.35], [130.8 * (1 - 0.02 * swell), 0.16]]) {
            value += Math.sin(TAU * hz * seconds + Math.sin(seconds * 0.7 * hz / 50)) * level;
        }
        value *= set.drone * 0.4 * swell;
        if (set.whisper) {
            if (i % 2600 === 0) breath = random() ** 2;
            low += 0.24 * (random() * 2 - 1 - band - 0.35 * low);
            band += 0.24 * low;
            value += low * breath * set.whisper * 2 * swell;
        }
        if (set.strings) {
            for (let voice = 0; voice < 5; voice++) {
                const hz = 415 * 1.058 ** voice * (1 + 0.16 * swell * swell);
                const turn = (seconds * hz + voice * 0.37) % 1;
                value += (turn * 2 - 1) * set.strings * 0.4 * swell * swell * (0.8 + 0.2 * Math.sin(TAU * 6.1 * seconds + voice));
            }
        }
        under[i] = value;
    }
    if (set.heart) {
        for (let at = TIMES.music + 1; at < TIMES.glitch;) {
            const rush = (at - TIMES.music) / (TIMES.glitch - TIMES.music);
            thump(under, at, 95, 46, 0.11, set.heart * (0.35 + 0.65 * rush));
            thump(under, at + 0.2, 80, 42, 0.09, set.heart * 0.6 * (0.35 + 0.65 * rush));
            at += 1.15 - 0.5 * rush;
        }
    }

    // Стара дека: зрізаний верх, перевантаження, грубі сходинки
    const smooth = 1 - Math.exp(-TAU * set.tone / RATE);
    let warm = 0, stuck = 0;
    for (let i = 0; i < size; i++) {
        warm += smooth * (music[i] - warm);
        const pushed = Math.tanh(warm * set.drive) / Math.tanh(set.drive) * 0.9;
        if (i % 7 === 0) stuck = Math.round(pushed * 14) / 14;
        music[i] = pushed * (1 - set.crush) + stuck * set.crush;
    }
    const works = music.map((value, i) => value * 0.8 + metal[i]);
    const shell = tin(works);
    for (let i = 0; i < size; i++) works[i] = works[i] * 0.72 + shell[i] * 0.95;
    const send = works.map((value, i) => value * 0.6 + under[i] * 0.15);
    const channels = reverb(send, set.room).map(wet => wet.map((value, i) => value * set.wet + works[i] + under[i]));

    // Глюк: заїдає на щойно зіграному, дрібнішає й грубшає
    for (const channel of channels) {
        const source = channel.slice();
        for (const { at, length, seed, quiet, power } of glitchSlices(phase)) {
            const from = Math.round(at * RATE), count = Math.round(length * RATE);
            const grain = Math.round((0.012 + 0.07 * seed) * RATE);
            const back = Math.round((0.25 + seed * 1.8) * RATE);
            const hold = 1 + Math.floor(power * power * 14);
            for (let i = 0; i < count && from + i < cut; i++) {
                const step = Math.floor((i % grain) / hold) * hold;
                const place = from - back + (seed > 0.6 ? grain - step : step);
                channel[from + i] = quiet ? 0 : Math.tanh(source[place] * (1.3 + power * 2)) * 0.8;
            }
        }
        channel.fill(0, cut);
    }

    // Темрява: глухий удар. Далі одна нота, і коробка вже інша
    const after = new Float32Array(size);
    thump(after, TIMES.dark, 110, 31, 0.42, 0.75);
    const last = [[0, 4, 7], [0, 4, 6], [0, 3, 6], [0, 1, 6]][phase - 1];
    last.forEach((note, i) => pluck(after, after, { at: TIMES.reveal + 0.25 + i * 0.16 * phase ** 0.5, note: 72 + set.shift + note, loud: 0.2 }, set.wow, random));
    reverb(after, 0.88).forEach((wet, side) => {
        for (let i = cut; i < size; i++) channels[side][i] += after[i] + wet[i] * 0.45;
    });

    let peak = 0;
    for (const channel of channels) for (const value of channel) peak = Math.max(peak, Math.abs(value));
    const fade = Math.round(RATE * 0.8);
    for (const channel of channels) {
        for (let i = 0; i < size; i++) channel[i] *= 0.82 / peak * Math.min((size - i) / fade, 1);
    }
    return channels;
}
