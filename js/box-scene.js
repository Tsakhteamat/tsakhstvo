// Сцена, де коробка міняє вигляд: розклад рухів, розчинення однієї моделі в іншу, глюк на екрані й програвання звуку
import * as THREE from 'three';
import { TIMES, RATE, glitchSlices } from './box-music.js';
import { renderSnap } from './box-ambience.js';

// Коли клацає ключ у записі, секунди від TIMES.wind. Друкує tools/make_winding.py
const CLICKS = [
    [0, 0.081, 0.146, 0.197, 0.252, 0.301, 0.351, 0.402, 0.451, 0.499, 0.534, 0.713],
    [0.95, 1.021, 1.073, 1.13, 1.18, 1.231, 1.282, 1.342, 1.388, 1.431, 1.477, 1.67],
    [1.9, 1.98, 2.064, 2.116, 2.169, 2.23, 2.289, 2.361, 2.423, 2.469, 2.594, 2.67],
    [2.85, 2.92, 2.993, 3.07, 3.122, 3.18, 3.235, 3.292, 3.349, 3.419, 3.479, 3.559, 3.632],
];
const WINDING_LEAD = 0.05;          // тиша в записі перед першим клацанням

const clamp = value => Math.min(Math.max(value, 0), 1);
const smooth = t => t * t * (3 - 2 * t);
const part = (t, from, to) => smooth(clamp((t - from) / (to - from)));

// Що відбувається в мить t. Числа від 0 до 1, крім кутів key, jerk і spin
export function cue(t, slices) {
    let key = 0, jerk = 0;
    for (const clicks of CLICKS) {
        const since = t - TIMES.wind - clicks[0];
        // Ключ зривається на зуб рівно в мить клацання, а перед ним ледь піддається
        clicks.forEach((at, i) => {
            const before = i ? at - clicks[i - 1] : 0.12;
            key += clamp((t - TIMES.wind - at) / before + 1) ** 5 * Math.PI / clicks.length;
        });
        jerk += Math.sin(clamp(since / (clicks.at(-1) - clicks[0])) * Math.PI) * 0.09;
    }
    const slice = slices.find(({ at, length }) => t >= at && t < at + length);
    return {
        rise: part(t, 0, TIMES.wind),
        bottom: part(t, 0.7, TIMES.wind) * (1 - part(t, TIMES.away - 0.1, TIMES.away + 1.3)),    // дном із ключем до глядача
        away: part(t, TIMES.away, TIMES.away + 1.9),
        key,
        jerk,
        spin: Math.max(t - TIMES.away, 0) * 0.85,
        // Довгий рівний хід із м'яким початком і кінцем
        grow: clamp((t - TIMES.grow) / (TIMES.grown - TIMES.grow)),
        slice,
        dark: t < TIMES.glitch ? 0
            : t < TIMES.dark ? (slice?.quiet ? 0.85 : 0.45 * clamp((t - TIMES.glitch) / (TIMES.dark - TIMES.glitch)))
                : 1 - part(t, TIMES.reveal, TIMES.end),
        switched: t >= TIMES.dark,
        thinking: t >= TIMES.think && t < TIMES.forget,
        over: t >= TIMES.end,
    };
}

// ---------- Розчинення ----------
// Обидві моделі стоять в одному місці, і кожна точка належить лише одній з них:
// межа повзе знизу вгору рваним краєм, який тліє червоним
export const grown = { value: 0 };
export const tall = { value: 1.7 };  // висота, яку має пройти межа: з рогами більша
export const boxInverse = { value: new THREE.Matrix4() };

export function dissolve(shader, side) {
    shader.uniforms.grown = grown;
    shader.uniforms.tall = tall;
    shader.uniforms.boxInverse = boxInverse;
    shader.uniforms.side = side;    // 0 — теперішня модель, 1 — та, що проростає
    shader.vertexShader = 'uniform mat4 boxInverse;\nvarying vec3 vGrow;\n' + shader.vertexShader.replace(
        '#include <project_vertex>',
        '#include <project_vertex>\nvGrow = (boxInverse * modelMatrix * vec4(transformed, 1.0)).xyz;',
    );
    shader.fragmentShader = /* glsl */`
        uniform float grown;
        uniform float tall;
        uniform float side;
        varying vec3 vGrow;
        float growHash(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
        float growNoise(vec3 p) {
            vec3 i = floor(p), f = fract(p);
            f = f * f * (3.0 - 2.0 * f);
            return mix(mix(mix(growHash(i), growHash(i + vec3(1, 0, 0)), f.x), mix(growHash(i + vec3(0, 1, 0)), growHash(i + vec3(1, 1, 0)), f.x), f.y),
                       mix(mix(growHash(i + vec3(0, 0, 1)), growHash(i + vec3(1, 0, 1)), f.x), mix(growHash(i + vec3(0, 1, 1)), growHash(i + vec3(1, 1, 1)), f.x), f.y), f.z);
        }
    ` + shader.fragmentShader.replace('#include <clipping_planes_fragment>', /* glsl */`
        #include <clipping_planes_fragment>
        float ember = 0.0;
        if (grown > 0.0 || side > 0.5) {
            float order = clamp((vGrow.y + 0.82) / tall, 0.0, 1.0) * 0.66
                + (growNoise(vGrow * 3.1) * 0.62 + growNoise(vGrow * 9.0) * 0.26 + growNoise(vGrow * 26.0) * 0.12) * 0.34;
            float edge = order - grown * 1.04;
            if (side > 0.5 ? edge > 0.0 : edge < 0.0) discard;
            ember = 1.0 - smoothstep(0.0, 0.035, abs(edge));
        }
    `).replace('#include <emissivemap_fragment>', /* glsl */`
        #include <emissivemap_fragment>
        totalEmissiveRadiance += vec3(3.2, 0.12, 0.3) * ember * ember;
    `);
}

// ---------- Екран ----------
// Беремо готовий кадр із полотна й псуємо його. Матеріали сцени при цьому ті самі, тож нічого не перезбирається
export function createScreen(renderer) {
    const size = new THREE.Vector2();
    let frame = null;
    const material = new THREE.ShaderMaterial({
        depthTest: false,
        depthWrite: false,
        uniforms: { frame: { value: null }, power: { value: 0 }, seed: { value: 0 }, dark: { value: 0 } },
        vertexShader: 'varying vec2 vUv;\nvoid main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
        fragmentShader: /* glsl */`
            uniform sampler2D frame;
            uniform float power, seed, dark;
            varying vec2 vUv;
            float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7)) + seed * 91.7) * 43758.5453); }
            void main() {
                vec2 at = vUv;
                if (power > 0.0) {
                    // Смуги різної висоти з'їжджають убік
                    float row = floor(at.y * (5.0 + 22.0 * hash(vec2(1.0, 2.0))));
                    float fine = floor(at.y * 90.0);
                    at.x += (hash(vec2(row, 3.0)) - 0.5) * 0.34 * power * step(0.5, hash(vec2(row, 7.0)));
                    at.x += (hash(vec2(fine, 5.0)) - 0.5) * 0.03 * power;
                    at.y += (hash(vec2(8.0, 8.0)) - 0.5) * 0.12 * power * step(0.6, hash(vec2(4.0, 9.0)));
                    // Окремі квадрати застрягають
                    vec2 cell = floor(vUv * vec2(14.0, 9.0));
                    if (hash(cell) > 1.0 - 0.14 * power) at = fract(at + (vec2(hash(cell + 2.0), hash(cell + 5.0)) - 0.5) * 0.5);
                }
                float split = 0.016 * power;
                vec3 color = vec3(texture2D(frame, fract(at + vec2(split, 0.0))).r, texture2D(frame, fract(at)).g, texture2D(frame, fract(at - vec2(split, 0.0))).b);
                if (power > 0.0) {
                    color *= 1.0 - 0.3 * power * step(0.5, fract(vUv.y * 160.0));
                    color += (hash(floor(vUv * 420.0)) - 0.5) * 0.16 * power;
                    color = mix(color, vec3(color.r * 1.7, color.gb * 0.25), power * 0.6);
                }
                gl_FragColor = vec4(max(color, 0.0) * (1.0 - dark), 1.0);
            }`,
    });
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
    quad.frustumCulled = false;
    const scene = new THREE.Scene();
    scene.add(quad);
    const camera = new THREE.Camera();

    function fit() {
        renderer.getDrawingBufferSize(size);
        if (frame?.image.width === size.x && frame.image.height === size.y) return;
        frame?.dispose();
        frame = new THREE.FramebufferTexture(size.x, size.y);
        material.uniforms.frame.value = frame;
    }

    return {
        prepare: () => renderer.compileAsync(scene, camera),
        draw({ power = 0, seed = 0, dark = 0 }) {
            if (!power && !dark) return;
            fit();
            renderer.copyFramebufferToTexture(frame);
            Object.assign(material.uniforms.power, { value: power });
            material.uniforms.seed.value = seed;
            material.uniforms.dark.value = dark;
            renderer.autoClear = false;
            renderer.render(scene, camera);
            renderer.autoClear = true;
        },
    };
}

// ---------- Звук ----------
let audio = null;

// Викликати просто в обробнику дотику: інакше браузер звук не дозволить
export function wakeAudio() {
    try {
        audio ??= new AudioContext();
        audio.resume().catch(console.warn);
    } catch (error) {
        console.warn('Звуку не буде', error);
    }
}

// kind: 'track' — звук переходу до стадії number, 'ambience' — фон стадії number
export function renderSound(kind, number) {
    return new Promise((done, fail) => {
        const worker = new Worker(new URL('./box-worker.js', import.meta.url), { type: 'module' });
        worker.onmessage = ({ data }) => { done(data); worker.terminate(); };
        worker.onerror = event => { fail(new Error(event.message || 'потік зі звуком не запустився')); worker.terminate(); };
        worker.postMessage({ kind, number });
    });
}

function createSource(channels) {
    const buffer = audio.createBuffer(channels.length, channels[0].length, RATE);
    channels.forEach((channel, i) => buffer.copyToChannel(channel, i));
    const source = audio.createBufferSource();
    source.buffer = buffer;
    return source;
}

// ---------- Фон ----------
let background = null;              // { source, gain }, що грає зараз

function fadeTo(gain, value, seconds) {
    const now = audio.currentTime;
    gain.gain.cancelScheduledValues(now);
    gain.gain.setValueAtTime(gain.gain.value, now);
    gain.gain.linearRampToValueAtTime(value, now + seconds);
}

export function playAmbience(channels, seconds) {
    if (!audio) return;
    stopAmbience(1);
    const source = createSource(channels);
    const gain = audio.createGain();
    gain.gain.value = 0;
    source.loop = true;
    source.connect(gain).connect(audio.destination);
    source.start();
    background = { source, gain };
    levelAmbience(1, seconds);
}

// 1 — звичайна гучність, 0 — тиша
export function levelAmbience(level, seconds) {
    if (background) fadeTo(background.gain, level, seconds);
}

export function stopAmbience(seconds) {
    if (!background) return;
    fadeTo(background.gain, 0, seconds);
    background.source.stop(audio.currentTime + seconds + 0.1);
    background = null;
}

// ---------- Тріск каміна ----------
let snaps = null;

// Той самий тріск, який щойно спалахнув у каміні. power від 0 до 1
export function playSnap(power) {
    if (audio?.state !== 'running') return;
    snaps ??= Array.from({ length: 6 }, (_, i) => renderSnap(i));
    const source = createSource(snaps[Math.floor(Math.random() * snaps.length)]);
    const gain = audio.createGain();
    source.playbackRate.value = 1.15 - 0.4 * power;     // більше поліно тріскає нижче
    gain.gain.value = 0.35 + 0.65 * power;
    source.connect(gain).connect(audio.destination);
    source.start();
}

// ---------- Заведення ключа ----------
// Окремий запис, однаковий у всіх фазах. Ефекти мелодії його не торкаються
let winding = null;

export function loadWinding() {
    winding ??= fetch('sounds/box-winding.flac')
        .then(response => {
            if (!response.ok) throw new Error(`звук заведення: ${response.status}`);
            return response.arrayBuffer();
        })
        .then(bytes => new OfflineAudioContext(1, 1, RATE).decodeAudioData(bytes))
        .catch(error => { console.warn(error); winding = null; return null; });
    return winding;
}

// Запускає сцену й повертає годинник: якщо звук грає, час беремо з нього, щоб картинка не відставала
export function startClock(channels, key) {
    const began = performance.now();
    if (channels && audio?.state === 'running') {
        const source = createSource(channels);
        source.connect(audio.destination);
        const start = audio.currentTime + 0.05;
        source.start(start);
        if (key) {
            const turning = audio.createBufferSource();
            turning.buffer = key;
            const volume = audio.createGain();
            volume.gain.value = 0.63;       // нарівні з мелодією
            turning.connect(volume).connect(audio.destination);
            turning.start(start + TIMES.wind - WINDING_LEAD);
        }
        // Якщо звук спиниться посеред сцени (дзвінок на телефоні), доводимо її за звичайним годинником
        return () => audio.state === 'running' ? audio.currentTime - start : (performance.now() - began) / 1000;
    }
    return () => (performance.now() - began) / 1000;
}

export { glitchSlices };
