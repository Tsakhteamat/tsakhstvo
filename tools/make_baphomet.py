"""Ліпить козячий череп Бафомета для вівтаря й пише models/baphomet.glb.

Запуск: python tools/make_baphomet.py models/baphomet.glb   (потрібні numpy і scikit-image)
Форма задана полем відстаней: м'яко злиті еліпсоїди й конуси, з них знімається поверхня.
Початок координат — перенісся, +Z до глядача, одиниці ті самі, що в сцені.
"""
import json
import struct
import sys

import numpy as np
from skimage.measure import marching_cubes

STEP = 0.055
LOW = np.array([-3.65, -3.6, -2.5])
HIGH = np.array([3.65, 2.35, 1.35])


def length(*parts):
    return np.sqrt(sum(p * p for p in parts))


def smin(a, b, k):
    h = np.clip(0.5 + 0.5 * (b - a) / k, 0, 1)
    return b + (a - b) * h - k * h * (1 - h)


def smax(a, b, k):
    return -smin(-a, -b, k)


def ellipsoid(p, center, radii, turn=0.0):
    x, y, z = (p[i] - center[i] for i in range(3))
    if turn:
        c, s = np.cos(turn), np.sin(turn)
        x, y = c * x + s * y, -s * x + c * y
    k0 = length(x / radii[0], y / radii[1], z / radii[2])
    k1 = length(x / radii[0] ** 2, y / radii[1] ** 2, z / radii[2] ** 2)
    return k0 * (k0 - 1) / np.maximum(k1, 1e-6)


def cone(p, a, b, ra, rb, ridges=0.0, phase=0.0, count=0.0):
    a, b = np.array(a, float), np.array(b, float)
    d = b - a
    t = np.clip(sum((p[i] - a[i]) * d[i] for i in range(3)) / (d @ d), 0, 1)
    radius = ra + (rb - ra) * t
    if ridges:
        radius = radius * (1 + ridges * np.sin((phase + t) * count * 2 * np.pi))
    return length(*(p[i] - a[i] - d[i] * t for i in range(3))) - radius


def spline(points, count):
    pts = np.array(points, float)
    pts = np.vstack([2 * pts[0] - pts[1], pts, 2 * pts[-1] - pts[-2]])
    out = []
    for u in np.linspace(0, len(points) - 1, count):
        i = min(int(u), len(points) - 2)
        t = u - i
        a, b, c, d = pts[i:i + 4]
        out.append(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t ** 2 + (3 * b - a - 3 * c + d) * t ** 3))
    return np.array(out)


# Обриси черепа згори вниз: висота, пів ширини, де перед, пів глибини
PROFILE = np.array([
    (0.95, 0.30, 0.02, 0.45), (0.65, 0.66, 0.24, 0.62), (0.30, 0.86, 0.40, 0.72), (-0.10, 0.86, 0.48, 0.72),
    (-0.55, 0.68, 0.53, 0.62), (-1.05, 0.56, 0.60, 0.52), (-1.60, 0.56, 0.68, 0.46), (-1.92, 0.52, 0.72, 0.42),
    (-2.12, 0.36, 0.75, 0.28), (-2.35, 0.29, 0.78, 0.18), (-2.80, 0.21, 0.80, 0.12), (-3.05, 0.12, 0.80, 0.09),
])


SIZE, NOD = 0.7, 0.32         # череп менший за роги й задертий мордою до глядача
PIVOT = np.array([0, 0.55, 0.1])
LOOK = np.array([0.66, 0.02, 0.75])
EYE = np.array([0.74, -0.12, 0.2])


def to_bone(x, y, z):
    c, s = np.cos(NOD), np.sin(NOD)
    y, z = y - PIVOT[1], z - PIVOT[2]
    return x / SIZE, (c * y - s * z) / SIZE + PIVOT[1], (s * y + c * z) / SIZE + PIVOT[2]


def skull(x, y, z):
    d = bone(*to_bone(x, y, z)) * SIZE
    p = (np.abs(x), y, z)
    # Шийні хребці тримають череп на тумбі
    d = smin(d, cone(p, (0, 0.0, -0.6), (0, -0.5, -2.5), 0.3, 0.4, 0.2, 0, 4.0), 0.08)
    # Роги обходять край стільниці й піднімаються над нею
    horn = spline([(0.34, 0.42, -0.1), (0.85, 0.74, 0.2), (1.6, 0.8, 0.2), (2.4, 0.95, -0.15), (3.05, 1.4, -0.6), (3.28, 2.1, -0.85)], 25)
    for i in range(24):
        ra, rb = (0.31 * (1 - (k / 24) ** 1.5) + 0.025 for k in (i, i + 1))
        d = smin(d, cone(p, horn[i], horn[i + 1], ra, rb, 0.09, i, 1.0), 0.05)
    return d


def bone(x, y, z):
    """Череп козла за фото з Wikimedia Commons: очниці збоку, лоб клином, верхніх різців немає."""
    p = (np.abs(x), y, z)
    wide, front, deep = (np.interp(y, PROFILE[::-1, 0], PROFILE[::-1, i]) for i in (1, 2, 3))
    ring = ((p[0] / wide) ** 2.5 + (np.abs(z - front + deep) / deep) ** 2.5) ** 0.4
    d = (ring - 1) * np.minimum(wide, deep)
    d = smax(d, np.abs(y + 1.05) - 2.0, 0.12)

    # Очниці дивляться вбік і трохи вперед, довкола них кістяне кільце
    look, eye = LOOK, EYE
    along = sum((p[i] - eye[i]) * look[i] for i in range(3))
    across = np.sqrt(np.maximum(sum((p[i] - eye[i]) ** 2 for i in range(3)) - along ** 2, 0))
    d = smin(d, ellipsoid(p, eye - look * 0.22, (0.4, 0.42, 0.42)), 0.15)                    # задня стінка очниці
    d = smin(d, length(across - 0.37, along - 0.04) - 0.05, 0.16)
    d = smin(d, cone(p, (0.9, -0.5, 0.12), (0.56, -1.2, 0.36), 0.12, 0.07), 0.12)            # вилиця
    d = smax(d, -cone(p, eye - look * 0.24, eye + look * 0.5, 0.27, 0.35), 0.03)

    # Ніс: порожнина, над нею дві гострі носові кістки, обабіч щілини
    d = smax(d, -ellipsoid(p, (0, -2.08, 0.78), (0.235, 0.6, 0.5)), 0.04)
    d = smax(d, -cone(p, (0, -2.6, 0.85), (0, -3.2, 0.85), 0.05, 0.075), 0.03)
    d = smin(d, cone(p, (0.1, -0.5, 0.42), (0.075, -1.86, 0.8), 0.13, 0.03), 0.04)
    d = smax(d, -cone(p, (0.31, -0.72, 0.62), (0.235, -1.6, 0.78), 0.035, 0.085), 0.03)
    d = np.minimum(d, cone(p, (0, -1.5, 0.45), (0, -2.75, 0.68), 0.075, 0.06))               # перегородка

    # Щічні зуби, отвори над очима й на щелепі
    for i in range(5):
        d = smin(d, ellipsoid(p, (0.45, -2.02, 0.6 - i * 0.19), (0.075, 0.27, 0.085)), 0.02)
    d = smax(d, -ellipsoid(p, (0.4, 0.24, 0.42), (0.05, 0.065, 0.16)), 0.03)
    d = smax(d, -ellipsoid(p, (0.45, -1.5, 0.6), (0.045, 0.075, 0.14)), 0.03)

    # Шви між кістками й тріщина на лобі
    seam = np.exp(-((x + 0.025 * np.sin(y * 19)) / 0.032) ** 2) * (y > -1.7)
    arch = np.exp(-((y + 0.42 + 0.5 * p[0] ** 2 + 0.03 * np.sin(x * 26)) / 0.035) ** 2) * (p[0] < 0.6)
    crack = np.exp(-((x - 0.2 - 0.35 * (y - 0.1) - 0.05 * np.sin(y * 15)) / 0.028) ** 2) * (y > -0.25)
    d = d + (0.03 * np.maximum(seam, arch) + 0.045 * crack) * (z > 0.1)

    # Пориста кістка
    return d + 0.007 * np.sin(x * 13 + np.sin(y * 9)) * np.sin(y * 17) * np.sin(z * 12 + 1)


def shade(points, normals):
    """Затінення западин: наскільки близько поверхня навпроти кожної точки."""
    dark = 0
    for step, weight in ((0.06, 1.0), (0.14, 0.9), (0.28, 0.8), (0.5, 0.6)):
        dark = dark + weight * np.clip(1 - skull(*(points + normals * step).T) / step, 0, 1.5)
    light = np.clip(1.08 - 0.62 * dark, 0.02, 1)
    # Дно очниць і носа чорне, туди світло не доходить
    x, y, z = to_bone(*points.T)
    q = np.stack([np.abs(x), y, z], 1) - EYE
    along = q @ LOOK
    across = np.sqrt(np.maximum((q * q).sum(1) - along ** 2, 0))
    light[across < 0.36] *= np.clip((along[across < 0.36] + 0.12) / 0.22, 0, 1)
    nose = (np.abs(x) < 0.24) & (np.abs(y + 2.1) < 0.62)
    light[nose] *= np.clip((z[nose] - 0.45) / 0.3, 0, 1)
    return np.clip(light, 0.01, 1)


def surface(field, low, high, step):
    """Поверхня поля відстаней: точки, нормалі, трикутники обходом назовні."""
    axes = [np.arange(low[i], high[i], step, dtype=np.float32) for i in range(3)]
    values = field(*np.meshgrid(*axes, indexing='ij', sparse=True)) * np.ones([len(a) for a in axes], np.float32)
    points, faces, _, _ = marching_cubes(values, 0, spacing=(step,) * 3)
    points = points + low
    e = step * 0.36
    normals = np.stack([field(*(points + e * np.eye(3)[i]).T) - field(*(points - e * np.eye(3)[i]).T) for i in range(3)], 1)
    normals /= np.maximum(np.linalg.norm(normals, axis=1, keepdims=True), 1e-9)
    a, b, c = (points[faces[:, i]] for i in range(3))
    if np.mean(np.sum(np.cross(b - a, c - a) * normals[faces[:, 0]], 1)) < 0:
        faces = faces[:, ::-1]
    return points, normals, faces


def write_glb(path, meshes):
    """meshes: [(назва, точки, нормалі, трикутники, кольори 0..1)]. Квантування робить файл удвічі-втричі легшим."""
    nodes, shapes, accessors, views, body = [], [], [], [], b''

    def add(data, count, kind, component, stride=None, **more):
        nonlocal body
        view = {'buffer': 0, 'byteOffset': len(body), 'byteLength': len(data), 'target': 34962 if stride else 34963}
        views.append(view | ({'byteStride': stride} if stride else {}))
        accessors.append({'bufferView': len(views) - 1, 'componentType': component, 'count': count, 'type': kind, **more})
        body += data + b'\0' * (-len(data) % 4)
        return len(accessors) - 1

    for name, points, normals, faces, colors in meshes:
        count = len(points)
        scale = float(np.abs(points).max())
        position = np.zeros((count, 4), '<i2')
        position[:, :3] = np.round(points / scale * 32767)
        normal = np.zeros((count, 4), 'i1')
        normal[:, :3] = np.round(normals * 127)
        color = np.full((count, 4), 255, 'u1')
        color[:, :3] = np.round(np.clip(colors, 0, 1) * 255)
        wide = count > 65535
        limits = {'min': position[:, :3].min(0).astype(float).tolist(), 'max': position[:, :3].max(0).astype(float).tolist()}
        attributes = {
            'POSITION': add(position.tobytes(), count, 'VEC3', 5122, 8, normalized=True, **limits),
            'NORMAL': add(normal.tobytes(), count, 'VEC3', 5120, 4, normalized=True),
            'COLOR_0': add(color.tobytes(), count, 'VEC4', 5121, 4, normalized=True),
        }
        index = add(faces.astype('<u4' if wide else '<u2').tobytes(), faces.size, 'SCALAR', 5125 if wide else 5123)
        shapes.append({'primitives': [{'attributes': attributes, 'indices': index}]})
        nodes.append({'name': name, 'mesh': len(shapes) - 1, 'scale': [scale] * 3})
        print(f'{name}: {count} вершин, {len(faces)} трикутників')

    document = {
        'asset': {'version': '2.0', 'generator': 'tsakhstvo'},
        'extensionsUsed': ['KHR_mesh_quantization'], 'extensionsRequired': ['KHR_mesh_quantization'],
        'scene': 0, 'scenes': [{'nodes': list(range(len(nodes)))}], 'nodes': nodes, 'meshes': shapes,
        'accessors': accessors, 'bufferViews': views, 'buffers': [{'byteLength': len(body)}],
    }
    text = json.dumps(document, separators=(',', ':')).encode()
    text += b' ' * (-len(text) % 4)
    with open(path, 'wb') as file:
        file.write(struct.pack('<4sII', b'glTF', 2, 28 + len(text) + len(body)))
        file.write(struct.pack('<I4s', len(text), b'JSON') + text)
        file.write(struct.pack('<I4s', len(body), b'BIN\0') + body)
    print(f'{path}: {(28 + len(text) + len(body)) / 1024:.0f} КБ')


def main(path):
    points, normals, faces = surface(skull, LOW, HIGH, STEP)
    write_glb(path, [('Baphomet', points, normals, faces, np.repeat(shade(points, normals)[:, None], 3, 1))])


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf-8')
    main(sys.argv[1])
