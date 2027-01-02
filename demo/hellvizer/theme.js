// A theme from a skin pack (docs/skins.md, already checked by the backend) -> what the widget paints with.

const TITLE_FONTS = {
  plain: 'inherit',
  silkscreen: "'Silkscreen', 'Pixelify Sans', monospace", // Silkscreen has no Cyrillic: Pixelify fills in
  pixelify: "'Pixelify Sans', monospace",
  mono: "'JetBrains Mono', monospace",
};
const PLAIN_RADIUS = 12; // corners "layout": the form's own
const TINTS = ['bg', 'accent', 'accent2', 'text', 'sub', 'chip', 'peak', 'dim'];

// ---------- colors ----------
const channels = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
const rgba = (hex, a) => `rgba(${channels(hex)},${a})`;
// k = 0 gives a, k = 1 gives b
function mix(a, b, k) {
  const to = channels(b);
  return '#' + channels(a).map((v, i) => Math.round(v + (to[i] - v) * k).toString(16).padStart(2, '0')).join('').toUpperCase();
}
// the user picks four colors, the rest of the palette follows from them
function derivePalette({ bg, accent, accent2, text }) {
  return {
    bg, accent, accent2, text,
    sub: mix(bg, text, 0.62), chip: text, peak: mix(accent, '#FFFFFF', 0.6), dim: mix(bg, accent, 0.3),
    ramp: [accent2, mix(accent2, accent, 0.5), accent, mix(accent, '#FFFFFF', 0.5), '#FFFFFF'],
  };
}

// ---------- look: a theme together with the settings and the format it is shown in ----------
// a low bar takes only small corners and a thin frame, the whole screen has no edge at all
function shapeIn(format, shape, plain) {
  if (format === 'full') return { ...shape, kind: 'round', radius: 0, border: 0, glow: 0 };
  if (format !== 'mini') return shape;
  return { ...shape, radius: Math.min(shape.radius, plain || shape.kind === 'cut' ? 8 : 14), border: Math.min(shape.border, 2) };
}
function themeLook({ colors, style: st }, { opacity, pixel, menu }, format = 'widget') {
  return {
    colors,
    // a setting, not a part of the theme; behind the whole screen there is nothing to see
    opacity: format === 'full' ? 1 : opacity,
    // the user's own size, unless the theme brings one; the whole screen is looked at from further away
    pixel: Math.round((st.vizPixel ?? pixel) * (format === 'full' ? 5 / 3 : 1)),
    menu,
    font: st.font,
    titleAlpha: 1,
    sharp: st.corners === 'square' || st.corners === 'cut',
    shape: shapeIn(format, {
      kind: st.corners === 'cut' ? 'cut' : 'round',
      radius: st.corners === 'square' ? 0 : st.corners === 'layout' ? PLAIN_RADIUS : st.radius,
      border: st.border, line: st.borderStyle, glow: st.glow,
    }, st.corners === 'layout'),
  };
}

// the look on the way from a to b, p = 0..1
function blendLook(a, b, p) {
  const num = (x, y) => x + (y - x) * p, near = p < 0.5 ? a : b;
  const colors = { ramp: b.colors.ramp.map((c, i) => mix(a.colors.ramp[i], c, p)) };
  for (const k of TINTS) colors[k] = mix(a.colors[k], b.colors[k], p);
  const from = a.shape, to = b.shape;
  return {
    colors,
    opacity: num(a.opacity, b.opacity),
    pixel: Math.round(num(a.pixel, b.pixel)),
    menu: b.menu,
    font: near.font,
    // letters cannot flow into another font: the name goes out and comes back in the new one
    titleAlpha: a.font === b.font ? 1 : Math.abs(1 - 2 * p),
    sharp: near.sharp,
    shape: {
      kind: near.shape.kind, line: near.shape.line,
      // neither can a cut corner into a round one: it shrinks to nothing and grows back
      radius: from.kind === to.kind ? num(from.radius, to.radius) : p < 0.5 ? from.radius * (1 - 2 * p) : to.radius * (2 * p - 1),
      border: num(from.border, to.border), glow: num(from.glow, to.glow),
    },
  };
}

// What the pages lie on, as a layer over the background: the theme's own color, or a shade darker than the
// background; in a light theme lighter, so that the text stays readable
function menuColor(menu, c) {
  if (menu === 'soft' || menu === 'color') return rgba(c.dim, menu === 'soft' ? 0.11 : 0.24);
  const light = hex => channels(hex).reduce((a, v) => a + v);
  return rgba(light(c.text) >= light(c.bg) ? '#000000' : '#FFFFFF', 0.65);
}
// CSS variables of the interface
function lookVars({ colors: c, opacity, menu, font, titleAlpha, sharp }) {
  return {
    solid: c.bg, bg: rgba(c.bg, opacity), over: rgba(c.bg, 0.9), veil: rgba(c.text, 0.075), menu: menuColor(menu, c),
    text: c.text, sub: c.sub, accent: c.accent, dim: c.dim,
    'title-font': TITLE_FONTS[font] || TITLE_FONTS.plain, 'title-alpha': titleAlpha,
    'cover-r': sharp ? '0px' : '5px',
  };
}
// what the visuals draw with (draw.js)
const drawColors = c => ({ void: c.bg, ...c });

// ---------- the widget's outline ----------
const cutPolygon = r => `polygon(${r}px 0,calc(100% - ${r}px) 0,100% ${r}px,100% calc(100% - ${r}px),` +
  `calc(100% - ${r}px) 100%,${r}px 100%,0 calc(100% - ${r}px),0 ${r}px)`;

// an SVG path along the edge of a w x h box, `inset` px inside it
function outline(w, h, { kind, radius }, inset = 0) {
  const a = inset, x = w - inset, y = h - inset;
  // a line parallel to a cut corner is shorter than the corner by this much
  const q = Math.max(0, kind === 'cut' ? radius - inset * 0.586 : radius - inset);
  const corner = (ex, ey) => (kind === 'cut' ? `L${ex} ${ey}` : `A${q} ${q} 0 0 1 ${ex} ${ey}`);
  return `M${a + q} ${a}H${x - q}${corner(x, a + q)}V${y - q}${corner(x - q, y)}H${a + q}${corner(a, y - q)}V${a + q}${corner(a + q, a)}Z`;
}

// frame and glow in one SVG over the widget; empty when the theme has neither
function frameSvg(w, h, shape, { accent, bg }) {
  const { border: b, line, glow } = shape;
  if (!b && !glow) return '';
  const far = 90; // the glow never reaches further
  let out = `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">`;
  if (glow) {
    const edge = outline(w, h, shape);
    // only outside the widget, or it would tint the transparent background
    out += `<defs><clipPath id="outside"><path clip-rule="evenodd" d="M${-far} ${-far}H${w + far}V${h + far}H${-far}Z${edge}"/></clipPath>` +
      `<filter id="blur" filterUnits="userSpaceOnUse" x="${-far}" y="${-far}" width="${w + 2 * far}" height="${h + 2 * far}">` +
      `<feGaussianBlur stdDeviation="${4 + glow * 14}"/></filter></defs>` +
      `<g clip-path="url(#outside)"><path d="${edge}" fill="${accent}" opacity="${0.35 + glow * 0.55}" filter="url(#blur)"/></g>`;
  }
  if (b) {
    const path = outline(w, h, shape, b / 2);
    const dash = line === 'dashed' ? ` stroke-dasharray="${b * 3} ${b * 2}"` : '';
    out += `<path d="${path}" fill="none" stroke="${accent}" stroke-width="${b}"${dash}/>`;
    if (line === 'double' && b > 2) out += `<path d="${path}" fill="none" stroke="${bg}" stroke-width="${b / 3}"/>`;
  }
  return out + '</svg>';
}

if (typeof module !== 'undefined') module.exports = { mix, derivePalette, themeLook, blendLook, lookVars, outline, frameSvg, cutPolygon };
