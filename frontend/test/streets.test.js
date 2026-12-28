import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { atDistance, gateRoute, segments } from '../scene/streets.js'
const map = JSON.parse(readFileSync(new URL('../scene/district.json', import.meta.url)))

test('shuttles take the mapped gate and correct UIU Road carriageway', () => {
  for (const inbound of [false, true]) {
    const route = gateRoute(map, inbound)
    assert.deepEqual(route[0], [0, 46])
    assert.deepEqual(route[5], [-31.3, 64.6])
    const west = atDistance(route, 140)
    assert.ok(west.z < 20)
    assert.ok(inbound ? west.x > -61 : west.x < -63)
    assert.ok(atDistance(route, 310).z < -150)
    assert.ok(segments(route).every((s) => s.length > 0))
  }
})
test('path interpolation clamps endpoints and follows bends in metres', () => {
  const path = [
    [0, 0],
    [7, 0],
    [7, -5],
  ]
  assert.equal(atDistance(path, -1).x, 0)
  assert.deepEqual(atDistance(path, 10), { x: 7, z: -3, angle: Math.PI / 2 })
  assert.equal(atDistance(path, 120).z, -5)
})
