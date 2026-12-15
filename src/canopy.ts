import * as T from 'three'
import { rng } from './world'
import { U, common } from './atmosphere'

// Build two botanical cutouts, each representing just one bough. Hundreds of
// differently oriented boughs can share a texture and a single draw call.
function sprays() {
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 512
  const ctx = canvas.getContext('2d')!,
    r = rng(1138)
  function twig(
    x: number,
    y: number,
    u: number,
    v: number,
    s: number,
    col: string,
  ) {
    ctx.strokeStyle = col
    ctx.lineWidth = s
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(u, v)
    ctx.stroke()
  }
  for (let broad = 0; broad <= 1; broad++) {
    ctx.save()
    ctx.translate(512 * broad, 0)
    ctx.beginPath()
    ctx.rect(0, 0, 512, 512)
    ctx.clip()
    for (let j = 0; j < 45; j++) {
      const f = j / 46,
        y = 509 - f * 456,
        x = 256 + Math.sin(f * 6) * 5
      twig(x, y, x + Math.cos(f * 6) * 0.8, y - 11, 6 - 5 * f, '#51392a')
      if (j < 2) continue
      const side = j % 2 ? 1 : -1,
        dx = side * (23 + (1 - f) * 218) * (0.34 + r() * 0.64),
        dy = -25 - r() * 93
      twig(x, y, x + dx, y + dy, 2.3, '#49382a')
      const shade = 17 + r() * 21 + f * 5
      for (let k = 0; k < 12; k++) {
        let t = k / 12,
          X = x + dx * t,
          Y = y + dy * t,
          a = side * (0.3 + r() * 1.72),
          l = (14 + r() * 39) * (1 - 0.44 * t)
        let u = X + Math.sin(a) * l,
          v = Y - Math.cos(a) * l
        twig(X, Y, u, v, 1.6, '#45522a')
        for (let m = 0; m < (broad ? 6 : 26); m++) {
          const d = r(),
            A = a + (r() - 0.5) * 2.35,
            x1 = X + (u - X) * d,
            y1 = Y + (v - Y) * d
          const col =
            'hsl(' +
            ((broad ? 69 : 97) + r() * 29) +
            ' ' +
            (broad ? 43 : 29) +
            '% ' +
            (shade + r() * 18 + t * 8) +
            '%)'
          if (broad) {
            ctx.fillStyle = col
            ctx.beginPath()
            ctx.ellipse(x1, y1, 4 + r() * 6, 8 + r() * 9, A, 0, Math.PI * 2)
            ctx.fill()
            twig(
              x1,
              y1,
              x1 + Math.sin(A) * 8,
              y1 - Math.cos(A) * 8,
              1,
              '#f3ffab66',
            )
          } else
            twig(
              x1,
              y1,
              x1 + Math.sin(A) * 14,
              y1 - Math.cos(A) * 14,
              1.65,
              col,
            )
        }
      }
    }
    ctx.restore()
  }
  const tex = new T.CanvasTexture(canvas)
  tex.anisotropy = 4
  return tex
}
const boughs = new T.ShaderMaterial({
  side: T.DoubleSide,
  uniforms: { ...U, sprays: { value: sprays() } },
  vertexShader:
    common +
    `
 attribute vec3 base,traits;
 varying vec2 st; varying vec3 p; varying float illumination,kind,frost;
 void main(){
 float h=traits.x;kind=traits.y;
 float id=position.x,side=position.y,t=uv.y;
 float dist=distance(cameraPosition.xz,base.xz);
 float broad=step(2.5,kind);
 float lod=1.-smoothstep(28.,47.,dist);
 if(lod<.01 || (id>59.&&broad>.5)){gl_Position=vec4(2.,2.,2.,1.);return;}
 float seed=traits.z*137.+id*13.7;
 float whorl=fract(id*.09173+traits.z*.35);
 float a=id*2.39996+traits.z*6.28+.22*sin(seed);
 vec2 axis=vec2(sin(a),cos(a)), across=vec2(-axis.y,axis.x);
 float height=mix(.24+.74*whorl,.29+.36*whorl,broad);
 float len=mix(.042+.183*(1.-whorl),.33-.14*whorl,broad)*(.84+.22*sin(seed*1.8))*lod;
 float rise=mix(.065*whorl-.067+.037*cos(seed),.22+.12*whorl+.088*sin(seed),broad);
 float width=len*mix(.42,.64,broad);
 float twist=.94*sin(seed*.61)+position.z;
 p=base;
 p.xz+=h*(axis*t*len+across*side*width*cos(twist));
 p.y+=h*(height+t*rise+side*width*sin(twist)-.036*sin(t*3.14));
 if(kind>4.5)p.y-=h*.29*t*t;
 float gust=sin(clock*1.7+base.x*.58+base.z*.41);
 p.xz+=wind*h*((gust+.45)*height*height*.019+t*.006*sin(seed+clock*2.3));
 illumination=.17+whorl*.46+.39*dot(axis,lightDir().xz)+.14*cos(seed);
 frost=whorl;
 st=vec2(uv.x*.494+.003+broad*.5,uv.y);
 gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
 }`,
  fragmentShader:
    common +
    `
 uniform sampler2D sprays; varying vec2 st; varying vec3 p;varying float illumination,kind,frost;
 void main(){
 vec4 a=texture2D(sprays,st);if(a.a<.31)discard;
 vec3 c=a.rgb*(kind<2.5?vec3(.56,.69,.69):vec3(.82,.89,.75));
 if(season==2.&&kind>2.5)c=vec3(c.g*1.54,c.g*(.51+frost*.49),c.b*.38);
 if(season==3.)c=mix(c,vec3(.91,.95,.99),smoothstep(.24,.53,c.g+.14*frost));
 float rim=pow(max(0.,dot(normalize(p-cameraPosition),sun)),6.);
 c=lit(c,max(.0,illumination)+st.y*.24,.53+st.y*.39);
 c+=vec3(.16,.117,.033)*rim*st.y*day*(1.-cloud);
 gl_FragColor=vec4(fogged(c,p),1.);
 }`,
})
// Radial fans arch out of the trunk. A second oblique plane gives each twig
// depth when viewed from below or from the side.
const template = new T.BufferGeometry()
const positions = [],
  uvs = [],
  indices = []
for (let j = 0; j < 77; j++)
  for (const twist of [0, 1.46]) {
    for (let i = 0; i < 3; i++) {
      const k = positions.length / 3
      positions.push(j, -1, twist, j, 1, twist)
      uvs.push(0, i * 0.5, 1, i * 0.5)
      if (i) indices.push(k - 2, k - 1, k, k, k - 1, k + 1)
    }
  }
template.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
template.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2))
template.setIndex(indices)
export class Canopy {
  geometry = new T.InstancedBufferGeometry()
  mesh = new T.Mesh(this.geometry, boughs)
  last = ''
  local: number[][] = []
  constructor() {
    this.geometry.index = template.index
    this.geometry.attributes = { ...template.attributes }
    for (let key of ['base', 'traits'])
      this.geometry.setAttribute(
        key,
        new T.InstancedBufferAttribute(new Float32Array(512 * 3), 3),
      )
    this.geometry.instanceCount = 0
    this.mesh.frustumCulled = false
  }
  update(eye: T.Vector3, tiles: Map<string, number[][]>, revision: number) {
    let key = [Math.floor(eye.x / 6), Math.floor(eye.z / 6), revision].join()
    if (this.last === key) return
    this.last = key
    let count = 0
    this.local = []
    const { base, traits } = this.geometry.attributes
    for (let trees of tiles.values())
      for (let [x, y, z, h, type, t] of trees) {
        if (Math.hypot(eye.x - x, eye.z - z) > 62 || count >= 512) continue
        this.local.push([x, y, z, h, type, t])
        base.setXYZ(count, x, y, z)
        traits.setXYZ(count, h, type, t)
        count++
      }
    base.needsUpdate = traits.needsUpdate = true
    this.geometry.instanceCount = count
  }
}
