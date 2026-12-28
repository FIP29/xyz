import * as T from 'three'
export function canStand(blocks, x, z) {
  if (x < -165 || x > 93 || z < -276 || z > 78) return false
  return !blocks.some(([l, r, t, b]) => x > l - 0.36 && x < r + 0.36 && z > t - 0.36 && z < b + 0.36)
}
export function move(blocks, position, dx, dz) {
  const steps = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.22))
  for (let i = 0; i < steps; i++) {
    if (canStand(blocks, position.x + dx / steps, position.z)) position.x += dx / steps
    if (canStand(blocks, position.x, position.z + dz / steps)) position.z += dz / steps
  }
}
export function avatar(female) {
  const body = new T.Group(),
    limbs = []
  const fabric = female ? 0x158583 : 0xed581e,
    hair = 0x30231e,
    skin = 0xad6440,
    jeans = 0x243749
  function part(root, color, x, y, z, w, h, d, round = false) {
    const m = new T.Mesh(
      round ? new T.SphereGeometry(0.5, 12, 10) : new T.BoxGeometry(),
      new T.MeshLambertMaterial({ color })
    )
    m.scale.set(w, h, d)
    m.position.set(x, y, z)
    m.castShadow = true
    root.add(m)
    return m
  }
  part(body, fabric, 0, 1.13, 0, 0.43, 0.61, 0.27)
  part(body, skin, 0, 1.49, 0, 0.14, 0.2, 0.13)
  part(body, skin, 0, 1.68, 0.01, 0.34, 0.41, 0.35, true)
  part(body, hair, 0, 1.78, -0.038, 0.38, 0.3, 0.38, true)
  part(body, hair, 0, 1.66, -0.102, 0.35, 0.29, 0.24, true)
  if (female) {
    part(body, hair, 0, 1.52, -0.214, 0.25, 0.53, 0.17, true)
    part(body, fabric, 0, 0.85, 0, 0.48, 0.35, 0.34)
  }
  part(body, jeans, 0, 1.14, -0.199, 0.36, 0.52, 0.21)
  part(body, 0x49596d, 0, 1.05, -0.307, 0.28, 0.22, 0.059)
  for (const s of [-1, 1]) {
    part(body, jeans, s * 0.149, 1.26, 0.135, 0.051, 0.39, 0.045)
    part(body, 0x291e1b, s * 0.062, 1.68, 0.175, 0.035, 0.035, 0.02, true)
    const leg = new T.Group(),
      arm = new T.Group()
    leg.position.set(0.108 * s, 0.87, 0)
    arm.position.set(0.268 * s, 1.37, 0)
    body.add(leg, arm)
    part(leg, jeans, 0, -0.39, 0, 0.177, 0.79, 0.207)
    part(leg, 0xf5f5ed, 0, -0.8, 0.037, 0.182, 0.135, 0.294)
    part(arm, fabric, 0, -0.115, 0, 0.132, 0.33, 0.227)
    part(arm, skin, 0, -0.433, 0, 0.112, 0.34, 0.148)
    limbs.push({ leg, arm, s })
  }
  const shadow = new T.Mesh(
    new T.CircleGeometry(0.49, 20),
    new T.MeshBasicMaterial({ color: 0x1d252a, transparent: true, opacity: 0.32 })
  )
  shadow.rotation.x = -Math.PI / 2
  shadow.position.y = 0.035
  body.add(shadow)
  body.userData.step = (t) =>
    limbs.forEach(({ leg, arm, s }) => {
      leg.rotation.x = Math.sin(t) * 0.62 * s
      arm.rotation.x = -Math.sin(t) * 0.46 * s
    })
  return body
}
