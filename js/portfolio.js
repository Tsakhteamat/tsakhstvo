// Портфоліо: відео й теги беруться з data/videos.json, як каталог у лабках.
// Спільне (фон, тема, мова) — у js/app.js, він підключений раніше.

const tagFilter = document.getElementById('tag-filter');
const activeFilters = document.getElementById('active-filters');
const videoGrid = document.getElementById('video-grid');
const videoEmpty = document.getElementById('video-empty');
const videoDialog = document.getElementById('video-dialog');
const videoPlayer = document.getElementById('video-player');

// Порядок рядків фільтра: спершу для чого відео, потім музика, потім решта
const TAG_GROUPS = ['type', 'music', 'extra'];

// Група з'являється лише тоді, коли вибраний тег, від якого вона залежить: автори музики — тільки для едітів
const GROUP_REQUIRES = { music: 'edit' };

function groupAvailable(group) {
    const required = GROUP_REQUIRES[group];
    return !required || selectedTags.has(required);
}

let catalog = { tags: {}, videos: [] };
const selectedTags = new Set();
let openVideo = null;   // відео, відкрите у віконці (щоб перекласти його при зміні мови)

function tagName(key) {
    const tag = catalog.tags[key];
    return tag ? tag[root.lang] : key;
}

// Нічого не вибрано — все; інакше лише відео, де є кожен вибраний тег
function visibleVideos() {
    return catalog.videos.filter((video) => [...selectedTags].every((tag) => video.tags.includes(tag)));
}

// ---------- Фільтр ----------
// Лінійні іконки тегів, у тому ж стилі, що й на сторінці контактів.
// Тег у videos.json може назвати свою іконку ("icon"); інакше береться іконка групи, а далі — звичайна бирка
const TAG_ICONS = {
    film: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 4v16M17 4v16M3 9h4M3 15h4M17 9h4M17 15h4"/>',
    scissors: '<circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M20 4 8.1 15.9M14.5 14.5 20 20M8.1 8.1 12 12"/>',
    megaphone: '<path d="M3 10v4l13 5V5L3 10Z"/><path d="M7 15.5V19a1 1 0 0 0 1 1h2M20 9v6"/>',
    note: '<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    mashup: '<circle cx="9" cy="12" r="6"/><circle cx="15" cy="12" r="6"/>',
    chip: '<rect x="6" y="6" width="12" height="12" rx="2"/><path d="M10 10h4v4h-4ZM9 3v3M15 3v3M9 18v3M15 18v3M3 9h3M3 15h3M18 9h3M18 15h3"/>',
    star: '<path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-2.9-5.6 2.9 1.1-6.2L3 9.6l6.2-.9Z"/>',
    tag: '<path d="M3 12V4a1 1 0 0 1 1-1h8l9 9-9 9Z"/><circle cx="7.5" cy="7.5" r="1"/>',
    cross: '<path d="M6 6l12 12M18 6 6 18"/>',
};
const GROUP_ICONS = { music: 'note' };

// Теги, які на картці відео показуються першими й виділяються
const CARD_MARKED_TAGS = ['best', 'old'];

function iconSvg(name) {
    return `<svg class="tag-icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${TAG_ICONS[name] || TAG_ICONS.tag}</svg>`;
}

function tagIcon(key) {
    const tag = catalog.tags[key] || {};
    return iconSvg(tag.icon || GROUP_ICONS[tag.group] || 'tag');
}

function tagButton(key, className) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = className;
    button.dataset.tag = key;
    button.innerHTML = tagIcon(key);
    const name = document.createElement('span');
    name.textContent = tagName(key);
    button.appendChild(name);
    return button;
}

function toggleTag(key) {
    if (selectedTags.has(key)) selectedTags.delete(key);
    else selectedTags.add(key);
    // Зняли «едіт» — знімаємо й авторів, бо їхній рядок зникає
    for (const tag of [...selectedTags]) {
        if (!groupAvailable(catalog.tags[tag]?.group)) selectedTags.delete(tag);
    }
    renderFilter();
    renderGrid();
}

const shownGroups = new Set();
let filterRendered = false;   // при першому показі сторінки рядки не анімуємо

// Перемальовуємо фільтр і повертаємо фокус на ту саму кнопку, щоб з клавіатури не губитись
function renderFilter() {
    const focused = document.activeElement?.closest?.('[data-tag]');
    const focusSelector = focused ? `.${focused.classList[0]}[data-tag="${CSS.escape(focused.dataset.tag)}"]` : null;

    tagFilter.replaceChildren();
    for (const group of TAG_GROUPS) {
        const keys = Object.keys(catalog.tags).filter((key) => catalog.tags[key].group === group);
        if (keys.length === 0 || !groupAvailable(group)) {
            shownGroups.delete(group);
            continue;
        }
        const row = document.createElement('div');
        row.className = 'tag-row';
        // Рядок, що щойно з'явився, плавно виїжджає; при наступних перемальовуваннях — без анімації
        if (filterRendered && !shownGroups.has(group)) row.classList.add('is-new');
        shownGroups.add(group);
        for (const key of keys) {
            const button = tagButton(key, 'tag-toggle');
            button.setAttribute('aria-pressed', selectedTags.has(key));
            button.addEventListener('click', () => toggleTag(key));
            row.appendChild(button);
        }
        tagFilter.appendChild(row);
    }
    renderActiveFilters();
    filterRendered = true;

    if (focusSelector) document.querySelector(focusSelector)?.focus();
}

// Поле «активні фільтри»: вибрані теги з хрестиком (тап прибирає тег) і «скинути все»
function renderActiveFilters() {
    const label = document.createElement('span');
    label.className = 'active-label';
    label.textContent = text('activeFilters');
    activeFilters.replaceChildren(label);

    if (selectedTags.size === 0) {
        const none = document.createElement('span');
        none.className = 'active-none';
        none.textContent = text('noFilters');
        activeFilters.appendChild(none);
        return;
    }

    for (const key of selectedTags) {
        const chip = tagButton(key, 'active-tag');
        chip.insertAdjacentHTML('beforeend', iconSvg('cross'));
        chip.setAttribute('aria-label', `${text('removeTag')}: ${tagName(key)}`);
        chip.addEventListener('click', () => toggleTag(key));
        activeFilters.appendChild(chip);
    }

    const reset = document.createElement('button');
    reset.type = 'button';
    reset.className = 'qr-action tag-reset';
    reset.textContent = text('resetTags');
    reset.addEventListener('click', () => {
        selectedTags.clear();
        renderFilter();
        renderGrid();
    });
    activeFilters.appendChild(reset);
}

// ---------- Сітка ----------
// Прев'ю грає, лише поки на картку наведена миша (або на ній фокус з клавіатури).
// На телефоні наведення немає, тож там видно постер, а тап одразу відкриває відео
function startPreview(preview) {
    preview.play().catch(() => {});   // браузер може не дати запустити — тоді лишається постер
}

// Зупиняємо й повертаємо постер, щоб картка знову виглядала як до наведення
function stopPreview(preview) {
    preview.pause();
    preview.currentTime = 0;
    preview.load();
}

function renderGrid() {
    videoGrid.replaceChildren();

    const videos = visibleVideos();
    videoEmpty.hidden = videos.length > 0;

    for (const video of videos) {
        const item = document.createElement('li');
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'video-card';
        button.setAttribute('aria-haspopup', 'dialog');

        const preview = document.createElement('video');
        preview.className = 'video-preview';
        preview.src = video.preview;
        preview.poster = video.poster;
        preview.muted = true;
        preview.loop = true;
        preview.playsInline = true;
        preview.preload = 'none';
        preview.setAttribute('aria-hidden', 'true');

        const title = document.createElement('span');
        title.className = 'video-card-title';
        title.textContent = video.title[root.lang];

        // Теги відео під назвою, щоб видно було, що це, ще до відкриття
        const tags = document.createElement('span');
        tags.className = 'video-card-tags';
        // «найкращі» і «старе» йдуть першими й виділені іконкою, решта — приглушеним текстом
        const marked = CARD_MARKED_TAGS.filter((key) => video.tags.includes(key));
        for (const key of [...marked, ...video.tags.filter((key) => !marked.includes(key))]) {
            const tag = document.createElement('span');
            if (marked.includes(key)) {
                tag.className = `card-tag-marked card-tag-${key}`;
                tag.innerHTML = tagIcon(key);
                tag.append(tagName(key));
            } else {
                tag.textContent = tagName(key);
            }
            tags.appendChild(tag);
        }

        const caption = document.createElement('span');
        caption.className = 'video-card-caption';
        caption.append(title, tags);

        button.append(preview, caption);
        button.addEventListener('click', () => showVideo(video));
        button.addEventListener('pointerenter', (event) => {
            if (event.pointerType === 'mouse') startPreview(preview);
        });
        button.addEventListener('pointerleave', () => stopPreview(preview));
        button.addEventListener('focus', () => {
            if (button.matches(':focus-visible')) startPreview(preview);   // фокус з клавіатури, а не від кліку
        });
        button.addEventListener('blur', () => stopPreview(preview));
        item.appendChild(button);
        videoGrid.appendChild(item);
    }
}

// ---------- Віконце з відео ----------
function fillDialog(video) {
    document.getElementById('video-title').textContent = video.title[root.lang];
    const description = document.getElementById('video-description');
    description.textContent = video.description[root.lang];
    description.hidden = description.textContent === '';   // не в усіх відео є опис
    const tagList = document.getElementById('video-tags');
    tagList.replaceChildren(...video.tags.map((key) => {
        const item = document.createElement('li');
        item.textContent = tagName(key);
        return item;
    }));
}

function showVideo(video) {
    openVideo = video;
    fillDialog(video);
    if (video.youtube) {
        // youtube-nocookie: YouTube не ставить кукі, поки відео не запустили
        const frame = document.createElement('iframe');
        frame.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(video.youtube)}?autoplay=1&rel=0`;
        frame.title = video.title[root.lang];
        frame.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
        frame.allowFullscreen = true;
        videoPlayer.replaceChildren(frame);
    } else if (video.video) {
        // Поки відео нема на YouTube, граємо власний файл з R2 (media.tsakhstvo.xyz)
        const player = document.createElement('video');
        player.src = video.video;
        player.poster = video.poster;
        player.controls = true;
        player.autoplay = true;
        player.playsInline = true;
        // Файл ще не залитий або не відкрився — показуємо ту саму заглушку, а не биту рамку плеєра
        player.addEventListener('error', () => {
            const placeholder = document.createElement('p');
            placeholder.className = 'video-placeholder';
            placeholder.textContent = text('videoSoon');
            videoPlayer.replaceChildren(placeholder);
        });
        videoPlayer.replaceChildren(player);
    } else {
        // Заглушка, поки відео ще ніде не залите
        const placeholder = document.createElement('p');
        placeholder.className = 'video-placeholder';
        placeholder.textContent = text('videoSoon');
        videoPlayer.replaceChildren(placeholder);
    }
    videoDialog.showModal();
}

// Закриваємо після короткої анімації, як віконце Viber; плеєр прибираємо, щоб звук не грав далі
function closeVideo() {
    if (!videoDialog.open || videoDialog.classList.contains('is-closing')) return;
    videoDialog.classList.add('is-closing');
    const finish = () => {
        if (!videoDialog.classList.contains('is-closing')) return;
        videoDialog.classList.remove('is-closing');
        videoDialog.close();
        videoPlayer.replaceChildren();
        openVideo = null;
    };
    videoDialog.addEventListener('animationend', finish, { once: true });
    setTimeout(finish, 300);
}

document.getElementById('video-close').addEventListener('click', closeVideo);

videoDialog.addEventListener('click', (event) => {
    if (event.target === videoDialog) closeVideo();
});

videoDialog.addEventListener('cancel', (event) => {
    event.preventDefault();
    closeVideo();
});

// ---------- Мова й завантаження ----------
langHooks.push(() => {
    if (catalog.videos.length === 0) return;
    renderFilter();
    renderGrid();
    if (openVideo) fillDialog(openVideo);
});

fetch('data/videos.json')
    .then((response) => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        return response.json();
    })
    .then((data) => {
        catalog = data;
        // Теги з "default": true (наприклад, «найкращі») увімкнені одразу при відкритті сторінки
        for (const [key, tag] of Object.entries(catalog.tags)) {
            if (tag.default) selectedTags.add(key);
        }
        renderFilter();
        renderGrid();
    })
    .catch((error) => {
        console.error('Не вдалося завантажити data/videos.json:', error);
        videoEmpty.textContent = text('loadError');
        videoEmpty.hidden = false;
    });
