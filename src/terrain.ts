import * as T from 'three'
import { U, common } from './atmosphere'
export const land = new T.ShaderMaterial({
  uniforms: U,
  side: T.DoubleSide,
  vertexShader: `
 attribute vec3 climate;attribute float shade;
 varying vec3 p,n,b;varying float sh;
 void main(){p=position;b=climate;sh=shade;n=normal;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
  fragmentShader:
    common +
    `
 varying vec3 p,n,b;varying float sh;
 void main(){
 if(cameraPosition.y<0.&&p.y<.01)discard;
 vec3 N=normalize(n);vec2 uv=p.xz+p.y*vec2(.38,.76);
 float broad=no(uv*.016),grain=no(uv*.46),dust=texture2D(mapN,uv*.06).g;
 float detail=broad*.42+grain*.34+dust*.24;
 float rock=1.-smoothstep(.41,.81,N.y+(detail-.5)*.6);
 vec3 soil=mix(vec3(.58,.585,.255),vec3(.226,.357,.166),b.x);
 soil=mix(soil,vec3(.185,.233,.115),b.z*.8);
 if(season==2.)soil*=vec3(1.34,.88,.69);
 soil=mix(soil,vec3(.59,.523,.418),1.-smoothstep(.1,1.23,p.y+detail-.5));
 vec3 stone=mix(vec3(.225,.243,.26),vec3(.61,.56,.509),detail);
 vec3 c=mix(soil,stone,max(rock,1.-smoothstep(-.01,.4,b.y)));
 float snow=1.-smoothstep(-.095,.051,b.y+(1.-N.y)*.71+detail*.48-.56-(season==3.?1.03:0.));
 c=mix(c,vec3(.93,.96,.99),snow);
 float l=max(0.,dot(N,lightDir()));
 float shadow=1.-smoothstep(lightDir().y-.11,lightDir().y+.14,sh);
 shadow*=1.-b.z*smoothstep(.24,.61,no(p.xz*.065+lightDir().xz*.37))* .82;
 c=lit(c*(.52+detail*.95),l*shadow, .73+.25*N.y-.19*b.z);
 c+=vec3(.29,.22,.13)*snow*day; if(p.y<0.)c=mix(c,vec3(.026,.198,.209)*(.3+.7*day),1.-exp(p.y*.44));
 gl_FragColor=vec4(fogged(c,p),1.);
 }`,
})
