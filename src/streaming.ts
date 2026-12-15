import * as T from 'three'
import { land } from './terrain'
import { grove, stones, trunks, trunkBuffer } from './vegetation'
import { tile } from './tile'
import { Canopy } from './canopy'
import { projectShade } from './shade'
export class Landscape {
  rocks = new Map<string, number[][]>()
  shadeKey = ''
  nearby = new Map<string, number[][]>()
  canopy = new Canopy()
  wood = trunkBuffer()
  revision = 0
  root = new T.Group()
  chunks = new Map<string, { l: number; g: T.Group }>()
  pending = new Set<string>()
  wanted = new Map<string, number>()
  workers = Array.from(
    { length: 3 },
    () =>
      new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' }),
  )
  idle = this.workers.slice()
  seed = 0
  last = ''
  constructor() {
    this.root.add(this.canopy.mesh, this.wood)
    for (let w of this.workers)
      w.onmessage = (e) => {
        const { seed, key, l, data } = e.data
        this.pending.delete(key)
        this.idle.push(w)
        if (seed === this.seed && this.wanted.get(key) === l)
          this.add(key, l, data)
        this.fill()
      }
  }
  drop(key: string) {
    let old = this.chunks.get(key)
    if (!old) return
    this.rocks.delete(key)
    if (this.nearby.delete(key)) this.revision++
    this.root.remove(old.g)
    this.chunks.delete(key)
    old.g.children.forEach((m) =>
      m instanceof T.InstancedMesh
        ? m.dispose()
        : (m as T.Mesh).geometry.dispose(),
    )
  }
  add(key: string, l: number, data: ReturnType<typeof tile>) {
    this.drop(key)
    let g = new T.Group(),
      geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.BufferAttribute(data.pos, 3))
    geo.setAttribute('climate', new T.BufferAttribute(data.col, 3))
    geo.setAttribute('shade', new T.BufferAttribute(data.shade, 1))
    geo.setIndex(new T.BufferAttribute(data.idx, 1))
    geo.computeVertexNormals()
    g.add(new T.Mesh(geo, land))
    if (data.trees.length) g.add(grove(data.trees, true))
    if (l < 2 && data.trees.length) {
      this.nearby.set(key, data.trees)
      this.revision++
    }
    if (data.plants.length) g.add(grove(data.plants, false))
    if (l < 2) this.rocks.set(key, data.rocks)
    if (data.rocks.length) {
      const large = data.rocks.filter((r) => r[3] > 0.78)
      if (large.length) g.add(stones(large))
      if (!l) {
        const small = data.rocks.filter((r) => r[3] <= 0.78)
        if (small.length) g.add(stones(small, true))
      }
    }
    this.root.add(g)
    this.chunks.set(key, { g, l })
  }
  update(p: T.Vector3, seed: number, distance: number) {
    this.canopy.update(p, this.nearby, this.revision)
    if (this.shadeKey !== this.canopy.last) {
      projectShade(p, this.nearby, this.rocks)
      trunks(this.wood, this.canopy.local)
      this.shadeKey = this.canopy.last
    }
    let x = Math.round(p.x / 32) / 3,
      z = Math.round(p.z / 32) / 3,
      high = p.y > 150
    let id = [x, z, high, seed, distance].join()
    if (id === this.last) return
    this.last = id
    this.wanted.clear()
    let list = []
    for (let i = Math.floor(x) - 18; i <= x + 18; i++)
      for (let j = Math.floor(z) - 18; j <= z + 18; j++) {
        let d = Math.hypot(i + 0.5 - x, j + 0.5 - z)
        if (d < distance / 96 + 1) list.push({ i, j, d })
      }
    list.sort((a, b) => a.d - b.d)
    for (let { i, j, d } of list)
      this.wanted.set(
        i + ',' + j,
        d < 1.15 && !high ? 0 : d < 2.45 ? 1 : d < 4.55 ? 2 : d < 8 ? 3 : 4,
      )
    for (let key of this.chunks.keys())
      if (seed !== this.seed || !this.wanted.has(key)) this.drop(key)
    this.seed = seed
    this.fill()
  }
  fill() {
    for (let [key, l] of this.wanted) {
      if (!this.idle.length) return
      if (this.pending.has(key) || this.chunks.get(key)?.l === l) continue
      let [i, j] = key.split(',').map(Number)
      this.pending.add(key)
      this.idle.pop()!.postMessage({ i, j, l, key, seed: this.seed })
    }
  }
}
