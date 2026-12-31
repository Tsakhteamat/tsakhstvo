// Сцена з коробкою: завантаження, записки, керування й кадри. Простір — у box-room.js, малюнки — у box-textures.js
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { buildRoom, buildReflections } from './box-room.js';
import { blankPage, countdownPage, glowDot, notePage } from './box-textures.js';
import { forgetWork, loadSolved, loadWork, saveSolved, saveWork } from './box-progress.js';
import { chatPage, chatsPage, cutPage, drawCipher, evidenceAt, flagPage, gatherPage, giftPage, goatPage, housePage, isAnswer, isFull, lettersOf, riddlePage, roomPage, searchPage, sendPage } from './box-search.js';
import { TIMES } from './box-music.js';
import { RISE, boxInverse, createScreen, cue, dissolve, glitchSlices, grown, levelAmbience, loadWinding, playAmbience, playFear, playHeart, playSnap, playWhisper, loadFear, loadWhisper, renderSound, startClock, stopAmbience, tall, wakeAudio } from './box-scene.js';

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
    {
        day: 31,
        pages: [
            { text: 'мені прийшов подарок від справжнього санти!! не від того шо в рекламі, а від мого, з рогами. він один мені відповідав.\nв коробці кинжал, красівий, з камінчиком. сказав це мені за те шо я чемна, і скоро пойму для кого він' },
            giftPage,
            { text: 'сиділа балакала з справжнім сантой, і тут в двері заходить ше один. красний, з мішком, каже хо-хо-хо. фейковий. справжній же от, сидить біля мене.\nми зразу домовились. якшо фейкового вбить, то подарків не буде ні в кого. так буде чесно' },
            cutPage,
            gatherPage,
        ],
        answer: '4cf1ae6ea4298e6e0500da77851fc318a99e38e29ac2f9cb9a99534e07a08812',
        thought: 'тепер подарків не буде ні в кого',
    },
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
        if (stage === LAST) {
            openTarget = openTarget ? 0 : 1;
            // Відкриту нахиляємо до себе, щоб було видно, що всередині
            if (openTarget) boxGoal.copy(camera.quaternion).multiply(twist.setFromAxisAngle(across.set(1, 0, 0), 0.95));
        }
        else {
            rattle = 1;
            hint.textContent = 'коробка не відкривається';
        }
        return;
    }
    holding = true;
    boxTurn.copy(box.quaternion);
    boxGoal.copy(boxTurn);
    if (openTarget) boxGoal.copy(camera.quaternion).multiply(twist.setFromAxisAngle(across.set(1, 0, 0), 0.95));      // уже відкрита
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

let addLetter = null;               // кладе в коробку ще одну записку, див. loadFinale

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
    const fill = note => {
        // Згори лежить аркуш із відліком, решта стосиком під ним
        note.papers = (note.pages ?? []).map((page, i, all) => notePage(note.day * 10 + i, page, i > 0, i < all.length - 1));
        note.state.right = solved.includes(note.day);
        redraw(note);
        note.sheets = (note.pages ?? Array(note.blanks).fill(null)).map((page, i) => {
            const sheet = new THREE.Group();
            sheet.add(side(geometry, i ? blank : note.cover ?? note.countdown.texture));
            if (page) sheet.add(side(backGeometry, note.papers[i].texture));
            note.group.add(sheet);
            return sheet;
        });
        scene.add(note.group);
    };
    for (const note of notes) {
        note.countdown = countdownPage(note.day);
        note.countdown.show(note.opensAt - Date.now());
        fill(note);
    }
    addLetter = letter => {
        const note = { ...letter, state: loadWork(letter.day), page: 0, turn: 0, group: new THREE.Group(), lift: 0, shake: 0 };
        note.state.typed = cellsOnly(note.state.typed, note.pages[0].length);
        note.group.visible = false;
        fill(note);
        note.state.right = note.state.found.has(READ);
        redraw(note);
        notes.push(note);
    };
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
    const { title, text, says } = reading.pages[reading.page];
    hint.textContent = [title, text, says].filter(Boolean).join('. ');
}

function turnPage(step) {
    const page = THREE.MathUtils.clamp(reading.page + step, 0, reading.pages.length - 1);
    if (page === reading.page) return;
    stopWriting();
    reading.page = page;
    redrawPage();                   // на попередньому аркуші могли щось змінити
    readAloud();
    hush();
    const { opens } = reading.pages[page];
    if (opens && !opens.seen) {
        opens.seen = true;
        opening = setTimeout(() => think(opens), 1300);
    }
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
    else if (page.words) pickWord(page, x, y);
    else if (page.input) startWriting();
}

// Палець веде по аркушу: ріже або тягне шматок
function dragOnPage(event) {
    const page = reading.pages[reading.page];
    if (!page.swipe) return;
    const point = pointAt(event), from = press.onPage ?? point;
    press.last = { x: event.clientX, y: event.clientY };
    press.onPage = point ?? press.onPage;
    if (point && page.swipe(reading.state, from, point)) afterDrag(page);
}

function afterDrag(page) {
    const { state, day } = reading;
    redrawPage();
    if (!state.thought) return;
    saveWork(day, state);
    if (page.rips) playFear('rip', 0.52);
    think(state.thought, { after: page.rips && state.thought.dark ? 1300 : 250 });
    hint.textContent = `${page.tell(state)}. ${state.thought.text}`;
    state.thought = null;
    if (page.ready?.(state) && matchMedia('(hover: hover)').matches) startWriting();
}

// ---------- Думки ----------
// Дрібні червоні слова проступають де попало, тремтять і заважають дивитись. Поки вона ріже, лізуть просто під ножиці.
// У кожної думки свій бридкий звук. Зрідка замість думки каша з її літер
const minds = document.getElementById('minds');
const CROWD = 60;                           // більше на екрані не тримаємо
const MUSH = 0.09;                          // яка частка думок стає кашею
let opening = 0, whisperAt = 0, whispered = 0, enlivened = 0;

// left і top у пікселях, life у мілісекундах
function addMind(text, left, top, { life = 1700 + 1700 * Math.random(), size = 0.95 + 0.75 * Math.random() ** 2, mush = false } = {}) {
    if (minds.childElementCount > CROWD) return;
    const line = document.createElement('p');
    line.className = 'mind';
    line.style.cssText = `left:${left}px;top:${top}px;font-size:${size}rem;--tilt:${(Math.random() - 0.5) * 44}deg;--life:${life}ms;--late:${-0.05 * Math.random()}s;--shiver:${0.16 + 0.16 * Math.random()}s`;
    if (mush) line.append(...mashed(text));
    else line.textContent = text;
    minds.append(line);
    line.addEventListener('animationend', event => { if (event.target === line) line.remove(); });
}

// Літери перемішані, двояться й налазять одна на одну, і кожна тремтить сама
function mashed(text) {
    const letters = [...text.replaceAll(/[ .,]/g, '')], count = Math.min(letters.length * 2, 34), wide = count * 0.1;
    return Array.from({ length: count }, () => {
        const letter = document.createElement('span'), far = () => (Math.random() + Math.random() - 1);
        letter.textContent = letters[Math.floor(Math.random() * letters.length)];
        letter.style.cssText = `left:${far() * wide}em;top:${far() * 0.75}em;font-size:${0.8 + 1.1 * Math.random()}em;--tilt:${(Math.random() - 0.5) * 150}deg;--shiver:${0.09 + 0.14 * Math.random()}s`;
        return letter;
    });
}

// Одна й та сама думка завжди звучить однаково, щоб її впізнавали
const voiceOf = text => [...text].reduce((sum, letter) => (sum * 31 + letter.codePointAt(0)) % 9973, 7);

function mutter(text, left, top, { power = 0.3, ...style } = {}) {
    const mush = Math.random() < MUSH, pan = left / innerWidth * 1.8 - 0.9;
    addMind(text, left, top, mush ? { ...style, mush, life: 2300 } : style);
    if (mush) playFear('mush', power * 1.6, { pan });
    else playFear('itch', power, { take: voiceOf(text), pan });
}

const anywhere = () => [innerWidth * (0.04 + 0.92 * Math.random()), innerHeight * (0.05 + 0.9 * Math.random())];

// Розсипати слова по всьому екрану за spread мс, без звуку
function spill(words, count, spread) {
    for (let i = 0; i < count; i++) {
        setTimeout(() => addMind(words[Math.floor(Math.random() * words.length)], ...anywhere(), { mush: Math.random() < MUSH / 2 }), spread * (i / count) ** 1.4 * (0.6 + 0.4 * Math.random()));
    }
}

// Важка думка: важкий звук. after — скільки мс почекати, поки договорить попередній
function think({ text, dark = false }, { after = 0 } = {}) {
    clearTimeout(minds.heavy);
    minds.heavy = setTimeout(() => {
        const pieces = text.split(/[.,] /);
        spill([text, text, ...pieces], dark ? 17 : 9, 1500);
        whisperAt = performance.now() + 2600;           // дрібні поки мовчать
        if (!dark) return;
        playFear('heavy', 0.6);
        minds.classList.add('dark');
        clearTimeout(minds.light);
        minds.light = setTimeout(() => minds.classList.remove('dark'), 2400);      // далі темрява сходить разом зі звуком
    }, after);
}

// Дрібна думка поруч із ним, а коли ріжуть — просто на пунктирі під пальцем
function whisper(words) {
    const text = words[whispered++ % words.length];
    if (press?.last) {
        const { x, y } = press.last;
        return mutter(text, x + (Math.random() - 0.5) * 190, y + (Math.random() - 0.5) * 110, { life: 1500 + 1300 * Math.random(), size: 1.15 + 0.6 * Math.random(), power: 0.42 });
    }
    const x = 90 + 480 * Math.random(), y = 150 + 680 * Math.random();
    const spot = reading.group.localToWorld(new THREE.Vector3((0.5 - x / 768) * 1.05, (0.5 - y / 1024) * 1.4, 0)).project(camera);
    mutter(text, (spot.x + 1) / 2 * innerWidth, (1 - spot.y) / 2 * innerHeight);
}

function hush() {
    clearTimeout(opening);
    clearTimeout(minds.heavy);
    minds.replaceChildren();
    clearTimeout(minds.light);
    minds.classList.remove('dark');
}

// Живі аркуші перемальовуємо самі, хоч їх ніхто не торкається
function enliven(now) {
    const page = reading?.pages[reading.page];
    if (!page?.alive || reading.lift < 0.9) return;
    if (!reducedMotion && now - enlivened > 75) {
        enlivened = now;
        redrawPage();
    }
    const words = page.whispers?.(reading.state);
    if (words && now > whisperAt) {
        whisper(words);
        whisperAt = now + (press ? 420 + 480 * Math.random() : 1700 + 2300 * Math.random());
    }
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
    if (reading.pages[reading.page].ready?.(reading.state) === false) return;      // ще нема чого вписувати
    if (solved.includes(reading.day)) return;
    const page = reading.pages[reading.page], { state } = reading;
    if (page.words) state.at ??= nextGap(state.typed, page.length, 0);
    flag.value = page.words ? '' : state.typed;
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
    const { state } = reading, page = reading.pages[reading.page];
    if (page.words) {
        for (const letter of lettersOf(flag.value, page.length)) typeLetter(page, state, letter);
        flag.value = '';
        return wordsChanged(page, state);
    }
    state.typed = flag.value;
    state.miss = state.wrong = null;
    saveWork(reading.day, state);
    redrawPage();
    check(isFull(flag.value, reading.pages[reading.page].length));      // усі клітинки заповнені, тож кажемо й про помилку
});
flag.addEventListener('keydown', event => {
    event.stopPropagation();        // стрілки й решта клавіш тут для тексту
    if (event.key === 'Enter') check(true);
    if (event.key === 'Escape') putBack();
    const page = reading?.pages[reading.page];
    if (page?.words) moveInWords(page, reading.state, event);
});

// ---------- Фраза зі слів ----------
// Тут кожна клітинка сама по собі: порожня в state.typed записана як '_', state.at — клітинка, куди ляже наступна літера
const GAP = '_';
const cellAt = (typed, i) => (typed[i] ?? GAP) === GAP ? null : typed[i];
const put = (typed, i, letter) => typed.padEnd(i, GAP).slice(0, i) + letter + typed.slice(i + 1);
const isWhole = (typed, length) => typed.length === length && !typed.includes(GAP);
// Збережене могло бути довшим за фразу або з пробілами: лишаємо рівно те, що видно на аркуші
const cellsOnly = (typed, length) => typed.toLowerCase().replace(/[^\p{L}_]/gu, '').slice(0, length);
const wordAt = (page, i) => page.words.findIndex(({ from, count }) => i >= from && i < from + count);

// Найближча порожня клітинка від i, по колу. Усе заповнено — кінець фрази
function nextGap(typed, length, i) {
    for (let step = 0; step < length; step++) if (!cellAt(typed, (i + step) % length)) return (i + step) % length;
    return length;
}

function wipeWord(page, state, row) {
    const { from, count } = page.words[row];
    for (let i = from; i < from + count; i++) {
        state.typed = put(state.typed, i, GAP);
        state.fresh?.delete(i);
    }
    state.wrong?.delete(row);
    state.at = from;
}

// Нову літеру вона шепоче, і та вдирається в аркуш крізь помехи. Закреслене слово спершу стирається цілим
function typeLetter(page, state, letter) {
    if (state.at >= page.length) return;
    const row = wordAt(page, state.at), { from, count } = page.words[row];
    if (state.wrong?.has(row)) wipeWord(page, state, row);
    const i = state.at;
    state.typed = put(state.typed, i, letter);
    state.at = i + 1 < from + count ? i + 1 : nextGap(state.typed, page.length, (i + 1) % page.length);
    // Порожніх нема, але лишились закреслені: беремось за наступне, не чекаючи перевірки
    if (state.at === page.length && state.wrong?.size) state.at = page.words[[...state.wrong].sort((a, b) => (a < row) - (b < row) || a - b)[0]].from;
    (state.fresh ??= new Map()).set(i, performance.now());
    playWhisper(letter);
    playFear('itch', 0.2);
    spill([letter], 5, 260);
}

function wordsChanged(page, state) {
    state.miss = null;
    saveWork(reading.day, state);
    redrawPage();
    if (isWhole(state.typed, page.length)) check(true);
}

// Тапнули по слову: закреслене стирається, в іншому стаємо на літеру під пальцем
function pickWord(page, x, y) {
    const { state, day } = reading, cell = page.cellAt(x, y);
    if (solved.includes(day) || state.right) return;
    if (cell !== null) {
        const row = wordAt(page, cell);
        if (state.wrong?.has(row)) {
            wipeWord(page, state, row);
            saveWork(day, state);
        } else state.at = cell;
    }
    startWriting();
}

function moveInWords(page, state, event) {
    const { at } = state, row = wordAt(page, Math.min(at, page.length - 1));
    if (event.key === 'Backspace' || event.key === 'Delete') {
        event.preventDefault();
        if (state.wrong?.has(row)) wipeWord(page, state, row);
        else {
            const i = event.key === 'Delete' ? at : at - 1;
            if (i < 0 || i >= page.length) return;
            state.typed = put(state.typed, i, GAP);
            state.at = i;
        }
        return wordsChanged(page, state);
    }
    const near = to => page.words[(to + page.words.length) % page.words.length].from;
    const to = { ArrowLeft: at - 1, ArrowRight: at + 1, ArrowUp: near(row - 1), ArrowDown: near(row + 1) }[event.key];
    if (to === undefined) return;
    event.preventDefault();
    state.at = Math.min(Math.max(to, 0), page.length - 1);
    redrawPage();
}

async function check(aloud) {
    const note = reading, { typed } = note.state, { length } = note.pages[note.page];
    if (!await isAnswer(note.day, typed, note.answer, length)) {
        if (!aloud || reading !== note || note.state.typed !== typed) return;
        sayNo('не сходиться', 0, 0);
        const { words } = note.pages[note.page];
        if (!words || !isWhole(typed, length)) return;
        // Кожне слово — відповідь свого дня, тож видно, яке саме хибне
        const letters = lettersOf(typed, length);
        const checked = await Promise.all(words.map(({ day, answer, from, count }) => isAnswer(day, letters.slice(from, from + count), answer ?? NOTES.find(note => note.day === day).answer, count)));
        if (note.state.typed !== typed) return;
        note.state.wrong = new Set(checked.flatMap((right, row) => right ? [] : [row]));
        note.state.at = words[Math.min(...note.state.wrong)].from;     // далі пишемо одразу замість першого хибного
        redraw(note);
        return;
    }
    if (note.state.right) return;
    stopWriting();
    note.state.right = true;
    if (note.rest) note.state.found.add(READ);
    saveWork(note.day, note.state);
    redraw(note);
    await new Promise(done => setTimeout(done, 1600));      // дати роздивитись обведений флаг
    if (note.rest) wakeUp();
    else solve(note.day);
}

// ---------- Подарунок у відкритій коробці ----------
const TAKEN = 1, READ = 2;          // позначки в прогресі листа
let inside = null;                  // те, що повернув js/box-finale.js

// true — тапнули по кинджалу чи листу, а не по самій коробці
function touchInside(event) {
    if (!inside || !holding || opened < 0.9) return false;
    aim(event);
    const [hit] = raycaster.intersectObjects(inside.things, true);
    if (!hit || inside.busy()) return Boolean(hit);
    const letter = notes.find(note => note.rest);
    if (!inside.taken()) {
        inside.take();
        letter.state.found.add(TAKEN);
        saveWork(letter.day, letter.state);
        remember();
    } else {
        reading = letter;
        if (letter.state.right) wakeUp();       // уже прочитано: сон показуємо знову
        else if (matchMedia('(hover: hover)').matches) startWriting();
    }
    return true;
}

// Кинджал підлітає до очей, і вона все згадує: темніє, з пустоти до неї вилазять обриси. Тоді тиша, удар, і він уже встромлений
async function remember() {
    const wait = seconds => new Promise(done => setTimeout(done, seconds * 1000));
    playing = { remembering: true };        // доки згадує, нічого не натиснеш
    hint.textContent = 'кинджал у руці';
    levelAmbience(0.25, 1.5);
    await wait(reducedMotion ? 0.8 : 2.4);
    playFear('rise', 0.75, { exact: true });
    inside.visions.begin(reducedMotion);
    levelAmbience(0, 2);
    const beats = [0.3, 1.9, 3.4, 4.8, 6, 6.8, 7.4, 7.9];
    const pulse = beats.map((at, i) => setTimeout(() => {
        playHeart(0.5 + 0.06 * i);
        if (i > 0 && i < 6) mutter(inside.visions.thoughts[i - 1], ...anywhere(), { power: 0.45, size: 1.3 + 0.7 * Math.random() });
    }, at * 1000));
    await wait(RISE);
    pulse.forEach(clearTimeout);
    // У темряві: коробка вже на столі, а погляд — на вівтар
    minds.replaceChildren();
    inside.strike();
    holding = false;
    boxLift = 0;
    look.goalYaw = look.yaw = -0.62;
    look.goalTilt = look.tilt = 0.5;
    goalZoom = zoom = 1;
    await wait(0.9);                        // мовчить усе, навіть камін
    playFear('stab', 0.42, { exact: true });
    await wait(1.5);
    inside.visions.end();
    levelAmbience(1, 4);
    await wait(2.6);
    playing = null;
    hint.textContent = 'під кинджалом у коробці був лист';
}

// Фраза зійшлась. Свічки гаснуть одна за одною, падає вогонь, лишається саме червоне коло, далі темрява й сон.
// Секунди від фрази, під них зведено звук candles (make_fear.py)
let waking = null;                  // мить, коли почалось
const PUFFS = [0.9, 1.5, 1.95, 2.3, 2.55], FIRE_OUT = 3.1, RED_OUT = 4.7, ASLEEP = 5;
let farFirst = null;                // свічки від найдальшої до найближчої

async function wakeUp() {
    if (waking) return;
    waking = performance.now();
    playing = { waking: true };
    const away = ({ x, z }) => (x - camera.position.x) ** 2 + (z - camera.position.z) ** 2;
    farFirst = [0, 1, 2, 3, 4].sort((a, b) => away(candles[b]) - away(candles[a]));
    wakeAudio();
    stopAmbience(0.5);
    playFear('candles', 0.85, { take: 0, exact: true });
    try {
        const { dream } = await import('./box-dream.js');
        await dream({ after: ASLEEP, quiet: reducedMotion, onDark: () => renderer.setAnimationLoop(null) });
    } catch (error) {
        console.error(error);
        waking = playing = null;
        built.lit.candles.fill(1);
        built.lit.fire = 1;
        hint.classList.add('error');
        hint.textContent = 'щось зламалось, онови сторінку';
    }
}

const secondsAwake = () => (performance.now() - waking) / 1000;

// Повертає, наскільки розгорілось червоне
function goOut() {
    const t = secondsAwake(), { lit } = built;
    PUFFS.forEach((at, i) => { lit.candles[farFirst[i]] = 1 - part(t, at, at + 0.14); });
    lit.fire = (1 - part(t, FIRE_OUT, FIRE_OUT + 0.45)) ** 2;
    if (t >= FIRE_OUT && !playing.snapped) {
        playing.snapped = true;
        snap(1);
    }
    return part(t, FIRE_OUT, RED_OUT);
}

function putBack() {
    stopWriting();
    hush();
    const inBox = reading?.rest;
    reading = null;
    if (inBox && !waking) return;   // лист вертається в коробку, а вона лишається в руках
    holding = false;
    openTarget = 0;
    hint.textContent = 'озирнись, візьми коробку або записку';
}

const flat = new THREE.Euler(-Math.PI / 2, 0, 0, 'YXZ');
const restTurn = new THREE.Quaternion();
const heldTurn = new THREE.Quaternion();
const flip = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI);
const held = new THREE.Vector3();

const ONE = new THREE.Vector3(1, 1, 1);

function layOnTable(note, index) {
    const [x, z, turn] = (camera.aspect < 1 ? NARROW : WIDE)[index];
    flat.y = turn + Math.sin(note.shake * 18) * note.shake * 0.12;
    restTurn.setFromEuler(flat);
    note.group.position.set(x, 0, z);
    note.group.quaternion.copy(restTurn);
}

// Записка летить зі столу до очей і дорогою перевертається текстом до нас
function placeNote(note, index) {
    const t = ease(note.lift);
    if (note.rest) {
        note.rest(note.group);
        note.group.visible = t > 0 || !note.hidden();
        restTurn.copy(note.group.quaternion);
        note.group.scale.lerp(ONE, t);
    } else {
        layOnTable(note, index);
    }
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
    if (reading?.pages[reading.page].swipe) press.onPage = pointAt(event);      // шматок беруть там, де торкнулись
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
    if (reading) dragOnPage(event);
    press.time = event.timeStamp;
    press.x = event.clientX;
    press.y = event.clientY;
});

canvas.addEventListener('pointerup', event => {
    if (!event.isPrimary || !press) return;
    const tapped = !press.moved;
    if (reading?.pages[reading.page].drop?.(reading.state)) afterDrag(reading.pages[reading.page]);
    // Якщо палець постояв перед тим, як відпустити, докручувати не треба
    if (!tapped && !reading && event.timeStamp - press.time < 80) {
        const limit = speed => THREE.MathUtils.clamp(speed, -900, 900) * THROW;
        drag(limit(press.speedX), limit(press.speedY));
    }
    press = null;
    if (!tapped) return;
    const point = reading ? pointAt(event) : null;
    if (point) return tapPage(point);           // щоб покласти записку, тапають повз неї
    if (!reading && touchInside(event)) return;
    const item = itemAt(event);
    if (reading || (holding && item !== box)) putBack();
    else if (item === box) tapBox();
    else if (item) tapNote(item);
});
// Відеокарта інколи губить картинку. Прогрес збережено, тож просто відкриваємо сторінку знову, але не по колу
canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault();
    const times = Number(sessionStorage.getItem('box-lost') ?? 0);
    if (waking || times > 2) return;
    sessionStorage.setItem('box-lost', times + 1);
    setTimeout(() => location.reload(), 600);
});
canvas.addEventListener('pointercancel', () => {
    press = null;
    if (reading?.pages[reading.page].drop?.(reading.state)) afterDrag(reading.pages[reading.page]);
});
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
    finale ??= import('./box-finale.js').then(({ load }) => load({ ...built, box, camera, howOpen: () => opened, taken: loadWork(32).found.has(TAKEN) })).catch(error => { console.warn(error); finale = null; return null; });
    return finale;
}

async function showFinale() {
    const parts = await loadFinale();
    if (!parts || inside) return;
    parts.show();
    addLetter(parts.letter);
    loadWhisper().catch(console.warn);
    import('./box-dream.js').then(({ prepare }) => prepare()).catch(console.warn);
    inside = parts;
    inside.things = [parts.dagger, notes.at(-1).group];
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
    if (stage === LAST) showFinale();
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
    notes.some(note => note.countdown?.show(note.opensAt - Date.now()));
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
    inner.intensity = part(opened, 0, 0.7) * (2.2 + 0.4 * Math.sin(beat * 3.1)) + growing * 5;
    inner.position.y = opened ? 1 : 0;      // над тканиною, на якій лежить подарунок
    innerGlow.material.opacity = part(opened, 0.1, 1) * (0.75 + 0.12 * Math.sin(beat * 3.1));
    if (waking) {
        inner.intensity *= built.lit.fire;
        innerGlow.material.opacity *= built.lit.fire;
    }
    if (flying?.slice) {
        // У глюці старий і новий вигляд миготять
        body.model.visible = flying.slice.seed < 0.45;
        playing.coming.model.visible = !body.model.visible;
        grown.value = body.model.visible ? 0 : 1;
    }
    box.updateMatrixWorld();
    boxInverse.value.copy(box.matrixWorld).invert();
    crackle(time);
    burn(beat, look.yaw, waking ? goOut() : flying ? Math.min(flying.away, 1) * (0.35 + 0.65 * flying.grow) : 0);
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
        || Boolean(inside?.busy())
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
    buildNotes();
    if (stage === LAST) await showFinale();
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
    if (stage === LAST || notes.some(note => isDue(note) && note.pages.some(page => page.whispers))) loadFear().catch(console.warn);

    let previous = performance.now();
    renderer.setAnimationLoop(now => {
        const passed = now - previous;
        const moving = isMoving();
        if (passed < 1000 / FPS - 2 && !moving) return;
        previous = now;
        if (moving) keepSmooth(passed);
        enliven(now);
        const moment = update(Math.min(passed / 1000, 0.1), now / 1000);
        renderer.render(scene, camera);
        if (waking) screen.draw({ dark: secondsAwake() < RED_OUT ? 0 : 1 });
        else if (moment) screen.draw({ power: moment.slice?.power, seed: moment.slice?.seed, dark: moment.dark });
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
