import * as T from 'three'
import { world, smooth } from './world'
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
    noise[a + 1] = Math.random() * 255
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
export function light(
  hour: number,
  t: number,
  cover: number,
  rain: number,
  wind: number,
  season: number,
) {
  let a = ((hour - 6) * Math.PI) / 12
  U.sun.value
    .set(-Math.cos(a) * 0.34, Math.sin(a) * 0.82, -0.94 + Math.sin(a) * 0.81)
    .normalize()
  U.day.value = smooth(-0.23, 0.1, U.sun.value.y)
  U.gold.value = smooth(0.52, 0.01, Math.abs(U.sun.value.y)) * (1 - cover)
  U.clock.value = t
  U.wind.value.set(
    wind * (0.7 + 0.3 * Math.sin(t * 0.33)),
    wind * Math.sin(t * 0.086) * 0.6,
  )
  U.rain.value = rain
  U.cloud.value = cover
  U.season.value = season
  U.mist.value =
    0.00185 +
    rain * 0.006 +
    cover * 0.00075 +
    smooth(2, 0, Math.abs(hour - 6)) * 0.004
}
export const common = `
uniform float clock,day,gold,cloud,rain,season,mist,flash,range;
uniform vec3 sun;
uniform vec2 wind;
uniform sampler2D mapN;
float no(vec2 uv){return texture2D(mapN,uv).r;}
vec3 lightDir(){return day>.35?sun:normalize(vec3(-sun.x,.17-sun.y*.68,-.86));}
vec3 air(vec3 d){
 vec3 horizon=mix(vec3(.76,.84,.88),vec3(1.,.793,.54),gold);
 horizon=mix(horizon,vec3(.68,.725,.76)-rain*.21,cloud);
 return mix(vec3(.176,.243,.37),horizon,day)+flash+vec3(.24,.14,.045)*gold*pow(max(dot(d,sun),0.),8.);
}
vec3 fogged(vec3 c,vec3 p){
 vec3 v=p-cameraPosition;float dist=length(v);vec3 d=normalize(v);
 float a=dist*mist*clamp(1.-(p.y+abs(cameraPosition.y))*.00098,.35,1.)+.32*(1.-exp(-dist*.011))*exp(-abs(p.y)*.056);
 vec3 haze=mix(mix(vec3(.244,.386,.526),vec3(.39,.417,.512),gold)*(.36+.64*day),air(d),smoothstep(0.,2.48,a));
 return mix(c+flash,haze,max(1.-exp(-a),smoothstep(range*.78,range,dist)));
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
    uniforms: U,
    side: T.BackSide,
    depthWrite: false,
    vertexShader: `
 varying vec3 ray;
 void main(){ray=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);}`,
    fragmentShader:
      common +
      `
 varying vec3 ray;
 void main(){
 vec3 d=normalize(ray);float h=max(.001,d.y),s=length(d-sun);
 vec3 blue=mix(vec3(.195,.482,.732),vec3(.22,.357,.55),gold);
 vec3 top=mix(vec3(.016,.033,.092),mix(blue,vec3(.42,.48,.546)-rain*.23,cloud),day);
 vec3 c=mix(air(d),top,1.-exp(-h*3.4));
 vec2 uv=d.xz/(h+.055)*vec2(.094,.17)+clock*.0016*wind;
 float f=no(uv)*.68+.22*no(uv*3.)+.1*no(uv*9.);
 float clouds=smoothstep(.55,.746,f+cloud*.39)*smoothstep(.018,.2,h);
 c=mix(c,mix(vec3(.078,.119,.203),mix(vec3(1.,.978,.918),vec3(.99,.793,.632),gold)-cloud*(.18+f*.32),day),clouds);
 float glow=(.32*exp(-s*6.)+.49*exp(-s*20.)+.95*(1.-smoothstep(.017,.019,s)))*(1.-cloud)*(1.-clouds*.7);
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
