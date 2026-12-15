import * as T from 'three'
import { U, common } from './atmosphere'
import { rng, type World } from './world'

const blades = new T.ShaderMaterial({
  uniforms: U,
  side: T.DoubleSide,
  vertexShader:
    common +
    `
 attribute vec3 centre, variation;
 varying vec3 color;
 void main(){
 float h=position.y,seed=position.z+variation.x*37.;
 vec2 dir=vec2(sin(seed),cos(seed));
 vec3 p=centre;
 vec2 tuft=vec2(-dir.y,dir.x);
 float height=variation.y*(.76+.31*sin(seed*16.));
 float sway=sin(dot(p.xz,vec2(1.23,.83))+clock*2.8)+.26*sin(seed+clock*7.);
 p.xz+=dir*(.098+.079*sin(seed*3.)+h*h*.16)+tuft*position.x*(1.-h*.96)*.023+wind*height*h*h*(.14+.17*sway);
 p.y+=height*h*(1.-smoothstep(7.,13.,distance(cameraPosition.xz,p.xz)))-.095;
 vec3 base=mix(vec3(.19,.35,.08),vec3(.59,.59,.192),variation.x);
 if(season==2.)base*=vec3(1.41,.85,.7);
 if(season==3.)base=mix(base,vec3(.82,.879,.894),.78*h);
 float transmission=pow(max(0.,dot(sun,normalize(p-cameraPosition))),5.);
 color=lit(base*(.52+h*.82)*variation.z,.23+h*(.61+transmission*.86),.55+.45*h);
 gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
 }`,
  fragmentShader: `varying vec3 color;void main(){gl_FragColor=vec4(color,1.);}`,
})
export class Understory {
  root = new T.Group()
  g = new T.InstancedBufferGeometry()
  fungi = new T.InstancedMesh(
    new T.SphereGeometry(1, 10, 6),
    new T.MeshLambertMaterial(),
    320,
  )
  last = ''
  constructor() {
    const pos = [],
      idx = []
    for (let i = 0; i < 10; i++) {
      let k = pos.length / 3
      for (let t of [0, 0.56, 1]) pos.push(-1, t, i * 2.4, 1, t, i * 2.4)
      idx.push(k, k + 1, k + 2, k + 1, k + 2, k + 3, k + 2, k + 3, k + 4)
    }
    this.g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
    this.g.setIndex(idx)
    for (let key of ['centre', 'variation'])
      this.g.setAttribute(
        key,
        new T.InstancedBufferAttribute(new Float32Array(12000 * 3), 3),
      )
    const m = new T.Mesh(this.g, blades)
    m.frustumCulled = this.fungi.frustumCulled = false
    this.g.instanceCount = this.fungi.count = 0
    this.root.add(m, this.fungi)
  }
  update(w: World, eye: T.Vector3) {
    const x = Math.round(eye.x / 3) * 3,
      z = Math.round(eye.z / 3) * 3
    this.root.visible = eye.y - w.height(x, z) < 17
    if (!this.root.visible) return
    const key = [x, z, w.seed].join()
    if (this.last === key) return
    this.last = key
    const { centre, variation } = this.g.attributes
    let count = 0
    this.fungi.count = 0
    const o = new T.Object3D()
    const part = (
      x: number,
      y: number,
      z: number,
      r: number,
      h: number,
      c: number,
    ) => {
      o.position.set(x, y, z)
      o.scale.set(r, h, r)
      o.updateMatrix()
      this.fungi.setMatrixAt(this.fungi.count, o.matrix)
      this.fungi.setColorAt(this.fungi.count++, new T.Color(c))
    }
    for (let i = x * 3 - 45; i <= x * 3 + 45; i++)
      for (let j = z * 3 - 45; j <= z * 3 + 45; j++) {
        const r = rng(w.seed + Math.imul(i, 73856093) + Math.imul(j, 19349663)),
          u = (i + r()) / 3,
          v = (j + r()) / 3
        const y = w.height(u, v)
        if (
          y < 0.09 ||
          y > 132 ||
          Math.abs(w.height(u + 0.54, v) - y) > 0.42 ||
          Math.abs(w.height(u, v + 0.54) - y) > 0.42
        )
          continue
        if (v < -165 && v > -720 && Math.abs(u - w.channel(v)) < 10) continue
        const { forest } = w.biome(u, v, y)
        const patch = w.n(u * 0.57, v * 0.57)
        if (forest > 0.55 && r() < 0.003 && this.fungi.count < 300) {
          for (let k = 0; k < 3; k++) {
            let X = u + r() * 0.45,
              Z = v + r() * 0.45,
              H = w.height(X, Z),
              s = 0.08 + r() * 0.135
            part(X, H + s * 0.3, Z, s * 0.21, s * 0.71, 0xead9b8)
            part(X, H + s, Z, s * 0.86, s * 0.46, k === 0 ? 0x983819 : 0xb66531)
          }
        }
        if (patch < -0.74 || r() < forest * 0.38) continue
        centre.setXYZ(count, u, y, v)
        variation.setXYZ(
          count++,
          r(),
          (0.39 + 0.34 * r() + patch * 0.15) * (1 - forest * 0.4),
          1 - forest * 0.33,
        )
      }
    this.g.instanceCount = count
    centre.needsUpdate = variation.needsUpdate = true
    this.fungi.instanceMatrix.needsUpdate = true
    if (this.fungi.instanceColor) this.fungi.instanceColor.needsUpdate = true
  }
}
