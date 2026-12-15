import * as T from 'three'
import { U, common } from './atmosphere'
import { rng } from './world'
export function motes() {
  let r = rng(714),
    p = []
  for (let i = 0; i < 7600; i++) p.push(r(), r(), r())
  let g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  let m = new T.Points(
    g,
    new T.ShaderMaterial({
      uniforms: { ...U, fallsX: { value: 0 } },
      transparent: true,
      depthWrite: false,
      vertexShader:
        common +
        `
 uniform float fallsX;varying vec4 color;varying float streak;
 void main(){
 vec3 p=position;
 float t=clock;
 streak=0.;
 if(gl_VertexID<5600){
 float snow=max(step(125.,cameraPosition.y),step(2.9,season));
 p=mod(p*34.-cameraPosition+vec3(wind.x*4.,-mix(17.,1.83,snow),wind.y)*t,34.)-17.;
 p+=cameraPosition;
 color=vec4(.79,.86,.96,step(position.z,rain)*rain*.57);
 streak=1.-snow;
 gl_PointSize=mix(8.,3.,snow);
 }else if(gl_VertexID<5900){
 p=mod(p*27.-cameraPosition+vec3(sin(t+position.z*32.),sin(t*.71+position.x*13.),cos(t*.61)),27.)-13.5+cameraPosition;
 color=vec4(1.,.91,.36,(.48+.41*sin(t*2.+position.y*120.))*(1.-day*.57)*(1.-rain)*step(p.y,36.));
 gl_PointSize=4.-day*2.;
 }else{
 float f=fract(t*.66+position.y);
 p=vec3(fallsX+(position.x-.5)*15.,3.+f*(1.+position.z*5.),-291.+position.z*6.+f*5.);
 color=vec4(.88,.957,1.,(1.-f)*.21*(day*.8+.2));
 if(gl_VertexID>7099){
   float drop=fract(position.z+t*.54);
   p=vec3(fallsX+(position.x-.5)*(12.+drop*4.),37.-34.*drop*drop,-301.+drop*12.5+position.y*2.5);
   color.a=(.1+.24*drop)*(.23+.77*day);
   gl_PointSize=clamp((15.+drop*95.)/length(p-cameraPosition),1.,18.);
 }else gl_PointSize=min(92.,480./max(1.,length(p-cameraPosition)));
 }
 gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
 }`,
      fragmentShader: `varying vec4 color;varying float streak;void main(){vec2 q=gl_PointCoord-.5;q.x*=1.+streak*6.;
 gl_FragColor=vec4(color.rgb,color.a*(1.-smoothstep(.05,.5,length(q))));}`,
    }),
  )
  m.frustumCulled = false
  m.renderOrder = 4
  return m
}
