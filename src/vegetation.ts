import * as T from 'three'
import { rng } from './world'
import { common, U } from './atmosphere'
function atlas(tree: boolean) {
  const s = tree ? 768 : 256,
    canvas = document.createElement('canvas')
  canvas.width = s * 3
  canvas.height = s * 2
  let c = canvas.getContext('2d')!,
    r = rng(42)
  function line(
    x: number,
    y: number,
    X: number,
    Y: number,
    w: number,
    color: string,
  ) {
    c.beginPath()
    c.moveTo(x, y)
    c.lineTo(X, Y)
    c.lineWidth = w
    c.strokeStyle = color
    c.stroke()
  }
  function leaf(
    x: number,
    y: number,
    w: number,
    h: number,
    angle: number,
    color: string,
  ) {
    c.fillStyle = color
    c.beginPath()
    c.ellipse(x, y, w, h, angle, 0, Math.PI * 2)
    c.fill()
  }
  for (let i = 0; i < 6; i++) {
    c.setTransform(s / 768, 0, 0, s / 768, (i % 3) * s, Math.floor(i / 3) * s)
    c.save()
    c.beginPath()
    c.rect(0, 0, 768, 768)
    c.clip()
    if (tree) {
      let pine = i < 3,
        birch = i == 3,
        bark = birch ? '#cac5af' : '#493931'
      for (let j = 0; j < 740; j += 3) {
        let w = (1 - j / 750) * (pine ? 21 : 27) + 2
        line(
          384,
          768 - j,
          384,
          765 - j,
          w,
          birch && r() < 0.14 ? '#494544' : bark,
        )
        line(
          384 + w * 0.31,
          768 - j,
          384 + w * 0.31,
          765 - j,
          w * 0.25,
          '#ffffff33',
        )
      }
      if (pine) {
        for (let j = 0; j < 138; j++) {
          let h = (1 - j / 138) * (0.63 + i * 0.081),
            y = 20 + h * 750,
            dx = (r() < 0.5 ? -1 : 1) * (23 + h * 312) * (0.21 + r() * 0.84),
            dy = h * (r() * 98 - 12) - 8
          line(384, y, 384 + dx, y + dy, 2, '#443124')
          let v = 17 + r() * 29 + (1 - h) * 13
          for (let k = 0; k < 52; k++) {
            let f = r(),
              x = 384 + dx * f,
              Y = y + dy * f - Math.sin(f * 3) * 12
            let color =
              'hsl(' +
              (122 - r() * 36) +
              ' 29% ' +
              (v + r() * 11 - f * 5) +
              '%)'
            let X = x + Math.sign(dx) * r() * 25,
              B = Y + (r() - 0.47) * (26 + h * 51)
            line(x, Y, X, B, 2.7, color)
            for (let m = 0; m < 7; m++)
              line(X, B, X + r() * 16 - 8, B - r() * 18, 1.5, color)
          }
        }
      } else {
        for (let j = 0; j < 76; j++) {
          let a = r() * 6.28,
            d = Math.sqrt(r()),
            x = 384 + Math.sin(a) * d * (birch ? 225 : 288),
            y = 277 + Math.cos(a) * d * (birch ? 224 : 182)
          let X = 384 + (x - 384) * 0.46,
            Y = 492 + (y - 390) * 0.47
          line(384, 552 + r() * 80, X, Y, 4, bark)
          line(X, Y, x, y, 2, bark)
          let v = 20 + r() * 24 + (460 - y) * 0.03
          for (let k = 0; k < 248; k++) {
            let A = r() * 6.28,
              D = Math.sqrt(r()),
              u = x + 65 * Math.sin(A) * D,
              b = y + 61 * Math.cos(A) * D
            let col = 'hsl(' + (78 + r() * 33) + ' 40% ' + (v + r() * 18) + '%)'
            leaf(u, b, 3.5, 6.5, r() * 3, col)
            if (i == 5 && k % 16 == 0) line(u, b, u + 9, b + r() * 184, 2, col)
          }
        }
      }
    } else {
      for (let j = 0; j < (i == 0 ? 122 : i == 5 ? 7 : 22); j++) {
        let x = 130 + r() * 508,
          X = x + (r() - 0.5) * 231,
          Y = 65 + r() * 521
        let col = 'hsl(' + (64 + r() * 35) + ' 44% ' + (22 + r() * 36) + '%)'
        c.fillStyle = col
        c.beginPath()
        c.moveTo(x - 6, 768)
        c.quadraticCurveTo(x, 560, X, Y)
        c.quadraticCurveTo(x + 17, 560, x + 6, 768)
        c.fill()
        if (i == 4) leaf(X, Y, 11, 61, 0.02, '#623d29')
        if (i == 5)
          for (let k = 0; k < 21; k++)
            for (let dir of [-1, 1])
              leaf(
                X + ((x - X) * k) / 21 + dir * (9 + k),
                Y + ((768 - Y) * k) / 21,
                7,
                14 + k,
                dir * 0.99,
                col,
              )
        if (i > 0 && i < 4) {
          for (let k = 0; k < 7; k++)
            leaf(
              X + Math.cos(k * 0.898) * 14,
              Y + Math.sin(k * 0.898) * 14,
              10,
              16,
              k * 0.898 + 1.57,
              ['', '#fffde7', '#b697ed', '#ffbf2f'][i],
            )
          leaf(X, Y, 9, 9, 0, '#ee9123')
        }
      }
    }
    c.restore()
  }
  let map = new T.CanvasTexture(canvas)
  return new T.ShaderMaterial({
    uniforms: { ...U, atlas: { value: map } },
    side: T.DoubleSide,
    vertexShader:
      common +
      `
 varying vec2 st;varying vec3 p;varying float kind,tint;
 attribute vec3 origin;attribute vec3 info;
 void main(){
 kind=info.y;tint=info.z;
 st=(vec2(mod(kind,3.),1.-floor(kind/3.))+uv*.994+.003)/vec2(3.,2.);
 vec2 a=cameraPosition.xz-origin.xz;vec2 right=normalize(vec2(-a.y,a.x));
 if(length(a)<${tree ? '32.+tint*9.' : '.37'}||(${tree ? 'false' : 'length(a)>47.||cameraPosition.y<0.'})){gl_Position=vec4(2.,2.,2.,1.);return;}
 p=origin;p.xz+=right*position.x*info.x*${tree ? '(kind<3.? .67:.94)' : '1.'};
 p.y+=uv.y*info.x;
 p.xz+=wind*uv.y*uv.y*(sin(clock*${tree ? '1.7' : '3.1'}+origin.x*.58+origin.z*.41)+.45)*info.x*${tree ? '.024' : '.21'};
 gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
 }`,
    fragmentShader:
      common +
      `
 varying vec2 st;varying vec3 p;varying float kind,tint;uniform sampler2D atlas;
 void main(){
 vec4 a=texture2D(atlas,st);if(a.a<.32)discard;
 vec3 c=a.rgb*(.64+tint*.38);
 if(season==2. ${tree ? '&&kind>=3.' : ''})c=vec3(c.g*1.55,c.g*(.52+tint*.6),c.b*.48);
 if(season==3.)c=mix(c,vec3(.88,.93,.97),smoothstep(.2,.55,c.g));
 float h=fract(st.y*2.);
 float light=h*.75+.18+sin(tint*45.)*.19;
 ${tree ? 'if(kind<3.)c*=vec3(.64,.72,.76);else c*=vec3(.91,.93,.77);' : 'c*=1.34*shadeAt(p);light+=.26;'}
 c=lit(c,light,.45+h*.64);
 gl_FragColor=vec4(fogged(c,p),1.);
 }`,
  })
}
const treeMat = atlas(true),
  grassMat = atlas(false),
  quad = new T.PlaneGeometry(1, 1)
export function grove(items: number[][], tree: boolean) {
  let g = new T.InstancedBufferGeometry()
  g.index = quad.index
  g.setAttribute('position', quad.attributes.position)
  g.setAttribute('uv', quad.attributes.uv)
  g.setAttribute(
    'origin',
    new T.InstancedBufferAttribute(
      new Float32Array(items.flatMap((a) => a.slice(0, 3))),
      3,
    ),
  )
  g.setAttribute(
    'info',
    new T.InstancedBufferAttribute(
      new Float32Array(items.flatMap((a) => a.slice(3))),
      3,
    ),
  )
  g.instanceCount = items.length
  g.boundingSphere = new T.Box3()
    .setFromBufferAttribute(g.attributes.origin as T.BufferAttribute)
    .getBoundingSphere(new T.Sphere())
  g.boundingSphere.radius += 25
  return new T.Mesh(g, tree ? treeMat : grassMat)
}
const geo = new T.IcosahedronGeometry(1, 1),
  pebble = new T.IcosahedronGeometry(1, 0)
const stone = new T.ShaderMaterial({
  uniforms: U,
  vertexShader: `varying vec3 n,p;void main(){vec3 shape=position;
 vec3 seed=instanceMatrix[3].xyz;
 float warp=sin(dot(position,vec3(3.2,1.6,2.8))+seed.x)*.12+sin(position.y*9.+position.z*3.+seed.z)*.055;
 shape.y=clamp(shape.y,-.78,.69+.12*sin(seed.z));
 shape.xz*=1.+warp;
 p=(instanceMatrix*vec4(shape,1.)).xyz;n=mat3(instanceMatrix)*normal;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
  fragmentShader:
    common +
    `varying vec3 n,p;void main(){vec3 N=normalize(mix(normalize(n),normalize(cross(dFdx(p),dFdy(p))),.63));
 float f=no(p.xz*.38+p.y*.1);
 vec3 c=mix(rockSurface(p,N),vec3(.289,.337,.136),smoothstep(.94,1.41,N.y+f*.54));
 gl_FragColor=vec4(fogged(lit(c*(.74+f*.56)*(.71+.29*shadeAt(p)),max(0.,dot(N,lightDir())),.69+N.y*.26),p),1.);}`,
})
export function stones(items: number[][], small = false) {
  let m = new T.InstancedMesh(small ? pebble : geo, stone, items.length),
    o = new T.Object3D()
  items.forEach(([x, y, z, s, r], i) => {
    o.position.set(x, y, z)
    o.rotation.set(0.24, r * 7, r * 0.66)
    o.scale.set(s, s * (0.36 + r * 0.42), s * 0.79)
    o.updateMatrix()
    m.setMatrixAt(i, o.matrix)
  })
  return m
}

const wood = new T.CylinderGeometry(0.39, 1, 1, 9),
  bark = new T.ShaderMaterial({
    uniforms: U,
    vertexShader: `varying vec3 n,p;varying float birch;void main(){birch=instanceColor.r;
 p=(instanceMatrix*vec4(position,1.)).xyz;
 n=normalize(mat3(instanceMatrix)*vec3(normal.x,0.,normal.z));
 gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader:
      common +
      `varying vec3 n,p;varying float birch;void main(){
 vec2 uv=p.xz+vec2(.04,.019)*p.y;
 float f=no(uv*.95)+texture2D(mapN,vec2(uv.x+uv.y,p.y*.14)*.21).g*.43;
 vec3 c=mix(vec3(.165,.109,.083),vec3(.426,.319,.245),f*.75);
 float fissure=no(p.xz*1.15+p.y*.022);
 c*=.66+.55*smoothstep(.23,.63,fissure);
 if(birch>.5)c=mix(vec3(.19,.148,.113),vec3(.85,.825,.73),smoothstep(.29,.38,no(vec2(p.x*.23+p.z*.33,p.y*2.))));
 c=mix(c,vec3(.218,.315,.115),smoothstep(.49,.94,no(p.xz*.13+p.y*.09)));
 gl_FragColor=vec4(fogged(lit(c,max(0.,dot(n,lightDir())),.83),p),1.);}`,
  })
export function trunkBuffer() {
  const m = new T.InstancedMesh(wood, bark, 512 * 7)
  m.frustumCulled = false
  m.count = 0
  return m
}
export function trunks(m: T.InstancedMesh, items: number[][]) {
  const o = new T.Object3D()
  let k = 0
  for (let [x, y, z, h, type, t] of items) {
    let r = h * (type < 3 ? 0.012 : 0.017)
    function add(
      a: number,
      b: number,
      c: number,
      width: number,
      len: number,
      tilt: number,
      angle: number,
    ) {
      o.position.set(a, b, c)
      o.scale.set(width, len, width)
      o.rotation.set(0, angle, tilt, 'YXZ')
      o.updateMatrix()
      m.setColorAt(k, new T.Color(type === 3 ? 0xffffff : 0x000000))
      m.setMatrixAt(k++, o.matrix)
    }
    add(x, y + h * 0.46, z, r, h * 0.976, 0, 0)
    for (let j = 0; j < 4; j++) {
      let a = j * 1.57 + t * 9,
        d = r * 1.83
      add(
        x + Math.cos(a) * d,
        y + 0.43,
        z - Math.sin(a) * d,
        r * 0.76,
        d * 2.78,
        1.17,
        a,
      )
    }
    if (t < 0.14) add(x, y + 0.39, z, r * 0.92, h * 0.51, 1.53, t * 44)
    if (t > 0.45) add(x + r * 2.3, y + h * 0.32, z, r * 0.25, r * 6, -1.08, 0)
  }
  m.count = k
  m.instanceMatrix.needsUpdate = true
  if (m.instanceColor) m.instanceColor.needsUpdate = true
  return m
}
