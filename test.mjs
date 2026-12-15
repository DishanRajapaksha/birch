import assert from 'node:assert/strict'
import { world } from './src/world.ts'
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
