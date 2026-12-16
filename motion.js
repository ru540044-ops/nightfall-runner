import {Vector3,MathUtils} from 'three'
import {blocks,lines} from './city'
import {ladders,STREET,BOUNDS} from './world'
const {damp,clamp,smoothstep}=MathUtils
const V=Vector3
export class Runner{
 constructor(){
  this.p=new V(0,0,6);this.v=new V()
  // Touch play: auto jump over gaps, auto mantle, auto sprint on a full stick push.
  this.assist=!!globalThis.matchMedia&&(navigator.maxTouchPoints>0||matchMedia('(pointer:coarse)').matches)
  this.reset()
 }
 reset(){
  this.p.set(0,0,6);this.v.set(0,0,0)
  Object.assign(this,{yaw:0,pitch:-.065,ground:true,grace:.1,jump:0,slide:0,wall:0,
   energy:1,tired:false,boost:0,tumble:0,peak:0,ride:null,climb:null,ladder:null,hook:null,gliding:false,impact:0,zipBuffer:0,slideBuffer:0,held:false,cling:null,onPart:false,stride:0,roll:0,fov:75,height:1.68,wallTime:0})
 }
 step(dt,k){
  const {p,v,yaw}=this
  this.boost=Math.max(0,this.boost-dt)
  this.tumble=Math.max(0,this.tumble-dt)
  if(this.ground)this.peak=p.y
  else this.peak=Math.max(this.peak,p.y)
  this.impact*=Math.exp(-9*dt)
  this.slide=Math.max(0,this.slide-dt)
  this.jump=Math.max(0,this.jump-dt)
  this.zipBuffer=Math.max(0,this.zipBuffer-dt);this.slideBuffer=Math.max(0,this.slideBuffer-dt)
  this.grace=this.ground?.2:Math.max(0,this.grace-dt)
  if(this.climb){
   const c=this.climb,t=Math.min(1,c.t+=dt/.43)
   p.lerpVectors(c.a,c.b,smoothstep(t,.36,1))
   p.y=MathUtils.lerp(c.a.y,c.b.y,smoothstep(t,0,.78))+.12*Math.sin(Math.PI*t)
   if(t>=1){this.climb=null;this.ground=true;v.copy(c.dir).multiplyScalar(4)}
   return
  }
  // Reeling in on the grappling wire.
  if(this.hook){
   const h=this.hook,t=Math.min(1,h.t+=dt/h.dur)
   p.lerpVectors(h.a,h.to,t*(.45+.55*t));p.y+=Math.sin(Math.PI*t)*h.arc
   v.set(0,0,0);this.ground=false;this.peak=p.y;this.cling=null
   if(t>=1){
    this.hook=null
    if(h.climb)this.climb={a:p.clone(),b:h.climb.dest,t:0,dir:h.climb.dir}
    else if(h.cling)this.cling=h.cling
    else v.set(-Math.sin(yaw)*6,0,-Math.cos(yaw)*6)
   }
   return
  }
  if(this.ladder){
   const l=this.ladder,f=k.forward||Number(!!k.KeyW)-Number(!!k.KeyS)
   p.x=damp(p.x,l.x,14,dt);p.z=damp(p.z,l.z,14,dt);v.set(0,0,0);this.ground=false;this.peak=p.y
   p.y+=dt*(f>.2?9:f<-.2?-9:0)
   if(this.jump){this.jump=0;this.ladder=null;v.set(l.nx*5,4,l.nz*5);return}
   if(p.y<=l.bottom){p.y=l.bottom;this.ladder=null;this.ground=true}
   else if(p.y>=l.top){
    p.y=l.top;this.ladder=null
    this.climb={a:p.clone(),b:new V(l.x-l.nx*1.3,l.top,l.z-l.nz*1.3),t:0,dir:new V(-l.nx,0,-l.nz)}
   }
   return
  }
  // Free climbing: hold jump against any tall wall, then move up, down or sideways while stamina lasts.
  if(this.cling){
   const c=this.cling,{b,axis}=c,A=axis.toUpperCase(),along=axis==='x'?'z':'x'
   const f=k.forward||Number(!!k.KeyW)-Number(!!k.KeyS),side=k.horizontal||Number(!!k.KeyD)-Number(!!k.KeyA)
   const dir=new V(axis==='x'?c.dir:0,0,axis==='z'?c.dir:0)
   v.set(0,0,0);this.ground=false;this.peak=p.y;c.t+=dt
   p.y+=dt*(f>.2?3.6:f<-.2?-3.6:0)
   p[along]=clamp(p[along]+side*(axis==='x'?c.dir:-c.dir)*2.6*dt,b[along],b[along.toUpperCase()])
   this.energy=clamp(this.energy-dt*(Math.abs(f)>.2||Math.abs(side)>.2?.12:.04)/(this.vigor||1),0,1)
   if(this.jump&&c.t>.3){this.jump=0;this.cling=null;v[axis]=-c.dir*5;v.y=4.5;return}
   if(this.energy<=0){this.cling=null;this.tired=true;return}
   if(!blocks.includes(b)||f<-.2&&blocks.some(o=>o!==b&&p.x>o.x-.26&&p.x<o.X+.26&&p.z>o.z-.26&&p.z<o.Z+.26&&Math.abs(o.Y-p.y)<.15)){this.cling=null;return}
   if(p.y>=b.Y-1.15){
    const dest=p.clone();dest.y=b.Y;dest[axis]=c.dir>0?b[axis]+.46:b[A]-.46
    this.cling=null;this.climb={a:p.clone(),b:dest,t:0,dir}
   }
   return
  }
  // Walking or jumping up to a cable grabs it; the button also works from farther back.
  for(const [start,end] of lines){
   if(this.ride)break
   const side=Math.abs(p.x-start.x),ahead=Math.abs(p.z-start.z),below=start.y-p.y
   const near=side<3.5&&ahead<2.8,tapped=(k.KeyE||this.zipBuffer)&&Math.hypot(side,ahead)<5
   if(below>1&&below<4.6&&(near||tapped)){this.ride={t:0,a:p.clone(),start,end};this.ground=false}
  }
  if(this.ride){
   const r=this.ride,t=Math.min(1,r.t+=dt/Math.max(2.2,r.start.distanceTo(r.end)/24))
   p.lerpVectors(r.start,r.end,t*(.64+.36*t));p.y-=2+.48*Math.sin(Math.PI*t)
   p.lerp(r.a,1-smoothstep(t,0,.12))
   v.subVectors(r.end,r.start).setY(0).setLength(10).setY(-2)
   if(t>=1){this.ride=null;this.peak=p.y}
   return
  }
  const dir=new V(-Math.sin(yaw),0,-Math.cos(yaw))
  const forward=k.forward||Number(!!k.KeyW)-Number(!!k.KeyS)
  const wish=dir.clone().multiplyScalar(forward)
  wish.addScaledVector(new V(-dir.z,0,dir.x),k.horizontal||(+!!k.KeyD-!!k.KeyA)).clampLength(0,1)
  // Push into a ladder to take hold of it.
  if(forward>.2)for(const l of ladders){
   if(Math.abs(p.x-l.x)>1||Math.abs(p.z-l.z)>1||p.y<l.bottom-.5||p.y>l.top-.3)continue
   if(-(wish.x*l.nx+wish.z*l.nz)<.3)continue
   this.ladder=l;this.slide=this.jump=0;return
  }
  if(this.tumble>.18&&wish.lengthSq()<.1)wish.copy(dir)
  const sprint=(k.ShiftLeft||k.ShiftRight||this.assist&&forward>.9)&&!this.tired&&wish.lengthSq()>.12
  this.energy=clamp(this.energy+dt*(sprint&&this.ground&&!this.boost?-.073/(this.vigor||1):.141),0,1)
  if(this.energy<=0)this.tired=true
  if(this.energy>.27)this.tired=false
  let speed=(this.boost?10+3.6*smoothstep(this.boost,0,.6):sprint?9.8:5.8)*(this.haste||1)
  if(!this.tumble&&this.slide===0&&(k.KeyC||this.slideBuffer)&&this.ground&&Math.hypot(v.x,v.z)>5&&!this.held){
   this.slide=.78;v.multiplyScalar(1.15);this.held=true
  }
  if(!k.KeyC)this.held=false
  for(const a of ['x','z'])v[a]=damp(v[a],wish[a]*speed,this.tumble?4:this.slide?.83:this.ground?14:3.4,dt)
  if(this.ground)this.wallTime=0
  this.wall=0
  for(const b of blocks){
   if(b.Z-b.z<10||this.ground||b.Y<p.y+1||p.z<b.z||p.z>b.Z||forward<.2||Math.abs(v.z)<4||this.wallTime>.95)continue
   if(Math.abs(b.x-p.x)<.54||Math.abs(b.X-p.x)<.54)this.wall=p.x<b.x?1:-1
  }
  if(this.wall){this.wallTime+=dt;v.y=Math.max(v.y,-.68)}
  // Jump by itself at a roof edge, only when there is somewhere to land ahead.
  const run=Math.hypot(v.x,v.z)
  if(this.assist&&this.ground&&!this.onPart&&!this.slide&&forward>.5&&run>4.5&&p.y>STREET+.5&&Math.hypot(p.x,p.z-17)>14){
   const floor=(d,low,high)=>{
    const x=p.x+v.x/run*d,z=p.z+v.z/run*d
    return blocks.some(b=>x>b.x-.26&&x<b.X+.26&&z>b.z-.26&&z<b.Z+.26&&b.Y>p.y+low&&b.Y<p.y+high)
   }
   if(!floor(.35,-.6,.6)&&(run>8?[1.5,2.5,3.5,4.5,5.5,6.5,7.5,8]:[1.5,2.5,3.5,4.5,5.5]).some(d=>floor(d,-4.5,1.2)))this.jump=.01
  }
  if(this.jump&&(this.grace||this.wall)){
   v.y=this.wall?6:7.7
   if(this.wall)v.x=-this.wall*6
   this.ground=false;this.grace=this.jump=this.slide=0
  }
  // Hold jump while falling from a height to open the canopy.
  if(this.ground||!k.Space||this.tired)this.gliding=false
  else if(!this.gliding&&v.y<-4&&!blocks.some(b=>!b.soft&&p.x>b.x&&p.x<b.X&&p.z>b.z&&p.z<b.Z&&b.Y<=p.y&&p.y-b.Y<3.5))this.gliding=true
  v.y-=dt*(this.wall?5:21)
  if(this.gliding){
   v.x=damp(v.x,dir.x*12.5,3,dt);v.z=damp(v.z,dir.z*12.5,3,dt);v.y=Math.max(v.y,-2.3);this.peak=p.y
   this.energy=clamp(this.energy-dt*.2*(this.canopy||1),0,1)
   if(this.energy<=0){this.gliding=false;this.tired=true}
  }
  const r=.26
  for(const axis of ['x','z']){
   const other=axis==='x'?'z':'x'
   const before=p[axis]
   p[axis]+=v[axis]*dt
   for(const b of blocks){
    // A ceiling or lintel overhead is not a wall: it must never shove the runner sideways.
    if(b.soft||b.home&&b.y>p.y+1.2||b.Y<=p.y+.001||b.y>p.y+this.height||p[other]<=b[other]-r||p[other]>=b[other.toUpperCase()]+r)continue
    const lo=b[axis]-r,hi=b[axis.toUpperCase()]+r
    if(p[axis]<=lo||p[axis]>=hi)continue
    // Walk straight up stairs and low floors.
    if(b.step&&this.ground&&b.Y-p.y<=.45){p.y=b.Y;continue}
    if(k.Space&&forward>.2&&!this.ground&&!this.tumble&&this.energy>.12&&b.Y-p.y>=1.65&&b.X-b.x>.9&&b.Z-b.z>.9){
     p[axis]=before<=lo?lo:hi;v.set(0,0,0);this.jump=0
     this.cling={b,axis,dir:before<=lo?1:-1,t:0};return
    }
    if((k.Space||this.assist&&!b.owner&&!b.home)&&forward>.2&&!this.ground&&b.Y-p.y<1.65&&v.y<3){
     const dest=p.clone();dest.y=b.Y;dest[axis]=before<=lo?lo+.72:hi-.72
     this.climb={a:p.clone(),b:dest,t:0,dir};v.set(0,0,0);return
    }
    p[axis]=before<=lo?lo:hi;v[axis]=0
   }
  }
  p.x=clamp(p.x,BOUNDS.x0,BOUNDS.x1);p.z=clamp(p.z,BOUNDS.z0,BOUNDS.z1)
  this.ground=false
  let next=p.y+dt*v.y
  // Bump the head on a built ceiling instead of passing through it.
  if(v.y>0)for(const b of blocks){
   if(!b.home||p.x<=b.x-r||p.x>=b.X+r||p.z<=b.z-r||p.z>=b.Z+r||p.y+this.height>b.y+.02||next+this.height<=b.y)continue
   next=b.y-this.height;v.y=0
  }
  for(const b of blocks){
   // Loose parts bob a little, so a foot just below their top still lands on it.
    if(b.soft||p.x<=b.x-r||p.x>=b.X+r||p.z<=b.z-r||p.z>=b.Z+r||p.y<b.Y-(b.owner?.1:.001)||next>b.Y||b.owner&&v.y>0)continue
   p.y=b.Y;this.ground=true
   if(v.y<-9&&this.peak-b.Y>2&&this.slideBuffer>0){
    this.tumble=.5;this.boost=1.35;this.impact=.08
    this.slideBuffer=0;this.held=true
    v.x=dir.x*13.6;v.z=dir.z*13.6
    this.energy=clamp(this.energy+.25,0,1)
   }else if(v.y<-3)this.impact=clamp(-v.y*.024,0,.4)
   v.y=0;break
  }
  if(!this.ground)p.y=next
 }
 pose(dt,camera){
  const speed=Math.hypot(this.v.x,this.v.z),bob=this.ground&&!this.slide?Math.min(1,speed/9):0
  const rollArc=Math.sin(Math.PI*this.tumble/.5)
  this.stride+=dt*speed*1.85
  this.height=damp(this.height,this.slide?.74:1.68,13,dt)
  this.roll=damp(this.roll,-this.wall*.19+(this.slide?.09:0)+this.impact*.14,10,dt)
  this.fov=damp(this.fov,(camera.aspect<.8?90:75)+5*rollArc+clamp((speed-5)*2.1,0,14),6,dt)
  camera.position.copy(this.p)
  camera.position.y+=this.height-.84*rollArc+Math.sin(this.stride)*.047*bob-this.impact
  camera.rotation.set(this.pitch-this.impact*.14-.36*rollArc,this.yaw,this.roll+.31*rollArc+Math.sin(this.stride*.5)*.013*bob,'YXZ')
  camera.fov=this.fov;camera.updateProjectionMatrix()
 }
}
