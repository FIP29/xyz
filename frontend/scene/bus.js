import * as T from 'three'
import { kit, pi } from './shapes.js'

// Local +X is the front. Each coach has both a door side and a window side.
export function coach() {
  const group = new T.Group()
  const { put, box, shade, label, finish } = kit(group, false)
  const glass = 0x172736,
    silver = 0xe4e6e7,
    orange = 0xff4d09
  put('round', silver, 0, 1.86, 0, 11.9, 2.92, 2.76)
  put('round', glass, 0, 2.29, 0, 12, 1.82, 2.81)
  box(orange, 0, 1.29, 0, 11.99, 0.8, 2.82)
  put('round', 0xf9f8ee, 0, 3.25, 0, 11.95, 0.31, 2.85)
  put('round', 0xd2d6d5, -1.2, 3.45, 0, 4.4, 0.25, 1.85)
  for (let i = 0; i < 4; i++) box(0x829199, -2 + i * 0.52, 3.584, 0, 0.3, 0.02, 1.25)
  box(glass, 6.003, 2.29, 0, 0.025, 1.79, 2.55)
  box(0x213341, 6.004, 0.74, 0, 0.08, 0.34, 1.9)
  box(0x068055, 6.06, 0.68, 0, 0.04, 0.23, 0.69)
  box(silver, 6.05, 1.29, 0, 0.04, 0.43, 2.65)
  label('UIU', 6.08, 1.3, 0, 1, 0.43, null, '#121820', pi / 2)
  for (const s of [-1, 1]) {
    const z = s * 1.417
    for (let i = 0; i < 7; i++) box(0x0e1b26, -5.1 + i * 1.51, 2.35, z, 0.07, 1.41, 0.04)
    box(0x496073, 0, 2.97, z, 11.48, 0.06, 0.02)
    box(silver, -2.65, 1.04, z, 6.4, 0.1, 0.03, 0, 0, -0.041)
    label(
      'UNITED INTERNATIONAL UNIVERSITY',
      -0.43,
      1.47,
      z * 1.01,
      5.6,
      0.36,
      null,
      '#0c1924',
      s === 1 ? 0 : pi
    )
    for (const x of [-3.86, 3.79]) {
      put('drum', 0x172027, x, 0.63, z * 0.96, 1.36, 0.32, 1.36, 0, pi / 2)
      put('drum', 0x70777a, x, 0.63, z * 1.08, 0.78, 0.04, 0.78, 0, pi / 2)
      put('drum', 0x253343, x, 0.63, z * 1.1, 0.49, 0.04, 0.49, 0, pi / 2)
    }
    box(0xfef7d6, 6.04, 0.82, 0.98 * s, 0.08, 0.21, 0.49)
    box(0xf73724, -6.01, 1, s * 1.15, 0.08, 0.69, 0.25)
    box(0x262f37, 5.99, 2.95, 1.45 * s, 0.43, 0.08, 0.54)
    box(0x293445, 6.18, 2.7, 1.7 * s, 0.13, 0.54, 0.27)
    box(silver, 2.28, 1.68, z * 1.02, 1.27, 2.64, 0.04)
    for (let i = 0; i < 2; i++) box(glass, 1.99 + i * 0.58, 2.15, z * 1.04, 0.48, 1.5, 0.035)
    box(glass, 2.27, 1.53, z * 1.05, 0.046, 2.42, 0.02)
  }
  shade(0, 0.22, 0, 17.5, 5.7)
  finish()
  return group
}
