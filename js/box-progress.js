// Прогрес живе в цьому браузері: на іншому пристрої коробка знову звичайна.
// { solved: [дні], work: { день: { found: [номери доказів], typed: 'що вписано' } } }
const KEY = 'box';

function read() {
    try {
        const saved = JSON.parse(localStorage.getItem(KEY));
        return saved && typeof saved === 'object' ? saved : {};
    } catch {
        return {};                  // сховище закрите або зіпсоване — починаємо спочатку
    }
}

function write(part) {
    try {
        localStorage.setItem(KEY, JSON.stringify({ ...read(), ...part }));
    } catch (error) {
        console.warn('Прогрес не зберігся', error);
    }
}

export function loadSolved(days) {
    const { solved } = read();
    return Array.isArray(solved) ? days.filter(day => solved.includes(day)) : [];
}

export const saveSolved = solved => write({ solved });

export function loadWork(day) {
    const work = read().work?.[day];
    return {
        found: new Set(Array.isArray(work?.found) ? work.found : []),
        typed: typeof work?.typed === 'string' ? work.typed : '',
    };
}

export const saveWork = (day, { found, typed }) => write({ work: { ...read().work, [day]: { found: [...found], typed } } });

export const forgetWork = () => write({ work: {} });
