import { createNoise2D } from 'simplex-noise'
export function rng(s: number) {
  return () => {
    s = (s + 0x6d2b79f5) | 0
    let t = Math.imul(s ^ (s >>> 15), 1 | s)
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
export const sat = (x: number) => Math.max(0, Math.min(1, x)),
  mix = (a: number, b: number, t: number) => a + (b - a) * t
export function smooth(a: number, b: number, x: number) {
  let t = sat((x - a) / (b - a))
  return t * t * (3 - 2 * t)
}
export function world(seed: number) {
  const n = createNoise2D(rng(seed)),
    bend = (z: number) => 27 * Math.sin((z + 190) / 37) + 10 * n(1, z / 55)
  const channel = (z: number) =>
    mix(bend(-294), bend(z), smooth(8, 74, Math.abs(z + 294)))
  const river = (z: number) =>
    smooth(-162, -296, z) * 2.5 +
    smooth(-291, -302, z) * 35 +
    Math.max(0, -302 - z) * 0.041
  function height(x: number, z: number) {
    let d = Math.hypot(x * 0.79, z + 100),
      b = n(x / 69, z / 69),
      c = n(x / 20, z / 20),
      f = n(x / 6, z / 6)
    let coast = d - 103 + (b * 14 + c * 3 + f) * smooth(8, 75, Math.hypot(x, z))
    let hills = 18 + 16 * b + 6 * c + 22 * n(x / 147, z / 147)
    let h =
      mix(Math.max(-18, coast * 0.32), hills, smooth(4, 93, coast)) +
      f * 0.44 +
      n(x, z) * 0.085
    let u = x + 32 * b,
      v = z + 10 * c
    let ridge = 1 - Math.abs(n(u / 280, v / 320))
    let mass =
      145 + 105 * n(x / 460, z / 480) + ridge * 152 - 50 * Math.abs(c) + f * 6
    let gap = 1 - 0.79 * smooth(460, 100, Math.abs(x + z * 0.33))
    h +=
      smooth(225, 680, d) * mass * 0.7 * gap +
      smooth(520, 1100, d) * (140 + 180 * n(x / 510, z / 600))
    if (z < -156 && z > -800) {
      let a = Math.abs(x - channel(z)),
        r = river(z)
      let t = smooth(-156, -215, z) * smooth(-800, -630, z)
      let bank = 6 + 4 * n(z / 77, 7) + 3 * smooth(-260, -293, z)
      let bed =
        r -
        1.45 +
        f * 0.22 +
        smooth(bank - 3, bank + 6, a) * 4 +
        smooth(bank + 2, bank + 32, a) * (16 + b * 9)
      h = mix(h, bed, t * smooth(80, 27, a))
    }
    return h
  }
  function biome(x: number, z: number, h: number) {
    let wet = n(x / 80 + 7, z / 86) * 0.42 + 0.45 + 0.22 * smooth(9, 0, h),
      temp = 1 - h / 167 + n(x / 80, z / 85) * 0.1
    let forest = smooth(0.3, 0.68, wet) * smooth(0, 0.48, temp)
    return { wet, temp, forest }
  }
  return { height, n, biome, river, channel, seed }
}
export type World = ReturnType<typeof world>
