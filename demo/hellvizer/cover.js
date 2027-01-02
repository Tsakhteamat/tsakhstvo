// The cover of the current track. Without one a pixel vinyl in the theme's colors spins in its place.
const Cover = (() => {
  const box = document.getElementById('cover'), vinyl = document.getElementById('vinyl');
  const painter = createDraw();
  let url = null;
  return {
    set(next) {
      if (next === url) return;
      url = next;
      box.style.backgroundImage = url ? `url("${url}")` : '';
      box.toggleAttribute('data-image', !!url);
    },
    tick(T, spin) { if (!url) painter.cover(vinyl.getContext('2d'), T, spin, vinyl.width); },
  };
})();
