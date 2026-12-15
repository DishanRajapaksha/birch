import * as T from 'three'
// Ground-space canopy coverage, cached across frames. Red stores soft root
// occlusion, green tracks the low crown, blue the upper branches.
const side = 512,
  field = new Uint8Array(side * side * 4)
export const coverMap = new T.DataTexture(field, side, side)
coverMap.minFilter = coverMap.magFilter = T.LinearFilter
export const coverCentre = new T.Vector2()
function dab(
  x: number,
  z: number,
  r: number,
  channel: number,
  opacity: number,
) {
  const X = (x - coverCentre.x) * 4 + 256,
    Y = (z - coverCentre.y) * 4 + 256,
    R = Math.max(1, r * 4)
  for (let j = Math.max(0, Math.floor(Y - R)); j <= Math.min(511, Y + R); j++) {
    for (
      let i = Math.max(0, Math.floor(X - R));
      i <= Math.min(511, X + R);
      i++
    ) {
      const d = 1 - ((i - X) ** 2 + (j - Y) ** 2) / (R * R)
      if (d > 0) {
        const q = (j * side + i) * 4 + channel
        field[q] = Math.max(field[q], opacity * d * 255)
      }
    }
  }
}
export function projectShade(
  p: T.Vector3,
  trees: Map<string, number[][]>,
  rocks: Map<string, number[][]>,
) {
  coverCentre.set(Math.round(p.x / 6) * 6, Math.round(p.z / 6) * 6)
  field.fill(0)
  for (const items of trees.values())
    for (const [x, , z, h, type, t] of items) {
      const radius = type < 3 ? h * 0.22 : h * 0.31
      dab(x, z, h * 0.135, 0, 0.88)
      dab(x, z, radius, 1, 0.93)
      if (h > 8) dab(x, z, radius * 0.78, 2, 0.94)
      for (let i = 0; i < 9; i++) {
        const a = t * 7 + i * 2.4
        dab(
          x + Math.sin(a) * radius * 0.68,
          z + Math.cos(a) * radius * 0.68,
          radius * 0.47,
          1,
          0.64,
        )
      }
    }
  for (const items of rocks.values())
    for (const [x, , z, s] of items) dab(x, z, s * 1.42, 0, 0.92)
  coverMap.needsUpdate = true
}
