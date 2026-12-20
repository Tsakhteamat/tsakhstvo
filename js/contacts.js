// Сторінка контактів. Спільне (фон, тема, мова) — у js/app.js, він підключений раніше.

// Viber: плитка відкриває віконце з QR-кодом; закривається кнопкою, Esc або кліком повз віконце
const viberDialog = document.getElementById('viber-dialog');

// Закриваємо після короткої анімації зникнення (див. .is-closing у css/styles.css)
function closeViber() {
    if (!viberDialog.open || viberDialog.classList.contains('is-closing')) return;
    viberDialog.classList.add('is-closing');
    const finish = () => {
        if (!viberDialog.classList.contains('is-closing')) return;
        viberDialog.classList.remove('is-closing');
        viberDialog.close();
    };
    viberDialog.addEventListener('animationend', finish, { once: true });
    setTimeout(finish, 300);   // запасний варіант, якщо анімація не дограла (вкладка у фоні тощо)
}

document.getElementById('viber-open').addEventListener('click', () => viberDialog.showModal());
document.getElementById('viber-close').addEventListener('click', closeViber);

viberDialog.addEventListener('click', (event) => {
    if (event.target === viberDialog) closeViber();   // клік по затемненню навколо, а не по вмісту
});

// Esc закриває віконце миттєво; перехоплюємо, щоб і тут була анімація
viberDialog.addEventListener('cancel', (event) => {
    event.preventDefault();
    closeViber();
});
