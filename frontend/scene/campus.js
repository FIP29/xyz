import * as T from 'three'
import { world } from './world.js'
import { move, avatar } from './walk.js'
import { pi } from './shapes.js'

export function campus(el, tags) {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(39, 1, 0.32, 1400)
  const renderer = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' })
  el.append(renderer.domElement)
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFSoftShadowMap
  renderer.shadowMap.autoUpdate = false
  renderer.shadowMap.needsUpdate = true
  const gl = renderer.getContext(),
    debug = gl.getExtension('WEBGL_debug_renderer_info')
  const software = debug && /swiftshader|llvmpipe/i.test(gl.getParameter(debug.UNMASKED_RENDERER_WEBGL))
  const fog = new T.FogExp2(0xc5d7e5, 0.00192)
  scene.fog = fog
  const sky = new T.HemisphereLight(0xeaf4ff, 0xb1ada9, 1.67)
  const sun = new T.DirectionalLight(0xfff1df, 3.02)
  sun.position.set(80, 117, 113)
  sun.castShadow = true
  Object.assign(sun.shadow.camera, { left: -117, right: 117, bottom: -114, top: 114, far: 450 })
  sun.shadow.mapSize.set(2048, 2048)
  sun.shadow.bias = -0.00026
  sun.shadow.normalBias = 0.088
  scene.add(sun, sun.target, sky)
  // Cache a local shadow map. Only move it after a significant pan or walk.
  function centerShadows(x, z) {
    if (Math.abs(sun.target.position.x - x) < 65 && Math.abs(sun.target.position.z - z) < 65) return
    sun.target.position.set(x, 0, z)
    sun.position.set(x + 80, 117, z + 113)
    renderer.shadowMap.needsUpdate = true
  }
  let loaded = false
  const { blocks, liveBus, lighting, approach, update } = world(scene, () => {
    loaded = dirty = true
    renderer.shadowMap.needsUpdate = true
  })
  // Follow the same centreline as the district roads, even for coarse public signals.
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
      const state = b.userData
      if (state.to === s.gateMeters && state.inbound === s.inbound) continue
      state.inbound = s.inbound
      state.to = s.gateMeters
      if (state.distance === undefined || software || Math.abs(state.to - state.distance) > 35)
        state.distance = state.to
      dirty = true
    }
  }
  // Anisotropic filtering is especially expensive on a CPU WebGL fallback.
  if (software)
    scene.traverse((mesh) => {
      if (mesh.material?.map) mesh.material.map.anisotropy = 1
    })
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
    yaw = -0.57
    pitch = 0.205
    const aspect = width / height
    distance = Math.max(182, 298 / aspect)
    target = new T.Vector3(-19, 18, -7)
    if (width < 760) {
      distance = Math.max(193, 183 / aspect)
      target.set(0, 13, 7)
    }
    camera.fov = walking ? 58 : 39
    camera.updateProjectionMatrix()
    if (walking) {
      distance = 4.7
      pitch = 0.085
      yaw = -0.44
      walking.rotation.y = pi + yaw
      walking.position.set(-7, 0.16, 52.4)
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

    lighting.light(value)
    el.classList.toggle('night', value)
    fog.color.setHex(value ? 0x172d4c : 0xc5d7e5)
    sky.intensity = value ? 0.84 : 1.67
    sky.color.setHex(value ? 0x91baff : 0xeaf4ff)
    sun.intensity = value ? 0.38 : 3.02
    sun.color.setHex(value ? 0x99bcff : 0xfff1df)
  }
  const touches = new Map()
  el.addEventListener('pointerdown', (e) => {
    if (e.target.closest('a')) return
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
      target.x = T.MathUtils.clamp(target.x, -210, 195)
      target.z = T.MathUtils.clamp(target.z, -310, 95)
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
      const extra = liveBus.visible ? [[-6.1, 6.1, 44.4, 47.6]] : []
      move([...blocks, ...extra], walking.position, speed * dx, speed * dz)
      walking.rotation.y = Math.atan2(dx, dz)
      step += speed * length * 2.7
    } else step = 0
    walking.userData.step(step)
    const { x: px, z: pz } = walking.position
    walking.position.y = pz < -60 && Math.abs(px) < 40 ? 0.09 : 0.163
    target.copy(walking.position)
    target.y += 1.13
  }
  function label(el, x, y, z) {
    if (!el) return
    const v = new T.Vector3(x, y, z).project(camera)
    el.style.visibility =
      walking || Math.abs(v.z) > 1 || Math.abs(v.x) > 0.97 || Math.abs(v.y) > 0.99 ? 'hidden' : 'visible'
    const left = ((v.x + 1) * width) / 2
    const top = ((1 - v.y) * height) / 2
    el.style.left = left + 'px'
    el.style.top = top + 'px'
    return { left, top }
  }
  let last = -10000
  function draw(ms) {
    requestAnimationFrame(draw)
    if (software && !dirty && (!walking || (!keys.size && !joy.x && !joy.y && !step))) return
    if (!loaded || !active || !width || document.hidden || ms - last < (walking || touches.size ? 16 : 32))
      return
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
    centerShadows(target.x, target.z)
    update(elapsed)
    lighting.sky.position.copy(eye)
    // Interpolate distance, not world position, so the bus stays on the bend.
    for (const b of nearGate.values()) {
      const state = b.userData
      state.distance = T.MathUtils.damp(state.distance, state.to, 3, dt)
      const { x, z } = approach(state.inbound, state.distance)
      const front = approach(state.inbound, state.distance + 3)
      const rear = approach(state.inbound, state.distance - 3)
      b.position.set(x, 0.16, z)
      b.rotation.y = Math.atan2(rear.z - front.z, front.x - rear.x) + (state.inbound ? pi : 0)
    }
    const building = label(tags.campus, 0, 45, 17)
    // A steep overhead view can project both pins onto the same spot.
    const stop = label(tags.stop, 0, 4.6, 46)
    if (eye.z < 38 && eye.y < 43 + (38 - eye.z) * 2) tags.stop.style.visibility = 'hidden'
    else if (selected && Math.abs(building.left - stop.left) < 135 && Math.abs(building.top - stop.top) < 48)
      tags.campus.style.top = stop.top - 48 + 'px'
    renderer.render(scene, camera)
    if (loaded) el.classList.add('ready')
  }
  requestAnimationFrame(draw)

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
    focus(view) {
      dirty = true
      const [x, y, z, azimuth, elevation, range] =
        view === 'field-view'
          ? [0, 16, -37, pi + 0.265, 0.115, 145]
          : view === 'mosque-view'
            ? [-122, 19, -228, 2.23, 0.16, 118]
            : [0, 7, 46, -0.44, 0.22, 72]
      yaw = azimuth
      pitch = elevation
      distance = Math.max(range, (range * 0.98) / camera.aspect)
      const shift = width < 760 ? 0 : distance * 0.133
      target.set(x - shift * Math.cos(yaw), y, z + shift * Math.sin(yaw))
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
