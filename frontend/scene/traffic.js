import * as T from 'three'
import { kit, pi } from './shapes.js'
import { atDistance } from './streets.js'

// Cars follow the two mapped roads. They are scenery, independent of the
// shuttle position feed, and never enter the pedestrian forecourt.
export function traffic(scene, map) {
  const colors = [0xecece7, 0x444652, 0xa43129, 0x828684, 0x385371]
  const cars = Array.from({ length: 16 }, (_, i) => {
    const car = new T.Group()
    const { box, put, shade, finish } = kit(car, false)
    const paint = colors[i % colors.length]
    put('round', paint, 0, 0.72, 0, 4.42, 0.82, 1.87)
    put('round', 0x24343c, -0.21, 1.17, 0, 2.94, 0.73, 1.81)
    put('round', paint, -0.27, 1.53, 0, 2.36, 0.11, 1.82)
    for (const s of [-1, 1]) {
      box(paint, -0.26, 1.23, 0.91 * s, 0.1, 0.56, 0.065)
      put('lamp', 0xfbf0cd, 2.207, 0.82, 0.68 * s, 0.071, 0.19, 0.41)
      box(0xc44233, -2.207, 0.88, 0.7 * s, 0.066, 0.21, 0.37)
      for (const x of [-1.41, 1.41]) {
        put('drum', 0x20252b, x, 0.35, 0.9 * s, 0.71, 0.21, 0.71, 0, pi / 2)
        put('drum', 0x9a9b95, x, 0.35, 1.02 * s, 0.38, 0.04, 0.38, 0, pi / 2)
      }
    }
    shade(0, 0.042, 0, 6.8, 3.6)
    finish()
    scene.add(car)
    return car
  })
  return (elapsed) =>
    cars.forEach((car, i) => {
      const avenue = i >= 10
      const path = (avenue ? map.primary : map.tertiary)[i % 2][1]
      const start = avenue ? (i % 2 ? 154 : 1000) : 0
      const { x, z, angle } = atDistance(
        path,
        start + ((i * 83 + elapsed * (avenue ? 11 : 8)) % (avenue ? 600 : 622))
      )
      car.position.set(x, 0.16, z)
      car.rotation.y = angle
    })
}
