import * as T from 'three'
import { surface, texture, randomSource, pi } from './shapes.js'

// Scatter leaves about branch tips, drawing the shaded lower clusters first.
// Keep the cutouts opaque so overlapping trees can share a depth buffer.
function crown(index) {
  const random = randomSource(902 + index)
  const map = texture(512, 512, (c) => {
    const tips = []
    for (let i = 0; i < 128; i++) {
      const a = random() * pi * 2,
        r = Math.sqrt(random()) * (0.93 + 0.12 * Math.sin(a * 5))
      const x = 256 + 188 * r * Math.cos(a),
        y = 256 + 179 * r * Math.sin(a)
      tips.push({ x, y, r })
    }
    for (const { x, y, r } of tips.sort((a, b) => b.y - a.y)) {
      const size = 22 + random() * 28
      const light = (1 - y / 510) * 28 + random() * 10 + (r - 0.5) * 4
      for (let j = 0; j < 100; j++) {
        const a = random() * 6.28,
          dist = size * Math.sqrt(random())
        const u = dist * Math.cos(a),
          v = dist * Math.sin(a)
        const l = Math.floor(9 + light - (8 * v) / size + random() * 12)
        c.fillStyle =
          'hsl(' +
          Math.floor(108 - l * 0.65 + index * 9 + random() * 9) +
          ', ' +
          (33 + Math.floor(random() * 22)) +
          '%, ' +
          l +
          '%)'
        c.beginPath()
        c.ellipse(x + u, y + v, 4 + random() * 7, 2 + random() * 3, a, 0, pi * 2)
        c.fill()
      }
    }
  })
  const mat = new T.MeshLambertMaterial({ map, side: T.DoubleSide, alphaTest: 0.39 })
  // The light over a crown is diffuse, without seams between intersecting branches.
  mat.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace(
      '#include <normal_fragment_begin>',
      T.ShaderChunk.normal_fragment_begin.replace('normal *= faceDirection;', '')
    )
    s.vertexShader = s.vertexShader.replace(
      '#include <defaultnormal_vertex>',
      `
 #include <defaultnormal_vertex>
 transformedNormal = mat3(viewMatrix) * normalize(vec3(position.x*.55,1.,position.y*.4));`
    )
  }
  surface('crown' + index, mat, new T.PlaneGeometry())
}
function frond() {
  const map = texture(256, 512, (c) => {
    const random = randomSource(201)
    c.strokeStyle = '#849249'
    c.lineWidth = 4
    c.beginPath()
    c.moveTo(128, 512)
    c.lineTo(128, 0)
    c.stroke()
    for (let i = 0; i < 92; i++) {
      const v = i / 92,
        y = v * 505,
        spread = 110 * Math.pow(Math.sin(v * pi), 0.7)
      for (const side of [-1, 1]) {
        c.strokeStyle = ['#738532', '#859449', '#465e21', '#49662f'][Math.floor(random() * 4)]
        c.lineWidth = 4 + random() * 3
        c.beginPath()
        c.moveTo(128, y)
        c.quadraticCurveTo(
          128 + side * spread * 0.6,
          y - 9,
          128 + side * spread * (0.7 + random() * 0.3),
          y - 38 * random() - 24
        )
        c.stroke()
      }
    }
  })
  const geo = new T.PlaneGeometry(1, 1, 1, 9)
  const p = geo.attributes.position
  for (let i = 0; i < p.count; i++) {
    const r = p.getY(i) + 0.5
    p.setXYZ(i, p.getX(i), r * (1.1 - 1.33 * r), r)
  }
  geo.computeVertexNormals()
  surface('frond', new T.MeshLambertMaterial({ map, alphaTest: 0.32, side: T.DoubleSide }), geo)
}
export function landscape(near, far, blocks) {
  const rand = randomSource(223)
  crown(0)
  crown(1)
  frond()
  function bush(x, y, z, w, h, k = near, angle = 0, tint = 0xffffff) {
    const type = rand() < 0.5 ? 'crown0' : 'crown1'
    for (let i = 0; i < 3; i++) k.put(type, tint, x, y + h * 0.44, z, w, h, 1, angle + (i * pi) / 3, 0.21)
    k.put(type, tint, x, y + h * 0.61, z, w * 0.86, w * 0.81, 1, angle, -1.35)
  }
  function tree(x, z, h = 8, remote = false) {
    const k = remote ? far : near,
      angle = rand() * pi
    const w = h * (0.58 + rand() * 0.44),
      color = [0xb8cd9d, 0xecdd91, 0xcfdeca, 0xfff4b5, 0xe0e5b8][Math.floor(rand() * 5)]
    k.put('drum', 0x615043, x, h * 0.26, z, 0.041 * h, h * 0.54, 0.046 * h)
    k.shade(x, 0.221, z, w * 1.42, w * 1.36)
    if (!remote) {
      blocks.push([x - 0.18, x + 0.18, z - 0.18, z + 0.18])
      for (let i = 0; i < 4; i++) {
        const a = angle + i * 1.57
        k.put(
          'drum',
          0x514236,
          x + 0.077 * h * Math.sin(a),
          h * 0.415,
          z + 0.077 * h * Math.cos(a),
          0.018 * h,
          h * 0.34,
          0.018 * h,
          a,
          0.48
        )
      }
    }
    bush(x, h * 0.31, z, w, h * 0.77, k, angle, color)
    if (!remote)
      for (let i = 0; i < 4; i++) {
        const t = angle + 1.57 * i
        bush(
          x + w * 0.27 * Math.cos(t),
          h * (0.31 + rand() * 0.18),
          z + w * 0.27 * Math.sin(t),
          w * 0.59,
          h * 0.49,
          k,
          t,
          color
        )
      }
  }
  function palm(x, z, h) {
    near.put('drum', 0x81705a, x, h / 2, z, 0.36, h, 0.36)
    near.shade(x, 0.216, z, 4, 4)
    blocks.push([x - 0.17, x + 0.17, z - 0.17, z + 0.17])
    for (let i = 0; i < 18; i++) {
      const a = i * 2.4
      near.put('frond', i > 10 ? 0xfaf0b0 : 0xcfd39c, x, h, z, 1.26, 3, 3 + rand(), a, 0.55 - i * 0.084)
    }
  }
  return { bush, tree, palm }
}
