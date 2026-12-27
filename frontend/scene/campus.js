import * as T from 'three'
import { world } from './world.js'
import { move, avatar } from './walk.js'
import { pi } from './shapes.js'

export function campus(el, tags) {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(39, 1, 0.16, 1300)
  const renderer = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' })
  el.append(renderer.domElement)
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFSoftShadowMap
  renderer.shadowMap.autoUpdate = false
  renderer.shadowMap.needsUpdate = true
  const gl = renderer.getContext(),
    debug = gl.getExtension('WEBGL_debug_renderer_info')
  const software = debug && /swiftshader|llvmpipe/i.test(gl.getParameter(debug.UNMASKED_RENDERER_WEBGL))
  const fog = new T.FogExp2(0xc7e3f4, 0.00192)
  scene.fog = fog
  const sky = new T.HemisphereLight(0xfff8ef, 0xc0d2ed, 1.71)
  const sun = new T.DirectionalLight(0xfff0cd, 2.13)
  sun.position.set(-95, 164, 93)
  sun.castShadow = true
  Object.assign(sun.shadow.camera, { left: -117, right: 117, bottom: -114, top: 114, far: 450 })
  sun.shadow.mapSize.set(2048, 2048)
  sun.shadow.bias = -0.00026
  sun.shadow.normalBias = 0.088
  scene.add(sun, sky)
  const { blocks, liveBus, update } = world(scene)
  // Map the first section of each GPS path onto the stylized campus approach.
  const nearGate = new Map()
  function motion(signals) {
    const nearby = signals.filter((s) => s.gateMeters < 310 && ['DEPARTED', 'DELAYED'].includes(s.status))
    for (const [id, bus] of nearGate)
      if (!nearby.some((s) => s.id === id)) {
        scene.remove(bus)
        nearGate.delete(id)
        dirty = true
      }
    for (const s of nearby) {
      let b = nearGate.get(s.id)
      if (!b) {
        b = liveBus.clone()
        b.visible = true
        nearGate.set(s.id, b)
        scene.add(b)
      }
      const d = s.gateMeters
      const lane = s.inbound ? 4 : -3
      const x = 3 + Math.min(63 + lane, d)
      const z = 52 + lane - Math.max(0, d - 63 - lane)
      b.userData.to = new T.Vector3(x, 0.15, z)
      b.rotation.y = (d < 63 + lane ? 0 : pi / 2) + (s.inbound ? pi : 0)
      if (!b.userData.initialized || software || b.position.distanceTo(b.userData.to) > 35)
        b.position.copy(b.userData.to)
      b.userData.initialized = true
      dirty = true
    }
  }
  const people = [avatar(false), avatar(true)]
  scene.add(...people)
  people.forEach((a) => (a.visible = false))
  const keys = new Set(),
    joy = { x: 0, y: 0 }
  let yaw,
    pitch,
    distance,
    target,
    home = true,
    walking = null,
    active = true,
    night = false,
    selected = null
  let dirty = true
  let width = 0,
    height = 0,
    step = 0,
    elapsed = 0
  const eye = new T.Vector3(),
    dir = new T.Vector3()
  function reset() {
    dirty = true
    home = true
    yaw = 0.64
    pitch = 0.29
    const aspect = width / height
    distance = Math.max(196, 276 / aspect)
    target = new T.Vector3(-18, 15, 13)
    if (width < 760) {
      distance = Math.max(192, 139 / aspect)
      target.set(0, 9, 7)
    }
    camera.fov = walking ? 58 : 39
    camera.updateProjectionMatrix()
    if (walking) {
      distance = 4.7
      pitch = 0.21
      yaw = 1.35
      walking.rotation.y = pi + yaw
      walking.position.set(23, 0.24, 42.1)
    }
  }
  function resize() {
    dirty = true
    width = el.clientWidth
    height = el.clientHeight
    if (!width || !height) return
    camera.aspect = width / height
    camera.updateProjectionMatrix()
    renderer.setPixelRatio(
      Math.min(software && walking ? 0.65 : 1.6, devicePixelRatio, Math.sqrt(3000000 / (width * height)))
    )
    renderer.setSize(width, height)
    if (home && !walking) reset()
  }
  resize()
  reset()
  new ResizeObserver(resize).observe(el)
  function zoom(scale) {
    dirty = true
    home = false
    distance = T.MathUtils.clamp(distance * scale, walking ? 2 : 42, walking ? 10 : 420)
  }
  function setNight(value) {
    dirty = true
    night = value
    el.classList.toggle('night', value)
    fog.color.setHex(value ? 0x192f53 : 0xc7e3f4)
    sky.intensity = value ? 0.84 : 1.71
    sky.color.setHex(value ? 0x91baff : 0xfff8ef)
    sun.intensity = value ? 0.38 : 2.13
    sun.color.setHex(value ? 0x99bcff : 0xfff0cd)
  }
  const touches = new Map()
  el.addEventListener('pointerdown', (e) => {
    touches.set(e.pointerId, [e.clientX, e.clientY])
    el.setPointerCapture(e.pointerId)
  })
  el.addEventListener('pointermove', (e) => {
    const old = touches.get(e.pointerId)
    if (!old) return
    const x = e.clientX,
      y = e.clientY
    touches.set(e.pointerId, [x, y])
    dirty = true
    home = false
    if (touches.size === 2) {
      const [a, b] = [...touches.entries()].find(([id]) => id !== e.pointerId)[1]
      zoom(Math.hypot(old[0] - a, old[1] - b) / Math.max(1, Math.hypot(x - a, y - b)))
    } else if (e.buttons === 2 && !walking) {
      target.x -= (((x - old[0]) * Math.cos(yaw) + (y - old[1]) * Math.sin(yaw)) * distance) / height
      target.z -= (((y - old[1]) * Math.cos(yaw) - (x - old[0]) * Math.sin(yaw)) * distance) / height
      target.x = T.MathUtils.clamp(target.x, -95, 95)
      target.z = T.MathUtils.clamp(target.z, -150, 80)
    } else {
      yaw -= (x - old[0]) * 0.005
      pitch = T.MathUtils.clamp(pitch + (y - old[1]) * 0.004, walking ? -0.08 : 0.105, walking ? 1.21 : 1.48)
    }
  })
  el.addEventListener('lostpointercapture', (e) => touches.delete(e.pointerId))
  el.addEventListener('contextmenu', (e) => e.preventDefault())
  el.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault()
      zoom(Math.exp(e.deltaY * 0.001))
    },
    { passive: false }
  )
  window.addEventListener('keydown', (e) => {
    if (walking && active && !document.querySelector('dialog[open]')) keys.add(e.code)
  })
  window.addEventListener('keyup', (e) => keys.delete(e.code))
  window.addEventListener('blur', () => {
    keys.clear()
    joy.x = joy.y = 0
  })
  function walk(gender) {
    people.forEach((a) => (a.visible = false))
    walking = gender ? people[gender === 'female' ? 1 : 0] : null
    if (walking) {
      walking.visible = true
      walking.rotation.y = pi
    }
    keys.clear()
    joy.x = joy.y = 0
    resize()
    reset()
  }
  function tickWalk(dt) {
    const x =
      joy.x +
      Number(keys.has('KeyD') || keys.has('ArrowRight')) -
      Number(keys.has('KeyA') || keys.has('ArrowLeft'))
    const z =
      joy.y +
      Number(keys.has('KeyS') || keys.has('ArrowDown')) -
      Number(keys.has('KeyW') || keys.has('ArrowUp'))
    const length = Math.hypot(x, z)
    if (length > 0.08) {
      const speed = (dt * (keys.has('ShiftLeft') ? 7 : 4.7)) / Math.max(1, length)
      const dx = x * Math.cos(yaw) + z * Math.sin(yaw),
        dz = -x * Math.sin(yaw) + z * Math.cos(yaw)
      const extra = liveBus.visible ? [[liveBus.position.x - 7.5, liveBus.position.x + 7.5, 45, 49.2]] : []
      move([...blocks, ...extra], walking.position, speed * dx, speed * dz)
      walking.rotation.y = Math.atan2(dx, dz)
      step += speed * length * 2.7
    } else step = 0
    walking.userData.step(step)
    const { x: px, z: pz } = walking.position
    walking.position.y = pz < -37 && Math.abs(px) < 44 ? 0.33 : 0.24
    target.copy(walking.position)
    target.y += 1.13
  }
  function label(el, x, y, z) {
    if (!el) return
    const v = new T.Vector3(x, y, z).project(camera)
    el.style.visibility =
      walking || Math.abs(v.z) > 1 || Math.abs(v.x) > 0.97 || Math.abs(v.y) > 0.99 ? 'hidden' : 'visible'
    el.style.left = ((v.x + 1) * width) / 2 + 'px'
    el.style.top = ((1 - v.y) * height) / 2 + 'px'
  }
  let last = -10000
  function draw(ms) {
    requestAnimationFrame(draw)
    if (software && !dirty && (!walking || (!keys.size && !joy.x && !joy.y && !step))) return
    if (!active || !width || document.hidden || ms - last < (walking || touches.size ? 16 : 32)) return
    const dt = Math.min(0.1, (ms - last) / 1000)
    dirty = false
    last = ms
    elapsed += dt
    if (walking) tickWalk(dt)
    dir.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch))
    eye.copy(target).addScaledVector(dir, distance)
    if (walking) {
      // Pull the camera forward before walls can obscure the pedestrian.
      for (let d = 0.5; d < distance; d += 0.25) {
        const x = target.x + dir.x * d,
          z = target.z + dir.z * d
        if (blocks.some(([l, r, t, b]) => x > l && x < r && z > t && z < b)) {
          eye.copy(target).addScaledVector(dir, Math.max(0.52, d - 0.3))
          break
        }
      }
    }
    camera.position.copy(eye)
    camera.lookAt(target)
    camera.updateMatrixWorld()
    update(elapsed)
    for (const b of nearGate.values()) b.position.lerp(b.userData.to, 1 - Math.exp(-2 * dt))
    label(tags.campus, 0, 44, 8)
    label(tags.stop, 3, 5.1, 47)
    renderer.render(scene, camera)
    el.classList.add('ready')
  }
  requestAnimationFrame(draw)
  liveBus.position.set(3, 0.16, 47.5)
  return {
    walk,
    zoom,
    reset,
    joy,
    setNight,
    active(value) {
      active = value
      keys.clear()
      if (active) resize()
    },
    focus() {
      dirty = true
      target.set(1, 6, 43)
      distance = 64
      pitch = 0.29
      yaw = 0.38
      home = false
    },
    feed(signals) {
      motion(signals)
      selected = signals.find(
        (s) => (s.status === 'BOARDING' && !s.inbound) || (s.status === 'ARRIVED' && s.inbound)
      )
      if (liveBus.visible !== !!selected) dirty = true
      liveBus.visible = !!selected
      return selected
    },
  }
}
