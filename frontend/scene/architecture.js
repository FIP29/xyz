import * as T from 'three'
import { pi, randomSource, surface, texture } from './shapes.js'
const ivory = 0xfffdf4,
  steel = 0x343f43,
  brick = 0xffb09a,
  floor = 3.65,
  top = 4 + 10 * floor

export function academic(k, plants, blocks) {
  const { box, put, label, shade } = k
  const random = randomSource(87)
  // Arrange the stepped classroom wings around the two open northern courts.
  function wing(x, z, w, d, h = top) {
    blocks.push([x - w / 2, x + w / 2, z - d / 2, z + d / 2])
    put('brick', brick, x, 2 + h / 2, z, w, h - 4, d)
    put('glass', 0x182931, x, 2, z, w - 0.9, 4, d - 0.9)
    put('stone', ivory, x, 4, z, w + 0.24, 0.46, d + 0.24)
    put('stone', 0xc2c0b4, x, h, z, w + 0.18, 0.48, d + 0.18)
    for (const s of [-1, 1]) {
      put('stone', ivory, x + s * (w / 2 - 0.1), h + 0.53, z, 0.22, 1.08, d)
      put('stone', ivory, x, h + 0.53, z + s * (d / 2 - 0.1), w, 1.08, 0.22)
      for (const t of [-1, 1])
        put('stone', ivory, x + s * (w / 2 - 0.18), h / 2, z + t * (d / 2 - 0.18), 0.56, h, 0.56)
    }
    shade(x, 0.224, z, w * 1.7, d * 1.7)
  }
  function elevation(cx, cz, angle, width, count, open = false) {
    const span = width / count,
      sin = Math.sin(angle),
      cos = Math.cos(angle)
    const panel = (type, color, x, y, z, w, h, d) =>
      put(type, color, cx + x * cos + z * sin, y, cz - x * sin + z * cos, w, h, d, angle)
    panel('box', 0x253135, 0, top / 2 + 0.08, 0.03, width, top, 0.09)
    for (let i = 0; i <= count; i++) {
      const x = i * span - width / 2
      panel('stone', ivory, x, top / 2, 0.63, 0.33, top + 1, 1.37)
      if (i === count) break
      const m = x + span / 2
      for (let j = 0; j <= 10; j++) {
        const base = j === 0 ? 0.12 : 4 + (j - 1) * floor
        const c = [0x355262, 0x273946, 0x1e3038, 0x49606b, 0x6b858e][Math.floor(random() * 5)]
        panel(random() < 0.142 ? 'lit' : 'glass', c, m, base + 1.81, 0.13, span - 0.22, 3.51, 0.13)
        panel('box', 0xb6b8b1, m, base + 2.7, 0.25, span, 0.069, 0.14)
        panel('box', 0x9fa8a3, m, base + 1.71, 0.24, 0.077, 3.46, 0.12)
        panel('stone', ivory, m, base + 3.59, 0.67, span, 0.25, 1.36)
        if (j === 0) continue
        if (open) {
          panel('stone', 0xd2cabd, m, base + 0.38, 1.22, span, 0.78, 0.22)
          panel('box', steel, m, base + 1.06, 1.23, span, 0.066, 0.068)
          for (let r = -1; r <= 1; r++)
            panel('box', steel, m + span * r * 0.36, base + 0.84, 1.22, 0.055, 0.46, 0.055)
          if (random() < 0.21)
            plants.bush(cx + m * cos + sin * 1.37, base + 0.59, cz - m * sin + cos * 1.37, 1.6, 0.75, k, angle)
        } else {
          const side = i % 2 ? 1 : -1
          panel('stone', 0xe9e6df, m, base + 0.29, 0.79, span, 0.55, 0.27)
          panel('stone', ivory, m + side * span * 0.24, base + 0.95, 0.91, span * 0.48, 0.9, 0.28)
          panel('stone', ivory, m - side * span * 0.24, base + 2.86, 1, span * 0.48, 0.82, 0.21)
          panel('stone', 0xf1ede4, m, base + 2.57, 0.74, span, 0.12, 0.78)
          panel('box', 0x95a1a2, m + side * span * 0.25, base + 1.79, 0.24, 0.06, 1.71, 0.11)
        }
      }
    }
  }
  wing(0, 13, 64, 30)
  wing(0, 31, 46, 13)
  elevation(0, 37.5, 0, 26, 6)
  for (const s of [-1, 1]) {
    wing(s * 31, 17, 13, 32)
    wing(s * 38, 0, 12, 43)
    wing(s * 27, -29, 17, 22)
    elevation(s * 30.9, 33, 0, 12.6, 3)
    elevation(s * 40, 21.5, 0, 7.5, 2)
    elevation(s * 44, 10.5, (s * pi) / 2, 20, 5)
    elevation(s * 44, -13.7, (s * pi) / 2, 15, 4)
    elevation(s * 35.5, -30.6, (s * pi) / 2, 16, 4)
    elevation(s * 27, -40, pi, 16.6, 4, true)
    elevation(s * 18.5, -29, (-s * pi) / 2, 19, 4, true)
    elevation(s * 19, -2, pi, 22, 5, true)
    // Planted roof terraces, service cores, solar banks.
    put('stone', ivory, s * 29, top + 1.84, 11, 6, 3.6, 8)
    put('stone', ivory, s * 29, top + 3.74, 11, 6.7, 0.23, 8.7)
    put('turf', 0x89bf72, s * 31, top + 0.3, 23, 10, 0.16, 13)
    for (let i = 0; i < 7; i++) plants.bush(s * (28 + random() * 7), top + 0.4, 18 + i * 1.8, 2.2, 1.7)
    for (let i = 0; i < 6; i++)
      for (let j = 0; j < 4; j++) {
        const x = s * (3 + i * 3.5)
        box(0xaeb6b0, x, top + 0.81, 6 + j * 4, 3.43, 0.19, 3.55, 0, 0.17)
        box(0x223c55, x, top + 0.93, 6 + j * 4, 3.3, 0.06, 3.45, 0, 0.17)
      }
    for (let i = 0; i < 4; i++) {
      const x = s * 25 + i - 1.5
      put('drum', 0x50565a, x, top + 1.08, -32, 1, 1.78, 1)
    }
  }
  wing(0, -15, 14, 31)
  elevation(0, -30.5, pi, 13.5, 3, true)
  for (const s of [-1, 1]) {
    elevation(s * 7, -16, (s * pi) / 2, 26, 6, true)
    for (let j = 1; j <= 10; j++) {
      const y = 4 + (j - 1) * floor
      put('stone', ivory, s * 12.75, y, -26, 11.6, 0.34, 4)
      for (const side of [-1, 1]) {
        box(steel, s * 12.75, y + 1, -26 + side * 1.96, 11.6, 0.08, 0.09)
        box(0xa8a79d, s * 12.75, y + 0.45, -26 + side * 1.96, 11.6, 0.71, 0.13)
      }
    }
  }
  // Recessed gallery stairs flank the bridges above the open courtyards.
  for (const side of [-1, 1]) {
    for (let level = 1; level < 10; level++) {
      const y = 4 + (level - 1) * floor
      for (let i = 0; i < 20; i++) {
        put('stone', 0xd5cbbd, (8.2 + 0.47 * i) * side, y + (i * floor) / 20, -29.6, 0.49, 0.29, 2.75)
      }
      box(steel, side * 12.65, y + 2.83, -30.9, 10, 0.09, 0.09, 0, 0, side * 0.37)
    }
    const z = side === 1 ? 39 : -32
    box(steel, 0, 35.45, z, 12, 5.8, 0.24)
    for (let j = -16; j <= 16; j++) box(0x788387, j * 0.35, 35.45, z + side * 0.23, 0.08, 5.8, 0.3)
    label('UIU', 0, 35.45, z + side * 0.5, 10.6, 5.7, null, '#ed422a', side === 1 ? 0 : pi)
  }
  // Ground floor lobby, red steps, balustrades and canopy.
  for (let i = 0; i < 11; i++) {
    const h = 0.2 + (11 - i) * 0.154
    put('paver', 0xdb877a, 0, h / 2, 38.95 + i * 0.395, 24, h, 0.405)
    box(0xe1d1bb, 0, h, 39.12 + i * 0.395, 24, 0.04, 0.044)
  }
  blocks.push([-12, 12, 37.5, 43.1])
  for (const x of [-11.6, -5.5, 5.5, 11.6]) {
    box(steel, x, 1.99, 41, 0.078, 0.086, 4.75, 0, 0.37)
    for (let i = 0; i < 5; i++) box(steel, x, 2.33 - i * 0.33, 39 + i * 0.87, 0.065, 1, 0.065)
  }
  put('glass', 0x649495, 0, 5.4, 41, 26, 0.16, 6.1, 0, -0.1)
  for (let i = -8; i <= 8; i++) box(steel, i * 1.6, 5.37, 41, 0.093, 0.23, 6.22, 0, -0.1)
  box(steel, 0, 5.61, 44.1, 26, 0.68, 0.14)
  label('UNITED INTERNATIONAL UNIVERSITY', 0, 5.65, 44.196, 17, 0.76, null, '#fff9e8')
  for (const s of [-1, 1]) {
    put('brick', brick, 18 * s, 0.7, 41, 10, 1.3, 5.9)
    put('stone', ivory, 18 * s, 1.38, 41, 10.2, 0.15, 6)
    blocks.push([18 * s - 5, 18 * s + 5, 37.6, 44])
    for (let i = 0; i < 8; i++) plants.bush((14 + i * 1.22) * s, 1.45, 42.7, 2, 1.4)
    for (const x of [14, 21]) plants.palm(s * x, 40.4, 8 + x * 0.1)
    for (let i = 0; i < 3; i++) plants.palm(s * (26 + i * 5), 37, 7 + i * 0.8)
  }
}

export function mosque(scene, blocks, plants) {
  const { put } = scene
  // Local frame follows the oblique edges of the Al Mustafa site.
  const yaw = -0.345,
    x = -122,
    z = -228
  function part(type, color, u, y, v, w, h, d, ry = 0, rx = 0, rz = 0) {
    put(
      type,
      color,
      x + u * Math.cos(yaw) + v * Math.sin(yaw),
      y,
      z - u * Math.sin(yaw) + v * Math.cos(yaw),
      w,
      h,
      d,
      ry + yaw,
      rx,
      rz
    )
  }
  const gold = 0xd6a653
  // Planted perimeter and the tiled apron around the prayer hall.
  for (let side of [-1, 1]) {
    for (let j = -24; j <= 24; j += 4) {
      const v = side * 25
      const u = j
      if (Math.abs(u) < 6) continue
      const px = x + u * Math.cos(yaw) + v * Math.sin(yaw)
      const pz = z - u * Math.sin(yaw) + v * Math.cos(yaw)
      plants.bush(px, 0.2, pz, 5.2, 1.48, scene, yaw)
      if (j % 8 === 0) plants.palm(px, pz, 6 + Math.abs(j) * 0.12)
    }
  }
  for (let j = 0; j < 5; j++)
    part('stone', 0xe4d2b9, 0, 0.21 + j * 0.093, 0, 44 - j * 0.79, 0.22, 43 - j * 0.81)
  part('box', steel, 0, 1.08, 0, 40, 0.83, 38)
  part('paver', ivory, 0, 0.08, 0, 52, 0.19, 52)
  part('stone', ivory, 0, 9.6, 0, 39, 19, 37)
  blocks.push([-146, -98, -252, -204])
  for (let i = 0; i < 4; i++) {
    const a = (i * pi) / 2
    const face = (type, c, u, y, v, w, h, d) =>
      part(type, c, u * Math.cos(a) + v * Math.sin(a), y, v * Math.cos(a) - u * Math.sin(a), w, h, d, a)
    const offset = i % 2 ? 19.6 : 18.6
    face('glass', 0x0f2330, 0, 8.6, offset, 31, 15, 0.35)
    for (let k = 1; k < 8; k++) face('box', 0x222b2e, 0, 1 + k * 1.9, offset + 0.18, 31, 0.086, 0.08)
    for (let k = 0; k < 3; k++) face('stone', ivory, 0, 16.1 + k * 0.23, offset, 32, 0.14, 0.48 + k * 0.1)
    for (const side of [-1, 1]) {
      face('stone', ivory, side * 15.68, 8.6, offset, 1, 15.3, 0.76)
      face('box', gold, side * 15.22, 8.6, offset + 0.39, 0.089, 15.3, 0.11)
    }
    for (let j = -4; j <= 4; j++) {
      const m = j * 3.4
      face('box', 0x192029, m, 8.5, offset + 0.19, 0.077, 14.1, 0.08)
      face('box', steel, m + 1.64, 8.41, offset + 0.24, 0.28, 15.28, 0.23)
      for (const s of [-1, 1]) {
        face('box', gold, m + s * 1.56, 6.3, offset + 0.39, 0.1, 10, 0.11)
        for (let n = 0; n < 7; n++) {
          const t = (n + 0.5) / 7
          const u = m + s * 1.56 * (1 - t * t)
          const v = offset + 0.39
          part(
            'box',
            gold,
            u * Math.cos(a) + v * Math.sin(a),
            11.3 + 4 * t,
            v * Math.cos(a) - u * Math.sin(a),
            0.12,
            0.79,
            0.1,
            a,
            0,
            s * Math.atan(0.82 * t)
          )
        }
      }
      face('box', steel, m, 17.6, offset, 0.3, 1.5, 0.12)
    }
  }
  part('stone', ivory, 0, 19.3, 0, 40, 0.6, 38)
  part('drum', steel, 0, 20.7, 0, 21.5, 2.5, 21.5)
  for (let j = 0; j < 48; j++) {
    const a = (j * pi) / 24
    part('box', ivory, 10.68 * Math.sin(a), 20.6, 10.68 * Math.cos(a), 0.55, 2, 0.46, a)
  }
  for (let j = 0; j < 36; j++) part('drum', 0xd5cbb7, 21, 2 + j * 1.15, 18, 4.944, 0.046, 4.944)
  for (const y of [19.99, 21.48, 21.74]) part('drum', ivory, 0, y, 0, 22.3, 0.16, 22.3)
  const curve = [
    [10.9, 0],
    [11.4, 1.6],
    [11.3, 3.4],
    [10.6, 5.7],
    [9.1, 8.1],
    [6.4, 10.7],
    [2.5, 13.2],
    [0.4, 15],
    [0, 16],
  ]
  const panels = texture(1024, 512, (c) => {
    c.fillStyle = '#fff9ed'
    c.fillRect(0, 0, 1024, 512)
    c.fillStyle = '#d8c6b1'
    for (let i = 0; i < 64; i++) c.fillRect(i * 16, 0, 0.7, 512)
    for (let i = 0; i < 22; i++) c.fillRect(0, i * 24, 1024, 0.7)
  })
  surface(
    'cupola',
    new T.MeshPhongMaterial({ map: panels, specular: 0xffd590, shininess: 34 }),
    new T.LatheGeometry(
      curve.map((p) => new T.Vector2(...p)),
      56
    )
  )
  part('cupola', gold, 0, 21.7, 0, 1, 1, 1)
  part('drum', gold, 0, 38, 0, 0.16, 3, 0.16)
  for (const [y, r, h, c] of [
    [21, 4.9, 42, ivory],
    [2, 5.4, 2, steel],
    [43, 4.35, 6, ivory],
    [48, 3.42, 5, steel],
    [51, 2.42, 2, gold],
    [53, 0.24, 4, gold],
  ]) {
    part('drum', c, 21, y, 18, r, h, r)
  }
  for (const y of [17, 17.6, 30, 30.65, 40, 41, 45.8]) part('drum', steel, 21, y, 18, 5.32, 0.26, 5.32)
  for (let i = 0; i < 12; i++) {
    const a = (i * pi) / 6
    part('box', ivory, 21 + 1.79 * Math.sin(a), 47.9, 18 + 1.79 * Math.cos(a), 0.19, 4.31, 0.19, a)
    for (const y of [14, 20, 28, 38])
      part('box', steel, 21 + 2.42 * Math.sin(a), y, 18 + 2.42 * Math.cos(a), 0.22, 1.56, 0.22, a)
  }
}
