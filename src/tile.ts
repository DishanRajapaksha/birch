import { world, rng, smooth, sat, destination } from './world.ts'
export function tile(seed: number, i: number, j: number, l: number) {
  const w = world(seed),
    { height, biome, n, channel } = w,
    [fx, fz] = destination(w, 2),
    [mx, mz] = destination(w, 3),
    [rx, rz] = destination(w, 5),
    size = 96,
    count = [80, 40, 20, 12, 6][l],
    step = size / count
  const pos = [],
    col = [],
    idx = [],
    shade = [],
    trees: number[][] = [],
    rocks: number[][] = [],
    plants: number[][] = []
  const rand = rng(seed + Math.imul(i, 73856093) + Math.imul(j, 19349663))
  for (let a = -1; a <= count + 1; a++)
    for (let b = -1; b <= count + 1; b++) {
      let x = i * size + sat(b / count) * size,
        z = j * size + sat(a / count) * size,
        h = height(x, z)
      let edge = a < 0 || b < 0 || a > count || b > count
      pos.push(x, h - (edge ? step * (l < 2 ? 0.22 : 1.6) : 0), z)
      let { wet, temp, forest } = biome(x, z, h)
      col.push(wet, temp, forest)
      let ao = 0
      for (let k = 3; k < 90; k *= 3)
        ao = Math.max(ao, (height(x + k * 0.44, z - k) - h) / k)
      shade.push(ao)
      if (a <= count && b <= count) {
        let q = (a + 1) * (count + 3) + b + 1,
          r = q + count + 3
        idx.push(q, r, q + 1, r, r + 1, q + 1)
      }
    }
  if (l < 3)
    for (let a = 0; a < 850; a++) {
      let x = (i + rand()) * size,
        z = (j + rand()) * size,
        h = height(x, z),
        { wet, temp, forest } = biome(x, z, h)
      let chance = rand(),
        type = rand(),
        s = rand(),
        rot = rand()
      if (
        (z < -170 && z > -720 && Math.abs(x - channel(z)) < 11) ||
        h < 0.48 ||
        temp < 0 ||
        Math.abs(height(x + 2, z) - h) > 2
      )
        continue
      let clear = smooth(
        0,
        1,
        (Math.abs(x) - 5) / 10 +
          Math.max(0, -z - 6) / 15 +
          Math.max(0, z - 17) / 12,
      )
      const glade = Math.hypot(x - fx, (z - fz + 3) * 0.66)
      const meadow = Math.hypot(x - mx, (z - mz + 10) * 0.75)
      clear *=
        smooth(4.5, 8, glade) *
        smooth(14, 30, meadow) *
        smooth(3, 6, Math.hypot(x - rx, z - rz))
      if (chance < (forest * 0.35 + 0.008) * clear && h > 1) {
        let species =
          glade < 28 && type < 0.58
            ? 3
            : type < 0.69 || temp < 0.58
              ? Math.floor(rot * 3)
              : h < 3 && wet > 0.61
                ? 5
                : type < 0.92
                  ? 3
                  : 4
        trees.push([
          x,
          h - 0.42 - l * 0.32,
          z,
          (5 + s * s * 17) * (species >= 3 ? 0.7 : 1) * (0.6 + 0.4 * sat(temp)),
          species,
          rand(),
        ])
      }
    }
  if (l < 3 && j === 0)
    for (let x of [-11, -9, 10, 13])
      if (Math.floor(x / 96) === i) {
        let z = x === -9 ? 3 : x === 10 ? 3.4 : 5
        trees.push([
          x,
          height(x, z) - 0.4,
          z,
          x === 10 ? 14 : 17,
          x === -9 ? 1 : 2,
          0.38,
        ])
      }
  if (l < 3 && j === -4)
    for (let q = 0; q < 270; q++) {
      const z = -290 - rand() * 14,
        x = channel(z) + (rand() < 0.5 ? -1 : 1) * (6.8 + rand() * 12)
      if (Math.floor(x / 96) !== i) continue
      let h = height(x, z)
      rocks.push([x, h - 0.71, z, 1.3 + rand() * 4.9, rand()])
    }
  if (l < 2)
    for (let a = 0; a < 700; a++) {
      let x = (i + rand()) * size,
        z = (j + rand()) * size,
        h = height(x, z)
      if (
        h > -1 &&
        h < 119 &&
        !(z < -282 && z > -308 && Math.abs(x - channel(z)) < 12) &&
        rand() < (h < 1.5 ? 0.53 : 0.18)
      )
        rocks.push([
          x,
          h - 0.13,
          z,
          0.12 + rand() ** 4 * (h > 33 ? 5 : 1.9),
          rand(),
        ])
    }
  if (!l)
    for (let a = 0; a < 16000; a++) {
      let x = (i + rand()) * size,
        z = (j + rand()) * size,
        h = height(x, z)
      if (
        h < -0.35 ||
        h > 143 ||
        Math.abs(height(x + 1, z) - h) > 0.8 ||
        Math.abs(height(x, z + 1) - h) > 0.8 ||
        (z < -164 && z > -720 && Math.abs(x - channel(z)) < 9)
      )
        continue
      let { forest } = biome(x, z, h)
      let type =
        h < 0.4
          ? 4
          : rand() <
              (Math.hypot(x - mx, z - mz) < 32 ? 0.27 : 0.09) +
                n(x / 5, z / 5) * 0.14
            ? 1 + Math.floor(rand() * 3)
            : forest > 0.6 && rand() < 0.13
              ? 5
              : 0
      plants.push([
        x,
        h - 0.13,
        z,
        (0.38 + rand() * 0.57) * (type ? 1.3 : 1),
        type,
        rand(),
      ])
    }
  return {
    pos: new Float32Array(pos),
    col: new Float32Array(col),
    shade: new Float32Array(shade),
    idx: new Uint16Array(idx),
    trees,
    rocks,
    plants,
  }
}
