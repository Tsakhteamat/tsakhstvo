// Простір: порожнеча, а в ній вівтар і камін. Підлоги немає, верх вівтаря на висоті 0
import * as THREE from 'three';
import { stone, slate, pentagram, invertedCross, glowDot, STAR } from './box-textures.js';
import { createFire } from './box-fire.js';

const BLOOD = 0xFF1A3C;
const CANDLELIGHT = 0xFFC2E2;
const FIRELIGHT = 0xA95CFF;
const ALTAR_RADIUS = 4.5;
const FOOT = -4.4;                  // до цієї глибини спускаються боки каміна
const HEARTH = -2.1;                // низ топки: піднятий, щоб вогонь було видно над вівтарем
const OPENING = { width: 6.6, height: 3.6 };
export const STEP = { width: 19, height: 1.1, depth: 3.3, y: HEARTH - 0.3, z: 0.9 };

// Жарини: чорна кірка, в тріщинах якої дихає жар
const COAL_VERTEX = /* glsl */`
    varying vec3 vPlace;
    varying vec3 vFacing;
    void main() {
        vec4 place = instanceMatrix * vec4(position, 1.0);
        vPlace = place.xyz;
        vFacing = normalize(normalMatrix * mat3(instanceMatrix) * normal);
        gl_Position = projectionMatrix * modelViewMatrix * place;
    }`;
const COAL_FRAGMENT = /* glsl */`
    uniform float time;
    uniform float flare;
    varying vec3 vPlace;
    varying vec3 vFacing;
    float hash(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
    float noise(vec3 p) {
        vec3 i = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(mix(hash(i), hash(i + vec3(1, 0, 0)), f.x), mix(hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)), f.x), f.y),
                   mix(mix(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), f.x), mix(hash(i + vec3(0, 1, 1)), hash(i + vec3(1, 1, 1)), f.x), f.y), f.z);
    }
    void main() {
        float breath = noise(vec3(vPlace.x * 0.9, time * 0.35, vPlace.z));
        float crust = noise(vPlace * 6.5) * 0.65 + noise(vPlace * 15.0) * 0.35;
        float glow = smoothstep(0.42, 0.78, crust + breath * 0.28 - 0.12 + flare * 0.12);
        vec3 color = mix(vec3(0.035, 0.012, 0.04), vec3(0.40, 0.008, 0.035), glow) + vec3(0.32, 0.045, 0.03) * glow * glow * glow;
        gl_FragColor = vec4(color * (0.55 + 0.45 * max(vFacing.y, 0.0)) * (0.8 + flare * 0.7), 1.0);
        #include <colorspace_fragment>
    }`;

// Поліна: нерівна обвуглена кора, у глибоких тріщинах тліє жар, а верх підсвічує полум'я
const LOG_VERTEX = /* glsl */`
    uniform float seed;
    varying vec3 vLocal;
    varying vec3 vFacing;
    float hash(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
    float noise(vec3 p) {
        vec3 i = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(mix(hash(i), hash(i + vec3(1, 0, 0)), f.x), mix(hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)), f.x), f.y),
                   mix(mix(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), f.x), mix(hash(i + vec3(0, 1, 1)), hash(i + vec3(1, 1, 1)), f.x), f.y), f.z);
    }
    void main() {
        vec3 place = position;
        place.xz *= 0.82 + 0.42 * noise(vec3(position.xz * 7.0, position.y * 2.3) + seed);
        place.x += (noise(vec3(position.y * 1.3, seed, 0.0)) - 0.5) * 0.16;
        vLocal = place + seed;
        vFacing = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(place, 1.0);
    }`;
const LOG_FRAGMENT = /* glsl */`
    uniform float time, flare, flicker;
    varying vec3 vLocal;
    varying vec3 vFacing;
    float hash(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
    float noise(vec3 p) {
        vec3 i = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(mix(hash(i), hash(i + vec3(1, 0, 0)), f.x), mix(hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)), f.x), f.y),
                   mix(mix(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), f.x), mix(hash(i + vec3(0, 1, 1)), hash(i + vec3(1, 1, 1)), f.x), f.y), f.z);
    }
    void main() {
        // Волокна вздовж поліна й поперечні тріщини, як на вугіллі
        float grain = noise(vLocal * vec3(26.0, 3.2, 26.0)) * 0.6 + noise(vLocal * vec3(52.0, 9.0, 52.0)) * 0.4;
        float along = abs(noise(vLocal * vec3(9.0, 1.7, 9.0)) + noise(vLocal * vec3(21.0, 6.0, 21.0)) * 0.24 - 0.62);
        float across = abs(noise(vLocal * vec3(4.0, 6.0, 4.0) + 7.0) + noise(vLocal * vec3(14.0, 17.0, 14.0)) * 0.24 - 0.62);
        float crack = max(smoothstep(0.06, 0.0, along), smoothstep(0.04, 0.0, across) * 0.7);
        // Тліє не все поліно, а плями, які повільно дихають
        float breath = smoothstep(0.42, 0.85, noise(vec3(vLocal.y * 1.6, time * 0.35, vLocal.x * 2.0)) + 0.12);
        float lit = max(vFacing.y, 0.0) * 0.75 + max(vFacing.z, 0.0) * 0.12;
        vec3 color = vec3(0.016, 0.006, 0.014) * (0.4 + grain);
        color += vec3(0.115, 0.010, 0.026) * lit * (0.35 + grain) * flicker;
        color += (vec3(0.30, 0.007, 0.012) + vec3(0.32, 0.035, 0.012) * breath * breath) * crack * breath * (0.6 + flare);
        gl_FragColor = vec4(color, 1.0);
        #include <colorspace_fragment>
    }`;

function slab(parent, material, [width, height, depth], [x, y, z]) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), material);
    // Розгортка куба однакова для всіх розмірів, тому масштаб каменю підганяємо під грань
    const uv = mesh.geometry.attributes.uv;
    const faces = [[depth, height], [depth, height], [width, depth], [width, depth], [width, height], [width, height]];
    for (let i = 0; i < uv.count; i++) {
        const [u, v] = faces[Math.floor(i / 4)];
        uv.setXY(i, uv.getX(i) * u / 4, uv.getY(i) * v / 4);
    }
    mesh.position.set(x, y, z);
    mesh.castShadow = mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
}

// Плавний випадковий хід від -0.5 до 0.5: вогонь мерехтить без ритму
function waver(at) {
    const step = Math.floor(at), t = at - step;
    const pick = n => { const v = Math.sin(n * 127.1) * 43758.5453; return v - Math.floor(v); };
    return pick(step) + (pick(step + 1) - pick(step)) * t * t * (3 - 2 * t) - 0.5;
}

function buildFireplace(renderer, lit) {
    const group = new THREE.Group();
    const map = stone();
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    const rock = new THREE.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 3, roughness: 0.92 });
    const soot = new THREE.MeshStandardMaterial({ map, color: 0x4A3560, roughness: 1 });
    const { width, height } = OPENING;
    const top = HEARTH + height;

    slab(group, rock, [1.3, top - FOOT, 1.5], [-(width + 1.3) / 2, (top + FOOT) / 2, 0]);
    slab(group, rock, [1.3, top - FOOT, 1.5], [(width + 1.3) / 2, (top + FOOT) / 2, 0]);
    slab(group, rock, [width + 2.6, 0.9, 1.5], [0, top + 0.45, 0]);
    slab(group, rock, [width + 3.3, 0.28, 2], [0, top + 1.04, 0.15]);
    slab(group, rock, [width + 1, 40, 1], [0, top + 21.18, -0.2]);   // димар губиться в тумані
    slab(group, rock, [width, HEARTH - FOOT, 1.7], [0, (HEARTH + FOOT) / 2, 0.1]);
    slab(group, soot, [width, height, 0.1], [0, HEARTH + height / 2, -0.7]);

    // Приступка перед каміном
    slab(group, rock, [STEP.width, STEP.height, STEP.depth], [0, STEP.y - STEP.height / 2, STEP.z]);

    // Поліна: задні в самому вогні, передні лежать перед ним темним силуетом
    const time = { value: 0 }, flare = { value: 0 }, flicker = { value: 1 };
    [[-1.3, 0.3, -0.1, 2.6, 0.08], [1.3, 0.3, -0.1, 2.6, -0.07], [-1.85, 0.36, 0.5, 2.3, -0.16], [1.9, 0.38, 0.52, 2.4, 0.2], [-0.1, 0.85, 0.1, 2.6, 0.12]].forEach(([x, y, z, long, turn], i) => {
        const log = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.24, long, 26, 24), new THREE.ShaderMaterial({
            uniforms: { time, flare, flicker, seed: { value: i * 3.7 } }, vertexShader: LOG_VERTEX, fragmentShader: LOG_FRAGMENT,
        }));
        log.position.set(x, HEARTH + y, z);
        log.rotation.set(0.1, turn, Math.PI / 2 + turn);
        group.add(log);
    });

    const coals = new THREE.InstancedMesh(
        new THREE.IcosahedronGeometry(0.2, 1),
        new THREE.ShaderMaterial({ uniforms: { time, flare }, vertexShader: COAL_VERTEX, fragmentShader: COAL_FRAGMENT }),
        90,
    );
    const place = new THREE.Object3D();
    for (let i = 0; i < coals.count; i++) {
        const along = (i * 0.618) % 1 * 2 - 1, deep = (i * 0.381) % 1;
        place.position.set(along * width * 0.43, HEARTH + 0.08 + (1 - along * along) * 0.2 * ((i * 0.27) % 1), -0.35 + deep * 1.1);
        place.rotation.set(i, i * 2.1, i * 0.7);
        place.scale.set(0.7 + (i * 0.47) % 1 * 0.8, 0.5 + (i * 0.73) % 1 * 0.5, 0.7 + (i * 0.31) % 1 * 0.7);
        place.updateMatrix();
        coals.setMatrixAt(i, place.matrix);
    }
    group.add(coals);

    const fire = createFire(renderer);
    fire.flame.scale.setScalar(width / 1.5);
    fire.flame.position.set(0, HEARTH + width / 3 + 0.12, 0.2);
    group.add(fire.flame);

    // Іскри: кілька завжди пливуть угору, решта вилітає снопом, коли тріскає поліно
    const drifting = 9, count = drifting + 60;
    const attribute = () => new THREE.BufferAttribute(new Float32Array(count * 3), 3);
    const sparks = new THREE.Points(
        new THREE.BufferGeometry().setAttribute('position', attribute()).setAttribute('color', attribute()),
        new THREE.PointsMaterial({ map: glowDot(), vertexColors: true, size: 0.42, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }),
    );
    sparks.frustumCulled = false;
    group.add(sparks);
    const flying = Array.from({ length: count - drifting }, () => ({ born: -9, life: 1, x: 0, y: 0, vx: 0, vy: 0, vz: 0 }));
    let nextSpark = 0, now = 0, snapped = -9, strength = 0;

    // Тріснуло поліно: спалах і сніп іскор. power від 0 до 1
    function snap(power) {
        const x = (Math.random() < 0.5 ? -1 : 1) * (1.1 + Math.random() * 1.2);
        snapped = now;
        strength = power;
        fire.flare(x / width + 0.5, power);
        for (let i = 0; i < 5 + power * 15; i++) {
            Object.assign(flying[nextSpark], {
                born: now, life: 0.5 + Math.random() * (0.6 + power), x, y: 0.75,
                vx: (Math.random() - 0.5) * (1.6 + power * 2.4), vy: 1.6 + Math.random() * (1.8 + power * 2.6), vz: Math.random() * 0.9,
            });
            nextSpark = (nextSpark + 1) % flying.length;
        }
    }

    const glow = new THREE.PointLight(FIRELIGHT, 150, 0, 1.7);
    glow.position.set(0, HEARTH + 1.3, 1.1);
    group.add(glow);

    // Окреме світло від вогню на вівтар: від нього коробка кидає довгу тінь
    const beam = new THREE.SpotLight(0xB46CFF, 1250, 0, 0.36, 0.8);
    beam.position.set(0, HEARTH + 4.6, 1.6);
    beam.castShadow = true;
    beam.shadow.mapSize.set(1024, 1024);
    beam.shadow.radius = 5;
    beam.shadow.autoUpdate = false;
    beam.shadow.bias = -0.0005;
    beam.shadow.normalBias = 0.02;
    group.add(beam);

    // Сяйво вогню в повітрі
    const haze = new THREE.Sprite(new THREE.SpriteMaterial({
        map: glowDot(), color: FIRELIGHT, opacity: 0.08, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    }));
    haze.position.set(0, HEARTH + 1.4, 1.2);
    group.add(haze);

    function burn(seconds) {
        now = time.value = seconds;
        flare.value = strength * Math.exp(-(seconds - snapped) * 4.5);
        fire.burn(seconds);
        flicker.value = (1 + 0.32 * waver(seconds * 2.6) + 0.22 * waver(seconds * 7.1 + 50) + 0.1 * waver(seconds * 17 + 90) + flare.value * 0.45) * lit.fire;
        fire.flame.visible = lit.fire > 0.02;
        fire.flame.scale.y = width / 1.5 * lit.fire;
        fire.flame.position.y = HEARTH + width / 3 * lit.fire + 0.12;       // полум'я осідає на поліна
        glow.intensity = 28 * flicker.value;
        beam.intensity = 190 * (0.4 * lit.fire + flicker.value * 0.6);
        haze.scale.setScalar(11 * (0.7 * lit.fire + flicker.value * 0.3));
        const { position, color } = sparks.geometry.attributes;
        for (let i = 0; i < drifting; i++) {
            const life = (seconds * (0.13 + (i % 4) * 0.03) + i * 0.381) % 1;
            const light = Math.sin(life * Math.PI) * (0.5 + 0.3 * Math.sin(seconds * 9 + i * 4));
            position.setXYZ(i, ((i * 0.618) % 1 - 0.5) * 4.6 + Math.sin(seconds * 1.4 + i) * 0.4 * life, HEARTH + 0.5 + life * 2.9, 0.4);
            color.setXYZ(i, light * 1.8, light * 0.35, light * 0.3);
        }
        flying.forEach((spark, i) => {
            const age = seconds - spark.born, left = 1 - age / spark.life;
            const slow = (1 - Math.exp(-age * 1.8)) / 1.8;      // повітря гальмує іскру
            const light = left > 0 ? left ** 1.5 : 0;
            position.setXYZ(drifting + i, spark.x + spark.vx * slow, HEARTH + spark.y + spark.vy * slow - 0.5 * age * age, 0.5 + spark.vz * slow);
            color.setXYZ(drifting + i, light * 3.2, light * 0.75, light * 0.35);
        });
        position.needsUpdate = color.needsUpdate = true;
    }

    // Рівно позаду вівтаря, на одній осі з черепом. Топка широка, а найвищі язики обабіч, щоб коробка їх не затуляла
    group.position.set(0, 1.5, -16);
    group.scale.setScalar(1.5);
    return { group, beam, burn, snap, flicker };
}

// Порожнеча: ледь світлий обрій, а вгорі й унизу темрява. Рухається разом із камерою, тому не має краю
function buildVoid() {
    const sky = new THREE.Mesh(new THREE.SphereGeometry(90, 32, 32), new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        vertexShader: /* glsl */`
            varying vec3 vDirection;
            void main() {
                vDirection = position;
                gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
            }`,
        fragmentShader: /* glsl */`
            varying vec3 vDirection;
            void main() {
                float height = normalize(vDirection).y;
                float glow = exp(-pow((height + 0.1) * 4.6, 2.0));
                vec3 color = mix(vec3(0.0002, 0.0, 0.0006), vec3(0.0010, 0.0002, 0.0034), glow);
                // Дрібний шум ховає смуги на темному градієнті
                color += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) * 0.0016;
                gl_FragColor = vec4(max(color, 0.0), 1.0);
                #include <colorspace_fragment>
            }`,
    }));
    sky.renderOrder = -1;
    sky.onBeforeRender = (renderer, scene, camera) => {
        sky.position.copy(camera.position);
        sky.updateMatrixWorld();
        sky.modelViewMatrix.multiplyMatrices(camera.matrixWorldInverse, sky.matrixWorld);
    };
    sky.frustumCulled = false;
    return sky;
}

function buildAltar(head, lit) {
    const altar = new THREE.Group();
    const map = slate();
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    const rock = { map, bumpMap: map, bumpScale: 2.5, roughness: 0.7 };
    const plain = new THREE.MeshStandardMaterial({ ...rock, flatShading: true });

    const add = (geometry, material, y) => {
        const mesh = new THREE.Mesh(geometry, material);
        mesh.position.y = y;
        mesh.castShadow = mesh.receiveShadow = true;
        altar.add(mesh);
        return mesh;
    };
    const lines = new THREE.MeshStandardMaterial({ ...rock, emissive: BLOOD, emissiveMap: pentagram() });
    const top = add(new THREE.CircleGeometry(ALTAR_RADIUS, 96), lines, 0);
    top.rotation.x = -Math.PI / 2;
    top.castShadow = false;
    add(new THREE.CylinderGeometry(ALTAR_RADIUS, ALTAR_RADIUS - 0.12, 0.42, 96, 1, true), new THREE.MeshStandardMaterial(rock), -0.21);
    // Вісім граней повертаємо так, щоб одна дивилась просто на глядача, а протилежна на камін
    const facing = Math.PI / 8;
    add(new THREE.CylinderGeometry(ALTAR_RADIUS - 0.12, 3.3, 0.5, 8), plain, -0.67).rotation.y = facing;

    const crosses = invertedCross();
    crosses.wrapS = THREE.RepeatWrapping;
    crosses.repeat.x = 8;           // по хресту на кожну з восьми граней
    const sides = new THREE.MeshStandardMaterial({ ...rock, emissive: BLOOD, emissiveMap: crosses, flatShading: true });
    add(new THREE.CylinderGeometry(2.5, 2.1, 3.4, 8, 1, true), sides, -2.6).rotation.y = facing;
    add(new THREE.CylinderGeometry(2.7, 2.7, 0.35, 8), plain, -4.45).rotation.y = facing;
    // Унизу вівтар обламаний: він ні на чому не стоїть
    add(new THREE.CylinderGeometry(2.3, 0.05, 4.5, 7, 3), plain, -6.85);

    // Свічки на вершинах пентаграми
    const wax = new THREE.MeshStandardMaterial({ color: 0x160B1E, roughness: 0.45 });
    const dot = glowDot();
    const flames = [], candles = [];
    for (let i = 0; i < 5; i++) {
        const angle = i * Math.PI * 2 / 5;
        const tall = 0.55 + ((i * 0.37) % 1) * 0.5;
        const x = Math.sin(angle) * ALTAR_RADIUS * STAR, z = Math.cos(angle) * ALTAR_RADIUS * STAR;
        const candle = add(new THREE.CylinderGeometry(0.15, 0.17, tall, 20), wax, tall / 2);
        candle.position.x = x;
        candle.position.z = z;
        const puddle = add(new THREE.CylinderGeometry(0.22, 0.3, 0.05, 20), wax, 0.025);
        puddle.position.x = x;
        puddle.position.z = z;

        const sprite = (color, opacity) => new THREE.Sprite(new THREE.SpriteMaterial({
            map: dot, color, opacity, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
        }));
        const core = sprite(0xFFF2FA, 1), halo = sprite(0xD070FF, 0.28);
        core.position.set(x, tall + 0.17, z);
        halo.position.copy(core.position);
        altar.add(halo, core);
        // Без тіней: п'ять таких світел з тінями з'їдали третину кадру
        const light = new THREE.PointLight(CANDLELIGHT, 9, 11, 2);
        light.position.copy(core.position);
        altar.add(light);
        flames.push({ core, halo, light });
        candles.push({ x, z, top: tall + 0.42 });
    }

    // Козячий череп під стільницею. Роги обіймають вівтар, западини затемнені в самій моделі
    const bone = new THREE.MeshStandardMaterial({ color: 0xA89A92, roughness: 0.7, vertexColors: true });
    head.traverse(object => {
        if (!object.isMesh) return;
        object.material = bone;
        object.castShadow = object.receiveShadow = true;
    });
    const skull = new THREE.Group();
    skull.position.set(0, -1.15, 4.35);
    skull.add(head);
    // Замість очей жарини в глибині очниць
    const embers = [-1, 1].map(side => {
        const ember = new THREE.Sprite(new THREE.SpriteMaterial({
            map: dot, color: BLOOD, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
        }));
        ember.position.set(0.46 * side, 0.12, 0.26);
        ember.scale.setScalar(0.36);
        skull.add(ember);
        return ember;
    });
    altar.add(skull);

    // Пентаграма світить угору. Велику світну площину замінює світло, що йде знизу,
    // і вогник на лінії, найближчій до глядача: лінія там є завжди, з якого боку не стань
    const below = new THREE.HemisphereLight(0x120822, BLOOD, 0.9);
    const near = new THREE.PointLight(BLOOD, 6, 9, 1.6);
    // Череп підсвічує знизу, як ліхтариком під підборіддям
    const chin = new THREE.PointLight(0xFF5550, 16, 9, 1.8);
    chin.position.set(-1.7, -3.1, 7.2);
    altar.add(below, near, chin);

    // dread — від 0 до 1: у сцені переходу свічки гаснуть, а червоне розгоряється
    function burn(seconds, yaw, dread) {
        const pulse = 0.5 + 0.5 * Math.sin(seconds * 1.1) + dread * (1.1 + 0.5 * Math.sin(seconds * 7));
        below.intensity = 0.1 + 0.08 * pulse;
        near.intensity = 1.1 + 0.9 * pulse;
        chin.intensity = 3.4 + 2.4 * pulse;
        near.position.set(Math.sin(yaw) * 3, 0.75, Math.cos(yaw) * 3);
        for (const ember of embers) ember.material.opacity = 0.35 + 0.5 * pulse;
        lines.emissiveIntensity = sides.emissiveIntensity = 0.38 + 0.3 * pulse;
        flames.forEach(({ core, halo, light }, i) => {
            const flicker = 1 + 0.12 * Math.sin(seconds * 9 + i * 2.1) + 0.08 * Math.sin(seconds * 17 + i) + 0.07 * Math.sin(seconds * 2.3 + i * 4);
            const burning = lit.candles[i];
            light.intensity = 2.3 * flicker * (1 - 0.75 * dread) * burning;
            core.visible = halo.visible = burning > 0.01;
            core.scale.set(0.2, 0.48 * flicker * burning, 1);
            halo.scale.setScalar(1.3 * flicker * burning);
        });
    }
    return { altar, candles, burn };
}

// Що віддзеркалює метал: ті самі вогонь, свічки й пентаграма, а довкола темрява
export function buildReflections() {
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x05020C);
    const add = (geometry, color, power, x, y, z) => {
        const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power), side: THREE.DoubleSide }));
        mesh.position.set(x, y, z);
        scene.add(mesh);
        return mesh;
    };
    add(new THREE.PlaneGeometry(6, 5), FIRELIGHT, 14, 0, 0.5, -14).lookAt(0, 0, 0);
    add(new THREE.RingGeometry(2.6, 4.3, 48), BLOOD, 1.6, 0, -1, 0).rotation.x = Math.PI / 2;
    for (let i = 0; i < 5; i++) {
        const angle = i * Math.PI * 2 / 5;
        add(new THREE.SphereGeometry(0.28, 12, 8), CANDLELIGHT, 22, Math.sin(angle) * 3.6, 0.3, Math.cos(angle) * 3.6);
    }
    return scene;
}

// head — модель черепа. Тіні кидає лише камін, і перемальовуються вони, коли щось зрушило
export function buildRoom(head, renderer) {
    const room = new THREE.Group();
    // Що ще горить, від 0 до 1. Після фрази js/box.js гасить усе по черзі
    const lit = { candles: [1, 1, 1, 1, 1], fire: 1 };
    const fireplace = buildFireplace(renderer, lit);
    const { altar, candles, burn: burnAltar } = buildAltar(head, lit);
    fireplace.beam.target.position.set(0, 0, 0);
    const live = [];                // що ще оживає щокадру: функції від часу
    room.add(buildVoid(), altar, fireplace.group, fireplace.beam.target);
    return {
        room,
        lit,
        candles,
        fireplace,
        live,
        snap: fireplace.snap,
        refreshShadows() {
            fireplace.beam.shadow.needsUpdate = true;
        },
        burn(seconds, yaw, dread = 0) {
            fireplace.burn(seconds);
            burnAltar(seconds, yaw, dread);
            for (const move of live) move(seconds);
        },
    };
}
