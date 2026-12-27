import * as T from 'three'
import { kit, pi, randomSource } from './shapes.js'
import { academic, mosque } from './architecture.js'
import { coach } from './bus.js'

export function world(scene) {
  const k = kit(scene),
    far = kit(scene, false)
  const { put, box, shade, label } = k
  const rand = randomSource(768)
  const pick = (a) => a[Math.floor(rand() * a.length)]
  const blocks = []
  const block = (...a) => blocks.push(a)
  const ground = 0x88b85c,
    road = 0x4c5560,
    curb = 0xf4eddf,
    paving = 0xccbca6
  far.box(ground, 0, -0.62, 0, 1900, 1, 1900)
  // United City boulevard, access road and walkways
  box(0xd6ac90, 0, -0.04, -62, 111, 0.22, 199)
  box(paving, -1, 0.01, -1, 105, 0.2, 73)
  for (let i = -24; i <= 24; i++) box(0xac8e7b, i * 2, 0.135, 36, 0.035, 0.01, 7.1)
  function street(x, z, n, axis) {
    function slab(col, a, y, b, w, h, d) {
      if (axis) box(col, x + b, y, z + a, d, h, w)
      else box(col, x + a, y, z + b, w, h, d)
    }
    slab(road, 0, -0.035, 0, n, 0.29, 16)
    for (let i = -n / 2; i < n / 2; i += 7) slab(0xfff9e9, i, 0.118, 0, 3.4, 0.02, 0.19)
    for (const side of [-1, 1]) {
      slab(0xf6e8bf, 0, 0.118, side * 7.23, n, 0.02, 0.17)
      for (let i = -n / 2; i < n / 2; i += 2) {
        const a = i + (axis ? z : x)
        if (
          axis
            ? Math.abs(a - 52) < 10 || Math.abs(a + 211) < 10
            : Math.abs(a - 66) < 10 || Math.abs(a + 97) < 10
        )
          continue
        slab(i % 4 === 0 ? curb : 0x42494c, i, 0.21, side * 8, 2, 0.38, 0.44)
        slab(0xd6d1be, i, 0.08, side * 10.3, 2, 0.31, 4.4)
      }
    }
  }
  street(0, 52, 540, false)
  street(66, -75, 494, true)
  street(-97, -75, 494, true)
  street(0, -211, 640, false)
  for (const x of [66, -97]) {
    box(road, x, 0.136, 52, 17, 0.036, 17)
    for (let i = 0; i < 12; i++) {
      box(curb, x - 12, 0.145, 45.3 + i * 1.18, 4, 0.022, 0.63)
      box(curb, x - 6.6 + i * 1.18, 0.145, 39, 0.65, 0.022, 3.6)
    }
  }
  for (let i = 0; i < 13; i++) box(curb, -12, 0.144, 45.25 + i * 1.13, 4.2, 0.018, 0.58)
  for (const side of [-1, 1]) {
    box(0x85ad48, side * 34, 0.15, 35.5, 34, 0.45, 9)
    box(0x658741, side * 34, 0.4, 35.5, 30, 0.25, 6.5)
    box(0x86a453, side * 34, 0.59, 35.5, 28, 0.15, 5.3)
  }
  // A formal planted border, palms and broadleaf trees
  function tree(x, z, size = 1, high = 0, distant = false) {
    const a = distant ? far : k
    const h = (6 + rand() * 4) * size
    const palette = pick([
      [0x357447, 0x559448, 0x77ad4d],
      [0x497d34, 0x73a63d, 0x94bd4c],
      [0x2c704d, 0x459552, 0x70ad5a],
      [0x608834, 0x91b845, 0xacc94e],
    ])
    a.put('drum', 0x71533b, x, h * 0.26 + high, z, h * 0.063, h * 0.55, h * 0.063)
    if (!distant) {
      shade(x, high + 0.28, z, h * 0.93, h * 0.8)
      block(x - 0.2, x + 0.2, z - 0.2, z + 0.2)
    }
    a.put('crown', palette[0], x, high + h * 0.61, z, h * 0.66, h * 0.63, h * 0.67, rand(), rand())
    for (let i = 0; i < (distant ? 1 : 4); i++) {
      const t = i * 2.1
      a.put(
        'leaf',
        palette[i === 3 ? 2 : 1],
        x + Math.sin(t) * h * 0.16,
        high + h * (i === 3 ? 0.87 : 0.738),
        z + Math.cos(t) * h * 0.16,
        h * 0.55,
        h * 0.51,
        h * 0.56,
        rand(),
        rand(),
        rand()
      )
    }
  }
  function palm(x, z, h) {
    block(x - 0.22, x + 0.22, z - 0.22, z + 0.22)
    shade(x, 0.69, z, h * 0.6, h * 0.52)
    put('drum', 0x836249, x, h / 2, z, 0.39, h, 0.39)
    for (let i = 0; i < 12; i++) {
      const ang = (2 * pi * i) / 12,
        dx = Math.cos(ang),
        dz = -Math.sin(ang),
        s = i % 2
      put(
        'leaf',
        s ? 0x599631 : 0x437739,
        x + dx * 1.36,
        h + s * 0.6,
        z + dz * 1.36,
        4,
        0.58,
        1.17,
        ang,
        0,
        0.27 + s * 0.2
      )
      put(
        'leaf',
        s ? 0x74a93e : 0x629d43,
        x + dx * 3.1,
        h + s * 0.95,
        z + dz * 3.1,
        2.93,
        0.32,
        0.99,
        ang,
        0,
        -0.45
      )
    }
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 4; i++) palm(side * (20.2 + i * 9.2), 35.5, 8.5 + rand() * 3.5)
    for (let i = 0; i < 34; i++) {
      const x = side * (17.9 + i * 0.97)
      for (const z of [32.1, 38.8])
        put('crown', pick([0x599634, 0x7baa31, 0x447533]), x, 0.77, z, 1.55, 1.13, 1.15)
      put('leaf', pick([0xffae32, 0xff7544, 0xff7f86]), x, 1.13, 38.7, 0.73, 0.6, 0.74)
    }
    block(...(side === 1 ? [17, 51] : [-51, -17]), 31, 40)
    for (let i = 0; i < 22; i++) tree(side * 51.6, 24 - i * 9.96, 1 + rand() * 0.42)
  }
  for (let i = -14; i < 15; i++) {
    const x = i * 8
    if (Math.abs(x - 66) > 14 && Math.abs(x + 97) > 13) tree(x, 66 + rand() * 2, 0.63 + rand() * 0.66)
    if (i % 2 === 0) tree(x, 90, 1.4)
  }
  for (let i = 0; i < 41; i++) {
    let z = 33 - i * 6.09
    tree(-72 - rand() * 5, z, 0.72 + rand() * 0.77)
    if (z < -26 || z > 5) tree(82 + rand() * 6, z, 0.93 + rand() * 0.47)
  }
  function lamp(x, z, angle) {
    const pole = 0x495559,
      dx = Math.cos(angle),
      dz = -Math.sin(angle)
    put('drum', pole, x, 3.86, z, 0.14, 7.4, 0.14)
    put('drum', 0x313e42, x, 0.64, z, 0.33, 1.08, 0.33)
    box(pole, x + dx * 0.81, 7.84, z + dz * 0.81, 1.92, 0.14, 0.14, angle, 0, 0.39)
    box(0x374a51, x + dx * 2.18, 8.23, z + dz * 2.18, 1.45, 0.18, 0.54, angle)
    box(0xffedbb, x + dx * 2.18, 8.122, z + dz * 2.18, 1.2, 0.1, 0.42, angle)
    block(x - 0.14, x + 0.14, z - 0.14, z + 0.14)
  }
  for (let i = 0; i < 10; i++) {
    lamp(57, 29 - i * 23, 0)
    lamp(75, 24 - i * 23, pi)
  }
  for (let i = -3; i <= 2; i++) {
    lamp(11 + i * 23, 43, -pi / 2)
    lamp(5 + i * 23, 61, pi / 2)
  }
  // Bus stop canopy and benches
  box(0x3f5760, 4, 1.53, 40.2, 10, 2.72, 0.2)
  for (let i = -1; i <= 1; i++) box(0x7cabb3, 4 + 3.2 * i, 1.57, 40.38, 3.05, 2.36, 0.12)
  box(0xff621d, 4, 3.39, 41.4, 11, 0.38, 3.2)
  box(0x263b43, 4, 2.98, 43, 10.9, 0.66, 0.15)
  label('UIU  •  SHUTTLE STOP', 4, 3, 43.1, 6, 0.6, null, '#ffffff')
  box(0x8b5131, 4, 0.77, 41, 8, 0.23, 1.32)
  for (const x of [-0.78, 8.78]) box(0x404e54, x, 1.62, 41.27, 0.18, 3.09, 0.18)
  block(-1.16, 9.15, 40, 41.7)
  academic(k, rand, block)
  mosque(k, block)
  // Football pitch
  box(0xddb184, 0, 0.08, -107, 98, 0.24, 146)
  for (let i = 0; i < 14; i++) box(i % 2 === 0 ? 0x74ad54 : 0x82b956, 0, 0.232, -42 - i * 10, 87, 0.16, 10)
  function line(x, z, w, h) {
    box(0xf0f3d4, x, 0.33, z, w, 0.03, h)
  }
  for (const side of [-1, 1]) {
    line(side * 38, -107, 0.34, 120)
    line(0, -107 + side * 60, 76, 0.35)
    line(0, -107 + side * 43, 46, 0.35)
    for (const s of [-1, 1]) {
      line(s * 23, -107 + side * 51.5, 0.35, 17)
      box(curb, s * 5, 2, -107 + side * 60, 0.25, 3.4, 0.25)
    }
    box(curb, 0, 3.7, -107 + side * 60, 10.25, 0.25, 0.25)
    for (const z of [-48, -164]) {
      put('drum', 0x969d97, side * 45, 11, z, 0.37, 22, 0.37)
      box(0x4a5a5c, side * 45, 22, z, 5.1, 2, 0.52)
      for (let j = -2; j <= 2; j++) put('drum', 0xfff6c8, side * 45 + j, 22, z, 0.83, 1, 0.83, 0, pi / 2)
    }
  }
  line(0, -107, 76, 0.34)
  for (let i = 0; i < 40; i++)
    box(
      curb,
      11 * Math.cos((i * pi) / 20),
      0.33,
      -107 + 11 * Math.sin((i * pi) / 20),
      0.36,
      0.032,
      1.8,
      (-i * pi) / 20
    )
  // Canal, embankments, bridge and lakeside housing
  for (let side of [-1, 1]) {
    const x = side * 122
    for (const z of [-158, 192]) {
      far.box(0x55b6cc, x, -0.085, z, 41, 0.08, 402)
      for (let i = 0; i < 140; i++)
        far.box(0x90d3da, x + rand() * 38 - 19, -0.038, z + rand() * 402 - 201, rand() * 4, 0.01, 0.32)
    }
    for (let i = -30; i < 16; i++) tree(x + side * (22 + rand() * 7), i * 7, 1.5, 0, true)
    for (const z of [43.9, 60.1]) box(0xf7ebd3, x, 0.7, z, 51, 1.3, 0.49)
  }
  for (let i = 0; i < 860; i++) {
    const x = rand() * 760 - 380,
      z = rand() * 560 - 395
    if (Math.abs(x) > 156 || z < -225 || z > 98) tree(x, z, 1.55, 0, true)
  }
  for (let i = 0; i < 220; i++) {
    const x = rand() * 1060 - 530,
      z = rand() * 950 - 570
    if (Math.abs(x) < 158 && z > -255 && z < 150) continue
    const h = 7 + rand() ** 2 * (Math.abs(x) + Math.abs(z) > 390 ? 46 : 29),
      w = 10 + rand() * 27,
      d = 16 + rand() * 14
    far.box(pick([0xe5e1cf, 0xafc6cb, 0xf5e8db, 0xc7d5d9, 0xdbbdaa, 0xb6c6cc]), x, h / 2, z, w, h, d)
    far.box(0xc1c4bc, x, h + 0.7, z, w * 0.46, 2.67, d * 0.49)
    for (let j = 3; j < h - 1; j += 3.6) {
      far.box(0x7993a3, x, j, z, w * 0.88, 1.69, d + 0.12)
      far.box(0x7894a5, x, j, z, w + 0.12, 1.69, d * 0.76)
    }
  }
  // Tree-lined path in the foreground park
  for (let i = 0; i < 60; i++) {
    const x = i * 2 - 65,
      z = 80 + Math.sin(i * 0.118) * 6
    box(0xd5c2a3, x, 0.006, z, 2.4, 0.15, 4.3, -0.33 * Math.cos(i * 0.118))
    for (const edge of [-1, 1])
      box(0xede3c9, x, 0.08, z + 2.02 * edge, 2.25, 0.18, 0.25, -0.33 * Math.cos(i * 0.118))
    if (i % 2 === 0) put('crown', pick([0x749934, 0x5b8c3f, 0x679535]), x, 0.59, 70 + rand(), 3.1, 1.8, 2.3)
    if (i % 3 === 1) tree(x, 92 + rand() * 7, 1.42)
  }
  for (let i = 0; i < 19; i++) tree(-79 + rand() * 15, 59 - i * 10, 1.35)
  // Street activity and university vehicles
  const bus = coach()
  function parked(x, z, rot, scale = 1.14) {
    const b = bus.clone()
    b.scale.setScalar(scale)
    b.position.set(x, 0.12, z)
    b.rotation.y = rot
    scene.add(b)
    if (rot % pi === 0) block(x - 6.9, x + 6.9, z - 1.66, z + 1.66)
    else block(x - 1.67, x + 1.67, z - 6.85, z + 6.85)
  }
  parked(-34, 47.5, 0)
  parked(-52, 47.5, 0)
  parked(60, 8, pi / 2)
  const liveBus = bus.clone()
  liveBus.scale.setScalar(1.24)
  scene.add(liveBus)
  const cars = []
  for (let i = 0; i < 10; i++) {
    const car = new T.Group()
    const cg = kit(car, false),
      c = pick([0xeff2ef, 0xfbc249, 0x438a82, 0xc4543f, 0x4986bc])
    cg.put('round', c, 0, 0.75, 0, 4.68, 0.95, 2)
    cg.put('round', 0x304557, -0.27, 1.3, 0, 2.97, 0.91, 1.91)
    cg.put('round', c, -0.31, 1.73, 0, 2.43, 0.18, 1.88)
    for (const s of [-1, 1]) {
      cg.box(0xffe7af, 2.35, 0.83, s * 0.71, 0.04, 0.3, 0.46)
      for (const dx of [-1.5, 1.5]) cg.put('drum', 0x232c35, dx, 0.4, s * 0.97, 0.84, 0.32, 0.84, 0, pi / 2)
    }
    cg.shade(0, 0.15, 0, 8, 4)
    cg.finish()
    scene.add(car)
    cars.push(car)
  }
  for (let i = 0; i < 30; i++) {
    const x = i < 17 ? rand() * 28 - 14 : 55 + rand() * 1.45,
      z = i < 17 ? 32 + rand() * 7 : rand() * 95 - 65
    const shirt = pick([0xfd6a24, 0xf6f1dd, 0x3b6189, 0x563951, 0x138577])
    for (const s of [-1, 1]) {
      box(0x2b4356, x + s * 0.104, 0.55, z, 0.17, 0.86, 0.23)
      box(0x293137, x + s * 0.104, 0.23, z, 0.19, 0.15, 0.33)
      box(shirt, x + s * 0.262, 1.38, z, 0.127, 0.32, 0.26)
      box(0x985736, x + s * 0.262, 1.08, z, 0.114, 0.32, 0.18)
    }
    box(shirt, x, 1.26, z, 0.41, 0.61, 0.3)
    put('crown', 0x975534, x, 1.76, z, 0.38, 0.46, 0.38)
    put('crown', 0x292324, x, 1.91, z, 0.42, 0.21, 0.39)
  }
  // Clouds break up the hazy skyline.
  for (let i = 0; i < 30; i++) {
    const t = (i * pi) / 15,
      x = 495 * Math.cos(t),
      z = 495 * Math.sin(t),
      h = 55 + rand() * 63
    for (let j = 0; j < 6; j++)
      far.put(
        'crown',
        0xffffff,
        x + j * 13,
        h + rand() * 6,
        z + rand() * 12,
        36 + rand() * 21,
        9 + rand() * 20,
        29
      )
  }
  far.finish()
  k.finish()
  return {
    blocks,
    liveBus,
    update(time) {
      cars.forEach((c, i) => {
        const sign = i % 2 === 0 ? 1 : -1
        if (i < 6) {
          c.rotation.y = sign === 1 ? pi : 0
          c.position.set(sign * (166 - ((time * 7 + i * 62) % 353)), 0.125, 56 + (i % 2) * 2.2)
        } else {
          c.rotation.y = (sign * pi) / 2
          c.position.set(66 + (i % 2) * 6.36, 0.125, sign * (148 - ((time * 9 + i * 92) % 345)))
        }
      })
    },
  }
}
