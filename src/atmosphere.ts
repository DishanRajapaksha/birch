import { cloudOptions } from './clouds'
import * as T from 'three'
import { coverMap, coverCentre } from './shade'
import { world, smooth, rng } from './world'
const grain = rng(1941)
const noise = new Uint8Array(512 * 512 * 4),
  { n } = world(737)
for (let y = 0; y < 512; y++)
  for (let x = 0; x < 512; x++) {
    let v = 0
    for (let i = 1; i <= 64; i *= 2) {
      let a = (x * i) / 83,
        b = (y * i) / 83,
        k = (512 * i) / 83,
        X = x / 512,
        Y = y / 512
      v +=
        ((n(a, b) * (1 - X) + n(a - k, b) * X) * (1 - Y) +
          (n(a, b - k) * (1 - X) + n(a - k, b - k) * X) * Y) /
        i
    }
    let a = (y * 512 + x) * 4
    noise[a] = Math.min(255, Math.max(0, 128 + v * 72))
    noise[a + 1] = grain() * 255
    noise[a + 2] = 128 + 120 * n(x / 6, y / 6)
    noise[a + 3] = 255
  }
export const tex = new T.DataTexture(noise, 512, 512)
tex.wrapS = tex.wrapT = T.RepeatWrapping
tex.magFilter = T.LinearFilter
tex.minFilter = T.LinearMipMapLinearFilter
tex.generateMipmaps = true
tex.needsUpdate = true
const u = (value: any) => ({ value })
export const U = {
  clock: u(0),
  coverMap: u(coverMap),
  coverCentre: u(coverCentre),
  sun: u(new T.Vector3()),
  day: u(1),
  gold: u(0),
  cloud: u(0),
  rain: u(0),
  wind: u(new T.Vector2()),
  season: u(0),
  mist: u(0.002),
  flash: u(0),
  mapN: u(tex),
  range: u(1100),
}
const panorama = new T.Texture<ImageBitmap>()
panorama.wrapS = T.RepeatWrapping
panorama.minFilter = T.LinearFilter
panorama.generateMipmaps = false
const ready = u(0)
let worker: Worker | undefined
let pending = false
let nextFrame = 0
let phase = 0
let lastTime = 0
if (typeof OffscreenCanvas !== 'undefined') {
  worker = new Worker(import.meta.env.BASE_URL + 'cloud-lab/worker.mjs', {
    type: 'module',
  })
  worker.onmessage = ({ data }: MessageEvent<ImageBitmap>) => {
    panorama.image?.close()
    panorama.image = data
    panorama.needsUpdate = true
    ready.value = 1
    pending = false
  }
  worker.onerror = () => {
    worker?.terminate()
    worker = undefined
    ready.value = 0
    panorama.image?.close()
    panorama.dispose()
  }
}

export function light(
  hour: number,
  t: number,
  cover: number,
  rain: number,
  wind: number,
  season: number,
  weather: string,
  heading: number,
  observer: T.Vector3,
) {
  let a = ((hour - 6) * Math.PI) / 12
  U.sun.value
    .set(-Math.cos(a) * 0.34, Math.sin(a) * 0.82, -0.94 + Math.sin(a) * 0.81)
    .normalize()
  U.day.value = smooth(-0.23, 0.1, U.sun.value.y)
  U.gold.value = smooth(0.52, 0.01, Math.abs(U.sun.value.y)) * (1 - cover)
  phase += (t - lastTime) * wind
  lastTime = t
  // Bound GPU work and reuse the baked visibility volume between sun changes.
  if (worker && !pending && performance.now() >= nextFrame) {
    pending = true
    nextFrame = performance.now() + 50
    const { x, y, z } = U.sun.value
    worker.postMessage({
      ...cloudOptions(weather, Math.round(cover * 10) / 10, heading),
      observer: observer.toArray(),
      time: phase,
      cover: Math.round(cover * 10) / 10,
      bearing: Math.round((Math.atan2(x, z) * 180) / Math.PI),
      elevation: Math.max(2, Math.round((Math.asin(y) * 180) / Math.PI)),
      lighting: cover > 0.7 ? 'storm' : U.gold.value > 0.4 ? 'gold' : 'alpine',
    })
  }
  U.clock.value = t
  U.wind.value.set(
    wind * (0.7 + 0.3 * Math.sin(t * 0.33)),
    wind * Math.sin(t * 0.086) * 0.6,
  )
  U.rain.value = rain
  U.cloud.value = cover
  U.season.value = season
  U.mist.value =
    0.00149 +
    rain * 0.006 +
    cover * 0.00075 +
    smooth(2, 0, Math.abs(hour - 6)) * 0.004
}
export const common = `
uniform float clock,day,gold,cloud,rain,season,mist,flash,range;
uniform vec3 sun;
uniform vec2 wind;
uniform sampler2D mapN,coverMap;uniform vec2 coverCentre;
float no(vec2 uv){return texture2D(mapN,uv).r;}
vec3 lightDir(){return day>.35?sun:normalize(vec3(-sun.x,.17-sun.y*.68,-.86));}
float shadeAt(vec3 p){
 vec2 q=(p.xz-coverCentre)/128.;
 float fall=1.-smoothstep(.27,.43,length(q));
 if(fall<=.001)return 1.;
 vec2 axis=lightDir().xz/(128.*max(.32,lightDir().y));
 float cavity=texture2D(coverMap,q+.5).r;
 float leaf=max(texture2D(coverMap,q+.5+axis*4.5).g,texture2D(coverMap,q+.5+axis*8.3).b);
 float dapple=smoothstep(.19,.63,no(p.xz*.088+wind*.008*clock));
 return 1.-fall*min(.72,.56*cavity+.63*leaf*(.38+dapple*.69)*(1.-cloud*.69));
}
vec3 rockSurface(vec3 p,vec3 N){
 vec2 q=vec2(p.x+p.z*.63,p.y*.73+p.z*.32);
 float bed=no(q*.017),vein=no(q*vec2(.117,.49)+bed*.18);
 float grit=texture2D(mapN,q*.076).g;
 float fissure=abs(no(q*vec2(.073,.19)+bed*.041)-.48);
 float bands=sin(q.y*4.4+bed*19.+vein*1.64);
 vec3 granite=mix(vec3(.224,.23,.239),vec3(.61,.574,.504),bed*.68+vein*.32);
 return granite*(.75+.41*grit+bands*.061)*(.58+.42*smoothstep(.0,.041,fissure))*(.88+.12*N.y);
}
vec3 air(vec3 d){
 vec3 horizon=mix(vec3(.76,.84,.88),vec3(1.,.793,.54),gold);
 horizon=mix(horizon,vec3(.68,.725,.76)-rain*.21,cloud);
 return mix(vec3(.176,.243,.37),horizon,day)+flash+vec3(.24,.14,.045)*gold*pow(max(dot(d,sun),0.),8.);
}
vec3 fogged(vec3 c,vec3 p){
 vec3 v=p-cameraPosition;float dist=length(v);vec3 d=normalize(v);
 float a=dist*mist*clamp(1.-(p.y+abs(cameraPosition.y))*.00098,.35,1.)+.33*(1.-exp(-dist*.011))*exp(-abs(p.y)*.056);
 float banks=no(p.xz*.003+wind*clock*.00028);
 a+=smoothstep(.28,.77,banks)*exp(-abs(p.y-23.)*.046)*smoothstep(10.,170.,dist)*(.19+.43*gold+cloud*.35);
 a+=smoothstep(.51,.77,banks)*exp(-abs(p.y-147.)*.026)*smoothstep(50.,210.,dist)*(.33+cloud*.68);
 vec3 haze=mix(mix(vec3(.244,.386,.526),vec3(.32,.37,.469),gold)*(.36+.64*day),air(d),smoothstep(0.,2.48,a));
 vec3 result=mix(c+flash,haze,max(1.-exp(-a),smoothstep(range*.78,range,dist)));
 // Integrate low sunlight through the canopy layer along the view ray.
 float facing=max(0.,dot(d,sun));
 if(day>.35&&facing>.5&&cameraPosition.y>0.&&cameraPosition.y<75.&&cloud<.85){
   vec2 beam=sun.xz/max(.26,sun.y);
   float visibility=0.;
   for(int k=0;k<4;k++){
     vec3 spot=cameraPosition+d*min(dist,32.)*(float(k)+.5)*.25;
     vec2 q=(spot.xz-coverCentre+beam*(7.-(spot.y-cameraPosition.y)))/128.+.5;
     float cover=texture2D(coverMap,q).g;
     visibility+=exp(-cover*6.)*.25;
   }
   float forest=texture2D(coverMap,(cameraPosition.xz-coverCentre)/128.+.5).g;
   result+=vec3(1.,.81,.46)*pow(facing,3.)*visibility*min(1.,forest*3.)*smoothstep(.3,23.,dist)*(.18+.08*gold)*(1.-cloud);
 }
 return result;
}
vec3 lit(vec3 c,float diffuse,float ao){
 vec3 amb=mix(vec3(.21,.323,.52),vec3(.52,.59,.69)-gold*.145,day);
 vec3 direct=mix(vec3(.27,.36,.48),vec3(.69,.65,.53)+gold*vec3(.34,.085,-.154),day);
 return c*(amb*ao+direct*diffuse*(1.-cloud*.9))*(1.-rain*.21);
}
`
export const sky = new T.Mesh(
  new T.SphereGeometry(2650, 40, 24),
  new T.ShaderMaterial({
    uniforms: { ...U, ready },
    side: T.BackSide,
    depthWrite: false,
    vertexShader: `
 varying vec3 ray;
 void main(){ray=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);}`,
    fragmentShader:
      common +
      `

 uniform float ready;
 varying vec3 ray;
 void main(){
 vec3 d=normalize(ray);float h=max(.001,d.y),s=length(d-sun);
 vec3 blue=mix(vec3(.195,.482,.732),vec3(.174,.328,.538),gold);
 vec3 top=mix(vec3(.016,.033,.092),mix(blue,vec3(.42,.48,.546)-rain*.23,cloud),day);
 vec3 c=mix(air(d),top,1.-exp(-h*3.4));
 float clouds=0.;
 if(ready<.5){
 vec2 uv=d.xz/(h+.055)*vec2(.094,.17)+clock*.0016*wind;
 vec2 drift=uv+no(uv*.72)*.09;
 float wisp=no(drift*vec2(9.,21.));
 float f=no(drift)*.61+.22*no(drift*3.)+.11*no(drift*9.)+.06*wisp;
 float wisps=smoothstep(.52,.76,wisp*.41+no(uv*vec2(1.2,3.9))*.59);
 c+=vec3(.18,.15,.135)*wisps*day*smoothstep(.08,.3,h);
 clouds=smoothstep(.52,.698,f+cloud*.39)*smoothstep(.018,.2,h);
 c=mix(c,mix(vec3(.078,.119,.203),mix(vec3(1.,.978,.918),vec3(.99,.793,.632),gold)-cloud*(.18+f*.32),day),clouds);
 float rim=clamp((f-no(drift+sun.xz*.018))*4.,0.,1.);
 c+=vec3(.26,.176,.081)*rim*clouds*day*(1.-cloud);
 c-=vec3(.13,.111,.072)*clouds*smoothstep(.59,.89,f)*day;
 }
 float glow=(.32*exp(-s*6.)+.37*exp(-s*20.)+.95*(1.-smoothstep(.013,.014,s)))*(1.-cloud)*(1.-clouds*.7);
 c+=vec3(1.,.855,.53)*glow;
 vec2 star=floor(d.xy*620.+d.z*270.);
 c+=(1.-day)*(1.-clouds)*(step(.998,fract(sin(dot(star,vec2(12.99,78.233)))*43758.54))*.67+1.-smoothstep(.019,.022,length(d-lightDir()/length(lightDir()))));
 c+=vec3(.8,.35,.15)*exp(-abs(dot(d,-sun)-.745)*170.)*rain*(1.-cloud)*day;
 gl_FragColor=vec4(c+flash,1.);
 }`,
  }),
)
sky.frustumCulled = false
sky.renderOrder = -5

// Draw after water and before nearby weather particles. The ray marcher
// supplies the extinction-weighted depth for each world-space direction.
export const cloudLayer = new T.Mesh(
  sky.geometry,
  new T.ShaderMaterial({
    uniforms: { ...U, panorama: u(panorama), ready },
    side: T.BackSide,
    transparent: true,
    depthWrite: false,
    vertexShader: sky.material.vertexShader,
    fragmentShader: `
  uniform sampler2D panorama;
  uniform mat4 projectionMatrix;
  uniform float ready,day,rain,flash;
  varying vec3 ray;
  void main(){
    if(ready<.5)discard;
    vec3 d=normalize(ray);
    // ImageBitmap row zero is the zenith. The lower half stores log depth.
    vec2 uv=vec2(atan(d.x,d.z)/6.2831853,
      clamp(.25-asin(clamp(d.y,-1.,1.))/6.2831853,.0006,.4994));
    vec4 layer=texture2D(panorama,uv);
    if(layer.a<.004)discard;
    float distanceM=exp2(12.*texture2D(panorama,uv+vec2(0.,.5)).r)-1.;
    vec3 viewDir=mat3(viewMatrix)*d;
    vec4 clip=projectionMatrix*vec4(viewDir*clamp(distanceM,.5,3000.),1.);
    gl_FragDepth=clamp(.5+.5*clip.z/clip.w,0.,1.);
    vec3 tint=mix(vec3(.09,.14,.24),vec3(1.-rain*.24),day);
    gl_FragColor=vec4(layer.rgb*tint+flash,layer.a);
  }`,
  }),
)
cloudLayer.frustumCulled = false
cloudLayer.renderOrder = 3
