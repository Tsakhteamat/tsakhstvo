// Сцена з коробкою: завантаження, записки, керування й кадри. Простір — у box-room.js, малюнки — у box-textures.js
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { buildRoom, buildReflections } from './box-room.js';
import { blankPage, countdownPage, glowDot, notePage } from './box-textures.js';
import { forgetWork, loadSolved, loadWork, saveSolved, saveWork } from './box-progress.js';
import { chatPage, chatsPage, drawCipher, evidenceAt, flagPage, goatPage, housePage, isAnswer, isFull, riddlePage, roomPage, searchPage, sendPage } from './box-search.js';
import { TIMES } from './box-music.js';
import { boxInverse, createScreen, cue, dissolve, glitchSlices, grown, levelAmbience, loadWinding, playAmbience, playSnap, renderSound, startClock, stopAmbience, tall, wakeAudio } from './box-scene.js';

// Коробка темнішає з кожною розгаданою загадкою. Файл стадії викладати в її день: репозиторій публічний
const MODELS = ['models/box.glb', 'models/box_1.glb', 'models/box_2.glb', 'models/box_3.glb', 'models/box_4.glb'];
const LAST = MODELS.length - 1;     // лише ця стадія відкривається
const testing = ['127.0.0.1', 'localhost'].includes(location.hostname);
const HEAD = 'models/baphomet.glb'; // робить tools/make_baphomet.py
const SCALE = 14;                   // коробка 14 см стає приблизно 2 одиниці завширшки
const HAZE = 0x030109;              // колір туману, у який відходить димар каміна
const FPS = 30;                     // коли ніхто не чіпає: вогню вистачає, а телефон не гріється
const LOOK_SPEED = 0.0032;          // радіанів на піксель
const BOX_SPEED = 0.006;
const FOLLOW = 6;                   // як швидко рух наздоганяє палець: менше — м'якше й інертніше
const THROW = 0.22;                 // скільки секунд руху дотягується після відпускання
const OPEN_SECONDS = 1.6;
const LIFT_SECONDS = 0.9;
const TURN_SECONDS = 0.55;
const TAP_SLOP = 6;                 // скільки пікселів палець може зсунутись, щоб це ще був тап

// Щоденник дівчинки. На кожен день стільки аркушів, скільки треба: pages гортаються стрілками.
// Кожен день додавати незадовго до відкриття: репозиторій публічний, а доти на столі лежить sheets чистих аркушів. thought — її думка в темряві після загадки
const NOTES = [
    {
        day: 27,
        pages: [
            { text: 'я всегда вірила в санту і вела себе чемно шоб він приніс те шо я хочу. но вот я уже взросла і в школі всі кажуть шо його не існує. но нет же він всегда приносить подарки, не появляються ж вони з воздуха, я знаю це бо дивилась відео про фізику, там казали про закон економії енергії' },
            { text: 'но последнє різдво смутило мене сильно, так як я так і не змогла його зловить тоді.\nіз-за того я рішила сложить список підозрілих речей, бо я б точно мала почути як якийся дед лізе в димоход' },
            { title: 'підозрілі речі', text: '1. димоход узький, я міряла шваброй\n2. камін горів всю ніч а він не обгорів\n3. печенько з\'їв а молоко оставив. папа тоже не любить молоко' },
            { text: '4. почерк на подарку як у мами\n5. олені не накакали на криші\n6. він знає шо я хочу хоть я казала тільки мамі\n7.\n\nсьому зашифрувала шоб мама не прочитала, а тепер сама не помню шо там. нада все обшукать', paint: drawCipher },
            roomPage,
            housePage,
            flagPage,
        ],
        answer: '961a79f4fcaf7281413b99f636d8e04f0b431292410dfdeff498ec23e13df4a4',
        thought: 'щось не сходиться',
    },
    {
        day: 29,
        pages: [
            { text: 'в школі всі сміялись, тому я сама написала в інтернеті «сатана справжній де живе». і зразу вибило, навіть як покликать.\nвін прийшов вночі, але якийся не такий. з рогами і без шапки. може він заболів. а може то зі мною шось не так' },
            searchPage,
            goatPage,
            riddlePage,
        ],
        answer: 'aeb0b292e248af68919b36aadf93ec7ef76d802ca83586eda5616960a97944a1',
        thought: 'з ним щось не так. або зі мною',
    },
    {
        day: 30,
        pages: [
            { text: 'санта мені не відповідає. я три листи написала і всі вернулись. це через те шо я начала сумніватись і сложила той список. виходить я зря чемна була цілий рік.\nмама з папою тільки шепчуться. а він зразу відповів' },
            chatPage,
            chatsPage,
            sendPage,
        ],
        answer: '642f5d35b064242bd1e852082a757b973bc6b3cd263b999409b379045edfdd7c',
        thought: 'він один мені не бреше',
    },
    { day: 31, sheets: 7 },
];
// Де лежать записки: [x, z, поворот]. На вузькому екрані вони у два ряди перед коробкою
const WIDE = [[-2.55, 0.75, 0.3], [-1.2, 2.3, 0.12], [1.2, 2.35, -0.15], [2.55, 0.7, -0.32]];
const NARROW = [[-0.8, 1.85, 0.1], [0.82, 1.9, -0.08], [-0.86, 3.3, -0.07], [0.88, 3.28, 0.1]];

const canvas = document.getElementById('scene');
const hint = document.getElementById('hint');
const keys = document.getElementById('keys');
const thought = document.getElementById('thought');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- Сцена ----------
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
let sharpness = Math.min(devicePixelRatio, 1.5);     // вище різниці майже не видно, а пікселів удвічі більше
renderer.setPixelRatio(sharpness);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.shadowMap.enabled = true;

const scene = new THREE.Scene();
scene.background = new THREE.Color(HAZE);
scene.fog = new THREE.Fog(HAZE, 20, 80);

// Метал без оточення чорний: йому потрібно щось віддзеркалювати
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(buildReflections(), 0.02).texture;
scene.environmentIntensity = 0.13;
pmrem.dispose();

const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 110);
const target = new THREE.Vector3();
const REST_TILT = 0.27;
const look = { yaw: 0, tilt: REST_TILT, goalYaw: 0, goalTilt: REST_TILT };    // камера ходить навколо вівтаря й наздоганяє goal
const TILT_MIN = 0.12;
const TILT_MAX = 1.4;
let distance = 10;
const WALL = 12;                    // ближче до каміна камера не підходить
const ZOOM_MAX = 1.4;               // на скільки можна відійти колесиком
let zoom = 1, goalZoom = 1;
let restY = 0;                      // висота точки погляду, коли нічого не відбувається
let forward = 0;                    // на скільки точка погляду зсунута від коробки до камери

const ease = t => t * t * (3 - 2 * t);
const part = (t, from, to) => ease(THREE.MathUtils.clamp((t - from) / (to - from), 0, 1));
const approach = (value, goal, step) => value < goal ? Math.min(value + step, goal) : Math.max(value - step, goal);

// ---------- Коробка ----------
const MIDDLE = 0.82;                // половина висоти коробки: крутимо її навколо центра
const box = new THREE.Group();
scene.add(box);
// Свічки тіней не кидають, тому темну пляму під коробкою малюємо самі
const contact = new THREE.Mesh(
    new THREE.PlaneGeometry(4.2, 4.2),
    new THREE.MeshBasicMaterial({ map: glowDot(), color: 0x000000, transparent: true, depthWrite: false }),
);
contact.rotation.x = -Math.PI / 2;
contact.position.y = 0.006;
scene.add(contact);
let body = null;                    // теперішня модель, див. dress()
let stage = 0;
let rattle = 0;                     // замкнена коробка здригається
let opened = 0;                     // 0 — закрита, 1 — кришка знята
let openTarget = 0;
let holding = false;                // коробку взяли в руки
let boxLift = 0;
const boxRest = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -0.25);
const boxTurn = boxRest.clone();    // як вона повернута в руках
const boxGoal = boxRest.clone();    // куди її докручують
const upright = new THREE.Vector3(0, 1, 0);

// Червоне світло зсередини: коли кришку знято й коли коробка обростає новим виглядом
const inner = new THREE.PointLight(0xFF1A3C, 0, 7, 1.6);
const innerGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowDot(), color: 0xFF1A3C, opacity: 0, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
innerGlow.scale.setScalar(2.6);
box.add(inner, innerGlow);

// Петель у бляшанки немає: кришка спершу йде вгору, а тоді відхиляється назад
function placeLid() {
    const { lid, lidRest } = body;
    const up = part(opened, 0, 0.6);
    const back = part(opened, 0.35, 1);
    lid.position.set(lidRest.x, lidRest.y + up * 0.03, lidRest.z - back * 0.085);
    lid.rotation.x = -back * 0.95;
}

function tapBox() {
    if (playing) return;
    if (reading) putBack();
    if (holding) {
        if (stage === LAST) openTarget = openTarget ? 0 : 1;
        else {
            rattle = 1;
            hint.textContent = 'коробка не відкривається';
        }
        return;
    }
    holding = true;
    boxTurn.copy(box.quaternion);
    boxGoal.copy(boxTurn);
    hint.textContent = 'крути як хочеш, тапни повз, щоб поставити';
}

const across = new THREE.Vector3();
const upward = new THREE.Vector3();
const twist = new THREE.Quaternion();

// Поворот іде відносно екрана, а не осей коробки, тому крутиться в будь-який бік без упорів
function turnBox(x, y) {
    camera.matrixWorld.extractBasis(across, upward, new THREE.Vector3());
    boxGoal.premultiply(twist.setFromAxisAngle(upward, x)).premultiply(twist.setFromAxisAngle(across, y)).normalize();
}

// Відстань до речі в руках: така, щоб вона влізла і вшир, і вгору
function reach(halfWidth, halfHeight) {
    const slope = Math.tan(camera.fov * Math.PI / 360);
    return Math.max(halfHeight / slope, halfWidth / (slope * camera.aspect));
}

let candles = [];                   // { x, z, top }, top — верх полум'я
const NEAREST = 5.3;                // ближче до камери за передню свічку, інакше вона стирчить крізь коробку

// Ставить коробку перед камерою. Якщо здалеку, то підносимо ближче й зменшуємо: на екрані те саме
function placeInFront(t) {
    const far = reach(1.45, 1.75 + body.horns * 0.4 + 0.75 * part(opened, 0, 1));
    const near = Math.min(far, NEAREST);
    camera.getWorldDirection(held).multiplyScalar(near).add(camera.position);
    box.position.lerp(held, t);
    // Навпростець вона пройшла б крізь свічку, тому над кожною, що трапиться дорогою, підіймаємо
    const settled = part(t, 0.86, 1);
    let height = box.position.y;
    for (const { x, z, top } of candles) {
        const over = 1 - part(Math.hypot(box.position.x - x, box.position.z - z), 1.25, 2.9);
        height = Math.max(height, box.position.y + (top + 1.2 - box.position.y) * over * (1 - settled));
    }
    box.position.y = height;
    box.scale.setScalar(1 + (near / far - 1) * t);
}

function placeBox() {
    const t = ease(boxLift);
    box.position.set(0, MIDDLE, 0);
    box.quaternion.copy(boxRest);
    box.scale.setScalar(1);
    if (t === 0) return;
    placeInFront(t);
    box.quaternion.slerp(boxTurn, t);
    if (rattle) box.rotateZ(Math.sin(rattle * 22) * rattle * 0.06);
}

// ---------- Записки ----------
const notes = NOTES.map(({ day, pages, sheets = 1, answer }) => ({ day, pages, blanks: sheets, answer, state: loadWork(day), page: 0, turn: 0, opensAt: Date.parse(`2026-12-${day}T08:00:00+02:00`), group: new THREE.Group(), lift: 0, shake: 0 }));
let reading = null;

function buildNotes() {
    const geometry = new THREE.PlaneGeometry(1.05, 1.4, 10, 14);
    // Кутики трохи відстають від столу
    const place = geometry.attributes.position;
    for (let i = 0; i < place.count; i++) {
        const x = place.getX(i) / 0.525, y = place.getY(i) / 0.7;
        place.setZ(i, 0.07 * Math.pow(Math.abs(x * y), 3) + 0.012);
    }
    geometry.computeVertexNormals();
    const backGeometry = geometry.clone().scale(1, 1, -1).rotateY(Math.PI);

    const side = (shape, map) => {
        const mesh = new THREE.Mesh(shape, new THREE.MeshStandardMaterial({
            map, alphaTest: 0.5, roughness: 0.9, emissive: 0xFFFFFF, emissiveMap: map, emissiveIntensity: 0,
        }));
        mesh.castShadow = mesh.receiveShadow = true;
        return mesh;
    };
    const blank = blankPage();
    for (const note of notes) {
        note.countdown = countdownPage(note.day);
        // Згори лежить аркуш із відліком, решта стосиком під ним
        note.papers = (note.pages ?? []).map((page, i, all) => notePage(note.day * 10 + i, page, i > 0, i < all.length - 1));
        note.state.right = solved.includes(note.day);
        redraw(note);
        note.sheets = (note.pages ?? Array(note.blanks).fill(null)).map((page, i) => {
            const sheet = new THREE.Group();
            sheet.add(side(geometry, i ? blank : note.countdown.texture));
            if (page) sheet.add(side(backGeometry, note.papers[i].texture));
            note.group.add(sheet);
            return sheet;
        });
        note.countdown.show(note.opensAt - Date.now());
        scene.add(note.group);
    }
}

// О восьмій ранку за Києвом, хай який часовий пояс на пристрої
const isDue = note => Date.now() >= note.opensAt;

function tapNote(note) {
    if (playing) return;
    if (reading || holding) return putBack();
    if (note.pages && isDue(note)) {
        reading = note;
        readAloud();
    } else {
        note.shake = 1;
        hint.textContent = isDue(note) ? 'онови сторінку, щоб прочитати' : `відкриється ${note.day} грудня о 8:00`;
    }
}

const redraw = note => note.papers.forEach(paper => paper.show(note.state));
const redrawPage = () => reading.papers[reading.page].show(reading.state);

// Текст намальований, тому програми читання з екрана беруть його звідси
function readAloud() {
    const { title, text } = reading.pages[reading.page];
    hint.textContent = [title, text].filter(Boolean).join('. ');
}

function turnPage(step) {
    const page = THREE.MathUtils.clamp(reading.page + step, 0, reading.pages.length - 1);
    if (page === reading.page) return;
    stopWriting();
    reading.page = page;
    readAloud();
    // На телефоні клавіатура закрила б пів аркуша, там вона з'являється лише від дотику
    if (reading.pages[page].input && matchMedia('(hover: hover)').matches) startWriting();
}

// Куди влучили на аркуші, у пікселях його малюнка. null — повз
function pointAt(event) {
    aim(event);
    const [hit] = raycaster.intersectObject(reading.group, true);
    if (!hit) return null;
    const { x, y } = reading.group.worldToLocal(hit.point);
    return { x: (0.5 - x / 1.05) * 768, y: (0.5 - y / 1.4) * 1024 };    // записка перевернута до нас, тому x навпаки
}

const ARROWS = 890;                 // нижче цього рядка на аркуші лише стрілки

function tapPage({ x, y }) {
    const page = reading.pages[reading.page];
    if (y > ARROWS) turnPage(x > 384 ? 1 : -1);
    else if (page.evidence) search(page, x, y);
    else if (page.input) startWriting();
}

// ---------- Обшук ----------
function search(page, x, y) {
    const { state, day } = reading;
    const spot = evidenceAt(page, x, y);
    if (spot && state.found.has(spot.number)) return;
    if (spot?.keep) return sayNo(spot.keep, x, y);
    if (spot) {
        state.found.add(spot.number);
        state.miss = null;
        saveWork(day, state);
        redraw(reading);            // пункт у списку теж закреслюється
        hint.textContent = page.tell?.(spot) ?? `доказ ${spot.number}: ${spot.note}`;
    } else sayNo(page.no ?? 'не то', x, y);
}

let noTimer = 0;

function sayNo(word, x, y) {
    const note = reading;
    note.state.miss = { word, x, y };
    redrawPage();
    hint.textContent = word;
    clearTimeout(noTimer);
    noTimer = setTimeout(() => {
        note.state.miss = null;
        redraw(note);
    }, 1300);
}

// Пишуть у звичайне невидиме поле, а букви малюємо на аркуші
const flag = document.getElementById('flag');

function startWriting() {
    if (solved.includes(reading.day)) return;
    flag.value = reading.state.typed;
    flag.focus({ preventScroll: true });
    reading.state.writing = true;
    redrawPage();
}

function stopWriting() {
    if (!reading?.state.writing) return;
    reading.state.writing = false;
    redrawPage();
    flag.blur();
}

flag.addEventListener('blur', stopWriting);
flag.addEventListener('input', () => {
    if (!reading?.pages[reading.page].input) return;
    reading.state.typed = flag.value;
    reading.state.miss = null;
    saveWork(reading.day, reading.state);
    redrawPage();
    check(isFull(flag.value, reading.pages[reading.page].length));      // усі клітинки заповнені, тож кажемо й про помилку
});
flag.addEventListener('keydown', event => {
    event.stopPropagation();        // стрілки й решта клавіш тут для тексту
    if (event.key === 'Enter') check(true);
    if (event.key === 'Escape') putBack();
});

async function check(aloud) {
    const note = reading, { typed } = note.state, { length } = note.pages[note.page];
    if (!await isAnswer(note.day, typed, note.answer, length)) {
        if (aloud && reading === note && note.state.typed === typed) sayNo('не сходиться', 0, 0);
        return;
    }
    if (note.state.right) return;
    stopWriting();
    note.state.right = true;
    redraw(note);
    await new Promise(done => setTimeout(done, 1600));      // дати роздивитись обведений флаг
    solve(note.day);
}

function putBack() {
    stopWriting();
    reading = null;
    holding = false;
    openTarget = 0;
    hint.textContent = 'озирнись, візьми коробку або записку';
}

const flat = new THREE.Euler(-Math.PI / 2, 0, 0, 'YXZ');
const restTurn = new THREE.Quaternion();
const heldTurn = new THREE.Quaternion();
const flip = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI);
const held = new THREE.Vector3();

// Записка летить зі столу до очей і дорогою перевертається текстом до нас
function placeNote(note, index) {
    const [x, z, turn] = (camera.aspect < 1 ? NARROW : WIDE)[index];
    const t = ease(note.lift);
    const wiggle = Math.sin(note.shake * 18) * note.shake * 0.12;
    flat.y = turn + wiggle;
    restTurn.setFromEuler(flat);
    note.group.position.set(x, 0, z);
    note.group.quaternion.copy(restTurn);
    if (t > 0) {
        camera.getWorldDirection(held).multiplyScalar(reach(0.74, 0.98)).add(camera.position);
        heldTurn.copy(camera.quaternion).multiply(flip);
        note.group.position.lerp(held, t);
        note.group.position.y += Math.sin(t * Math.PI) * 0.6;
        note.group.quaternion.slerp(heldTurn, t);
    }
    // Верхній аркуш від'їжджає вбік і лягає під низ стосика, назад — так само
    const count = note.sheets.length;
    note.sheets.forEach((sheet, i) => {
        const gone = ease(THREE.MathUtils.clamp(note.turn - i, 0, 1));
        const swing = Math.sin(gone * Math.PI);
        const order = i - note.turn + (gone >= 0.5 ? count : 0);
        const messy = Math.sin(i * 2.4 + note.day);         // стосик складений недбало
        const spread = i ? 1 - 0.93 * t : 0;
        sheet.scale.z = 1 - 0.9 * t;                        // у руках аркуші рівніші, інакше нижні протикають верхній
        sheet.position.set(messy * 0.17 * spread + swing * 1.2, Math.cos(i * 1.9) * 0.13 * spread, ((count - 1 - i) * (1 - t) + order * t) * 0.016);
        sheet.rotation.z = messy * 0.2 * spread - swing * 0.16;
        for (const mesh of sheet.children) mesh.material.emissiveIntensity = 0.42 * t;
    });
}

// ---------- Керування ----------
const raycaster = new THREE.Raycaster();
let press = null;
let hover = null;                   // останній рух миші, ще не перевірений

function aim(event) {
    const point = new THREE.Vector2(event.clientX / canvas.clientWidth * 2 - 1, 1 - event.clientY / canvas.clientHeight * 2);
    raycaster.setFromCamera(point, camera);
}

function itemAt(event) {
    aim(event);
    const [hit] = raycaster.intersectObjects([box, ...notes.map(note => note.group)], true);
    if (!hit) return null;
    return notes.find(note => note.group === hit.object.parent.parent) ?? box;
}

function drag(x, y) {
    if (holding) {
        turnBox(x * BOX_SPEED, y * BOX_SPEED);
        return;
    }
    look.goalYaw -= x * LOOK_SPEED;
    look.goalTilt = THREE.MathUtils.clamp(look.goalTilt + y * LOOK_SPEED, TILT_MIN, TILT_MAX);
}

canvas.addEventListener('pointerdown', event => {
    if (!event.isPrimary || playing) return;
    canvas.setPointerCapture(event.pointerId);
    press = { startX: event.clientX, startY: event.clientY, x: event.clientX, y: event.clientY, time: event.timeStamp, speedX: 0, speedY: 0, moved: false };
    // Торкнулись — рух одразу зупиняється під пальцем
    look.goalYaw = look.yaw;
    look.goalTilt = look.tilt;
    boxGoal.copy(boxTurn);
});

canvas.addEventListener('pointermove', event => {
    if (!event.isPrimary) return;
    if (!press) {
        hover = event;
        return;
    }
    if (Math.hypot(event.clientX - press.startX, event.clientY - press.startY) >= TAP_SLOP) press.moved = true;
    if (press.moved && !reading) {
        const x = event.clientX - press.x, y = event.clientY - press.y;
        const passed = Math.max(event.timeStamp - press.time, 1) / 1000;
        // Швидкість згладжуємо, бо окремі події миші приходять нерівно
        press.speedX += (x / passed - press.speedX) * 0.35;
        press.speedY += (y / passed - press.speedY) * 0.35;
        drag(x, y);
    }
    press.time = event.timeStamp;
    press.x = event.clientX;
    press.y = event.clientY;
});

canvas.addEventListener('pointerup', event => {
    if (!event.isPrimary || !press) return;
    const tapped = !press.moved;
    // Якщо палець постояв перед тим, як відпустити, докручувати не треба
    if (!tapped && !reading && event.timeStamp - press.time < 80) {
        const limit = speed => THREE.MathUtils.clamp(speed, -900, 900) * THROW;
        drag(limit(press.speedX), limit(press.speedY));
    }
    press = null;
    if (!tapped) return;
    const point = reading ? pointAt(event) : null;
    if (point) return tapPage(point);           // щоб покласти записку, тапають повз неї
    const item = itemAt(event);
    if (reading || (holding && item !== box)) putBack();
    else if (item === box) tapBox();
    else if (item) tapNote(item);
});
canvas.addEventListener('pointercancel', () => { press = null; });
// Після дотику браузер шле ще й mousedown, і той забирав би фокус із поля флага
canvas.addEventListener('mousedown', event => event.preventDefault());

canvas.addEventListener('wheel', event => {
    event.preventDefault();
    if (!ready || playing) return;
    // Firefox рахує рядками, решта пікселями. Тачпад шле багато дрібних подій, миша кілька великих
    const pixels = event.deltaMode === WheelEvent.DOM_DELTA_LINE ? event.deltaY * 33 : event.deltaY;
    goalZoom = THREE.MathUtils.clamp(goalZoom + THREE.MathUtils.clamp(pixels, -120, 120) * 0.001, 1, ZOOM_MAX);
}, { passive: false });

addEventListener('keydown', event => {
    if (!ready || playing) return;
    const move = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key];
    if (event.key === 'Escape') putBack();
    if (!move) return;
    event.preventDefault();
    if (reading) return turnPage(move[0]);
    // Стрілка вправо відводить камеру вправо, а коробку крутить туди ж
    if (holding) drag(move[0] * 60, move[1] * 60);
    else drag(-move[0] * 90, -move[1] * 60);
});

function addKey(label, action) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label;
    button.addEventListener('click', action);
    keys.append(button);
}

// ---------- Коробка міняє вигляд ----------
const days = NOTES.map(note => note.day);
let solved = loadSolved(days);
let next = null;                    // обіцянка: наступна модель і звук
let playing = null;                 // сцена, що йде зараз
const screen = createScreen(renderer);
const HOVER = new THREE.Vector3(0, 2.6, 0);
const front = new THREE.Quaternion();
const hovering = new THREE.Quaternion();
const lean = new THREE.Euler(0, 0, 0, 'XYZ');

// ---------- Фоновий звук ----------
const moods = new Map();            // стадія → обіцянка її фону
let touched = false;                // до першого дотику браузер звуку не дає

function loadMood(number) {
    if (!moods.has(number)) moods.set(number, renderSound('ambience', number).catch(error => { console.warn(error); return null; }));
    return moods.get(number);
}

async function startAmbience(seconds) {
    const number = stage;
    const channels = await loadMood(number);
    // Поки фон рахувався, могла початись сцена або змінитись стадія
    if (channels && number === stage && !(playing?.clock && !playing.switched)) {
        playAmbience(channels, seconds);
        if (document.hidden) levelAmbience(0, 0.1);
    }
}

// Камін зрідка тріскає: спалах, іскри й звук стаються разом. Часом поліно тріскає двічі-тричі поспіль
let nextSnap = 5, again = 0;

function crackle(time) {
    if (time < nextSnap || playing || reducedMotion || document.hidden) return;
    const power = again ? 0.15 + 0.3 * Math.random() : 0.3 + 0.7 * Math.random() ** 2;
    snap(power);
    playSnap(power);
    again = again ? again - 1 : Math.floor(Math.random() * 2.6);
    nextSnap = time + (again ? 0.09 + 0.25 * Math.random() : 6 + 10 * Math.random());
}

// Фон порахований ще під час завантаження, тож звучить одразу. Якщо торкнулись до першого кадру, починаємо з ним
function firstTouch() {
    wakeAudio();
    if (touched) return;
    touched = true;
    if (ready) startAmbience(1);
}
// Миша дозволяє звук уже натисканням, палець — лише відпусканням
for (const type of ['pointerdown', 'pointerup', 'keydown']) addEventListener(type, firstTouch);
document.addEventListener('visibilitychange', () => {
    if (!playing) levelAmbience(document.hidden ? 0 : 1, 0.6);
});

// Те, що з'являється після останньої загадки. Без нього сцена теж працює, тому помилка нічого не спиняє
let finale = null;                  // обіцянка функції, що все показує
let built = null;                   // кімната

function loadFinale() {
    finale ??= import('./box-finale.js').then(({ load }) => load({ ...built, box, howOpen: () => opened })).catch(error => { console.warn(error); finale = null; return () => {}; });
    return finale;
}

// Готує модель коробки до сцени
function dress(gltf) {
    const model = gltf.scene;
    const lid = model.getObjectByName('Lid');
    const side = { value: 0 };
    const cracks = new Set();       // матеріали, де світяться тріщини й сигіли
    model.scale.setScalar(SCALE);
    model.position.y = -MIDDLE;
    model.traverse(object => {
        if (!object.isMesh) return;
        object.castShadow = object.receiveShadow = true;
        if (object.material.emissiveMap) cracks.add(object.material);
        object.material.onBeforeCompile = shader => {
            dissolve(shader, side);
            shader.uniforms.heldGlow = heldGlow;
            shader.fragmentShader = 'uniform float heldGlow;\n' + shader.fragmentShader.replace(
                '#include <emissivemap_fragment>',
                '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * heldGlow;',
            );
        };
        if (object.material.map) object.material.map.anisotropy = 8;     // інакше малюнок на кришці під кутом мутний
    });
    model.updateMatrixWorld(true);
    return {
        model, lid, side, cracks,
        lidRest: lid.position.clone(),
        key: model.getObjectByName('WindingKey'),
        horns: Math.max(new THREE.Box3().setFromObject(model).max.y - 0.95, 0),
    };
}

function undress({ model }) {
    box.remove(model);
    model.traverse(object => {
        if (!object.isMesh) return;
        object.geometry.dispose();
        for (const value of Object.values(object.material)) if (value?.isTexture) value.dispose();
        object.material.dispose();
    });
}

const loadBody = async number => dress(await new GLTFLoader().loadAsync(MODELS[number]));

// Модель, шейдери, текстури й звук — наперед, щоб сцена почалась одразу й не смикалась
function prepareNext() {
    if (stage === LAST) return null;
    next ??= (async number => {
        const [coming, music, key] = await Promise.all([
            loadBody(number),
            reducedMotion ? null : renderSound('track', number).catch(error => { console.warn(error); return null; }),
            reducedMotion ? null : loadWinding(),
            number === LAST ? loadFinale() : null,
        ]);
        await renderer.compileAsync(coming.model, camera, scene);
        if (number === LAST) await renderer.compileAsync(scene, camera);
        const textures = new Set();
        coming.model.traverse(object => {
            if (object.isMesh) for (const value of Object.values(object.material)) if (value?.isTexture) textures.add(value);
        });
        for (const texture of textures) {
            renderer.initTexture(texture);
            await new Promise(requestAnimationFrame);
        }
        await screen.prepare();
        return { coming, music, key, number };
    })(stage + 1).catch(error => {
        next = null;                // не вийшло (немає мережі чи файлу) — наступного разу спробуємо знову
        throw error;
    });
    return next;
}

// Загадку розгадано. Прогрес пишемо до сцени: якщо закрити сторінку посеред неї, коробка вже буде нова.
// Викликати з обробника дотику чи клавіші, інакше браузер не дасть звуку
async function solve(day) {
    if (playing || solved.includes(day)) return;
    playing = { waiting: true };
    wakeAudio();
    solved = [...solved, day];
    saveSolved(solved);
    putBack();
    hint.textContent = '';
    try {
        const { coming, music, key, number } = await prepareNext();
        while (boxLift > 0 || opened > 0 || notes.some(note => note.lift > 0)) await new Promise(requestAnimationFrame);
        coming.side.value = 1;
        tall.value = 1.7 + coming.horns;
        box.add(coming.model);
        coming.model.visible = !reducedMotion;
        // Крутимо найкоротшим шляхом до погляду спереду
        look.goalYaw = Math.round(look.yaw / (Math.PI * 2)) * Math.PI * 2;
        look.goalTilt = 0.2;
        stopAmbience(TIMES.music);  // фон тане, поки заводять ключ
        loadMood(number);
        writeThought(NOTES.find(note => note.day === day).thought ?? '');
        goalZoom = 1;
        playing = { coming, number, slices: glitchSlices(number), clock: reducedMotion ? fadeOnly() : startClock(music, key) };
    } catch (error) {
        console.error(error);
        playing = null;
        hint.classList.add('error');
        hint.textContent = 'щось зламалось, онови сторінку';
    }
}

// Слова не розриваємо між рядками, а літери трохи скачуть, як у щоденнику
function writeThought(text) {
    const line = document.createElement('div');
    text.split(' ').forEach((word, i) => {
        const span = document.createElement('span');
        for (const letter of word) {
            const mark = document.createElement('i');
            mark.textContent = letter;
            mark.style.transform = `translateY(${(Math.random() - 0.5) * 0.1}em) rotate(${(Math.random() - 0.5) * 9}deg)`;
            span.append(mark);
        }
        line.append(i ? ' ' : '', span);
    });
    thought.replaceChildren(line);
}

// Без руху на прохання системи: лише темрява й нова коробка
function fadeOnly() {
    const began = performance.now();
    return () => TIMES.dark + (performance.now() - began) / 1000;
}

function switchBody() {
    const { coming, number } = playing;
    undress(body);
    body = coming;
    body.side.value = 0;
    body.model.visible = true;
    grown.value = 0;
    stage = number;
    if (stage === LAST) loadFinale().then(show => show());
    next = null;
    Object.assign(look, { yaw: 0, goalYaw: 0, tilt: REST_TILT, goalTilt: REST_TILT });
    resize();                       // роги вищі, кадр трохи інший
    playing.switched = true;
    hint.textContent = thought.textContent;     // для програм читання з екрана
    if (touched) setTimeout(startAmbience, (TIMES.reveal - TIMES.dark) * 1000, 4);
}

// Коробка в сцені переходу: зі столу до очей, дном догори під ключ, тоді зависає над вівтарем
function placeFlying(now) {
    placeInFront(now.rise);
    const small = box.scale.x;
    front.copy(camera.quaternion).multiply(hovering.setFromEuler(lean.set(-1.28 * now.bottom + 0.2, (Math.PI + 0.35) * now.bottom + now.jerk, now.jerk * 1.3)));
    box.quaternion.slerp(front, now.rise);
    box.position.lerp(held.copy(HOVER).setY(HOVER.y + 0.07 * Math.sin(now.spin * 1.7)), now.away);
    box.scale.setScalar(small + (1 - small) * now.away);
    hovering.setFromAxisAngle(upright, now.spin - 0.25);
    box.quaternion.slerp(hovering, now.away);
    if (now.slice) {
        box.position.x += (now.slice.seed - 0.5) * 0.7 * now.slice.power;
        box.rotateZ((now.slice.seed - 0.5) * 0.6 * now.slice.power);
    }
    for (const { key } of [body, playing.coming]) key.rotation.y = -now.key;
}

// ---------- Кадри ----------
let burn = null;
let refreshShadows = null;
let snap = null;                    // тріск поліна в каміні
const heldGlow = { value: 0 };      // у руках коробка ледь світиться власним кольором, інакше в темряві її не роздивитись
let ready = false;                  // перший кадр уже на екрані

function resize() {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    const narrow = camera.aspect < 1;
    camera.fov = narrow ? 46 : 35;
    // Камера відступає рівно настільки, щоб вівтар (на телефоні — записки) влазив вшир.
    // Далі 12 не можна: там камін, і камера пройшла б крізь нього
    const halfWidth = narrow ? 1.65 : 4.3;
    distance = Math.min(Math.max(narrow ? 10 : 11.8, halfWidth / (Math.tan(camera.fov * Math.PI / 360) * camera.aspect) + 1.5), 12);
    target.y = (narrow ? -1.1 : -1.25) + body.horns * 0.5;
    restY = target.y;
    forward = narrow ? 0.9 : 0.4;
    camera.updateProjectionMatrix();
}

function update(seconds, time) {
    let now = null;                 // мить сцени переходу
    if (playing?.clock) {
        now = cue(playing.clock(), playing.slices);
        if (now.switched && !playing.switched) switchBody();
        thought.classList.toggle('visible', now.thinking);
        if (now.over) {
            playing = now = null;
            putBack();
            prepareSoon();
        }
    }
    const flying = now && !now.switched ? now : null;
    const follow = reducedMotion ? 1 : 1 - Math.exp(-FOLLOW * seconds);
    look.yaw += (look.goalYaw - look.yaw) * follow;
    look.tilt += (look.goalTilt - look.tilt) * follow;
    zoom += (goalZoom - zoom) * follow;
    boxTurn.slerp(boxGoal, follow);

    const side = Math.sin(look.yaw), front = Math.cos(look.yaw);
    target.x = side * forward;
    target.y = restY + (flying ? 2.3 * flying.rise + (0.55 + playing.coming.horns * 0.3) * flying.away : 0);
    target.z = front * forward;
    // Позаду вівтаря камін: там відійти можна лише до нього
    const behind = -front * Math.cos(look.tilt);
    const space = behind > 0 ? (WALL + target.z) / behind : Infinity;
    const away = Math.max(Math.min(distance * zoom, space), distance) * (flying ? 1 - 0.24 * flying.away : 1);
    camera.position.set(side * Math.cos(look.tilt), Math.sin(look.tilt), front * Math.cos(look.tilt)).multiplyScalar(away).add(target);
    camera.lookAt(target);
    camera.updateMatrixWorld();

    const step = duration => reducedMotion ? 1 : seconds / duration;
    opened = approach(opened, openTarget, step(OPEN_SECONDS));
    placeLid();
    rattle = approach(rattle, 0, step(0.5));
    boxLift = approach(boxLift, holding ? 1 : 0, step(LIFT_SECONDS));
    placeBox();
    if (flying) placeFlying(flying);
    notes.forEach((note, index) => {
        note.lift = approach(note.lift, note === reading ? 1 : 0, step(LIFT_SECONDS));
        note.shake = approach(note.shake, 0, step(0.6));
        note.turn = approach(note.turn, note.page, step(TURN_SECONDS));
        if (note.lift === 0) note.page = note.turn = 0;
        placeNote(note, index);
    });
    // Не більше однієї сторінки за кадр, інакше щосекунди був би помітний ривок
    notes.some(note => note.countdown.show(note.opensAt - Date.now()));
    // Миша шле рухи частіше за кадри, а перевіряти кожен дорого
    if (hover) canvas.classList.toggle('over-item', Boolean(reading || itemAt(hover)));
    hover = null;
    const rise = flying ? flying.rise : ease(boxLift);
    contact.material.opacity = 1 - rise;
    heldGlow.value = flying ? 0.3 * rise * (1 - 0.5 * flying.away) : 0.3 * boxLift;
    const beat = reducedMotion ? 3 : time;
    // Тріщини дихають у такт із пентаграмою
    for (const { cracks } of flying ? [body, playing.coming] : [body]) {
        for (const material of cracks) material.emissiveIntensity = 1.6 + 0.9 * Math.sin(beat * 1.1);
    }
    const growing = flying ? Math.sin(flying.grow * Math.PI) : 0;
    grown.value = flying ? flying.grow : 0;
    inner.intensity = part(opened, 0, 0.7) * (5 + Math.sin(beat * 3.1)) + growing * 5;
    inner.position.y = opened ? 0.1 : 0;
    innerGlow.material.opacity = part(opened, 0.1, 1) * (0.75 + 0.12 * Math.sin(beat * 3.1));
    if (flying?.slice) {
        // У глюці старий і новий вигляд миготять
        body.model.visible = flying.slice.seed < 0.45;
        playing.coming.model.visible = !body.model.visible;
        grown.value = body.model.visible ? 0 : 1;
    }
    box.updateMatrixWorld();
    boxInverse.value.copy(box.matrixWorld).invert();
    crackle(time);
    burn(beat, look.yaw, flying ? Math.min(flying.away, 1) * (0.35 + 0.65 * flying.grow) : 0);
    // Річ у руках їде за камерою, тож і тінь від неї теж
    if (itemsMoving() || boxLift > 0 || reading || playing) refreshShadows();
    return now;
}

// Поки щось рухається, малюємо на повній частоті екрана: з обмеженням рух смикався б
function isMoving() {
    return Boolean(press) || Boolean(playing) || rattle > 0 || Math.abs(goalZoom - zoom) > 0.0005
        || Math.abs(look.goalYaw - look.yaw) + Math.abs(look.goalTilt - look.tilt) > 0.0005
        || itemsMoving();
}

// Коли рухається лише камера, тіні ті самі, і перемальовувати їх не треба
function itemsMoving() {
    return (holding && boxTurn.angleTo(boxGoal) > 0.001)
        || opened !== openTarget
        || boxLift !== Number(holding)
        || notes.some(note => note.shake > 0 || note.turn !== note.page || note.lift !== Number(note === reading));
}

// Якщо пристрій не встигає, трохи зменшуємо чіткість: плавність важливіша
const SLOW_FRAME = 22;              // мс
let measured = 0;
let measuredTime = 0;

function keepSmooth(passed) {
    if (passed > 200) return;       // вкладка була у фоні
    measured++;
    measuredTime += passed;
    if (measured < 25) return;
    if (measuredTime / measured > SLOW_FRAME && sharpness > 0.8) {
        sharpness = Math.max(sharpness * 0.85, 0.8);
        renderer.setPixelRatio(sharpness);
    }
    measured = measuredTime = 0;
}

async function start() {
    // Шрифти потрібні до малювання записок і шпалер. Без них малюємо запасним, але не зависаємо
    const fonts = Promise.all([
        document.fonts.load('italic 500 40px "Bodoni Moda"', 'Tsakh'),
        document.fonts.load('600 40px "Grenze Gotisch"', '27'),
        document.fonts.load('600 40px "Caveat"', '0123456789: до відкриття дні'),
    ]).catch(console.warn);
    let head;
    stage = solved.length;
    loadMood(stage);
    [body, head] = await Promise.all([
        loadBody(stage),
        new GLTFLoader().loadAsync(HEAD),
        Promise.race([fonts, new Promise(done => setTimeout(done, 4000))]),
    ]);

    built = buildRoom(head.scene, renderer);
    ({ burn, refreshShadows, snap, candles } = built);
    scene.add(built.room);

    box.add(body.model);
    if (stage === LAST) (await loadFinale())();

    buildNotes();
    addEventListener('resize', resize);
    resize();

    // Перший кадр найдовший: відеокарта готує шейдери й текстури. Колесико ховаємо лише після нього
    update(0, performance.now() / 1000);
    refreshShadows();
    await renderer.compileAsync(scene, camera);
    renderer.render(scene, camera);
    await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
    // Звук теж має бути готовий, але довго через нього не чекаємо
    await Promise.race([loadMood(stage), new Promise(done => setTimeout(done, 3000))]);
    ready = true;
    document.body.classList.remove('loading');
    if (touched) startAmbience(1);
    else if (navigator.getAutoplayPolicy?.('audiocontext') === 'allowed') firstTouch();     // Firefox може дозволяти звук і без дотику
    putBack();
    addKey('Коробка', tapBox);
    for (const note of notes) addKey(`Записка, ${note.day} грудня`, () => tapNote(note));
    prepareSoon();

    let previous = performance.now();
    renderer.setAnimationLoop(now => {
        const passed = now - previous;
        const moving = isMoving();
        if (passed < 1000 / FPS - 2 && !moving) return;
        previous = now;
        if (moving) keepSmooth(passed);
        const moment = update(Math.min(passed / 1000, 0.1), now / 1000);
        renderer.render(scene, camera);
        if (moment) screen.draw({ power: moment.slice?.power, seed: moment.slice?.seed, dark: moment.dark });
    });
}

// Наступний вигляд вантажимо заздалегідь, якщо є що розгадувати
function prepareSoon() {
    if (testing || notes.some(note => isDue(note) && !solved.includes(note.day))) setTimeout(() => prepareNext()?.catch(console.warn), 1500);
}

// Для перевірки на своєму комп'ютері: /box?stage=0…4 ставить прогрес, а клавіша N розгадує наступну загадку
if (testing) {
    const wanted = new URLSearchParams(location.search).get('stage');
    if (/^[0-4]$/.test(wanted)) {
        solved = days.slice(0, Number(wanted));
        saveSolved(solved);
        forgetWork();
        for (const note of notes) note.state = loadWork(note.day);
        history.replaceState(null, '', location.pathname);
    }
    addEventListener('keydown', event => {
        const day = days.find(day => !solved.includes(day));
        if (event.code === 'KeyN' && ready && day) solve(day);
    });
}

start().catch(error => {
    console.error(error);
    document.body.classList.remove('loading');
    hint.classList.add('error');
    hint.textContent = 'коробка не завантажилась, онови сторінку';
});
