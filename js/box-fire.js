// Вогонь каміна: справжня симуляція газу на відеокарті, а не намальований шум.
// Гаряче повітря підіймається, тисне на холодне, закручується, рветься на язики й остигає
import * as THREE from 'three';

const WIDE = 288, HIGH = 192;       // клітинок у сітці
const PRESSURE_STEPS = 14;
const STEP = 1 / 60;
const FIRE_ASPECT = WIDE / HIGH;

const VERTEX = 'varying vec2 vUv;\nvoid main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const COMMON = /* glsl */`
    varying vec2 vUv;
    uniform sampler2D speed, heat, spin, press, flow;
    uniform float time, flare, flareAt;
    const vec2 cell = vec2(${(1 / WIDE).toFixed(8)}, ${(1 / HIGH).toFixed(8)});
    const float aspect = ${FIRE_ASPECT.toFixed(4)};
    const float dt = ${STEP.toFixed(6)};
    float hash(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
    float noise(vec3 p) {
        vec3 i = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(mix(hash(i), hash(i + vec3(1, 0, 0)), f.x), mix(hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)), f.x), f.y),
                   mix(mix(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), f.x), mix(hash(i + vec3(0, 1, 1)), hash(i + vec3(1, 1, 1)), f.x), f.y), f.z);
    }
    // Димар тягне весь газ угору однаково, а власні вири додаються до цієї тяги
    vec2 back(vec2 at) { return at - dt * (texture2D(speed, at).xy + vec2(0.0, 0.62 * smoothstep(0.0, 0.12, at.y))) / vec2(aspect, 1.0); }
`;

// Закрученість потоку в кожній точці
const SPIN = `${COMMON}
    void main() {
        float w = texture2D(speed, vUv + vec2(cell.x, 0.0)).y - texture2D(speed, vUv - vec2(cell.x, 0.0)).y
            - texture2D(speed, vUv + vec2(0.0, cell.y)).x + texture2D(speed, vUv - vec2(0.0, cell.y)).x;
        gl_FragColor = vec4(w * 0.5, 0.0, 0.0, 1.0);
    }`;

// Рух газу: несе сам себе, гаряче тягне вгору, дрібні вири підживлюються, щоб не розмазались
const FLOW = `${COMMON}
    void main() {
        vec2 v = texture2D(speed, back(vUv)).xy;
        float hot = texture2D(heat, vUv).r;
        v.y += dt * 5.2 * hot;
        float w = texture2D(spin, vUv).r;
        vec2 slope = vec2(
            abs(texture2D(spin, vUv + vec2(cell.x, 0.0)).r) - abs(texture2D(spin, vUv - vec2(cell.x, 0.0)).r),
            abs(texture2D(spin, vUv + vec2(0.0, cell.y)).r) - abs(texture2D(spin, vUv - vec2(0.0, cell.y)).r));
        slope /= length(slope) + 1e-4;
        v += dt * 5.0 * w * vec2(slope.y, -slope.x);
        // Протяг у топці
        float gust = noise(vec3(vUv * vec2(4.0, 3.0) - vec2(0.0, time * 1.1), time * 0.8)) - 0.5;
        float flutter = noise(vec3(vUv * vec2(24.0, 13.0) - vec2(0.0, time * 2.4), time * 2.2)) - 0.5;
        v.x += dt * (gust * 7.0 + flutter * 15.0) * (0.15 + hot);
        // Тріснуло поліно: газ розкидає навсібіч
        vec2 away = (vUv - vec2(flareAt, 0.12)) * vec2(aspect, 1.0);
        v += dt * flare * 5.0 * away / (0.02 + dot(away, away) * 14.0) * exp(-dot(away, away) * 40.0);
        v *= 1.0 - dt * 2.4;
        v.x *= smoothstep(0.0, 0.03, vUv.x) * smoothstep(1.0, 0.97, vUv.x);
        v.y *= smoothstep(0.0, 0.02, vUv.y);
        gl_FragColor = vec4(v, 0.0, 1.0);
    }`;

const SPLIT = `${COMMON}
    void main() {
        float d = texture2D(speed, vUv + vec2(cell.x, 0.0)).x - texture2D(speed, vUv - vec2(cell.x, 0.0)).x
            + texture2D(speed, vUv + vec2(0.0, cell.y)).y - texture2D(speed, vUv - vec2(0.0, cell.y)).y;
        // Над жаром газ розширюється, тому сусідні язики не злипаються в один стовп
        d -= 0.05 * texture2D(heat, vUv).r * smoothstep(0.22, 0.04, vUv.y);
        gl_FragColor = vec4(d * 0.5, 0.0, 0.0, 1.0);
    }`;

const PRESS = `${COMMON}
    void main() {
        float p = texture2D(press, vUv + vec2(cell.x, 0.0)).r + texture2D(press, vUv - vec2(cell.x, 0.0)).r
            + texture2D(press, vUv + vec2(0.0, cell.y)).r + texture2D(press, vUv - vec2(0.0, cell.y)).r;
        p = (p - texture2D(flow, vUv).r) * 0.25;
        gl_FragColor = vec4(vUv.y > 1.0 - cell.y ? 0.0 : p, 0.0, 0.0, 1.0);        // зверху димар, там тиску немає
    }`;

const SETTLE = `${COMMON}
    void main() {
        vec2 v = texture2D(speed, vUv).xy;
        v.x -= 0.5 * (texture2D(press, vUv + vec2(cell.x, 0.0)).r - texture2D(press, vUv - vec2(cell.x, 0.0)).r);
        v.y -= 0.5 * (texture2D(press, vUv + vec2(0.0, cell.y)).r - texture2D(press, vUv - vec2(0.0, cell.y)).r);
        gl_FragColor = vec4(v, 0.0, 1.0);
    }`;

// Жар: пливе за потоком, остигає, а біля полін народжується знову. r — жар, g — дим, b — волокна, які газ несе із собою
const HEAT = `${COMMON}
    void main() {
        vec2 from = back(vUv);
        vec3 now = texture2D(heat, from).rgb;
        // Рівномірне остигання лишає язикам гострі краї
        float hot = max(now.r - dt * (1.0 + 1.9 * noise(vec3(vUv * vec2(13.0, 7.0) - vec2(0.0, time * 1.7), time))) , 0.0);
        float smoke = max(now.g + dt * 1.1 * now.r * (1.0 - now.r) - dt * 0.9 * now.g, 0.0);
        // Горить клаптями вздовж полін, кожен живе своїм життям: розгоряється, меншає, гасне
        float x = vUv.x * 2.0 - 1.0;
        float place = max(max(exp(-pow((x + 0.55 + 0.12 * sin(time * 0.31)) / 0.32, 2.0)) * (0.72 + 0.45 * noise(vec3(time * 0.4, 1.0, 1.0))),
            exp(-pow((x - 0.55 + 0.1 * sin(time * 0.23 + 2.0)) / 0.32, 2.0)) * (0.72 + 0.45 * noise(vec3(time * 0.45, 8.0, 2.0)))), 0.72 * exp(-x * x / 0.1));
        float lick = noise(vec3(vUv.x * 19.0, time * 1.1, 3.0)) * 0.55 + noise(vec3(vUv.x * 52.0, time * 3.4, 9.0)) * 0.45;
        float feed = smoothstep(0.36, 0.70, lick) * place;
        feed += flare * exp(-pow((vUv.x - flareAt) * 14.0, 2.0));
        float bed = smoothstep(0.10, 0.05, vUv.y) * smoothstep(0.0, 0.02, vUv.y);
        hot = max(hot, min(bed * feed * 1.2, 1.15));
        float fibre = mix(now.b, noise(vec3(vUv.x * 95.0, time * 7.0, 5.0)), smoothstep(0.12, 0.07, vUv.y));
        gl_FragColor = vec4(hot, smoke, fibre, 1.0);
    }`;

export function createFire(renderer) {
    const make = () => new THREE.WebGLRenderTarget(WIDE, HIGH, {
        type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter,
        depthBuffer: false, generateMipmaps: false,
    });
    const now = { speed: make(), heat: make(), press: make(), spin: make(), flow: make() };
    const spare = { speed: make(), heat: make(), press: make() };
    const uniforms = {
        speed: { value: null }, heat: { value: null }, spin: { value: null }, press: { value: null }, flow: { value: null },
        time: { value: 0 }, flare: { value: 0 }, flareAt: { value: 0.5 },
    };
    const pass = fragmentShader => new THREE.ShaderMaterial({ uniforms, vertexShader: VERTEX, fragmentShader, depthTest: false, depthWrite: false, toneMapped: false });
    const passes = { spin: pass(SPIN), flow: pass(FLOW), split: pass(SPLIT), press: pass(PRESS), settle: pass(SETTLE), heat: pass(HEAT) };
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), passes.spin);
    quad.frustumCulled = false;
    const scene = new THREE.Scene();
    scene.add(quad);
    const camera = new THREE.Camera();
    const picture = { value: null };        // текстура жару для показу
    let clock = null, left = 0;

    function draw(material, name) {
        for (const key of ['speed', 'heat', 'spin', 'press', 'flow']) uniforms[key].value = now[key].texture;
        const target = spare[name] ?? now[name];
        // Не можна читати текстуру, в яку пишемо
        if (!spare[name]) uniforms[name].value = null;
        quad.material = material;
        renderer.setRenderTarget(target);
        renderer.render(scene, camera);
        if (spare[name]) [now[name], spare[name]] = [spare[name], now[name]];
    }

    function step() {
        uniforms.time.value += STEP;
        draw(passes.spin, 'spin');
        draw(passes.flow, 'speed');
        draw(passes.split, 'flow');
        for (let i = 0; i < PRESSURE_STEPS; i++) draw(passes.press, 'press');
        draw(passes.settle, 'speed');
        draw(passes.heat, 'heat');
        uniforms.flare.value *= 0.86;
    }

    function run(steps) {
        const target = renderer.getRenderTarget(), clear = renderer.autoClear;
        renderer.autoClear = false;
        for (let i = 0; i < steps; i++) step();
        renderer.setRenderTarget(target);
        renderer.autoClear = clear;
        picture.value = now.heat.texture;
    }

    const flame = new THREE.Mesh(new THREE.PlaneGeometry(FIRE_ASPECT, 1), new THREE.ShaderMaterial({
        uniforms: { picture }, vertexShader: FLAME_VERTEX, fragmentShader: FLAME_FRAGMENT,
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    }));

    return {
        flame,                      // заввишки 1
        // Доганяє годинник рівними кроками. Після довгої паузи не наздоганяє все, а йде далі
        burn(seconds) {
            if (clock === null) run(150);           // щоб на першому кадрі вже горіло
            left = Math.min(left + (clock === null ? 0 : Math.max(seconds - clock, 0)), STEP * 2.5);
            clock = seconds;
            const steps = Math.floor(left / STEP + 0.001);
            left = Math.max(left - steps * STEP, 0);
            if (steps) run(steps);
        },
        // at — де тріснуло, від 0 (лівий край) до 1
        flare(at, power) {
            uniforms.flareAt.value = at;
            uniforms.flare.value = power;
        },
    };
}

// Як жар виглядає. Той самий вогонь у три шари: задні слабші й зсунуті, тому полум'я має глибину.
// Світло шарів складаємо до тонування, інакше фарби кричать
const FLAME_VERTEX = 'varying vec2 vUv;\nvoid main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
const FLAME_FRAGMENT = /* glsl */`
    uniform sampler2D picture;
    varying vec2 vUv;
    vec3 layer(vec2 at) {
        vec3 gas = texture2D(picture, at).rgb;
        float hot = gas.r * (0.72 + 0.56 * gas.b);
        vec3 color = mix(vec3(0.020, 0.003, 0.075), vec3(0.15, 0.007, 0.085), smoothstep(0.0, 0.26, hot));
        color = mix(color, vec3(0.50, 0.022, 0.045), smoothstep(0.18, 0.48, hot));
        color = mix(color, vec3(1.1, 0.125, 0.09), smoothstep(0.42, 0.78, hot));
        color = mix(color, vec3(2.0, 0.62, 0.42), smoothstep(0.74, 1.15, hot));
        // Біля самого поліна полум'я синювате й майже прозоре
        color = mix(color, vec3(0.07, 0.02, 0.34), smoothstep(0.15, 0.04, at.y) * 0.85);
        return color * smoothstep(0.0, 0.34, hot) * (0.45 + 1.1 * gas.b * gas.b + 0.2 * hot) + vec3(0.05, 0.012, 0.09) * gas.g * 0.25;
    }
    void main() {
        vec3 color = layer(vUv) + 0.55 * layer(vec2(fract(vUv.x + 0.36), vUv.y * 0.92)) + 0.4 * layer(vec2(fract(vUv.x * 1.15 + 0.68), vUv.y * 1.2));
        float edge = smoothstep(0.02, 0.15, vUv.y) * smoothstep(0.0, 0.05, vUv.x) * smoothstep(1.0, 0.95, vUv.x) * smoothstep(1.0, 0.75, vUv.y);
        gl_FragColor = vec4(color * edge * 0.72, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
    }`;
