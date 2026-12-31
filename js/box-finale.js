// СПОЙЛЕР. Лежить лише на цьому комп'ютері (git info/exclude), викладати 31 грудня разом із models/finale.glb і models/box_4.glb.
// Після останньої загадки: ліворуч тато в костюмі Санти, праворуч мама, а в коробці подарунок: кинджал і лист під ним
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { STEP } from './box-room.js';
import { blankPage, paint, seeded, STAR } from './box-textures.js';
import { filmCanvas } from './box-paint.js';
import { PAPER, PEN, RED, hand } from './box-search.js';

// Повертає { show, touch, busy, letter }. taken — кинджал уже виймали, він стирчить у вівтарі
export async function load({ room, fireplace, candles, live, box, camera, howOpen, taken }) {
    const loader = new GLTFLoader();
    const { scene: model } = await loader.loadAsync('models/finale.glb');      // робить tools/make_bodies.py
    const father = layBody(model.getObjectByName('Father'), fireplace.flicker, { x: -6.5, z: 1.0, turn: 0.36, size: 5.6, pool: 6.4, poolAt: [-6.7, 1.6], seed: 23 });
    const mother = layBody(model.getObjectByName('Mother'), fireplace.flicker, { x: 6.5, z: 1.0, turn: 0.12, size: 4.9, pool: 5.2, poolAt: [7.6, 1.6], seed: 11 });
    const cloth = lining();
    box.add(cloth);
    const dagger = giftDagger(model.getObjectByName('Dagger'), { box, camera, taken, flicker: fireplace.flicker });
    father.visible = mother.visible = dagger.place.visible = cloth.visible = false;
    fireplace.group.add(father, mother);
    room.add(dagger.place);
    live.push(father.userData.drip, mother.userData.drip, dagger.move);
    const show = () => {
        if (!cloth.visible) candles.push(DAGGER);      // коробка має облітати і його
        dagger.place.visible = cloth.visible = true;
        if (taken) showBodies();
    };
    // Батьки з'являються в темряві після спогаду, разом із кинджалом у вівтарі
    const showBodies = () => {
        father.visible = mother.visible = true;
        fireplace.beam.shadow.needsUpdate = true;
    };
    const strike = () => {
        showBodies();
        dagger.strike();
    };
    const letter = { ...LETTER, cover: letterCover(), hidden: () => howOpen() < 0.4, rest: group => {
        box.updateMatrixWorld();
        LYING.copy(box.matrixWorld).multiply(UNDER).decompose(group.position, group.quaternion, group.scale);
    } };
    return { show, letter, dagger: dagger.place, visions: visions(), strike, take: dagger.take, taken: dagger.taken, busy: dagger.busy };
}

// ---------- Лист під кинджалом. Відповідь — слова всіх чотирьох днів ----------
const LYING = new THREE.Matrix4();
const CLOTH = 0.3;                  // на якій висоті в коробці лежить тканина, 0 — середина коробки
const UNDER = new THREE.Matrix4().compose(
    new THREE.Vector3(0, CLOTH + 0.05, -0.1), new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, -0.16)), new THREE.Vector3().setScalar(0.74),
);
const WORDS = [4, 7, 6, 4];
const LENGTH = WORDS.reduce((sum, count) => sum + count);
const LETTER = {
    day: 32,                        // лише номер для прогресу й солі хешу
    answer: '2888783fbf6dacffa39116dcf40492096ed47825777b94e38e6564d0fa31d9cd',
    pages: [{
        input: true,
        alive: true,                // бо літери вдираються в аркуш не одразу
        length: LENGTH,
        // Перше слово було лише частиною відповіді свого дня, тож у нього окремий хеш
        words: [29, 31, 30, 27].map((day, row) => ({ day, answer: day === 27 ? '0d69c75fce4aa5ac8355e898e7908b399a16a9d5c481b90e80d3256bdff7e6ae' : null, count: WORDS[row], from: WORDS.slice(0, row).reduce((sum, count) => sum + count, 0) })),
        // Клітинка під точкою аркуша, null — повз слова
        cellAt(x, y) {
            const row = Math.round((y - 452) / 112), count = WORDS[row];
            if (!count) return null;
            const k = Math.round((x - 352 + (count - 1) * 42) / 84);
            return WORDS.slice(0, row).reduce((sum, count) => sum + count, 0) + Math.min(Math.max(k, 0), count - 1);
        },
        paint(c, random, { typed, writing, miss, right, fresh, wrong, at }) {
            const pen = hand(c, random), letters = Array.from({ length: LENGTH }, (_, i) => /\p{L}/u.test(typed[i] ?? '') ? typed[i] : null), now = performance.now();
            ['ТИ ВСЕ ЗРОБИЛА ПРАВИЛЬНО.', 'КОЖНОЇ НОЧІ Я ЛИШАВ ТОБІ', 'ПО СЛОВУ. СКЛАДИ ЇХ', 'І ПРОЧИТАЙ ВГОЛОС'].forEach((line, i) => pen.say(line, 352, 150 + i * 58, 46, '#1C1220'));
            let i = 0;
            WORDS.forEach((count, row) => {
                const y = 476 + row * 112, left = 352 - (count - 1) * 42;
                for (let k = 0; k < count; k++, i++) {
                    const x = left + k * 84, next = writing && i === at;
                    pen.curve([[x - 30, y + 12], [x + 30, y + 10]], { color: next || right ? RED : PEN, width: next ? 9 : 4, by: 1.5 });
                    if (!letters[i]) continue;
                    const age = (now - (fresh?.get(i) ?? -1e6)) / 900;
                    if (age >= 1) {
                        pen.say(letters[i], x, y, 80, RED);
                        continue;
                    }
                    // Літера сиплеться довкола дрібною і збирається на своє місце
                    for (let n = 0; n < 9; n++) {
                        const angle = Math.random() * 7, far = 95 * (1 - age) ** 1.5 * Math.random();
                        c.globalAlpha = 0.35 + 0.5 * Math.random();
                        pen.say(letters[i], x + Math.cos(angle) * far, y - 18 + Math.sin(angle) * far + 18 * age, 28 + 52 * age * Math.random(), RED, (Math.random() - 0.5) * 1.6 * (1 - age));
                    }
                    c.globalAlpha = age;
                    pen.say(letters[i], x + (Math.random() - 0.5) * 12 * (1 - age), y, 80, RED);
                    c.globalAlpha = 1;
                }
                if (wrong?.has(row)) for (const slope of [-7, 5]) pen.lines([[left - 34, y - 22 - slope], [left + (count - 1) * 84 + 34, y - 22 + slope]], { color: '#1C1220', width: 7 });
            });
            if (miss) pen.say(miss.word, 352, 908, 54, RED, -0.03);
        },
    }],
};

// Зовнішній бік: складений аркуш із сургучною печаткою
function letterCover() {
    const blank = blankPage().image;
    return paint(blank.width, blank.height, (c, w, h) => {
        c.drawImage(blank, 0, 0);
        const random = seeded(66), pen = hand(c, random);
        for (const y of [h * 0.34, h * 0.67]) {
            const fold = c.createLinearGradient(0, y - 14, 0, y + 14);
            fold.addColorStop(0, 'rgba(60, 40, 60, 0)');
            fold.addColorStop(0.5, 'rgba(60, 40, 60, .4)');
            fold.addColorStop(0.55, 'rgba(255, 255, 255, .5)');
            fold.addColorStop(1, 'rgba(255, 255, 255, 0)');
            c.globalCompositeOperation = 'source-atop';
            c.fillStyle = fold;
            c.fillRect(0, y - 14, w, 28);
        }
        c.globalCompositeOperation = 'source-over';
        const [x, y] = [w * 0.52, h * 0.5];
        c.fillStyle = '#6E0014';
        c.beginPath();
        for (let i = 0; i <= 40; i++) {
            const angle = i / 40 * Math.PI * 2, r = 62 + 7 * Math.sin(angle * 5 + 1) + 4 * Math.sin(angle * 9);
            c.lineTo(x + Math.cos(angle) * r, y + Math.sin(angle) * r);
        }
        c.fill();
        const star = Array.from({ length: 6 }, (_, i) => [x + Math.sin(i * Math.PI * 4 / 5) * 40, y + Math.cos(i * Math.PI * 4 / 5) * 40]);
        pen.lines(star, { color: '#C4304A', width: 4, by: 0.8 });
        pen.oval(x, y, 45, 45, { color: '#C4304A', width: 4, by: 0.8 });
        pen.say('ТОБІ', w * 0.5, h * 0.22, 64, '#1C1220');
    });
}

// ---------- Коробка всередині ----------
// Півширина коробки зсередини на різній глибині, від задньої стінки до вістря серця
const INSIDE = [[-0.9, 0.56], [-0.84, 0.62], [-0.73, 0.77], [-0.62, 0.86], [-0.5, 0.92], [-0.39, 0.94], [-0.28, 0.93], [-0.17, 0.91], [-0.06, 0.88], [0.06, 0.83], [0.17, 0.74], [0.28, 0.68], [0.39, 0.6], [0.5, 0.51], [0.62, 0.44], [0.73, 0.33], [0.84, 0.19], [0.93, 0.03]];

// Темно-червоний оксамит складками
function lining() {
    const columns = 48, rows = 60;
    const shape = new THREE.PlaneGeometry(1, 1, columns, rows);
    const spot = shape.attributes.position;
    for (let i = 0; i < spot.count; i++) {
        const u = spot.getX(i) * 2, z = INSIDE[0][0] + (0.5 - spot.getY(i)) * (INSIDE.at(-1)[0] - INSIDE[0][0]);
        const k = Math.max(INSIDE.findIndex(([at]) => at >= z - 1e-6), 1), [z0, w0] = INSIDE[k - 1], [z1, w1] = INSIDE[k];
        const x = u * (w0 + (w1 - w0) * (z - z0) / (z1 - z0));
        const folds = 0.022 * Math.sin(x * 9 + z * 5 + 1.6 * Math.sin(z * 4)) + 0.014 * Math.sin(z * 15 - x * 6 + 2 * Math.sin(x * 5)) + 0.008 * Math.sin(x * 31 + z * 23);
        spot.setXYZ(i, x, CLOTH + folds + 0.1 * Math.abs(u) ** 6, z);
    }
    shape.computeVertexNormals();
    const cloth = new THREE.Mesh(shape, new THREE.MeshStandardMaterial({ color: 0x5A0014, roughness: 0.95, side: THREE.DoubleSide }));
    cloth.receiveShadow = true;
    return cloth;
}

// Тіло на приступці, зроблене tools/make_bodies.py, а під ним калюжа, що стікає через край каменя
function layBody(mesh, flicker, { x, z, turn, size, pool, poolAt, seed }) {
    const place = new THREE.Group();
    mesh.material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 });
    // Відсвіт вогню рахуємо самі: ще одна лампа дорожче коштувала б усій сцені
    mesh.material.onBeforeCompile = shader => {
        shader.uniforms.flicker = flicker;
        shader.uniforms.fireAt = { value: new THREE.Vector3(-Math.sign(x), 0.3, 0.5).normalize() };
        shader.fragmentShader = 'uniform float flicker;\nuniform vec3 fireAt;\n' + shader.fragmentShader.replace(
            '#include <emissivemap_fragment>',
            `#include <emissivemap_fragment>
            float warm = max(dot(inverseTransformDirection(normal, viewMatrix), fireAt), 0.0);
            totalEmissiveRadiance += diffuseColor.rgb * (vec3(0.27, 0.055, 0.10) * warm * flicker + vec3(0.024, 0.011, 0.028));`,
        );
    };
    mesh.scale.multiplyScalar(size);
    mesh.position.set(x, STEP.y, z);
    mesh.rotation.y = turn;
    place.add(mesh);

    const [px, pz] = poolAt, edge = STEP.z + STEP.depth / 2;
    const shape = new THREE.PlaneGeometry(pool, pool * 0.7);
    // Усе, що за краєм приступки, підтягуємо до нього
    const spot = shape.attributes.position;
    for (let i = 0; i < spot.count; i++) spot.setY(i, Math.max(spot.getY(i), pz - edge));
    const spill = new THREE.Mesh(shape, bloody(puddle(seed)));
    spill.rotation.x = -Math.PI / 2;
    spill.position.set(px, STEP.y + 0.012, pz);
    const { map, falls } = bloodRuns(seed);
    const wide = pool * 0.62;
    const runs = new THREE.Mesh(new THREE.PlaneGeometry(wide, STEP.height), bloody(map));
    runs.position.set(px, STEP.y - STEP.height / 2, edge + 0.01);
    place.add(spill, runs);

    // Унизу каменя кров збирається в краплі й зривається в порожнечу
    const drops = falls.map((at, i) => {
        const drop = new THREE.Mesh(DROP, new THREE.MeshStandardMaterial({ color: 0x4A0008, roughness: 0.2, emissive: 0x2A0004 }));
        place.add(drop);
        return { drop, x: px + (at - 0.5) * wide, every: 4.5 + (i * 1.7 + seed) % 4, shift: i * 2.3 + seed };
    });
    place.userData.drip = seconds => {
        for (const { drop, x: dropX, every, shift } of drops) {
            const age = (seconds + shift) % every, falling = Math.max(age - every + 1.1, 0);
            const size = 0.055 * Math.min(age / (every - 1.1), 1) ** 0.5;
            drop.position.set(dropX, STEP.y - STEP.height - size * 0.7 - 4.9 * falling ** 2, edge - 0.02);
            drop.scale.set(size, size * (falling ? 1.25 : 1.5), size);
        }
    };
    return place;
}

// Без блиску: під таким кутом він робив калюжу сірою
const bloody = map => new THREE.MeshLambertMaterial({ map, transparent: true, depthWrite: false, emissive: 0xFFFFFF, emissiveMap: map, emissiveIntensity: 0.16 });
const DROP = new THREE.SphereGeometry(1, 12, 10);

// ---------- Кинджал ----------
// Лежить у коробці на листі. Коли його беруть, підлітає до самих очей і висить, доки вона згадує. Далі він уже стирчить у вівтарі, і кров
// від нього тече по камені, а потрапивши в борозни пентаграми, біжить уздовж них
const DAGGER = { x: -2.9, z: -0.95, top: 1.85 };
const RISE = 1.6;                   // секунди, поки летить до очей
const BLEED = 16;                   // секунди, поки кров розтікається

function giftDagger(mesh, { box, camera, taken, flicker }) {
    const place = new THREE.Group();
    const wet = { value: taken ? 1 : 0 }, near = { value: 0 };
    mesh.geometry.computeBoundingBox();
    const { min, max } = mesh.geometry.boundingBox;
    mesh.material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.34, metalness: 0.55, envMapIntensity: 5 });
    mesh.material.onBeforeCompile = shader => {
        Object.assign(shader.uniforms, { wet, near, ends: { value: new THREE.Vector2(min.y, max.y) } });
        shader.vertexShader = 'varying vec3 vSpot;\n' + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvSpot = position;');
        // Лезо в крові нерівно: патьоки різної довжини
        shader.fragmentShader = 'uniform float wet;\nuniform float near;\nuniform vec2 ends;\nvarying vec3 vSpot;\n' + shader.fragmentShader.replace(
            '#include <color_fragment>',
            `#include <color_fragment>
            float up = (vSpot.y - ends.x) / (ends.y - ends.x), across = vSpot.x / (ends.y - ends.x);
            // У моделі вістря вже червоне, а подарунок має бути чистий
            float stain = smoothstep(1.08, 1.5, diffuseColor.r / max(diffuseColor.g, 0.001)) * smoothstep(0.50, 0.47, up);
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.50, 0.52, 0.58), stain);
            float line = 0.36 + 0.10 * sin(across * 150.0 + 1.3) + 0.07 * sin(across * 340.0) + 0.02 * sin(up * 40.0);
            float blood = wet * smoothstep(0.012, -0.012, up - line);
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.16, 0.0, 0.008), blood * 0.94);`,
        ).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.13, blood);')
            .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = mix(metalnessFactor, 0.05, blood);')
            .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * near;');
    };
    mesh.castShadow = true;
    const size = mesh.scale.x, blood = bleeding(flicker);
    place.add(mesh, blood.mesh);

    // Звідки (у коробці, вістрям до вістря серця) і куди
    const turn = new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0.3));
    const small = 0.8, middle = new THREE.Vector3(0, -0.95 * small, 0).applyQuaternion(turn);
    const lying = new THREE.Matrix4().compose(new THREE.Vector3(0, CLOTH + 0.14, 0).add(middle), turn, new THREE.Vector3().setScalar(small));
    const goal = { at: new THREE.Vector3(DAGGER.x, -0.06, DAGGER.z), turn: new THREE.Quaternion().setFromEuler(new THREE.Euler(0.1, 0.35, -0.16)) };
    const from = { at: new THREE.Vector3(), turn: new THREE.Quaternion(), size: new THREE.Vector3() };
    const close = { at: new THREE.Vector3(), turn: new THREE.Quaternion() }, spin = new THREE.Quaternion(), tilt = new THREE.Euler(), centre = new THREE.Vector3();
    const pose = new THREE.Matrix4();
    let began = null, struck = taken ? -Infinity : null, last = 0;

    // Краплі з гарди: набрякають, падають, і від них ідуть кола
    const drops = [-1, 1].map(side => {
        const drop = new THREE.Mesh(DROP, new THREE.MeshStandardMaterial({ color: 0x4A0008, roughness: 0.15, emissive: 0x2A0004 }));
        drop.visible = false;
        place.add(drop);
        return { drop, from: new THREE.Vector3(side * (max.x - min.x) * 0.1, min.y + (max.y - min.y) * 0.42, max.z), every: 3.1 + side * 0.7, shift: side };
    });

    function hold(seconds) {
        const t = clamp((seconds - began) / RISE), ease = 1 - (1 - t) ** 3, after = Math.max(seconds - began - RISE, 0);
        // Ближче за коробку, тому й меншаємо: на вигляд те саме, а крізь неї не пролізе
        const scale = 0.4 * (1 + 0.05 * after), far = scale / (1 + 0.05 * after) * 1.9 / (1.5 * Math.tan(camera.fov * Math.PI / 360));
        tilt.set(0.12 * Math.sin(seconds * 0.9), 0.5 - 0.35 * after + 0.6 * (1 - ease), 3.0 + 0.05 * Math.sin(seconds * 1.3));
        close.turn.copy(camera.quaternion).multiply(spin.setFromEuler(tilt));
        centre.set(0, -0.95 * scale, 0).applyQuaternion(close.turn);
        close.at.set(0, 0, -far).applyQuaternion(camera.quaternion).add(camera.position).add(centre);
        mesh.position.lerpVectors(from.at, close.at, ease);
        mesh.quaternion.slerpQuaternions(from.turn, close.turn, ease);
        mesh.scale.setScalar(size * THREE.MathUtils.lerp(from.size.x, scale, ease));
        near.value = 0.22 * ease;
    }

    function move(seconds) {
        last = seconds;
        blood.mesh.visible = struck !== null;
        if (struck === null && began === null) {
            pose.copy(box.matrixWorld).multiply(lying).decompose(from.at, from.turn, from.size);
            mesh.position.copy(from.at);
            mesh.quaternion.copy(from.turn);
            mesh.scale.setScalar(size * from.size.x);
        } else if (struck === null) hold(seconds);
        else {
            near.value = 0.12;
            wet.value = 1;
            mesh.position.copy(goal.at);
            mesh.quaternion.copy(goal.turn);
            mesh.scale.setScalar(size);
            mesh.updateMatrixWorld();
            const spread = seconds - struck;
            drops.forEach(({ drop, from: start, every, shift }, i) => {
                const age = (seconds + shift) % every, falling = Math.max(age - every + 0.8, 0), grow = Math.min(age / (every - 0.8), 1);
                drop.position.copy(start).applyMatrix4(mesh.matrixWorld);
                blood.rings[i].set(drop.position.x, drop.position.z, age + 0.8 - Math.sqrt(2 * Math.max(drop.position.y, 0) / 9.8));
                drop.position.y -= 4.9 * falling ** 2;
                drop.scale.setScalar(0.028 * grow ** 0.5);
                drop.visible = spread > 3 && drop.position.y > 0;
            });
            blood.flow(spread, seconds);
        }
    }
    return {
        place, move,
        take: () => { began ??= last; },
        strike: () => { struck ??= last + 1.2; },       // кров рушає, коли темрява почне сходити
        taken: () => began !== null || struck !== null,
        busy: () => began !== null && struck === null,
    };
}

// Коли кров дійде до кожної точки вівтаря: вода шукає найлегший шлях, а борозни пентаграми для неї — готові русла
const TABLE = 4.5, GRID = 320;
function arrival() {
    const { image } = paint(GRID, GRID, c => {
        c.fillStyle = '#000000';
        c.fillRect(0, 0, GRID, GRID);
        c.translate(GRID / 2, GRID / 2);
        const radius = GRID / 2 * STAR;
        c.strokeStyle = '#FFFFFF';
        c.lineWidth = 1.7;
        for (const r of [radius, radius * 1.17]) {
            c.beginPath();
            c.arc(0, 0, r, 0, Math.PI * 2);
            c.stroke();
        }
        c.beginPath();
        for (let i = 0; i < 5; i++) c[i ? 'lineTo' : 'moveTo'](Math.cos(Math.PI / 2 + i * Math.PI * 4 / 5) * radius, Math.sin(Math.PI / 2 + i * Math.PI * 4 / 5) * radius);
        c.closePath();
        c.stroke();
    });
    const carved = image.getContext('2d').getImageData(0, 0, GRID, GRID).data, random = seeded(131);
    // Нерівність каменя: кілька хвиль різної величини
    const waves = Array.from({ length: 9 }, (_, i) => ({ x: (random() - 0.5) * 0.16 * (1 + i * 0.6), y: (random() - 0.5) * 0.16 * (1 + i * 0.6), at: random() * 7, high: 1 / (1 + i * 0.35) }));
    const price = Float32Array.from({ length: GRID * GRID }, (_, k) => {
        const x = k % GRID, y = Math.floor(k / GRID);
        const rough = waves.reduce((sum, wave) => sum + wave.high * Math.sin(x * wave.x + y * wave.y + wave.at), 0) / 3;
        const stone = Math.exp(rough * 0.9) * (0.8 + 0.4 * random());
        return THREE.MathUtils.lerp(stone, 0.075, carved[k * 4] / 255);
    });
    // Хвиля Дейкстри. Черга — кошики за часом, бо точність тут не потрібна
    const LIMIT = 40, STEP_TIME = 0.05, reached = new Float32Array(GRID * GRID).fill(LIMIT), queue = Array.from({ length: LIMIT / STEP_TIME + 1 }, () => []);
    const start = Math.round((DAGGER.z / TABLE + 1) * GRID / 2) * GRID + Math.round((DAGGER.x / TABLE + 1) * GRID / 2);
    reached[start] = 0;
    queue[0].push(start);
    for (const basket of queue) for (const k of basket) {       // кошик може рости, поки його обходимо
        for (const [dx, dy, long] of [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.41], [1, -1, 1.41], [-1, 1, 1.41], [-1, -1, 1.41]]) {
            const x = k % GRID + dx, y = Math.floor(k / GRID) + dy, next = y * GRID + x;
            if (x < 0 || y < 0 || x >= GRID || y >= GRID) continue;
            const time = reached[k] + long * price[next];
            if (time >= reached[next]) continue;
            reached[next] = time;
            queue[Math.floor(time / STEP_TIME)].push(next);
        }
    }
    const map = new THREE.DataTexture(Uint16Array.from(reached, time => THREE.DataUtils.toHalfFloat(time)), GRID, GRID, THREE.RedFormat, THREE.HalfFloatType);
    map.minFilter = map.magFilter = THREE.LinearFilter;
    map.needsUpdate = true;
    return map;
}

function bleeding(flicker) {
    const rings = [new THREE.Vector3(), new THREE.Vector3()], level = { value: 0 }, seconds = { value: 0 };
    const candles = Array.from({ length: 5 }, (_, i) => new THREE.Vector3(Math.sin(i * Math.PI * 2 / 5) * TABLE * STAR, 1.05, Math.cos(i * Math.PI * 2 / 5) * TABLE * STAR));
    const mesh = new THREE.Mesh(new THREE.CircleGeometry(TABLE - 0.02, 96), new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: { map: { value: arrival() }, level, seconds, flicker, rings: { value: rings }, candles: { value: candles } },
        vertexShader: `
            varying vec3 vWorld;
            void main() {
                vec4 world = modelMatrix * vec4(position, 1.0);
                vWorld = world.xyz;
                gl_Position = projectionMatrix * viewMatrix * world;
            }`,
        fragmentShader: `
            uniform sampler2D map;
            uniform float level, seconds, flicker;
            uniform vec3 rings[2], candles[5];
            varying vec3 vWorld;
            float at(vec2 spot) { return texture2D(map, spot / ${(TABLE * 2).toFixed(1)} + 0.5).r; }
            void main() {
                vec2 spot = vWorld.xz;
                float deep = level - at(spot);
                if (deep < 0.0) discard;
                // Край опуклий, далі поверхня рівна й ледь пливе
                float gap = 0.03;
                vec2 slope = vec2(at(spot + vec2(gap, 0.0)) - at(spot - vec2(gap, 0.0)), at(spot + vec2(0.0, gap)) - at(spot - vec2(0.0, gap)));
                vec2 lean = normalize(slope + 1e-5) * 0.95 * exp(-deep * 0.9);
                lean += 0.02 * vec2(sin(spot.y * 13.0 + seconds * 0.7), sin(spot.x * 11.0 - seconds * 0.6));
                for (int i = 0; i < 2; i++) {
                    float far = distance(spot, rings[i].xy), age = rings[i].z;
                    if (age > 0.0) lean += normalize(spot - rings[i].xy + 1e-5) * 0.5 * sin((far - age * 0.75) * 60.0) * exp(-abs(far - age * 0.75) * 16.0 - age * 2.4);
                }
                vec3 normal = normalize(vec3(lean.x, 1.0, lean.y)), eye = normalize(cameraPosition - vWorld);
                float thick = 1.0 - exp(-deep * 0.55);
                vec3 color = mix(vec3(0.15, 0.001, 0.006), vec3(0.030, 0.0, 0.003), thick);
                // Блищить лише вогнями, сірого відсвіту неба тут нема
                vec3 fire = normalize(vec3(0.0, 1.3, -5.4) - vWorld);
                color += vec3(0.95, 0.10, 0.12) * flicker * pow(max(dot(normal, normalize(fire + eye)), 0.0), 120.0) * 0.45;
                for (int i = 0; i < 5; i++) {
                    vec3 way = candles[i] - vWorld;
                    color += vec3(1.0, 0.30, 0.34) * pow(max(dot(normal, normalize(normalize(way) + eye)), 0.0), 700.0) * 0.9 / (1.0 + dot(way, way) * 0.5);
                }
                color += vec3(0.07, 0.002, 0.010) * pow(1.0 - max(dot(normal, eye), 0.0), 3.0);
                gl_FragColor = vec4(color, smoothstep(0.0, 0.5, deep) * mix(0.86, 0.985, thick));
                #include <tonemapping_fragment>
                #include <colorspace_fragment>
            }`,
    }));
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.y = 0.009;
    const FULL = 24;
    return {
        mesh, rings,
        flow(spread, now) {
            seconds.value = now % 1000;
            level.value = spread === Infinity ? FULL : FULL * (1 - (1 - clamp(spread / BLEED)) ** 2.4);
        },
    };
}

// ---------- Спогади ----------
// З темряви до неї лізуть самі обриси: models/visions.mp4, чорне тло й червоні лінії. Наживо малювати це заважко
function visions() {
    const video = document.createElement('video');
    video.muted = video.playsInline = true;
    video.preload = 'auto';
    video.src = 'models/visions.mp4';
    const canvas = filmCanvas(video, 'visions');
    canvas.setAttribute('aria-hidden', 'true');
    document.querySelector('main').insertBefore(canvas, document.getElementById('minds'));
    return {
        thoughts: ['він сам прийшов', 'справжній каже: давай', 'він тягне руки', 'я чемна', 'не дивись'],
        begin(quiet) {
            canvas.classList.add('shown');
            video.currentTime = 0;
            if (!quiet) video.play().catch(console.warn);       // хто просив менше руху, бачить лише темряву
        },
        // Останній кадр чорний, він і тримає темряву до удару
        end: () => canvas.classList.remove('shown'),
    };
}

// Точки на картинці size×size: [червоне 0..255, прозорість 0..1], draw отримує x, y від 0 до 1
function dots(size, draw) {
    return paint(size, size, c => {
        const picture = c.createImageData(size, size);
        for (let k = 0; k < size * size; k++) {
            const [red, cover] = draw((k % size) / size, Math.floor(k / size) / size);
            picture.data.set([red, 0, red * 0.13, 255 * cover], k * 4);
        }
        c.putImageData(picture, 0, 0);
    });
}
const clamp = value => Math.min(Math.max(value, 0), 1);

// Калюжа: кілька великих плям злились, довкола бризки
function puddle(seed) {
    const random = seeded(seed);
    const spots = Array.from({ length: 26 }, (_, i) => {
        const angle = random() * Math.PI * 2, far = i < 5 ? 0.13 * random() : 0.12 + 0.28 * random();
        return { x: 0.5 + Math.cos(angle) * far, y: 0.5 + Math.sin(angle) * far, r: i < 5 ? 0.14 : 0.015 + 0.06 * random() ** 2 };
    });
    return dots(256, (x, y) => {
        let field = 0;
        for (const spot of spots) field += (spot.r / Math.hypot(x - spot.x, y - spot.y, 0.0001)) ** 2.6;
        // По краю кров підсихає й темнішає
        return [58 + 62 * clamp((field - 1) / 1.6), clamp((field - 0.8) / 0.35)];
    });
}

// Кров тече по каменю згори вниз: угорі суцільний наплив, з нього патьоки різної довжини, тонші донизу, з краплею на кінці.
// falls — де патьік дійшов до самого низу, 0..1: там зриваються краплі
function bloodRuns(seed) {
    const random = seeded(seed);
    const runs = Array.from({ length: 15 }, (_, i) => ({
        x: 0.1 + 0.8 * (i + random() * 0.9) / 15, long: i % 4 === 1 ? 1.2 : 0.14 + 0.62 * random() ** 1.6, wide: 0.007 + 0.011 * random(), bend: random() * 9,
    }));
    const map = dots(512, (x, y) => {
        // Наплив через край: нерівний, до боків сходить нанівець
        const side = clamp(Math.min(x, 1 - x) / 0.16);
        let depth = (0.05 + 0.03 * Math.sin(x * 23 + seed) + 0.02 * Math.sin(x * 51)) * side - y;
        for (const run of runs) {
            const at = run.x + 0.006 * Math.sin(y * 9 + run.bend) + 0.003 * Math.sin(y * 27 + run.bend * 2);
            const t = y / run.long;
            const bead = Math.exp(-(((run.long - 0.022 - y) / 0.02) ** 2)) * run.wide * 0.5;
            const flare = 0.02 * Math.exp(-Math.max(y - 0.04, 0) * 26);
            const thick = t < 1 ? (run.wide * (1 - 0.5 * t) + bead + flare) * Math.sqrt(clamp((run.long - y) / 0.02)) : 0;
            depth = Math.max(depth, thick - Math.abs(x - at));
        }
        // Середина патьоку опукла й ловить світло
        return [46 + 85 * clamp(depth / 0.009) ** 2, clamp(depth / 0.0025)];
    });
    return { map, falls: runs.filter(run => run.long > 1).map(run => run.x + 0.006 * Math.sin(9 + run.bend) + 0.003 * Math.sin(27 + run.bend * 2)) };
}
