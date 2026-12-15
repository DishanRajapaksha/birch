import * as T from 'three'
import { rng, destination, type World } from './world'
import { ducks } from './water'
import { U } from './atmosphere'
const sphere = new T.SphereGeometry(1, 8, 5),
  mat = new T.MeshLambertMaterial()
export class Fauna {
  mesh = new T.InstancedMesh(sphere, mat, 2800)
  object = new T.Object3D()
  root = new T.Object3D()
  actors: {
    x: number
    z: number
    a: number
    next: number
    pace: number
    kind: number
    grazing: number
    stride: number
    age: number
    homeX: number
    homeZ: number
  }[] = []
  random = rng(1)
  constructor() {
    this.mesh.frustumCulled = false
  }
  reset(w: World) {
    let r = (this.random = rng(72 + w.seed))
    this.actors = []
    const [mx, mz] = destination(w, 3)
    for (let i = 0; i < 204; i++) {
      let x = i >= 200 ? mx + (i - 201.5) * 3 + r() : r() * 460 - 230,
        z = i >= 200 ? mz - 11 - r() * 5 : r() * 382 - 218,
        h = w.height(x, z)
      if (h > 0.34 && h < 72)
        this.actors.push({
          x,
          z,
          a: r() * 6,
          next: r() * 12,
          pace: 0,
          homeX: x,
          homeZ: z,
          stride: 0,
          grazing: 0,
          age: 0.76 + 0.35 * r(),
          kind: i >= 200 ? 0 : i % 5 === 0 ? 1 : i % 3 === 0 ? 2 : 0,
        })
    }
  }
  part(
    x: number,
    y: number,
    z: number,
    a: number,
    b: number,
    c: number,
    color: number,
    rz = 0,
    rx = 0,
  ) {
    const o = this.object,
      i = this.mesh.count++
    o.position.set(x, y, z)
    o.scale.set(a, b, c)
    o.rotation.set(rx, 0, rz)
    o.updateMatrix()
    this.mesh.setMatrixAt(i, o.matrix.premultiply(this.root.matrix))
    this.mesh.setColorAt(i, new T.Color(color))
  }
  place(x: number, y: number, z: number, angle: number, size: number) {
    this.root.position.set(x, y, z)
    this.root.rotation.y = angle
    this.root.scale.setScalar(size)
    this.root.updateMatrix()
  }
  tick(w: World, eye: T.Vector3, t: number, dt: number) {
    const sin = Math.sin,
      cos = Math.cos,
      day = U.day.value
    this.mesh.count = 0
    for (let i = 0; i < 24; i++) {
      let a = t * 0.086 + i * 0.034,
        side = i % 2 ? 1 : -1
      let x = -16 + 57 * sin(a) + side * i * 0.51,
        z = -95 + 48 * cos(a) - i * 0.6,
        y = 26 + i * 0.37 + sin(i * 35 + t * 0.73) * 2
      if (i > 20) {
        x = 136 * cos(t * 0.09 + i * 4)
        z = -300 + 140 * sin(t * 0.09 + i * 4)
        y = 131
      }
      this.place(x, y, z, a, i > 20 ? 1.7 : 0.84)
      this.part(0, 0, 0, 0.257, 0.069, 0.071, 0x302925)
      for (let q of [-1, 1]) {
        let f = i > 20 ? 0.23 : sin(t * 5 + i * 2.64) * 0.73
        this.part(0, f * 0.23, q * 0.22, 0.13, 0.044, 0.32, 0x292727, 0, -q * f)
        this.part(
          -0.094,
          f * 0.42,
          q * 0.61,
          0.092,
          0.028,
          0.31,
          0x292727,
          0,
          q * (0.14 - f * 0.31),
        )
      }
    }
    for (let i = 0; i < 19; i++) {
      let fish = i > 5,
        a = t * (fish ? 0.39 : 0.066) + i * 1.6
      let x = fish ? sin(a) * 5 : -9 + i * 1.6 + sin(a) * 7,
        z = fish ? -3 + cos(a) * 4 : -15 - i * 1.7 + cos(a) * 6
      if (!fish) ducks[i].set(x, z, cos(a), -sin(a))
      this.place(x, fish ? -0.31 : 0.1, z, a, 0.91)
      this.part(0, 0, 0, 0.37, 0.146, 0.16, fish ? 0x677367 : 0x695445)
      if (fish)
        this.part(-0.38, 0, sin(a * 8) * 0.05, 0.14, 0.108, 0.031, 0x665847)
      else {
        this.part(0.21, 0.183, 0, 0.125, 0.151, 0.11, 0x194333)
        this.part(0.34, 0.18, 0, 0.09, 0.027, 0.065, 0xe3ab42)
      }
    }
    for (let v of this.actors) {
      let d = Math.hypot(v.x - eye.x, v.z - eye.z),
        flee = d < 7 && eye.y - w.height(v.x, v.z) < 5
      if (t > v.next && dt) {
        v.a += this.random() * 3 - 1.5
        v.next = t + 2 + this.random() * 8
        v.pace = this.random() < 0.56 * day ? 0.61 : 0
        if (Math.hypot(v.x - v.homeX, v.z - v.homeZ) > 27) {
          v.pace = 0.83
          v.a = Math.atan2(v.z - v.homeZ, v.homeX - v.x)
        }
      }
      if (flee && dt) {
        v.a = Math.atan2(eye.z - v.z, v.x - eye.x)
        v.pace = 4
        v.next = t + 1.1
      }
      let x = v.x + cos(v.a) * v.pace * dt,
        z = v.z - sin(v.a) * v.pace * dt,
        h = w.height(x, z)
      if (
        h < 0.1 ||
        h > 99 ||
        Math.abs(w.height(x + cos(v.a), z - sin(v.a)) - h) > 0.78
      ) {
        if (dt) v.a += Math.PI
        x = v.x
        z = v.z
        h = w.height(x, z)
      }
      v.x = x
      v.z = z
      v.stride += dt * v.pace * (v.kind === 2 ? 16 : 7.4)
      const graze =
        v.pace || v.kind
          ? 0
          : h < 0.64
            ? 1
            : Math.max(0, Math.min(1, 0.54 + sin(t * 0.71 + v.homeX) * 0.86))
      v.grazing += (graze - v.grazing) * (1 - Math.exp(-dt * (flee ? 9 : 3.7)))
      if (d > 72) continue
      let fox = v.kind === 1,
        rabbit = v.kind === 2,
        c = fox ? 0xb65c2c : rabbit ? 0x796753 : 0x936342
      let s = (rabbit ? 0.29 : fox ? 0.52 : 1) * v.age,
        g = v.pace ? sin(v.stride) : 0
      this.place(x, h + (rabbit ? Math.abs(g) * 0.14 : g * g * 0.04), z, v.a, s)
      this.part(0, 0.87, 0, 0.69, 0.305, 0.218, c)
      for (let f of [-1, 1])
        for (let q of [-1, 1]) {
          this.part(
            f * 0.438 + g * q * f * 0.13,
            0.456,
            0.122 * q,
            0.064,
            0.464,
            0.065,
            c,
            g * f * q * 0.41,
          )
          this.part(f * 0.397, 0.759, 0.126 * q, 0.171, 0.305, 0.107, c)
        }
      // Rotate the neck about the shoulder and keep the skull attached.
      const neck = 0.86 - v.grazing * 1.83 + g * 0.056
      const len = fox || rabbit ? 0.41 : 0.83
      const hx = 0.41 + len * cos(neck),
        hy = 0.89 + len * sin(neck)
      this.part(
        (hx + 0.41) * 0.5,
        (hy + 0.89) * 0.5,
        0,
        len * 0.57,
        0.162,
        0.135,
        c,
        neck,
      )
      const tilt = -0.24 - v.grazing * 0.76
      this.part(hx, hy, 0, 0.205, 0.142, 0.134, c, tilt)
      this.part(
        hx + 0.16 * cos(tilt),
        hy + 0.16 * sin(tilt),
        0,
        0.163,
        0.093,
        0.094,
        c,
        tilt,
      )
      this.part(
        hx + 0.297 * cos(tilt),
        hy + 0.297 * sin(tilt),
        0,
        0.043,
        0.051,
        0.064,
        0x2a211f,
      )
      for (let q of [-1, 1]) {
        this.part(
          hx - 0.091,
          hy + 0.148,
          0.094 * q,
          0.054,
          rabbit ? 0.318 : 0.138,
          0.041,
          c,
          0.51,
          q * 0.48 + 0.09 * sin(t * 2 + x),
        )
        this.part(
          hx + 0.063,
          hy + 0.031,
          0.12 * q,
          0.023,
          0.021,
          0.017,
          0x191712,
        )
        if (!fox && !rabbit && v.age > 1.014) {
          for (let j = 0; j < 3; j++) {
            this.part(
              hx - 0.072 - j * 0.054,
              hy + 0.17 + j * 0.133,
              q * (0.099 + j * 0.058),
              0.018,
              0.1,
              0.019,
              0x715541,
              0.35,
              q * 0.39,
            )
            if (j > 0)
              this.part(
                hx - 0.015 - j * 0.054,
                hy + 0.23 + j * 0.133,
                q * (0.099 + j * 0.058),
                0.013,
                0.107,
                0.012,
                0x9a805f,
                -0.52,
                q * 0.13,
              )
          }
        }
      }
      this.part(
        -0.625,
        0.813,
        0,
        fox ? 0.55 : 0.13,
        0.115,
        0.108,
        fox ? c : 0xe1d1b6,
        0.48,
      )
    }
    const [meadowX, meadowZ] = destination(w, 3)
    if (day > 0.25 && U.rain.value < 0.4 && U.season.value !== 3)
      for (let i = 0; i < 92; i++) {
        let a = t + i,
          x = sin(a * 0.71) * 2 + sin(i * 73) * 18,
          z = 8 + cos(i * 9) * 6 + cos(a) * 2
        if (i > 44) {
          x += meadowX
          z += meadowZ - 17
        }
        if (Math.hypot(eye.x - x, eye.z - z) > 29) continue
        this.place(
          x,
          w.height(x, z) + 0.92 + 0.31 * sin(t * 2.7 + i),
          z,
          a,
          0.063,
        )
        for (let q of [-1, 1])
          this.part(
            0,
            0,
            q * 0.34,
            0.47,
            0.048,
            0.49,
            i % 2 ? 0xf8bf55 : 0xfffce8,
            0,
            q * sin(t * 19 + i),
          )
      }
    this.mesh.instanceMatrix.needsUpdate = true
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true
  }
}
