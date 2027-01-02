// What is new in each version, the oldest first. `weight` is how much the version matters, and the height of
// its bar on the page "Що нового" (settings.js): 1 small fixes, 2 new features, 3 a big one.
// A fix says what was broken and that it is fixed, a new thing what it does; plainly, without images.
// `go` is the word next to a change that takes the user to it (GO in settings.js).
const CHANGELOG = [
  { version: '0.3.0-alpha.1', weight: 3, changes: [
    { name: 'Форми віджета', text: 'Панель, Полотно й Крила.', go: 'look' },
    { name: 'Формати', text: 'Віджет, міні-бар, вікно й весь екран.' },
    { name: 'Плеєр', text: 'Грає музику з твоїх папок. Є пошук, альбоми, улюблене й черга.' },
    { name: 'Теми', text: 'Чотири готові, можна зробити свою.', go: 'look' },
    { name: 'Реакція на удари', text: 'Бочку, снейр і хети визначає нейромережа. Найточніше на брейкорі, на інших жанрах може помилятись.' },
    { name: 'Автооновлення', text: 'Коли є нова версія, на віджеті з’являється «Оновити».' },
  ] },
  { version: '0.3.0-alpha.2', weight: 1, changes: [
    { name: 'Вибір папки при встановленні', text: 'Інсталятор не брав папку, вибрану через «Огляд», і ставив програму в стару. Пофікшено.' },
  ] },
  { version: '0.3.0-alpha.3', weight: 2, changes: [
    { name: 'Обкладинки', text: 'Після перемикання треку лишалась стара обкладинка. Пофікшено.' },
    { name: 'Перемотка в міні-барі', text: 'У тонку смужку було важко влучити мишкою. Тепер перемотка працює по всьому візуалу.', go: 'mini' },
    { name: 'Переміщення міні-бару', text: 'Тягнеться за крапки зліва.', go: 'mini' },
    { name: 'Ширина міні-бару', text: 'Міняється, якщо потягнути за правий край.', go: 'mini' },
    { name: 'Кнопки вікна', text: 'Міні-бар, вікно, весь екран і хрестик тепер у рядку зверху. Він з’являється, коли наводиш мишку.' },
    { name: 'Хрестик', text: 'Ховає програму в трей, а не закриває. Змінити можна в «Інше».', go: 'other' },
    { name: 'Музика й налаштування', text: 'Відкриваються кнопками з нотою і шестернею.' },
  ] },
  { version: '0.3.0-alpha.4', weight: 2, changes: [
    { name: 'Навушники', text: 'Після підключення навушників візуал переставав реагувати на звук. Пофікшено.' },
    { name: 'Налаштування скидались', text: 'Після закриття чи відкриття музики вони вертались на початок. Пофікшено.' },
    { name: 'Вікно й весь екран', text: 'Новий вигляд: кнопки разом по центру, лінія треку під ними. Музика висувається зліва, налаштування справа.' },
    { name: 'Червона тема', text: 'Стандартна тема тепер червона, Blood. Стара фіолетова лишилась і називається Violet.', go: 'look' },
    { name: 'Фон меню', text: 'Чорний, ледь помітний або кольоровий. Вибирається в «Розширено».', go: 'look' },
    { name: 'Прозорість у вікні', text: 'Прозорість фону тепер діє й у вікні.', go: 'look' },
  ] },
  { version: '0.3.0-alpha.5', weight: 1, changes: [
    { name: '«Що нового» й «Оновити»', text: 'У вікні й на весь екран ці кнопки не натискались. Пофікшено.' },
    { name: 'Старі версії в «Що нового»', text: 'У вікні й у Крилах до перших версій не можна було докрутити. Тепер працює коліщатко мишки.' },
  ] },
];
const WEIGHTS = { 1: 'Дрібні виправлення', 2: 'Нові можливості', 3: 'Велике оновлення' };

// How high a version stands, in rows of a picture h rows high. Four rows stay free: two for the cap over it, and
// up to two that lie past the edge of the canvas when its height is not a whole number of pixels (pixels.js)
const barHeight = (weight, h) => Math.round((h - 4) * [0, 0.23, 0.6, 1][weight]);

// A version as a few bars of the visual with their caps. Like there, the color follows the height, so only a big
// version gets to the last ones. grown(i): 0..1, how much of bar i is up; color: one for all of it, null = the ramp
function paintVersion(x, w, h, weight, { ramp, cap, color = null, grown = () => 1 }) {
  x.clearRect(0, 0, w, h);
  for (let i = 0; i * 3 + 2 < w; i++) { // the last column can be cut off too
    const top = Math.max(1, Math.round(barHeight(weight, h) * grown(i)));
    for (let y = 0; y < top; y++) {
      x.fillStyle = color || ramp[Math.min(ramp.length - 1, Math.floor(y / barHeight(3, h) * ramp.length))];
      x.fillRect(i * 3, h - 1 - y, 2, 1);
    }
    if (weight) { x.fillStyle = cap; x.fillRect(i * 3, h - 2 - top, 2, 1); }
  }
}

if (typeof module !== 'undefined') module.exports = { CHANGELOG, WEIGHTS, barHeight, paintVersion };
