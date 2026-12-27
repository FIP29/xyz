import { pi } from './shapes.js'

export function academic(k, rand, block) {
  const { box, put, label, shade } = k
  const ivory = 0xfff4df,
    brick = 0xc56243,
    ledge = 0xd9cdbb,
    concrete = 0xdcd9ca
  const panes = [0x315064, 0x507286, 0x476575, 0x385566, 0x7b919a, 0x3c6175]
  const glass = () => panes[Math.floor(rand() * panes.length)]
  block(-43, 43, -29, 25)
  shade(0, 0.22, 0, 141, 102)
  box(0xb2a899, 0, 0.54, -2, 88, 1.2, 55)
  box(0x536572, 0, 2.9, -2, 80, 5, 47)
  box(concrete, 0, 21.8, -2, 82, 34.2, 49)
  // Three recessed rooftop courts with covered bridges between the wings.
  box(0xbdb9ae, 0, 39, -2, 83, 0.55, 50)
  for (const z of [-26.7, 22.7]) box(ivory, 0, 39.7, z, 83, 0.96, 0.34)
  for (const x of [-41.4, 41.4]) box(ivory, x, 39.7, -2, 0.34, 0.96, 49.7)
  for (const x of [-24, 0, 24]) {
    box(0x696d6c, x, 39.35, -4, 15, 0.15, 24)
    for (const dx of [-7.6, 7.6]) box(ledge, x + dx, 39.86, -4, 0.4, 1.1, 24.5)
    for (const z of [-16, 8]) box(ledge, x, 39.86, z, 15.5, 1.1, 0.42)
    for (let i = -2; i <= 2; i++) {
      box(0x344e60, x + i * 2.45, 40, -3, 2.3, 0.18, 16, 0, 0.045)
      for (let j = -2; j <= 2; j++) box(0x8b9a9f, x + i * 2.45, 40.1, -3 + j * 3, 2.32, 0.03, 0.08, 0, 0.045)
    }
  }
  for (const x of [-36, -12, 12, 36]) {
    box(0xe9e1cb, x, 41.2, -15, 6.8, 4.6, 8)
    box(ivory, x, 43.62, -15, 7.4, 0.42, 8.6)
    for (const dz of [8, 11.2, 14.4]) {
      put('drum', 0x5e6662, x, 40.6, -15 + dz, 2.8, 2.7, 2.8)
      put('drum', 0x3e4744, x, 42, -15 + dz, 2.26, 0.22, 2.26)
    }
    for (let i = 0; i < 3; i++) box(0x899296, x, 40.4 + i * 0.57, -10.95, 4.7, 0.24, 0.05)
  }
  // Tall terra-cotta shear walls, projecting cream fins and shaded blue glass.
  function facade(ox, oz, angle, width, sections, front) {
    const sin = Math.sin(angle),
      cos = Math.cos(angle)
    function panel(c, u, y, v, w, h, d) {
      box(c, ox + u * cos + v * sin, y, oz - u * sin + v * cos, w, h, d, angle)
    }
    panel(0x264052, 0, 21.85, 0.2, width, 33.7, 0.42)
    for (let i = 0; i <= 9; i++) {
      const y = 5 + i * 3.74
      panel(ivory, 0, y, 0.64, width + 0.4, 0.52, 1.45)
      if (i === 9) break
      for (let j = 0; j < sections; j++) {
        const step = width / sections,
          u = -width / 2 + (j + 0.5) * step
        for (const off of [-0.24, 0.24]) panel(glass(), u + off * step, y + 1.95, 0.55, step * 0.46, 3.1, 0.11)
        panel(ledge, u, y + 1.77, 0.62, 0.108, 3.15, 0.25)
        panel(0xcac9ba, u, y + 2.64, 0.64, step, 0.084, 0.21)
        panel(0x515f62, u, y + 0.67, 0.6, step, 0.72, 0.2)
      }
    }
    for (let i = 0; i <= sections; i++) {
      const u = (i * width) / sections - width / 2
      panel(ivory, u, 22, 0.99, 0.43, 34.7, 1.35)
      panel(ledge, u, 2.7, 0.2, 0.65, 5.2, 0.75)
      if (i % 2 === 0) panel(ivory, u, 19.82, 1.45, 0.6, 39.5, 0.8)
    }
    const towers = front ? [-36, -15.1, 15.1, 36] : [-19.2, 19.2]
    for (const u of towers) {
      const w = front ? 8.3 : 8.6
      panel(brick, u, 22, 1.68, w, 36.9, 1.74)
      for (let i = 0; i < 35; i++) panel(0xb65538, u, 4.3 + i * 1.03, 2.56, w, 0.05, 0.035)
      for (const side of [-1, 1]) panel(ivory, u + (side * w) / 2, 20.9, 2.16, 0.54, 40.75, 1.26)
      panel(ivory, u, 40.81, 1.69, w + 0.74, 0.64, 2.47)
      panel(ledge, u, 3.56, 1.93, w, 0.65, 1.6)
    }
    if (front) {
      panel(0x243e52, 0, 21.64, 1.89, 14.9, 34.2, 0.52)
      for (let i = 0; i < 10; i++)
        for (let j = 0; j < 6; j++) panel(glass(), -6.14 + 2.46 * j, 6.36 + 3.35 * i, 2.2, 2.34, 3.23, 0.13)
      for (const side of [-1, 1]) panel(ivory, side * 7.51, 22, 2.36, 0.56, 35.2, 0.56)
      panel(0x1d2e39, 0, 31.47, 2.6, 15, 7.94, 0.5)
      label('UIU', ox + sin * 2.93, 31.52, oz + cos * 2.93, 13.9, 8, null, '#ff581d', angle, '900')
    }
  }
  facade(0, 22.5, 0, 82, 20, true)
  facade(0, -26.5, pi, 82, 20, true)
  facade(41, -2, pi / 2, 49, 12, false)
  facade(-41, -2, -pi / 2, 49, 12, false)
  for (let i = 0; i < 6; i++) box(i % 2 ? ivory : ledge, 0, 1.15 - i * 0.17, 26 + i * 0.72, 29, 0.18, 2.7)
  for (let j = -2; j <= 2; j++) box(0x1c3645, j * 2.42, 3.19, 24.1, 2.33, 4.12, 1.52)
  for (const x of [-11, 11]) {
    box(ivory, x, 3, 29, 0.76, 5.81, 0.76)
    block(x - 0.46, x + 0.46, 28.6, 29.4)
  }
  box(0x363d3c, 0, 5.59, 27.22, 29, 1.61, 8)
  box(0xf5ebd9, 0, 6.48, 27.22, 29.55, 0.32, 8.45)
  label('UNITED INTERNATIONAL UNIVERSITY', 0, 5.6, 31.29, 26.2, 1.4, null, '#ffefd5')
  for (const x of [-34, -24, 24, 34]) {
    for (let j = 0; j < 3; j++) {
      box(0xededdf, x + j * 1.37 - 1.3, 40.05, 20, 1.43, 1.57, 1.71)
      put('crown', 0x628834, x + j * 1.37 - 1.3, 41.24, 20, 2.18, 2.1, 2.13)
    }
  }
  // Bangladesh flag
  put('drum', 0xa2a6a8, 16, 8.35, 34, 0.2, 16.7, 0.2)
  put('ball', 0xe0b84f, 16, 16.9, 34, 0.42, 0.42, 0.42)
  box(0x007451, 19, 14.66, 34, 6, 3.69, 0.12)
  put('drum', 0xf12a3a, 18.73, 14.66, 34, 2.24, 0.18, 2.24, 0, pi / 2)
  block(15.8, 16.2, 33.8, 34.2)
}

export function mosque(k, block) {
  const { box, put, shade } = k
  const x = 104,
    z = -132,
    white = 0xfff4df,
    gold = 0xf3b43e
  block(x - 22, x + 22, z - 20, z + 20)
  shade(x, 0.1, z, 74, 65)
  box(white, x, 9, z, 44, 18, 40)
  box(0xe4c48a, x, 18, z, 46, 1.2, 41)
  for (const dx of [-17, -11, -5, 1, 7, 13, 19]) {
    box(0x456173, x + dx, 6.8, z + 20, 3.5, 10, 0.7)
    put('drum', 0x456173, x + dx, 11.8, z + 20, 3.5, 0.7, 3.5, 0, pi / 2)
  }
  put('drum', white, x, 20, z, 24, 6, 24)
  put('dome', gold, x, 22, z, 24, 24, 24)
  put('cone', gold, x, 35, z, 0.98, 6, 0.98)
  for (const dx of [-18, 18]) {
    put('drum', white, x + dx, 22, z + 19, 3.9, 44, 3.9)
    for (const h of [21, 30, 37, 43]) put('drum', gold, x + dx, h, z + 19, 5.3, 1, 5.3)
    put('dome', gold, x + dx, 44, z + 19, 4.5, 7, 4.5)
    put('cone', gold, x + dx, 49, z + 19, 0.55, 4, 0.55)
  }
}
