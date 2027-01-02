// Живе демо на сторінці Hellvizer. Віджет лежить у прозорій рамці поверх першого екрана, як у програмі
// над робочим столом: його видно й можна тягнути по всій сцені, а повз нього сторінка клікається як звичайно.
// Поки демо вантажиться (або якщо не завантажилось), на його місці лишається скрін.
(() => {
    const shot = document.getElementById('demo-shot');
    const hero = document.querySelector('.viz-hero');
    // вужчим полотно не буває, а крила з налаштуваннями ще ширші, тому на телефоні демо зменшується цілком
    const SMALLEST = 510, WINGS = 656;
    const LEAST_HEIGHT = 600; // щоб вміщались відкриті налаштування
    const GLOW = 14, FOLD = 450;

    const frame = document.createElement('iframe');
    frame.className = 'viz-demo';
    frame.title = 'Hellvizer';
    frame.allow = 'autoplay; fullscreen';
    frame.style.visibility = 'hidden';

    let box = { scale: 1, w: 0, h: 0, slot: null };
    function layout() {
        const place = shot.getBoundingClientRect(), top = place.top + scrollY, left = place.left + scrollX;
        const width = root.clientWidth, scale = Math.min(1, place.width / SMALLEST, width / WINGS);
        const bottom = place.bottom + scrollY;   // нижче лишається місце для підказок
        box = {
            scale, w: width / scale, h: Math.max(bottom / scale + 8, LEAST_HEIGHT),
            slot: { x: left / scale, y: top / scale, w: place.width / scale, h: place.height / scale },
        };
        Object.assign(frame.style, { width: box.w + 'px', height: box.h + 'px', transform: `scale(${scale})` });
    }

    // видно й клікається лише сам віджет
    let now = null, timer = null;
    function clip(rect) {
        frame.style.clipPath = rect
            ? `inset(${rect.y - GLOW}px ${box.w - rect.x - rect.w - GLOW}px ${box.h - rect.y - rect.h - GLOW}px ${rect.x - GLOW}px)`
            : 'none';
    }

    // ---------- Підказки ----------
    const tips = document.getElementById('tips');
    const line = document.getElementById('tip');
    const bars = document.getElementById('tip-bars');
    const touch = matchMedia('(hover: none)').matches;
    let list = [{ id: 'sound', at: ['#speaker'] }], current = 0, soundOn = false, ready = false;

    window.showTips = (more) => {
        list = [list[0], ...more.filter((tip) => !(tip.mouse && touch))];
        bars.replaceChildren(...list.map(() => document.createElement('i')));
        tell();
    };
    function tell() {
        const tip = list[current];
        if (tip.id === 'sound') {
            // перша підказка ще й вмикає звук
            const button = document.createElement('button');
            button.type = 'button';
            button.textContent = text(soundOn ? 'soundOff' : 'soundOn');
            button.addEventListener('click', () => frame.contentWindow.demo.toggleSound());
            line.replaceChildren(button);
        } else line.textContent = localized(touch && tip.touch || tip.text);
        [...bars.children].forEach((bar, i) => { bar.className = ['on', 'near'][Math.abs(i - current)] || ''; });
        document.getElementById('tip-prev').setAttribute('aria-label', text('shotPrev'));
        document.getElementById('tip-next').setAttribute('aria-label', text('shotNext'));
    }
    function turn(step) {
        current = (current + step + list.length) % list.length;
        tell();
        // на віджеті блимає те, про що підказка
        if (ready) frame.contentWindow.demo.point(list[current].at);
    }
    document.getElementById('tip-prev').addEventListener('click', () => turn(-1));
    document.getElementById('tip-next').addEventListener('click', () => turn(1));
    langHooks.push(tell);
    tell();

    // пальцем підказки гортаються змахом
    let swipe = null;
    tips.addEventListener('touchstart', (e) => { swipe = e.touches[0]; }, { passive: true });
    tips.addEventListener('touchend', (e) => {
        const dx = e.changedTouches[0].clientX - swipe.clientX, dy = e.changedTouches[0].clientY - swipe.clientY;
        if (Math.abs(dx) > 40 && Math.abs(dx) > 2 * Math.abs(dy)) turn(dx < 0 ? 1 : -1);
    });

    // картка стоїть під віджетом, по його середині, і не вилазить за край сторінки
    function follow(rect, glide) {
        const { scale } = box, page = root.clientWidth;
        const width = Math.min(480, page - 32), middle = (rect.x + rect.w / 2) * scale;
        tips.classList.toggle('glide', glide);
        Object.assign(tips.style, {
            width: width + 'px',
            left: Math.max(16, Math.min(page - 16 - width, middle - width / 2)) + 'px',
            top: (rect.y + rect.h) * scale + 12 + 'px',
        });
    }

    window.hellvizerStage = {
        measure: () => box,
        hits(rect) {
            clearTimeout(timer);
            if (!rect) { now = null; return clip(null); }
            const next = { x: rect[0], y: rect[1], w: rect[2], h: rect[3] };
            follow(next, !!now && (now.w !== next.w || now.h !== next.h));
            if (now) {
                // доки віджет розгортається чи складається, видно і старе, і нове місце
                const x = Math.min(now.x, next.x), y = Math.min(now.y, next.y);
                clip({ x, y, w: Math.max(now.x + now.w, next.x + next.w) - x, h: Math.max(now.y + now.h, next.y + next.h) - y });
                timer = setTimeout(() => clip(next), FOLD);
            } else clip(next);
            now = next;
        },
        // музика починається, коли цей проміс виконано: бари ростуть уже на очах
        async ready() {
            clearTimeout(giveUp);
            ready = true;
            relayout();
            await hideShot();
            reveal();
            new IntersectionObserver(([entry]) => frame.contentWindow.demo.setVisible(entry.isIntersecting)).observe(hero);
        },
        sound(on) { soundOn = on; tell(); },
    };

    // ---------- Завантаження ----------
    const loading = document.getElementById('demo-loading');
    function setLoading(on) {
        loading.toggleAttribute('hidden', !on);
        shot.parentElement.classList.toggle('loading', on);
    }
    // ---------- Поява ----------
    // Скрін із кружечком гасне, на його місці від тонкої смужки посередині розкривається віджет,
    // а з-під нього виїжджає картка підказок
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const OPEN = { duration: still ? 0 : 650, easing: 'cubic-bezier(.2, .8, .2, 1)', fill: 'backwards' };
    async function hideShot() {
        await shot.parentElement.animate([{ opacity: 1 }, { opacity: 0 }], { duration: still ? 0 : 250, easing: 'ease-in' }).finished;
        shot.style.visibility = 'hidden';
        setLoading(false);
    }
    function reveal() {
        frame.style.visibility = '';
        tips.hidden = false;
        if (now) {
            const right = box.w - now.x - now.w, middle = now.y + now.h / 2;
            const line = `inset(${middle - 2}px ${right + now.w * .3}px ${box.h - middle - 2}px ${now.x + now.w * .3}px)`;
            const wide = `inset(${middle - 2}px ${right}px ${box.h - middle - 2}px ${now.x}px)`;
            frame.animate([
                { clipPath: line, filter: 'brightness(3)' },
                { clipPath: wide, filter: 'brightness(3)', offset: .3 },
                { clipPath: frame.style.clipPath, filter: 'brightness(1)' },
            ], OPEN);
        }
        tips.animate([
            { opacity: 0, transform: 'translateY(-2rem)' },
            { opacity: 1, transform: 'none' },
        ], { ...OPEN, duration: still ? 0 : 350, delay: still ? 0 : 450 });
    }
    setLoading(true);
    const giveUp = setTimeout(() => setLoading(false), 20000);   // не вийшло — лишається звичайний скрін

    layout();
    frame.src = 'demo/hellvizer/index.html';
    tips.before(frame);   // картка підказок лежить над рамкою
    const watch = new ResizeObserver(relayout);
    watch.observe(hero);
    addEventListener('resize', relayout);
    // шрифт міг зсунути скрін, не змінивши розміру рамки, тому віджету кажемо окремо
    function relayout() {
        layout();
        if (ready) frame.contentWindow.demo.replace();
    }
    document.fonts.ready.then(relayout);
})();
