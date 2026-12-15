import * as T from 'three'
import {rng,type World} from './world'
import {U} from './atmosphere'
const sphere=new T.SphereGeometry(1,8,5),mat=new T.MeshLambertMaterial()
export class Fauna{
 mesh=new T.InstancedMesh(sphere,mat,1400)
 object=new T.Object3D()
 root=new T.Object3D()
 actors:{x:number,z:number,a:number,next:number,pace:number,kind:number}[]=[]
 random=rng(1)
 constructor(){this.mesh.frustumCulled=false}
 reset(w:World){
  let r=this.random=rng(72+w.seed)
  this.actors=[]
  for(let i=0;i<200;i++){
   let x=r()*460-230,z=r()*382-218,h=w.height(x,z)
   if(h>.34&&h<72)this.actors.push({x,z,a:r()*6,next:r()*12,pace:0,kind:i%5===0?1:i%3===0?2:0})
  }
 }
 part(x:number,y:number,z:number,a:number,b:number,c:number,color:number,rz=0,rx=0){
  const o=this.object,i=this.mesh.count++
  o.position.set(x,y,z);o.scale.set(a,b,c);o.rotation.set(rx,0,rz);o.updateMatrix()
  this.mesh.setMatrixAt(i,o.matrix.premultiply(this.root.matrix))
  this.mesh.setColorAt(i,new T.Color(color))
 }
 place(x:number,y:number,z:number,angle:number,size:number){
  this.root.position.set(x,y,z);this.root.rotation.y=angle;this.root.scale.setScalar(size);this.root.updateMatrix()
 }
 tick(w:World,eye:T.Vector3,t:number,dt:number){
  const sin=Math.sin,cos=Math.cos,day=U.day.value
  this.mesh.count=0
  for(let i=0;i<24;i++){
   let a=t*.086+i*.034,side=i%2?1:-1
   let x=-16+57*sin(a)+side*i*.51,z=-95+48*cos(a)-i*.6,y=26+i*.37+sin(i*35+t*.73)*2
   if(i>20){x=136*cos(t*.09+i*4);z=-300+140*sin(t*.09+i*4);y=131}
   this.place(x,y,z,a,i>20?1.7:.84)
   this.part(0,0,0,.257,.069,.071,0x302925)
   for(let q of [-1,1]){
    let f=i>20?.23:sin(t*5+i*2.64)*.73
    this.part(0,f*.23,q*.22,.13,.044,.32,0x292727,0,-q*f)
    this.part(-.094,f*.42,q*.61,.092,.028,.31,0x292727,0,q*(.14-f*.31))
   }
  }
  for(let i=0;i<19;i++){
   let fish=i>5,a=t*(fish?.39:.066)+i*1.6
   let x=fish?sin(a)*5:-9+i*1.6+sin(a)*7,z=fish?-3+cos(a)*4:-15-i*1.7+cos(a)*6
   this.place(x,fish?-.31:.1,z,a,.91)
   this.part(0,0,0,.37,.146,.16,fish?0x677367:0x695445)
   if(fish)this.part(-.38,0,sin(a*8)*.05,.14,.108,.031,0x665847)
   else{
    this.part(.21,.183,0,.125,.151,.11,0x194333)
    this.part(.34,.18,0,.09,.027,.065,0xe3ab42)
   }
  }
  for(let v of this.actors){
   let d=Math.hypot(v.x-eye.x,v.z-eye.z),flee=d<7&&eye.y-w.height(v.x,v.z)<5
   if(t>v.next&&dt){
    v.a+=this.random()*3-1.5;v.next=t+2+this.random()*8;v.pace=this.random()<.56*day?.61:0
   }
   if(flee&&dt){v.a=Math.atan2(eye.z-v.z,v.x-eye.x);v.pace=4;v.next=t+1.1}
   let x=v.x+cos(v.a)*v.pace*dt,z=v.z-sin(v.a)*v.pace*dt,h=w.height(x,z)
   if(h<.1||h>99){v.a+=Math.PI;continue}
   v.x=x;v.z=z;if(d>62)continue
   let fox=v.kind===1,rabbit=v.kind===2,c=fox?0xb65c2c:rabbit?0x796753:0x936342
   let s=rabbit?.29:fox?.52:1,g=v.pace?sin(t*(v.pace>1?14:6)+v.x):0
   this.place(x,h+(rabbit?Math.abs(g)*.14:0),z,v.a,s)
   this.part(0,.87,0,.69,.305,.218,c)
   for(let f of [-1,1])for(let q of [-1,1]){
    this.part(f*.438+g*q*f*.13,.456,.122*q,.064,.464,.065,c,g*f*q*.41)
    this.part(f*.397,.759,.126*q,.171,.305,.107,c)
   }
   let down=v.pace||fox||rabbit?0:.52+.47*sin(t*1.2+x)
   let head=fox||rabbit?1.09:1.54-down*1.31
   this.part(.636,.5+head*.5,0,.162,fox||rabbit?.176:.433,.135,c,fox||rabbit?0:-.58-down*1.88)
   this.part(.861,head,0,.225,.144,.137,c,-.33)
   this.part(1.06,head-.084,0,.067,.059,.068,0x362422)
   for(let q of [-1,1]){
    this.part(.78,head+.154,.076*q,.059,rabbit?.31:.141,.042,c,.51,q*.33)
    this.part(.91,head+.044,.124*q,.027,.023,.015,0x211b19)
   }
   this.part(-.625, .813,0,fox?.55:.13,.115,.108,fox?c:0xe1d1b6,.48)
  }
  if(day>.25)for(let i=0;i<52;i++){
   let a=t+i,x=sin(a*.71)*2+sin(i*73)*18,z=8+cos(i*9)*6+cos(a)*2
   this.place(x,w.height(x,z)+1.04+.31*sin(t*2.7+i),z,a,.079)
   for(let q of [-1,1])this.part(0,0,q*.34,.47,.048,.49,i%2?0xf8bf55:0xfffce8,0,q*sin(t*19+i))
  }
  this.mesh.instanceMatrix.needsUpdate=true
  if(this.mesh.instanceColor)this.mesh.instanceColor.needsUpdate=true
 }
}
