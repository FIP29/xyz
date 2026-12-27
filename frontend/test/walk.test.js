import test from 'node:test'
import assert from 'node:assert/strict'
import { move, canStand } from '../scene/walk.js'

test('a long move cannot skip through the academic building', () => {
  const wall = [[-43, 43, -29, 25]],
    point = { x: 0, z: 36 }
  move(wall, point, 0, -100)
  assert.ok(point.z >= 25.36 && point.z < 25.6)
})
test('diagonal movement slides along the edge and stops at the world boundary', () => {
  const wall = [[-43, 43, -29, 25]],
    point = { x: 0, z: 26 }
  move(wall, point, 9, -3)
  assert.ok(point.x > 8.9 && point.z >= 25.36)
  move(wall, point, 300, 0)
  assert.ok(point.x <= 93 && point.x > 92)
  assert.ok(canStand(wall, point.x, point.z))
})
