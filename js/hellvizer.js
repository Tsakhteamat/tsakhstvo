// Сторінка Hellvizer. Спільне (фон, тема, мова) — у js/app.js, він підключений раніше.
// Українські тексти вже є в розмітці, тому без data/hellvizer.json сторінка лишається робочою.

const REPO = 'Tsakhteamat/hellvizer';
const download = document.getElementById('download');
const size = document.getElementById('size');

let content = null;
let release = { version: '0.3.0-alpha.5', megabytes: 3.7 };   // запасна, та сама, що в розмітці

function translate() {
    if (!content) return;
    for (const element of document.querySelectorAll('[data-text]')) {
        element.textContent = localized(content.texts[element.dataset.text]);
    }
    for (const image of document.querySelectorAll('[data-alt]')) {
        image.alt = localized(content.alts[image.dataset.alt]);
    }
    size.textContent = localized(content.texts.size)
        .replace('{version}', release.version)
        .replace('{size}', release.megabytes.toLocaleString(root.lang, { maximumFractionDigits: 1 }));
}
langHooks.push(translate);

fetch('data/hellvizer.json')
    .then((response) => {
        if (!response.ok) throw new Error(`data/hellvizer.json: ${response.status}`);
        return response.json();
    })
    .then((data) => {
        content = data;
        showTips(data.tips);
        translate();
    })
    .catch((error) => console.error('Переклади не завантажились:', error));

// ---------- Остання версія ----------
// Якщо GitHub не відповів або у випуску немає інсталятора, кнопка веде на запасну версію
fetch(`https://api.github.com/repos/${REPO}/releases/latest`)
    .then((response) => {
        if (!response.ok) throw new Error(`GitHub: ${response.status}`);
        return response.json();
    })
    .then(({ tag_name: tag, assets }) => {
        const file = assets.find(({ name }) => name.endsWith('.exe'));
        if (!file?.browser_download_url.startsWith(`https://github.com/${REPO}/releases/download/`)) {
            throw new Error('у випуску немає інсталятора');
        }
        download.href = file.browser_download_url;
        release = { version: tag.replace(/^v/, ''), megabytes: file.size / 1024 / 1024 };
        translate();
    })
    .catch((error) => console.warn('Останню версію не вдалося дізнатись:', error));
