import assert from 'node:assert/strict'
import { world, destination } from './src/world.ts'
import { tile } from './src/tile.ts'
const a = tile(418, -1, 0, 0),
  b = tile(418, 0, 0, 1)
assert.deepEqual(a, tile(418, -1, 0, 0))
assert.notDeepEqual(b.pos, tile(417, 0, 0, 1).pos)
for (let i = 0; i <= 40; i++) {
  let q = ((i * 2 + 1) * 83 + 81) * 3,
    r = ((i + 1) * 43 + 1) * 3
  assert.deepEqual(a.pos.slice(q, q + 3), b.pos.slice(r, r + 3))
}
for (let seed of [0, 418, -112, 134591]) {
  let w = world(seed)
  for (let z = -220; z > -620; z--) {
    assert(w.river(z - 1) >= w.river(z))
    assert(w.height(w.channel(z), z) < w.river(z))
  }
  assert(w.river(-302) - w.river(-291) > 34)
}
console.log('Seed, tile boundaries, river bed and downstream gradient passed.')
const baseline = destination(world(418), 2)
for (let seed of [418, 238, 0, -7]) {
  const w = world(seed)
  for (const site of [2, 3, 5]) {
    const [x, z] = destination(w, site)
    const data = tile(seed, Math.floor(x / 96), Math.floor(z / 96), 1)
    for (const [tx, , tz] of data.trees) {
      assert(Math.hypot(tx - x, tz - z) > 2.8, 'Tree in arrival clearing')
    }
    const more = tile(seed, Math.floor(x / 96), Math.floor(z / 96), 2)
    const positions = (trees) => trees.map(([x, , z, h, s]) => [x, z, h, s])
    assert.deepEqual(positions(data.trees), positions(more.trees))
  }
}
assert.deepEqual(baseline, destination(world(418), 2))
console.log('Glade placement, seed changes and tree LOD consistency passed.')
