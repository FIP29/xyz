import { kit, pi, randomSource } from './shapes.js'
import { academic, mosque } from './architecture.js'
import { landscape } from './landscape.js'
import { finishes } from './finishes.js'
import { traffic } from './traffic.js'
import { coach } from './bus.js'
import map from './district.json'
import { segments, gateRoute, atDistance } from './streets.js'

const green = 0x80b565,
  concrete = 0xe4dfcf,
  grey = 0x444747
export function world(scene, onLoad) {
  const lighting = finishes(scene, onLoad)
  const near = kit(scene),
    far = kit(scene, false),
    blocks = []
  const { put, box, label, shade } = near
  const plants = landscape(near, far, blocks)
  const rand = randomSource(985)
  const { tree, palm, bush } = plants
  far.put('pool', 0xffffff, 0, 0.205, 45, 29, 11, 1, 0, -pi / 2)
  const routes = [gateRoute(map, false), gateRoute(map, true)]
  far.put('turf', green, 0, -0.25, 0, 2200, 0.5, 2200)
  // Draw split carriageways separately so the two directions stay distinct.
  function strip(path, width, y, material, color, paint = false) {
    for (const { a, b, length, angle } of segments(path)) {
      const slab = (type, tint, along, offset, level, w, d, h = 0.03) =>
        far.put(
          type,
          tint,
          a + along * Math.cos(angle) + offset * Math.sin(angle),
          level - h / 2,
          b - along * Math.sin(angle) + offset * Math.cos(angle),
          w,
          h,
          d,
          angle
        )
      slab(material, color, length / 2, 0, y, length + Math.min(width * 0.36, 2.2), width)
      if (!paint) continue
      for (const s of [-1, 1])
        slab('box', 0xe4dec4, length / 2, s * (width / 2 - 0.28), y + 0.013, length - 0.15, 0.105)
      for (let i = 1; i < length - 1; i += 7) slab('box', 0xd6d7ca, i, 0, y + 0.015, 2.64, 0.115)
    }
  }
  for (const [i, key] of ['canal', 'canalWest'].entries()) {
    const path = map[key][0]
    strip(path, i ? 24 : 28, 0.031, 'turf', 0xb5b58b)
    strip(path, i ? 20 : 23, 0.055, 'glass', 0x397379)
    for (const { a, b, angle, length } of segments(path)) {
      for (let d = 0; d < length; d += 4) {
        const x = a + d * Math.cos(angle),
          z = b - d * Math.sin(angle)
        if (z > -280 && z < 84) blocks.push([x - 11, x + 11, z - 2.3, z + 2.3])
        for (const s of [-1, 1]) {
          const u = x + s * (15 + rand() * 4) * Math.sin(angle),
            v = z + s * (15 + rand() * 4) * Math.cos(angle)
          if (Math.abs(v + 285) < 14 || rand() < 0.41) continue
          tree(u, v, 4 + rand() * 9, true)
        }
      }
    }
  }
  put('paver', 0xdcb4a4, 0, 0.04, 0.5, 106, 0.14, 115)
  for (const [i, roads] of [map.minor, map.tertiary, map.primary].entries()) {
    for (const [w, path] of roads) {
      const width = Number(w)
      strip(path, width + 2.8, 0.117, 'paver', concrete)
      strip(path, width, 0.136 + i * 0.012, 'asphalt', 0xdddddd, i > 0)
    }
  }
  strip(map.kart[0], 5, 0.12, 'asphalt', concrete)
  // Shared paths, perimeter fence and sports grounds.
  const field = map.field[0]
  strip([...field, field[0]], 4.3, 0.126, 'paver', concrete)
  far.put('turf', 0x98c079, 0.7, 0.034, -164, 81, 0.08, 202, -0.032)
  for (const cz of [-114, -211]) {
    const cx = cz === -114 ? -1 : 2
    const line = (x, z, w, d) => far.box(0xece6cf, cx + x, 0.08, cz + z, w, 0.01, d)
    line(0, 0, 60, 0.14)
    for (const s of [-1, 1]) {
      line(30 * s, 0, 0.14, 88)
      line(0, 44 * s, 60, 0.14)
      line(0, 30 * s, 34, 0.14)
      for (const t of [-1, 1]) {
        line(17 * t, s * 37, 0.14, 14)
        box(0xf8f5e6, cx + 3.65 * t, 1.29, cz + 44 * s, 0.145, 2.51, 0.145)
      }
      box(0xf8f5e6, cx, 2.54, cz + 44 * s, 7.46, 0.135, 0.15)
    }
    for (let i = 0; i < 56; i++) {
      const a = (i * pi) / 28
      far.box(0xece6cf, cx + 8 * Math.sin(a), 0.08, cz + 8 * Math.cos(a), 0.94, 0.012, 0.14, a)
    }
  }
  for (const s of [-1, 1]) {
    for (let i = 0; i < 22; i++) {
      const z = -63 - i * 9.6
      tree(s * 46 + (i - 6) * 0.27, z, 5 + rand() * 5, true)
      if (i % 6 === 1) {
        const x = s * 41 + (i - 6) * 0.28
        put('drum', grey, x, 9, z, 0.28, 18, 0.28)
        put('lamp', 0xeeeece, x, 18, z, 1.2, 1.4, 3)
      }
    }
  }
  for (let z = -264; z < 56; z += 2.7) {
    if (Math.abs(z + 49) < 4) continue
    const x = -53.55 - Math.min(0, z + 30) * 0.023
    box(grey, x, 1.08, z, 0.095, 1.96, 0.095)
    box(concrete, x, 0.38, z, 0.32, 0.63, 2.7)
    box(grey, x, 1.91, z, 0.1, 0.1, 2.7)
    for (let j = 1; j < 6; j++) far.box(grey, x, 1.23, z - 1.34 + j * 0.44, 0.045, 1.42, 0.042)
  }
  for (let z = -268; z < 60; z += 13) {
    tree(-51.5 - Math.min(0, z + 30) * 0.023, z, 6 + rand() * 5)
  }
  // Street lighting, crossing, projecting gate sign and landscaped shuttle apron.
  function lamp(x, z) {
    if (Math.abs(x) < 210 && z > -315) far.put('pool', 0xffffff, x, 0.2, z, 18, 15, 1, 0, -pi / 2)
    put('drum', grey, x, 4, z, 0.15, 8, 0.15)
    for (const s of [-1, 1]) {
      box(grey, x + s * 0.95, 8.31, z, 2.15, 0.09, 0.1, 0, 0, s * 0.39)
      put('lamp', 0xfff7da, x + s * 2.18, 8.72, z, 1, 0.15, 0.37)
    }
  }
  for (let z = -269; z < 189; z += 23) {
    if (Math.abs(z - 66) > 5) lamp(-62.35 + Math.max(0, -z - 22) * 0.03 - Math.max(0, z - 53) * 0.022, z)
  }
  for (let x = -334; x < 411; x += 25) lamp(x, -292 + x * 0.091)
  for (let j = 0; j < 13; j++) box(0xdddac8, -69 + j * 1.1, 0.17, 56, 0.54, 0.025, 3.3)
  for (let i = 0; i < 2; i++) {
    const x = i === 0 ? -31 : 25.5
    far.put('pool', 0xffffff, x, 0.2, 56, 12, 12, 1, 0, -pi / 2)
    for (const s of [-1, 1]) {
      put('brick', 0xffbaa4, x + 4 * s, 2.63, 56, 1.1, 5.14, 2.4)
      blocks.push([x + 4 * s - 0.55, x + 4 * s + 0.55, 54.8, 57.2])
    }
    put('stone', ivory, x, 5.32, 56, 10.3, 0.65, 3)
    box(grey, x, 5.4, 57.6, 9, 0.9, 0.2)
    label('UNITED INTERNATIONAL UNIVERSITY', x, 5.38, 57.73, 8.5, 0.67, null, '#fffcf2')
  }
  for (let i = 0; i < 2; i++) {
    const x = i ? 41 : -43
    put('turf', green, x, 0.168, 49, 12, 0.081, 14)
    for (let j = 0; j < 3; j++) tree(x - 3 + j * 3, 47 + rand() * 7, 6 + rand() * 4)
  }
  for (let x = -21; x < 19; x += 2.6) {
    bush(x, 0.23, 56.4, 3.9, 1.37)
    if (x % 5 < 1 && rand() < 0.41) palm(x, 56.4, 6.8)
  }
  for (let j = 0; j < 12; j++) tree(51, -46 + j * 8.4, 7 + rand() * 5, true)
  for (let x = -51; x < 59; x += 10) tree(x, 72 + rand() * 4, 6 + rand() * 6, true)
  for (const x of [-50, -38, 34, 48]) lamp(x, 53)
  for (let i = 0; i < 13; i++) {
    const z = i * 10 - 62
    if (Math.abs(z - 34) < 6 || Math.abs(z) < 6) continue
    tree(-86 - rand() * 5, z, 8 + rand() * 5)
  }
  for (let i = 0; i < 18; i++) {
    const x = -148 + rand() * 42
    tree(x, 3 + rand() * 24, 5 + rand() * 8, true)
  }
  for (let i = 0; i < 30; i++) {
    const x = 103 + rand() * 66
    tree(x, 36 + rand() * 66, 7 + rand() * 12, true)
  }
  // Students waiting beside the coach bay and the field footpath.
  for (let i = 0; i < 27; i++) {
    const x = i < 16 ? rand() * 39 - 21 : -45 + (i - 16) * 0.42
    const z = i < 16 ? 48.2 + rand() * 1.63 : -62 - i * 6
    const shirt = [0xc1663e, 0x447181, 0x496353, 0x7d3d49, 0xf4efe6][i % 5]
    const a = rand() * pi * 2
    for (const side of [-1, 1]) {
      put('drum', 0x24333d, x + 0.1 * side, 0.59, z, 0.15, 0.88, 0.17)
      put('drum', 0x955938, x + 0.24 * side, 1.18, z, 0.113, 0.55, 0.105)
    }
    box(shirt, x, 1.28, z, 0.42, 0.58, 0.27, a)
    put('ball', 0xaa6946, x, 1.74, z, 0.32, 0.43, 0.35)
    put('ball', 0x2f2928, x, 1.84, z, 0.34, 0.27, 0.37)
    shade(x, 0.196, z, 1, 0.9)
  }
  // Guard rails on the Madani Avenue bridge.
  for (const z of [-300, -276]) {
    for (let x = 55; x < 96; x += 2.8) {
      far.box(concrete, x, 1, z + (x - 75) * 0.09, 0.23, 1.9, 0.24)
      far.box(grey, x, 1.68, z + (x - 75) * 0.09, 2.85, 0.16, 0.14, -0.09)
    }
  }
  // Field-side seating, terraced planters and the national flag.
  for (const s of [-1, 1]) {
    for (const x of [11.5, 29, 39]) {
      const pos = s * x
      put('brick', 0xdbaa8c, pos, 0.38, -51, 7, 0.6, 3.6)
      put('stone', concrete, pos, 0.69, -51, 7.18, 0.17, 3.74)
      for (let j = -2; j <= 2; j++) bush(pos + 1.25 * j, 0.76, -51, 2.3, 1.2)
      if (x === 11.5) palm(pos, -51, 7)
      else tree(pos, -51, 6.5 + x * 0.05)
      blocks.push([pos - 3.6, pos + 3.6, -52.9, -49.1])
    }
    for (let i = 0; i < 4; i++)
      put('stone', concrete, s * 25, 0.23 + i * 0.14, -43.1 - i * 0.55, 17, 0.26, 0.58)
    for (let i = 0; i < 3; i++) {
      const x = s * 20
      box(0x805037, x, 0.59, -51 + i * 0.15, 4, 0.11, 0.13)
    }
    for (const u of [-1, 1]) box(grey, 20 * s + u * 1.55, 0.36, -50.85, 0.12, 0.47, 0.44)
  }
  put('drum', 0xc7c7ba, 5, 6.78, -54, 0.127, 13.42, 0.127)
  box(0x006349, 3.04, 12.16, -54, 3.88, 2.3, 0.051)
  put('drum', 0xdb2532, 3.21, 12.16, -54, 1.51, 0.1, 1.51, 0, pi / 2)
  academic(near, plants, blocks)
  mosque(near, blocks, plants)
  district(far, plants, blocks, rand)
  const liveBus = coach()
  liveBus.position.set(0, 0.166, 46)
  liveBus.rotation.y = pi + 0.013
  scene.add(liveBus)
  for (const [x, z, angle] of [
    [-15, 51.9, pi + 0.013],
    [15, 51.9, pi + 0.013],
    [39, 62, pi + 0.025],
    [-46, -9, -pi / 2],
  ]) {
    const parked = liveBus.clone()
    parked.position.set(x, 0.16, z)
    parked.rotation.y = angle
    scene.add(parked)
    const r = Math.abs(Math.sin(angle)) > 0.5 ? 1.52 : 6.1
    blocks.push([x - r, x + r, z - (7.62 - r), z + 7.62 - r])
  }
  // A separate contact patch keeps the moving stop coach legible on the paving.
  shade(0, 0.184, 46, 16, 4.6)
  near.finish()
  far.finish()
  return {
    update: traffic(scene, map),
    blocks,
    liveBus,
    lighting,
    approach: (inbound, meters) => atDistance(routes[Number(inbound)], meters),
  }
}
const ivory = 0xfffdf6

function district(far, { tree }, blocks, random) {
  const { put, box, label } = far
  function apartment(x, z, w, d, h, a) {
    const tint = [0xc9c2ac, 0xd9dcde, 0xf1e2c6, 0xcfad9f, 0xb6b5ad][Math.floor(random() * 5)]
    put('residential', tint, x, h / 2, z, w, h, d, a)
    box(0xaaa79a, x, h + 0.12, z, w + 0.4, 0.3, d + 0.4, a)
    if (h > 8) {
      box(tint, x, h + 1.41, z, w * 0.34, 2.6, d * 0.4, a)
      put('drum', 0x484546, x + w * 0.22, h + 1.2, z, 1.81, 2.23, 1.8)
    }
  }
  for (const [name, points] of map.buildings) {
    const xs = points.map((p) => p[0]),
      zs = points.map((p) => p[1])
    const l = Math.min(...xs),
      r = Math.max(...xs),
      t = Math.min(...zs),
      b = Math.max(...zs)
    const x = (l + r) / 2,
      z = (t + b) / 2
    if (x > -71 && x < 85 && z < 84 && z > -300) continue
    const w = Math.max(2, r - l - 1),
      d = Math.max(2, b - t - 1)
    const h =
      name === 'hospital'
        ? 36
        : name === 'unimart'
          ? 12
          : name === 'frame'
            ? 19.5
            : w > 12
              ? (2 + Math.floor(random() * 6)) * 3.25
              : 3.25
    if (name === 'frame') {
      for (let i = 0; i <= h; i += 3.25) box(0xaba799, x, i, z, w, 0.31, d)
      for (let i = 0; i <= 4; i++)
        for (let j = 0; j <= 4; j++)
          box(0x908e81, x + w * (i / 4 - 0.5), h / 2, z + d * (j / 4 - 0.5), 0.45, h + 1, 0.45)
    } else apartment(x, z, w, d, h, 0)
    if (name === 'unimart') {
      box(grey, r - 0.39, 8, z, 0.5, 4, 14)
      label('unimart', r - 0.11, 8, z, 11, 3, null, '#ff4438', pi / 2)
    }
    if (l < 100 && r > -170 && t < 80 && b > -276) blocks.push([l, r, t, b])
  }
  // Beyond the mapped blocks only, suggest the distant Dhaka skyline.
  for (let i = 0; i < 248; i++) {
    const a = random() * pi * 2,
      r = 370 + random() * 460
    apartment(
      r * Math.sin(a),
      r * Math.cos(a) - 75,
      14 + random() * 26,
      14 + random() * 19,
      (2 + Math.floor(random() ** 2 * 17)) * 3.25,
      a
    )
  }
  const paths = [...map.primary, ...map.tertiary, ...map.minor].flatMap(([, p]) => segments(p))
  for (let i = 0; i < 1150; i++) {
    const x = (random() - 0.5) * 890,
      z = random() * 810 - 465
    if ((x > -84 && x < 102 && z > -317 && z < 84) || (x > -160 && x < -84 && z > -270 && z < -195)) continue
    const busy = paths.some((s) => {
      const dx = x - s.a,
        dz = z - s.b,
        d = dx * Math.cos(s.angle) - dz * Math.sin(s.angle)
      return d >= 0 && d <= s.length && Math.abs(dx * Math.sin(s.angle) + dz * Math.cos(s.angle)) < 7
    })
    if (!busy) tree(x, z, 6 + random() * 11, true)
  }
}
