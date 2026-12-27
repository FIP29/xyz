import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

export const pi = Math.PI
const shapes = {
  box: new T.BoxGeometry(),
  round: new RoundedBoxGeometry(1, 1, 1, 2, 0.1),
  drum: new T.CylinderGeometry(0.5, 0.5, 1, 12),
  cone: new T.CylinderGeometry(0.04, 0.5, 1, 7),
  leaf: new T.IcosahedronGeometry(0.5, 0),
  crown: new T.DodecahedronGeometry(0.5, 0),
  ball: new T.SphereGeometry(0.5, 20, 12),
  dome: new T.SphereGeometry(0.5, 24, 12, 0, pi * 2, 0, pi / 2),
  shade: new T.PlaneGeometry(),
}
const material = new T.MeshLambertMaterial()
const foliage = new T.MeshLambertMaterial({ flatShading: true })
function texture(w, h, draw) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = T.MathUtils.ceilPowerOfTwo(h)
  const ctx = canvas.getContext('2d')
  ctx.scale(1, canvas.height / h)
  draw(ctx, w, h)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return map
}
const shadowMat = new T.MeshBasicMaterial({
  transparent: true,
  depthWrite: false,
  map: texture(128, 128, (c) => {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64)
    g.addColorStop(0, '#111f2a88')
    g.addColorStop(0.52, '#142a3538')
    g.addColorStop(1, '#15243200')
    c.fillStyle = g
    c.fillRect(0, 0, 128, 128)
  }),
})

/** Batch the static environment by geometry so thousands of windows, trees and curbs take a few draws. */
export function kit(root, shadow = true) {
  const batches = {},
    dummy = new T.Object3D()
  function put(type, color, x, y, z, w, h, d, ry = 0, rx = 0, rz = 0) {
    dummy.position.set(x, y, z)
    dummy.scale.set(w, h, d)
    dummy.rotation.set(rx, ry, rz, 'YXZ')
    dummy.updateMatrix()
    ;(batches[type] ??= []).push([dummy.matrix.clone(), new T.Color(color)])
  }
  const box = (...a) => put('box', ...a)
  function shade(x, y, z, w, d) {
    put('shade', 0xffffff, x, y, z, w, d, 1, 0, -pi / 2)
  }
  function label(text, x, y, z, w, h, bg, fg, angle = 0, font = 'bold', ratio = 1024) {
    const map = texture(ratio, Math.round((ratio * h) / w), (c, a, b) => {
      if (bg) {
        c.fillStyle = bg
        c.fillRect(0, 0, a, b)
      }
      c.fillStyle = fg
      c.font = font + ' ' + Math.floor(b * 0.88) + 'px Arial,sans-serif'
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      c.fillText(text, a / 2, b * 0.55, a * 0.96)
    })
    const sign = new T.Mesh(
      new T.PlaneGeometry(w, h),
      new T.MeshBasicMaterial({ map, transparent: !bg, side: T.DoubleSide })
    )
    sign.position.set(x, y, z)
    sign.rotation.y = angle
    root.add(sign)
    return sign
  }
  function finish() {
    for (const [type, items] of Object.entries(batches)) {
      const mat = type === 'shade' ? shadowMat : type === 'leaf' || type === 'crown' ? foliage : material
      const mesh = new T.InstancedMesh(shapes[type], mat, items.length)
      items.forEach(([matrix, color], i) => {
        mesh.setMatrixAt(i, matrix)
        mesh.setColorAt(i, color)
      })
      mesh.castShadow = shadow && type !== 'shade'
      mesh.receiveShadow = type !== 'shade'
      root.add(mesh)
    }
  }
  return { put, box, shade, label, finish }
}
export function randomSource(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
}
