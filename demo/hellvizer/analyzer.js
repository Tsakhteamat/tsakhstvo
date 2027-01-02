// Звук для демо. Програма слухає весь комп'ютер (src-tauri/src/audio.rs), а тут той самий розбір
// рахується з файла треку: 96 смуг, хвиля, баси й гучність. Удари в програмі ловить нейромережа,
// у демо — проста перевірка стрибків гучності.
function createAnalyzer(rate) {
    const FFT = 4096, BANDS = 96, WAVE = 512, RMS = 2048, SMOOTHING = 0.55;
    const re = new Float32Array(FFT), im = new Float32Array(FFT);
    const smoothed = new Float32Array(FFT / 2), magnitude = new Float32Array(FFT / 2);
    const windowed = Float32Array.from({ length: FFT }, (_, i) => 0.5 - 0.5 * Math.cos(2 * Math.PI * i / FFT));
    const cos = Float32Array.from({ length: FFT / 2 }, (_, i) => Math.cos(2 * Math.PI * i / FFT));
    const sin = Float32Array.from({ length: FFT / 2 }, (_, i) => Math.sin(2 * Math.PI * i / FFT));
    const hz = rate / FFT;
    const edge = (b) => 30 * (16000 / 30) ** (b / BANDS);
    const ranges = Array.from({ length: BANDS }, (_, b) => {
        const from = Math.floor(edge(b) / hz);
        return [from, Math.min(Math.max(Math.ceil(edge(b + 1) / hz), from + 1), FFT / 2)];
    });
    const unit = (m) => Math.max(0, Math.min(1, (20 * Math.log10(Math.max(m / FFT, 1e-12)) + 90) / 70));

    function transform() {
        for (let i = 1, j = 0; i < FFT; i++) {
            let bit = FFT >> 1;
            for (; j & bit; bit >>= 1) j ^= bit;
            j ^= bit;
            if (i < j) [re[i], re[j]] = [re[j], re[i]];
        }
        for (let size = 2; size <= FFT; size <<= 1) {
            const half = size >> 1, step = FFT / size;
            for (let i = 0; i < FFT; i += size) {
                for (let k = 0; k < half; k++) {
                    const c = cos[k * step], s = sin[k * step], a = i + k, b = a + half;
                    const x = re[b] * c + im[b] * s, y = im[b] * c - re[b] * s;
                    re[b] = re[a] - x; im[b] = im[a] - y;
                    re[a] += x; im[a] += y;
                }
            }
        }
    }

    const level = (from, to) => {
        const a = Math.max(1, Math.floor(from / hz)), b = Math.ceil(to / hz);
        let sum = 0;
        for (let i = a; i < b; i++) sum += unit(magnitude[i]);
        return sum / (b - a);
    };
    // удар — коли гучність смуги стрибає вище за своє недавнє середнє
    function hits(from, to, jump, pause) {
        let average = 0, last = -Infinity;
        return (now) => {
            const v = level(from, to), rise = v - average;
            average += rise * 0.18;
            if (rise < jump || now - last < pause) return 0;
            last = now;
            return Math.min(1, 0.6 + rise);
        };
    }
    const kick = hits(40, 110, 0.1, 110), snare = hits(1500, 5000, 0.12, 120), hat = hits(8000, 14000, 0.1, 70);

    // pcm — увесь трек одним каналом, end — який відлік звучить зараз; без pcm — тиша
    return function step(pcm, end, now) {
        const at = (i) => (pcm && i >= 0 && i < pcm.length ? pcm[i] : 0);
        const start = end - FFT;
        let square = 0;
        for (let i = 0; i < FFT; i++) {
            const v = at(start + i);
            re[i] = v * windowed[i];
            im[i] = 0;
            if (i >= FFT - RMS) square += v * v;
        }
        const wave = Array.from({ length: WAVE }, (_, i) => at(start + i * (FFT / WAVE)));
        transform();
        for (let i = 0; i < FFT / 2; i++) {
            const m = magnitude[i] = Math.hypot(re[i], im[i]);
            smoothed[i] = m > smoothed[i] ? m : SMOOTHING * smoothed[i] + (1 - SMOOTHING) * m;
        }
        const bands = ranges.map(([a, b]) => {
            let sum = 0;
            for (let i = a; i < b; i++) sum += unit(smoothed[i]);
            return sum / (b - a);
        });
        return {
            bands, wave, bass: level(40, 150), rms: Math.sqrt(square / RMS),
            beat: {
                kick: kick(now), snare: snare(now), hat: hat(now),
                melody: level(300, 3000), tone: Math.min(1, level(2000, 6000) * 1.2), bpm: 0, confidence: 0,
            },
        };
    };
}
