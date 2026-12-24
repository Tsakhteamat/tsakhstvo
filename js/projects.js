// Сторінка проєктів. Спільне (фон, тема, мова) — у js/app.js, він підключений раніше.
// Проєкти лежать у data/projects.json: назва, напис, голова-стікер, відео, скріни й тексти (story), для чужого проєкту ще owner, для проєкту з власною сторінкою page. Новий проєкт — ще один запис там
// і його кольори в css/projects.css.

const list = document.getElementById('projects');
const world = document.getElementById('world');
const floor = document.querySelector('.floor');
const worldVideo = document.getElementById('world-video');
const shotList = document.getElementById('shots');
const shotDialog = document.getElementById('shot-dialog');
const shotFull = document.getElementById('shot-full');
const FULL = 'polygon(0px 0px, 100% 0px, 100% 100%, 0px 100%)';

let windows = [];        // { project, link, name, video }
let current = null;      // вікно, чий світ відкритий
let shotIndex = 0;
let closeTimer = 0;

function createImage(src, width, height) {
    const image = document.createElement('img');
    Object.assign(image, { src, width, height, alt: '' });
    return image;
}

// Напис проєкту з images/projects/titles.svg. Кілька символів — це кадри, які CSS міняє по колу
const SVG = 'http://www.w3.org/2000/svg';

function createTitle(project) {
    const { title } = project;
    const svg = document.createElementNS(SVG, 'svg');
    svg.setAttribute('class', 'title-art');
    svg.setAttribute('viewBox', `0 0 ${title.width} ${title.height}`);
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', project.name);
    for (const symbol of title.symbols) {
        const use = document.createElementNS(SVG, 'use');
        use.setAttribute('href', 'images/projects/titles.svg#' + symbol);
        svg.append(use);
    }
    return svg;
}

// ---------- Вікна ----------
function createWindow(project) {
    const item = document.createElement('li');
    const link = document.createElement('a');
    const view = document.createElement('span');
    const video = document.createElement('video');
    const name = document.createElement('span');
    const head = createImage(project.head, 416, 320);

    link.className = 'window';
    link.href = '#' + project.id;
    link.dataset.world = project.id;
    view.className = 'window-view';
    name.className = 'window-name';
    head.className = 'window-head';
    Object.assign(video, { src: project.video, poster: project.poster, muted: true, loop: true, playsInline: true, preload: 'none' });

    view.append(video);
    link.append(view, name, head);
    item.append(link);
    document.getElementById('windows').append(item);

    link.addEventListener('click', (event) => {
        if (event.ctrlKey || event.metaKey || event.shiftKey) return;   // нова вкладка працює як завжди
        event.preventDefault();
        history.pushState({ fromList: true }, '', link.hash);
        syncWorld();
    });
    return { project, link, name, video };
}

// ---------- Черга відео ----------
// Грає одне вікно за раз, щоб не гріти комп: по TURN секунд кожне з тих, що видно, а під курсором — одразу
const TURN = 7;
let playing = null;
let turnStarted = 0;

function isVisible(link) {
    const box = link.firstChild.getBoundingClientRect();
    return Math.min(box.bottom, innerHeight) - Math.max(box.top, 0) > box.height * .6;
}

function play(item) {
    if (item === playing) return;
    playing?.video.pause();
    playing = item;
    turnStarted = performance.now();
    for (const other of windows) other.video.classList.toggle('is-active', other === item);
    item?.video.play().catch(() => {});   // заощадження батареї може заборонити відтворення: лишиться постер
}

function nextTurn() {
    if (current || reducedMotion) return;
    const hovered = windows.find((item) => item.link.matches(':hover, :focus-visible'));
    if (hovered) return play(hovered);
    const visible = windows.filter((item) => isVisible(item.link));
    const place = visible.indexOf(playing);
    if (place === -1 || performance.now() - turnStarted > TURN * 1000) {
        play(visible[(place + 1) % visible.length] || null);
    }
}

// ---------- Світ на весь екран ----------
// Форма вікна в пікселях екрана: з неї світ виростає і в неї ж складається
function windowShape(link) {
    const box = link.firstChild.getBoundingClientRect();
    const points = getComputedStyle(link).getPropertyValue('--shape').match(/-?[\d.]+/g).map(Number);
    const corners = [];
    for (let i = 0; i < points.length; i += 2) {
        corners.push(`${box.left + box.width * points[i] / 100}px ${box.top + box.height * points[i + 1] / 100}px`);
    }
    return `polygon(${corners.join(', ')})`;
}

function openWorld(item) {
    const { project, link } = item;
    clearTimeout(closeTimer);
    play(null);
    current = item;
    world.dataset.world = project.id;
    floor.dataset.world = project.id;   // підлога бере кольори проєкту
    worldVideo.hidden = project.videoInside === false;   // відео лише у вікні, всередині одразу напис і текст
    if (worldVideo.hidden) {
        worldVideo.removeAttribute('src');
    } else {
        worldVideo.poster = project.poster;
        worldVideo.src = project.video;
    }
    shotList.replaceChildren(...project.shots.map((shot, index) => {
        const cell = document.createElement('li');
        const button = document.createElement('button');
        cell.style.setProperty('--ratio', shot.width / shot.height);
        button.type = 'button';
        button.className = 'shot';
        button.append(createImage(shot.src, shot.width, shot.height));
        button.addEventListener('click', () => {
            showShot(index);
            shotDialog.showModal();
        });
        cell.append(button);
        return cell;
    }));
    translate();

    world.style.clipPath = windowShape(link);
    world.hidden = false;
    world.scrollTop = 0;
    world.getBoundingClientRect();   // фіксує початкову форму, щоб перехід мав звідки рости
    world.style.clipPath = FULL;
    world.classList.add('is-open');
    root.style.overflow = 'hidden';
    list.inert = true;
    world.focus({ preventScroll: true });
    if (!reducedMotion && !worldVideo.hidden) worldVideo.play().catch(() => {});
}

function closeWorld() {
    const { link } = current;
    current = null;
    if (shotDialog.open) shotDialog.close();
    world.classList.remove('is-open');
    delete floor.dataset.world;
    world.style.clipPath = windowShape(link);
    worldVideo.pause();
    root.style.overflow = '';
    list.inert = false;
    link.focus({ preventScroll: true });
    closeTimer = setTimeout(() => { world.hidden = true; }, reducedMotion ? 0 : 600);
}

// Відкритий світ записаний в адресі (/projects#td3ma): працює «назад» і можна кинути посилання на проєкт
function syncWorld() {
    const item = windows.find(({ link }) => link.hash === location.hash) || null;
    if (item === current) return;
    if (current) closeWorld();
    if (item) openWorld(item);
}

function leaveWorld() {
    if (history.state?.fromList) {
        history.back();
    } else {                             // зайшли одразу за посиланням, «назад» вивело б із сайту
        history.replaceState(null, '', location.pathname);
        syncWorld();
    }
}

document.getElementById('world-close').addEventListener('click', leaveWorld);
window.addEventListener('popstate', syncWorld);

// ---------- Галерея ----------
function showShot(index) {
    const { shots } = current.project;
    shotIndex = (index + shots.length) % shots.length;
    const shot = shots[shotIndex];
    shotFull.src = shot.src;
    shotFull.alt = localized(shot.alt);
    document.getElementById('shot-count').textContent = `${shotIndex + 1} / ${shots.length}`;
}

document.getElementById('shot-prev').addEventListener('click', () => showShot(shotIndex - 1));
document.getElementById('shot-next').addEventListener('click', () => showShot(shotIndex + 1));
document.getElementById('shot-close').addEventListener('click', () => shotDialog.close());
shotDialog.addEventListener('click', (event) => {
    if (event.target === shotDialog || event.target === shotFull) shotDialog.close();
});

document.addEventListener('keydown', (event) => {
    if (shotDialog.open) {               // Esc закриває скрін сам, світ лишається
        if (event.key === 'ArrowLeft') showShot(shotIndex - 1);
        if (event.key === 'ArrowRight') showShot(shotIndex + 1);
    } else if (event.key === 'Escape' && current) {
        leaveWorld();
    }
});

// ---------- Мова ----------
function translate() {
    for (const { project, name } of windows) {
        name.replaceChildren(createTitle(project));
        if (project.owner) {
            const owner = document.createElement('span');
            owner.className = 'window-owner';
            owner.textContent = localized(project.owner);
            name.append(owner);
        }
    }
    if (!current) return;
    document.getElementById('world-name').replaceChildren(createTitle(current.project));
    const owner = document.getElementById('world-owner');
    owner.hidden = !current.project.owner;
    owner.textContent = current.project.owner ? localized(current.project.owner) : '';
    const page = document.getElementById('world-page');
    page.hidden = !current.project.page;
    if (current.project.page) {
        page.href = current.project.page.href;
        page.textContent = localized(current.project.page.text);
    }
    for (const paragraph of world.querySelectorAll('[data-story]')) {
        const { story } = current.project;
        const part = paragraph.dataset.story;
        paragraph.textContent = !story ? text('storyStub') : story[part] ? localized(story[part]) : '';
        // у чужого проєкту є лише «моя роль», у своїх її немає
        const isEmpty = story ? !story[part] : part === 'role';
        paragraph.hidden = isEmpty;
        paragraph.previousElementSibling.hidden = isEmpty;
    }
    [...shotList.querySelectorAll('img')].forEach((image, index) => {
        image.alt = localized(current.project.shots[index].alt);
    });
}
langHooks.push(translate);

// ---------- Запуск ----------
fetch('data/projects.json')
    .then((response) => {
        if (!response.ok) throw new Error(`data/projects.json: ${response.status}`);
        return response.json();
    })
    .then((projects) => {
        windows = projects.map(createWindow);
        if (reducedMotion) for (const { video } of windows) video.classList.add('is-active');
        translate();
        syncWorld();
        nextTurn();
        setInterval(nextTurn, 300);
    })
    .catch((error) => {
        console.error('Проєкти не завантажились:', error);
        document.getElementById('projects-error').hidden = false;
    });
