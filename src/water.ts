import * as T from 'three'
import { U, common } from './atmosphere'
import type { World } from './world'
const behind = new T.FramebufferTexture(1, 1)
behind.minFilter = behind.magFilter = T.LinearFilter
const dimensions = new T.Vector2()
export const ducks = Array.from({ length: 6 }, () => new T.Vector4())
const rt = new T.WebGLRenderTarget(768, 512),
  mirror = new T.PerspectiveCamera(),
  vp = new T.Matrix4()
export const lake = new T.Mesh(
  new T.PlaneGeometry(4400, 4400).rotateX(-Math.PI / 2),
  new T.ShaderMaterial({
    uniforms: {
      ...U,
      under: { value: behind },
      screenSize: { value: dimensions },
      ducks: { value: ducks },
      ref: { value: rt.texture },
      vp: { value: vp },
    },
    transparent: true,
    vertexShader: `varying vec3 p;void main(){p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader:
      common +
      `
 varying vec3 p;uniform sampler2D ref,under;uniform vec2 screenSize;uniform vec4 ducks[6];uniform mat4 vp;
 void main(){
 vec3 v=cameraPosition-p;float dist=length(v);v/=dist;
 vec2 uv=p.xz*vec2(.084,.47);float t=clock*.04;
 vec2 wave=vec2(no(uv+t),no(uv*1.72-t))-.5;
 wave+=texture2D(mapN,p.xz*.014-t*.23).rb-.5;
 wave*=.42+length(wind)*.75+rain;
 // A short V of capillary waves trails each swimming bird.
 float wake=0.;
 if(length(p.xz-vec2(-4.,-20.))<20.){
 for(int i=0;i<6;i++){
   vec2 off=p.xz-ducks[i].xy,axis=ducks[i].zw;
   float along=-dot(off,axis),across=dot(off,vec2(-axis.y,axis.x));
   float e=abs(across)-along*.36;
   float ring=length(off);
   float vshape=smoothstep(-.05,.26,along)*(1.-smoothstep(.2,3.7,along))*exp(-abs(e)*5.);
   wake+=vshape*sin(e*28.-clock*1.9)+exp(-ring*1.7)*sin(ring*16.-clock*3.);
 }}
 wave+=vec2(.34,.68)*wake;
 vec2 cell=p.xz*1.7,idx=floor(cell);
 float rand=texture2D(mapN,idx/512.).g;
 vec2 r=fract(cell)-.5+vec2(rand-.5,fract(rand*91.)-.5)*.26;
 float age=fract(clock*1.9+rand*11.);
 wave+=rain*r*sin((length(r)-age*.42)*64.)*exp(-abs(length(r)-age*.38)*24.)*(1.-age)*4.;
 vec4 q=vp*vec4(p,1.);
 vec2 coords=q.xy/q.w*.5+.5;
 vec3 reflection=texture2D(ref,clamp(coords+wave*vec2(.013,.048),.002,.998)).rgb;
 vec3 base=mix(vec3(.043,.307,.305),vec3(.075,.16,.21),1.-v.y)*(.28+.72*day);
 float fres=pow(1.-max(0.,v.y+wave.y*.056),3.);
 vec2 screen=gl_FragCoord.xy/screenSize;
 vec3 below=texture2D(under,screen+wave*vec2(.014,.021)*smoothstep(.04,.42,v.y)).rgb;
 float transmitted=.66*smoothstep(.06,.59,v.y);
 base=mix(base,below,transmitted);
 vec3 c=mix(base,reflection,.12+.86*fres)+vec3(.18)*max(wake,0.)*day;
 vec3 normal=normalize(vec3(wave.x*.096,1.,wave.y*.178));
 c+=vec3(1.,.8,.45)*pow(max(dot(reflect(-v,normal),sun),0.),720.)*.82*(1.-cloud);
 gl_FragColor=vec4(mix(c,air(-v),smoothstep(range*.53,range*.95,dist)),1.);
 }`,
  }),
)
lake.renderOrder = 2
lake.onBeforeRender = (renderer) => {
  renderer.getDrawingBufferSize(dimensions)
  if (
    behind.image.width !== dimensions.x ||
    behind.image.height !== dimensions.y
  ) {
    behind.dispose()
    behind.image.width = dimensions.x
    behind.image.height = dimensions.y
    behind.needsUpdate = true
  }
  renderer.copyFramebufferToTexture(behind)
}
export function reflect(
  renderer: T.WebGLRenderer,
  scene: T.Scene,
  camera: T.PerspectiveCamera,
  width: number,
) {
  lake.position.set(camera.position.x, 0, camera.position.z)
  mirror.copy(camera)
  mirror.position.y *= -1
  mirror.rotation.x *= -1
  mirror.updateMatrixWorld()
  vp.multiplyMatrices(mirror.projectionMatrix, mirror.matrixWorldInverse)
  rt.setSize(width, Math.round(width / camera.aspect))
  lake.visible = false
  renderer.setRenderTarget(rt)
  renderer.render(scene, mirror)
  renderer.setRenderTarget(null)
  lake.visible = true
}
export function stream(w: World) {
  let p = [],
    idx = []
  for (let i = 0; i <= 570; i++) {
    let z = -162 - i,
      x = w.channel(z),
      y = w.river(z),
      width =
        6 + 4 * w.n(z / 77, 7) + 3 * Math.min(1, Math.max(0, (-z - 260) / 33))
    for (let j = 0; j <= 32; j++) {
      const u = j / 16 - 1,
        f = Math.max(0, 1 - Math.abs(z + 296) / 14)
      const lip = Math.max(0, w.n(u * 2, 4)) * 0.84 + 0.12 * w.n(u * 8, 5)
      p.push(
        x + u * width * (1 - f * 0.24),
        y + 0.04 + f * lip,
        z + f * (1.2 + lip * 3),
      )
      let a = i * 33 + j
      if (i && j) idx.push(a - 34, a - 33, a - 1, a - 1, a - 33, a)
    }
  }
  let g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  g.setIndex(idx)
  g.computeVertexNormals()
  return new T.Mesh(
    g,
    new T.ShaderMaterial({
      side: T.DoubleSide,
      uniforms: U,
      transparent: true,
      vertexShader: `varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
      fragmentShader:
        common +
        `varying vec3 p;void main(){
 float falls=smoothstep(290.,294.,-p.z)*(1.-smoothstep(302.,304.,-p.z));
 float travel=p.z-p.y-clock*(1.1+falls*10.);
 float f=no(vec2(p.x*.24,travel*.07));
 float thread=no(vec2(p.x*.67,travel*.028));
 float veil=no(vec2(p.x*1.84,travel*.046)+thread*.09);
 float lace=no(vec2(p.x*.39,travel*.32)+thread*.11);
 float spray=smoothstep(.32,.83,lace+veil*.37);
 float foam=(1.-smoothstep(0.,9.,abs(p.z+290.)))*no(p.xz*.16+clock*.1);
 f+=foam*.92+(thread-.5)*falls*1.13+(veil-.5)*falls*.75;
 vec3 c=mix(vec3(.088,.39,.42),vec3(.95,.99,1.),clamp(f*.74+falls*.36,0.,1.));
 c+=vec3(.19,.205,.21)*falls*spray;
 c=mix(c,vec3(.89,.964,.994),smoothstep(.42,.79,foam+lace*.26));
 gl_FragColor=vec4(fogged(c*(day*.8+.2),p),.74+falls*(thread*.58+veil*.19-.24));}`,
    }),
  )
}
