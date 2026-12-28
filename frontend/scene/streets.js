// Distances and headings use the local +X east, +Z south campus frame.
// Each path is a sequence of mapped centreline points in metres.
// District paths are immutable after loading. Keep reusable lengths and headings.
const cache = new WeakMap()
export function segments(path) {
  if (cache.has(path)) return cache.get(path)
  const parts = path.slice(1).map(([x, z], i) => {
    const [a, b] = path[i]
    return { a, b, length: Math.hypot(x - a, z - b), angle: Math.atan2(b - z, x - a) }
  })
  cache.set(path, parts)
  return parts
}

export function atDistance(path, distance) {
  const parts = segments(path)
  for (const p of parts) {
    if (distance <= p.length || p === parts.at(-1)) {
      const d = Math.max(0, Math.min(distance, p.length))
      return { x: p.a + d * Math.cos(p.angle), z: p.b - d * Math.sin(p.angle), angle: p.angle }
    }
    distance -= p.length
  }
}

export function gateRoute(map, inbound) {
  const ids = map.shuttleAccess
  const access = map.tertiary[ids.entranceTertiaryIndex][1]
  const loop = map.minor[ids.loopMinorIndex][1]
  const lane = map.tertiary[inbound ? ids.inboundTertiaryIndex : ids.outboundTertiaryIndex][1]
  const corner = access[inbound ? 1 : 0]
  const start = lane.findIndex(([x, z]) => x === corner[0] && z === corner[1])
  if (start === -1) throw new Error('Disconnected UIU Road entrance')
  const road = inbound ? lane.slice(0, start + 1).reverse() : lane.slice(start)
  // Distances count outwards from the stop, including for a returning bus.
  return [[0, 46], ...loop.slice(0, 5).reverse(), ...(inbound ? [] : [access[1]]), ...road]
}
