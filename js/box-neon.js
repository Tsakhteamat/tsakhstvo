// Літери, рамки й сяйво кінця сцени на WebGL. Полотно 2D у Firefox малює такі шари процесором, і в такт дропу воно не встигало
const VERTEX = `#version 300 es
uniform vec4 box;
uniform vec3 camera;
uniform vec2 view;
out vec2 at;
void main() {
    at = vec2(gl_VertexID & 1, gl_VertexID >> 1);
    vec2 p = (box.xy + at * box.zw - camera.yz) * camera.x + camera.yz;
    gl_Position = vec4(p.x / view.x * 2.0 - 1.0, 1.0 - p.y / view.y * 2.0, 0, 1);
}`;
const FRAGMENT = `#version 300 es
precision highp float;
uniform int kind;
uniform sampler2D sheet;
uniform vec4 color;      // колір і сила
uniform vec4 shape;      // ширина й висота, радіус кутів, товщина лінії або номер варіанта
in vec2 at;
out vec4 light;
void main() {
    if (kind == 0) {            // контури, наче обведені тремкою рукою: рядки з'їжджають
        float a = at.y * 70.0 + shape.w * 31.0, sway = (sin(a) + sin(a * 2.7 + shape.w)) * 0.002 * shape.y / shape.x;
        light = vec4(color.rgb * texture(sheet, vec2(at.x - sway, at.y)).r * color.a, 0);
    } else if (kind == 1) {     // суцільні літери
        light = vec4(color.rgb, 1) * texture(sheet, at).g * color.a;
    } else if (kind == 2) {     // картинка
        light = texture(sheet, at) * color.a;
    } else if (kind == 3) {     // рамка
        vec2 half_ = shape.xy / 2.0, q = abs((at - 0.5) * (shape.xy + 2.0 * shape.w)) - half_ + shape.z;
        float far = abs(length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - shape.z);
        light = vec4(color.rgb * clamp(shape.w / 2.0 + 0.5 - far, 0.0, 1.0) * color.a, 0);
    } else if (kind == 4) {     // сяйво
        float near = max(1.0 - 2.0 * length(at - 0.5), 0.0);
        light = vec4(color.rgb * near * near * color.a, 0);
    } else light = vec4(color.rgb, 1) * color.a;
}`;

// '#RRGGBB', white — частка білого
export const ink = (hex, white = 0) => [1, 3, 5].map(i => {
    const part = parseInt(hex.slice(i, i + 2), 16) / 255;
    return part + (1 - part) * white;
});

// clear — полотно прозоре, крізь нього видно відео, а намальоване лишається на ньому, щоб його зняти
export function neon(canvas, clear = false) {
    const gl = canvas.getContext('webgl2', { alpha: clear, antialias: false, preserveDrawingBuffer: clear });
    if (!gl) throw new Error('немає WebGL2');
    const program = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) {
        const shader = gl.createShader(type);
        gl.shaderSource(shader, source);
        gl.compileShader(shader);
        gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(`шейдер: ${gl.getProgramInfoLog(program)}`);
    gl.useProgram(program);
    const at = Object.fromEntries(['box', 'camera', 'view', 'kind', 'color', 'shape'].map(name => [name, gl.getUniformLocation(program, name)]));
    gl.bindVertexArray(gl.createVertexArray());
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);       // прозорість 0 додає світло, 1 — накриває
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);

    const texture = (source, inner = gl.RGBA8, format = gl.RGBA) => {
        const made = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, made);
        gl.texImage2D(gl.TEXTURE_2D, 0, inner, format, gl.UNSIGNED_BYTE, source);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        return made;
    };
    const quad = (kind, x, y, width, height, [r, g, b], strength, ...shape) => {
        gl.uniform1i(at.kind, kind);
        gl.uniform4f(at.box, x, y, width, height);
        gl.uniform4f(at.color, r, g, b, Math.min(strength, 1));
        gl.uniform4f(at.shape, ...shape, ...Array(4 - shape.length).fill(0));
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };
    const WHITE = [1, 1, 1];

    return {
        picture: texture,
        // Рядок: у червоному каналі контури, у зеленому суцільні літери
        lettering(text, size) {
            const high = Math.round(size * 2.4), font = `italic 500 ${size}px "Bodoni Moda", serif`;
            const sheet = document.createElement('canvas'), c = sheet.getContext('2d', { alpha: false });
            c.font = font;
            const width = sheet.width = Math.ceil(c.measureText(text).width + size * 1.2);
            sheet.height = high;
            c.font = font;
            c.textAlign = 'center';
            c.textBaseline = 'middle';
            c.globalCompositeOperation = 'lighter';
            c.lineWidth = Math.max(size / 60, 1);
            c.strokeStyle = '#F00';
            c.fillStyle = '#0F0';
            c.strokeText(text, width / 2, high / 2);
            c.fillText(text, width / 2, high / 2);
            return { width, high, sheet: texture(sheet, gl.RG8, gl.RG) };
        },
        free: made => gl.deleteTexture(made),
        clear(width, height, color) {
            gl.viewport(0, 0, width, height);
            gl.clearColor(...color, clear ? 0 : 1);
            gl.clear(gl.COLOR_BUFFER_BIT);
            gl.uniform2f(at.view, width, height);
            gl.uniform3f(at.camera, 1, 0, 0);
        },
        camera: (scale, x, y) => gl.uniform3f(at.camera, scale, x, y),
        line({ width, high, sheet }, x, y, scale, color, strength, variant) {
            gl.bindTexture(gl.TEXTURE_2D, sheet);
            quad(0, x - width * scale / 2, y - high * scale / 2, width * scale, high * scale, color, strength, width, high, 0, variant);
        },
        body({ width, high, sheet }, x, y, color, strength) {
            gl.bindTexture(gl.TEXTURE_2D, sheet);
            quad(1, x - width / 2, y - high / 2, width, high, color, strength);
        },
        // add — додати як світло, а не накрити
        image(made, x, y, width, height, strength = 1, add = false) {
            gl.bindTexture(gl.TEXTURE_2D, made);
            gl.blendFunc(gl.ONE, add ? gl.ONE : gl.ONE_MINUS_SRC_ALPHA);
            quad(2, x, y, width, height, WHITE, strength);
            gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        },
        ring: (x, y, width, height, radius, thick, color, strength) =>
            quad(3, x - thick, y - thick, width + 2 * thick, height + 2 * thick, color, strength, width, height, radius, thick),
        glow: (x, y, radius, color, strength) => quad(4, x - radius, y - radius, 2 * radius, 2 * radius, color, strength),
        fill: (width, height, color, strength) => quad(5, 0, 0, width, height, color, strength),
    };
}
