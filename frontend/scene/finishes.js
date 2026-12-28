import * as T from 'three'
import { surface, texture, randomSource } from './shapes.js'

// Scale UVs in metres along each face of the instance. A narrow pillar and a
// long wall can share the same draw call without stretching individual bricks.
function tile(name, map, width, height = width, gain = 1) {
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  const mat = surface(name, new T.MeshLambertMaterial({ map }))
  mat.color.setScalar(gain)
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace(
      '#include <uv_vertex>',
      `
      #include <uv_vertex>
      vec3 extent = vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
      vec2 face = vec2(abs(normal.x) > .5 ? extent.z : extent.x, abs(normal.y) > .5 ? extent.z : extent.y);
      vMapUv = uv * face / vec2(${width.toFixed(3)}, ${height.toFixed(3)});`
    )
  }
  mat.customProgramCacheKey = () => name
}

function apartments() {
  const random = randomSource(871)
  return texture(512, 512, (c) => {
    c.fillStyle = '#ddd9cb'
    c.fillRect(0, 0, 512, 512)
    for (let i = 0; i < 8; i++) {
      const y = i * 64
      for (let j = 0; j < 6; j++) {
        const x = j * 86,
          balcony = j === 1 || j === 4
        c.fillStyle = balcony ? '#38393a' : '#aaa694'
        c.fillRect(x + 6, y, 74, 57)
        c.fillStyle = '#d1cdc1'
        if (!balcony) c.fillRect(x + 6, y + 5, 74, 52)
        for (let n = 0; n < 3; n++) {
          c.fillStyle = ['#22303a', '#43515a', '#72838a', '#363b3f', '#75746d'][Math.floor(random() * 5)]
          c.fillRect(x + 15 + n * 18, y + 12, 16, 32)
        }
        c.fillStyle = '#4c5050'
        c.fillRect(x + 13, y + 19, 56, 2)
        if (balcony) {
          c.fillStyle = '#a7aa9d'
          c.fillRect(x + 5, y + 37, 76, 4)
          c.fillStyle = '#e0dbcc'
          c.fillRect(x + 5, y + 46, 76, 12)
        } else if (random() < 0.26) {
          c.fillStyle = '#808078'
          c.fillRect(x + 50, y + 42, 24, 14)
          c.fillStyle = '#eae2d2'
          c.fillRect(x + 51, y + 41, 22, 12)
        }
      }
      c.fillStyle = '#8d887e'
      c.fillRect(0, y + 61, 512, 3)
    }
  })
}
export function finishes(scene, onLoad) {
  const manager = new T.LoadingManager(onLoad)
  const loader = new T.TextureLoader(manager)
  const load = (id) => loader.load('/materials/' + id + '.webp')
  tile('brick', load('brick_wall_001'), 2.05, 1.8, 1.85)
  tile('stone', load('concrete_wall_001'), 5.5, 3.7, 1.81)
  tile('paver', load('brick_pavement_03'), 3.8, 3.8, 1.7)
  tile('asphalt', load('clean_asphalt'), 8, 8, 1.68)
  tile('turf', load('grass_ground'), 17, 17, 1.9)
  tile('residential', apartments(), 22, 26)
  const panorama = load('day')
  panorama.colorSpace = T.SRGBColorSpace
  const backdrop = new T.Mesh(
    new T.SphereGeometry(1010, 56, 32),
    new T.MeshBasicMaterial({ map: panorama, side: T.BackSide, fog: false, depthWrite: false })
  )
  const horizon = { value: new T.Color(0xc5d7e5) }
  backdrop.material.onBeforeCompile = (shader) => {
    shader.uniforms.horizon = horizon
    shader.fragmentShader =
      'uniform vec3 horizon;\n' +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        `
 vec2 sampleUv=vec2(vMapUv.x,.575+clamp((vMapUv.y-.5)*1.65,-.08,.425));
 vec3 cloud=texture2D(map,sampleUv).rgb*vec3(.68,1.09,1.43);
 diffuseColor.rgb=mix(horizon,diffuseColor.rgb*cloud,smoothstep(.476,.549,vMapUv.y));`
      )
  }
  backdrop.rotation.y = 2.7
  backdrop.renderOrder = -2
  scene.add(backdrop)
  const reflection = load('reflection')
  reflection.colorSpace = T.SRGBColorSpace
  reflection.mapping = T.EquirectangularReflectionMapping
  const glass = surface(
    'glass',
    new T.MeshPhongMaterial({
      envMap: reflection,
      specular: 0x64757a,
      shininess: 55,
      combine: T.MixOperation,
      reflectivity: 0.14,
    })
  )
  const light = surface('lit', new T.MeshLambertMaterial())
  const halo = texture(128, 128, (c) => {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64)
    g.addColorStop(0, '#ffce81a0')
    g.addColorStop(0.45, '#ffc37354')
    g.addColorStop(1, '#ffa24800')
    c.fillStyle = g
    c.fillRect(0, 0, 128, 128)
  })
  const pool = surface(
    'pool',
    new T.MeshBasicMaterial({
      visible: false,
      map: halo,
      transparent: true,
      opacity: 0.49,
      depthWrite: false,
      blending: T.AdditiveBlending,
      fog: false,
    }),
    new T.PlaneGeometry()
  )
  const bulb = surface('lamp', new T.MeshLambertMaterial())
  return {
    sky: backdrop,
    light(value) {
      pool.visible = value
      horizon.value.setHex(value ? 0x172d4c : 0xc5d7e5)
      backdrop.material.color.setHex(value ? 0x24345c : 0xffffff)
      glass.reflectivity = value ? 0.015 : 0.14
      light.emissive.setHex(value ? 0xffcf84 : 0)
      bulb.emissive.setHex(value ? 0xffedbd : 0)
    },
  }
}
