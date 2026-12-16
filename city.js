import * as T from 'three'
import {rand,surface} from './surface'
import {openCity,hubs} from './world'
export const blocks=[],start=new T.Vector3(0,4,-37),end=new T.Vector3(0,.65,-60),goal=new T.Vector3(0,-2,-70)
export const shelters=[goal,new T.Vector3(0,-1,-134),new T.Vector3(0,-6,-211)]
export const lines=[[start,end],[new T.Vector3(0,0,-155),new T.Vector3(0,-3.35,-176)]]
export function city(scene){
 let offset=0
 const concrete=surface('concrete'),road=surface('road'),rust=surface('rust')
 const metal=new T.MeshStandardMaterial({metalness:.65,roughness:.4}),plain=new T.MeshStandardMaterial()
 const glow=new T.MeshStandardMaterial({emissive:0x851fff,emissiveIntensity:9})
 const beacon=new T.MeshStandardMaterial({color:0xffc66b,emissive:0xff8313,emissiveIntensity:3.4})
 const lit=new T.MeshStandardMaterial({color:0x766444,emissive:0xffa148,emissiveIntensity:0})
 const glass=new T.MeshStandardMaterial({metalness:.48,roughness:.17})
 const box=new T.BoxGeometry(),tube=new T.CylinderGeometry(1,1,1,12),stone=new T.IcosahedronGeometry()
 let batches=new Map()
 const obj=new T.Object3D(),up=new T.Vector3(0,1,0),v=(...a)=>new T.Vector3(...a)
 function put(g,m,c,x,y,z,w,h,d,rot){
  if(!batches.has(m))batches.set(m,new Map())
  const b=batches.get(m)
  if(!b.has(g))b.set(g,[])
  obj.position.set(x+offset,y,z);obj.scale.set(w,h,d);obj.rotation.set(0,0,0)
  if(rot?.isQuaternion)obj.quaternion.copy(rot)
  else if(rot)obj.rotation.set(...rot)
  obj.updateMatrix();b.get(g).push([obj.matrix.clone(),new T.Color(c)])
 }
 const B=(c,...a)=>put(box,plain,c,...a),M=(c,...a)=>put(box,rust,c,...a)
 function pipe(c,r,a,b,m=metal){
  const delta=v(...b).sub(v(...a)),p=v(...a).addScaledVector(delta,.5)
  put(tube,m,c,...p,r,delta.length(),r,new T.Quaternion().setFromUnitVectors(up,delta.normalize()))
 }
 const dark=0x323739,yellow=0xffbc16,white=0xddd7be
 function solid(x,y,z,w,h,d){x+=offset;blocks.push({x:x-w/2,X:x+w/2,y:y-h/2,Y:y+h/2,z:z-d/2,Z:z+d/2})}
 function tower(x,y,z,w,d,near=false){
  const col=[0x978679,0xb1a99a,0x747d80,0x987264,0xafa894][Math.floor(rand()*5)]
  put(box,near?concrete:plain,col,x,y/2-20,z,w,y+40,d)
  B(dark,x,y-.24,z,w+.36,.33,d+.36)
  const step=near?3:3.7
  for(let a=y-2;a>Math.max(-24,y-31);a-=step){
   B(0x605d58,x,a-1.12,z,w+.24,.21,d+.24)
   for(let i=-w/2+1.55;i<w/2-.5;i+=2.7){
    put(box,Math.sin(a*57+x*17+i*37)>.97?lit:glass,rand()<.77?0x243340:0x898e86,x+i,a,z+d/2,1.66,1.92,.19)
    B(col,x+i,a,z+d/2+.11,.08,2,.08)
   }
   let side=-Math.sign(x)||1
   for(let i=-d/2+1.5;i<d/2-.6;i+=2.7){
    put(box,Math.sin(a*57+x*17+i*37)>.97?lit:glass,rand()<.73?0x48657b:0xa9b5b9,x+w/2*side,a,z+i,.18,1.9,1.7)
    B(col,x+w/2*side+.12*side,a,z+i,.08,1.9,.078)
    B(0xb6af9e,x+w/2*side,a-.93,z+i,.66,.13,2.1)
   }
  }
  if(near)return
  // Fire escapes and vertical utility lines on the inner blocks.
  if(Math.abs(x)<50){
   const side=-Math.sign(x),edge=x+side*w*.5
   for(const t of [-1,1]){
    const at=z+t*(d*.5-.45)
    pipe(0x97624a,.125,[edge+side*.22,-23,at],[edge+side*.22,y+.3,at],rust)
    for(let floor=y-.5;floor>-22;floor-=3.7)
      B(dark,edge+side*.12,floor,at,.64,.14,.47)
   }
   if(z< -52)for(let h=y-3;h>-17;h-=7.4){
    M(0x786558,edge+side*.6,h,z,1.38,.14,4)
    for(const k of [-2,0,2])B(dark,edge+side*1.2,h+.52,z+k,.07,1.1,.07)
    for(const k of [.5,1])B(dark,edge+side*1.2,h+k,z,.07,.07,4.1)
   }
  }
  for(let i=0;i<3;i++)B(col,x+(rand()-.5)*w*.64,y+.8,z+(rand()-.5)*d*.65,2+rand()*2,1.6,3)
  pipe(dark,.09,[x,y,z],[x,y+rand()*9+2,z])
 }
 function hvac(x,y,z){
  solid(x,y+.8,z,2.55,1.6,1.7)
  M(0xabb1a6,x,y+.84,z,2.55,1.47,1.7)
  for(let s of [-1,1]){
   M(dark,x+s*.94,y+.11,z,.16,.22,1.87)
   M(white,x+s*1.24,y+.86,z,.075,1.44,1.77)
  }
  M(0xb9b4a5,x,y+1.6,z,2.68,.09,1.78)
  pipe(0x101617,.575,[x-.51,y+.88,z+.85],[x-.51,y+.88,z+.91])
  for(let j=0;j<8;j++){
   let a=j*Math.PI/4
   B(0x515857,x-.51+.27*Math.cos(a),y+.88+.27*Math.sin(a),z+.925,.46,.14,.03,[0,.22,a+.25])
  }
  for(let j=-8;j<=8;j++)B(0x85867e,x-.51,y+.88+j*.068,z+.96,1.14,.018,.03)
  for(let j=0;j<15;j++)M(dark,x+.68,y+.39+j*.067,z+.86,.81,.048,.09)
  for(let j=0;j<3;j++){
   const dz=z-1.77-j*1.73
   M(0x848879,x,y+.45,dz,1.35,.85,1.72)
   M(dark,x,y+.45,dz+.84,1.44,.94,.065)
   solid(x,y+.45,dz,1.35,.85,1.72)
  }
 }
 function grass(x,y,z){
  for(let j=0;j<12;j++){
   const h=.16+rand()*.55
   put(stone,plain,rand()<.55?0x98ad34:0x42611b,x+rand()-.5,y+.26*h,z+rand()-.5,.014,h*.59,.022,[rand()-.5,0,rand()*1.8-.9])
  }
 }
 function roof(y,a,b,x=0,open=false){
  offset=x
  let z=(a+b)/2,d=b-a
  // facades are below the playable slab
  tower(0,y-2,z,14,d,true)
  put(box,concrete,0x999992,0,y-1.12,z,14,2,d)
  put(box,road,0x88857b,0,y-.08,z,14.2,.16,d)
  solid(0,y-20,z,14.2,40,d)
  for(let s of [-1,1]){
   if(!open){
   put(box,concrete,0xabaab0,s*6.91,y+.22,z,.4,.54,d)
   solid(s*6.91,y+.22,z,.4,.54,d)
   }
   for(let i=0;i<32;i++)grass(s*(2.6+rand()*4),y,a+rand()*d)
   for(let i=0;i<105;i++){
    let r=rand()**3*.24+.025
    put(stone,concrete,0x99968c,s*(1.4+rand()*5),y+r*.19,a+rand()*d,r,r*.62,r*.86,[rand(),rand(),rand()])
   }
  }
  for(let edge of [a,b]){
   M(yellow,0,y+.025,edge,5,.08,.25)
   for(let s of [-1,1])put(box,beacon,white,s*2.22,y+.08,edge,.46,.036,.11)
   for(let j=-2;j<=2;j++)M(dark,j,y-.11,edge,.12,.28,.29)
  }
  for(let j=0;j<2;j++)for(let s of [-1,1])B(yellow,.44*s,y+.017,a+2+j*.63,1.07,.036,.24,[0,-s*.47,0])
  if(!open)hvac(-4.6,y,a+6)
  for(let x of open?[]:[3.2,3.64,4.08]){
   pipe(x===3.2?yellow:0x8e7256,.174,[x,y+.31,a+.8],[x,y+.31,b],rust)
   for(let k=a+1;k<b;k+=2)pipe(dark,.193,[x,y+.31,k],[x,y+.31,k+.08])
  }
  offset=0
 }
 roof(0,-5,11);roof(1,-21,-8);roof(1,-40,-25);roof(-4,-92,-55,0,true)
 hvac(-4.6,-4,-71)
 roof(-3,-140,-120,0,true)
 roof(-3,-158,-143)
 roof(-8,-190,-172)
 roof(-8,-218,-193)
 for(const side of [-1,1]){
  roof(-4,-96,-78,22*side,true)
  roof(-3,-116,-99,22*side)
  roof(-3,-139,-119,22*side,true)
  for(const [y,z] of [[-4,-86],[-3,-126]]){
   solid(11*side,y-.16,z,8,.32,3.7)
   for(let k=-4;k<=4;k++)M(0x948373,side*11,y-.06,z+k*.41,8.1,.12,.4)
   // Alternating deck seams and recessed fasteners
   for(let i=-3;i<=3;i++){
    M(dark,side*11+i,y+.006,z,.027,.014,3.58)
    for(let e of [-1,1])pipe(0x958778,.045,[side*11+i+.09,y,e*1.56+z],[side*11+i+.09,y+.032,e*1.56+z])
   }
   for(let k=0;k<3;k++)for(const e of [-1,1]){
    const dir=z===-86?side:-side
    B(yellow,side*11+dir*(k-1)*.65,y+.018,z+.35*e,.18,.019,.9,[0,-dir*e*.54,0])
   }
   for(const edge of [-1,1]){
    const at=z+edge*1.81
    M(dark,11*side,y-.23,at,8.4,.38,.22)
    solid(11*side,y+.5,at,8,1,.13)
    for(let i=0;i<=4;i++){
     const a=side*(7+i*2)
     pipe(dark,.068,[a,y-.42,at],[a,y+1.1,at])
     pipe(white,.076,[a,y+.84,at],[a,y+1,at],beacon)
     if(i<4)pipe(white,.028,[a,y+.11,at],[a+side*1.96,y+.11,at],beacon)
     if(i<4)pipe(0x986541,.056,[a,y-.4,at],[a+2*side,y+1,at],rust)
    }
    pipe(yellow,.074,[side*7,y+1.05,at],[side*15,y+1.05,at],rust)
   }
  }
 }
 hvac(-26,-4,-85);hvac(26,-3,-132)
 fence(27,-4,-84);fence(-27,-3,-125)
 tank(26,-4,-92);tank(-26,-3,-134)
 function tank(x,y,z){
  for(let s of [-1,1])for(let t of [-1,1]){
   let a=x+s*1.33,b=z+t*1.33
   M(dark,a,y+3,b,.19,6,.19)
   pipe(dark,.08,[a,y,b],[a,y+5,b-2.66*t])
  }
  pipe(0x994926,2.19,[x,y+5,z],[x,y+10,z],rust)
  for(let h of [5,5.42,7.5,9.6,10])pipe(dark,2.24,[x,y+h,z],[x,y+h+.12,z])
  put(new T.ConeGeometry(2.47,1.42,20),rust,0x716659,x,y+10.8,z,1,1,1)
  for(let s of [-1,1])pipe(dark,.05,[x+.42*s,y,z+2.35],[x+.42*s,y+10.6,z+2.35])
  for(let h=.35;h<10.6;h+=.42)pipe(dark,.04,[x-.43,y+h,z+2.35],[x+.43,y+h,z+2.35])
 }
 M(0x484445,19,8,-24,8,.31,5)
 tank(17,8,-24)
 // Ribs, flanges and braces on the wall-run structure
 for(let j=0;j<94;j++)M(0x887669,2.346,2.65,-15.55-j*.138,.09,3.27,.062)
 for(let j=0;j<7;j++){
  let z=-15.55-j*2.13
  M(dark,2.32,2.65,z,.16,3.56,.12)
  for(let h of [1.2,4.17])M(0x514d47,2.28,h,z-.99,.19,.13,2.16)
 }
 for(let z of [-3,-14,-31,-65]){
  let y=z<-40?-4:z<-5?1:0
  for(let s of [-1,1]){
   const x=s*5.94
   for(let i=0;i<4;i++){
    const a=rand()*6.28,h=1+rand()*.95
    pipe(0x493325,.05,[x,y,z],[x+Math.cos(a)*.5,y+h,z+Math.sin(a)*.42],plain)
    for(let k=0;k<36;k++){
     let u=x+Math.cos(a)*.5+(rand()-.5)*.9,w=z+Math.sin(a)*.42+rand()-.5
     put(stone,plain,[0x395721,0x78942b,0x4f711f,0x798431][k%4],u,y+h+rand()*.65,w,.185,.077,.219,[a,k,0])
    }
   }
  }
 }
 function fence(x,y,z){
  solid(x,y+1,z-3,.085,2,6)
  for(let i=0;i<=3;i++)pipe(dark,.055,[x,y,z-i*2],[x,y+2.1,z-i*2])
  for(let h of [.15,1.95])pipe(dark,.046,[x,y+h,z],[x,y+h,z-6])
  for(let i=-1.8;i<=6;i+=.19){
   let a=Math.max(0,i),b=Math.min(6,i+1.8)
   for(let s of [-1,1])pipe(0x61615a,.009,[x,y+1.05+s*(a-i-.9),z-a],[x,y+1.05+s*(b-i-.9),z-b])
  }
 }
 fence(5.25,0,3);fence(-5.4,1,-13);fence(5.1,-4,-62)
 for(let s of [-1,1]){
  M(0x625044,s*6.55,3.3,-3,.22,6.6,.22)
  for(let h of [5.5,6.28]){
   M(dark,s*6.55,h,-3,1.85,.13,.16)
   for(let j of [-.73,.73]){
    const at=t=>[s*6.55+j+t*s*14,h+.25+4*t-10*t*(1-t),-3-22*t]
    pipe(dark,.085,[s*6.55+j,h,-3],at(0))
    for(let k=0;k<20;k++)pipe(0x171819,.025,at(k/20),at((k+1)/20))
   }
  }
 }
 M(0x737876,2.85,2.65,-22,1,3.3,13)
 solid(2.85,2.65,-22,1,3.3,13)
 for(let i=0;i<5;i++)M(yellow,2.26,2.2,-18-i*2,.09,.13,1.65)
 // Turns the queued pieces into instanced meshes, one set per 56 m square (or one square given by the caller).
 function flush(center){
  const made=[]
  for(const [m,geos] of batches)for(const [g,items] of geos){
   const zones=new Map()
   for(const item of items){
    const key=center?'':Math.floor(item[0].elements[12]/56)+','+Math.floor(item[0].elements[14]/56)
    if(!zones.has(key))zones.set(key,[])
    zones.get(key).push(item)
   }
   for(const [zone,list] of zones){
    const mesh=new T.InstancedMesh(g,m,list.length)
    list.forEach(([matrix,c],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,c)})
    mesh.receiveShadow=true;mesh.castShadow=m!==glass
    const [cx,cz]=zone.split(',').map(Number)
    mesh.userData.center=center??new T.Vector2((cx+.5)*56,(cz+.5)*56);mesh.userData.shadow=mesh.castShadow
    scene.add(mesh);made.push(mesh)
   }
  }
  batches=new Map()
  return made
 }
 // Build a streamed block apart from the route, and report what it added.
 function capture(center,build){
  const saved=batches,count=blocks.length
  batches=new Map();build()
  const meshes=flush(center),added=blocks.slice(count)
  batches=saved
  return {meshes,blocks:added}
 }
 const street=surface('street')
 const finish=openCity({put,box,stone,plain,concrete,street,rust,glass,lit,glow,beacon,B,M,pipe,solid,hvac,tank,cable,capture,lines,blocks,scene})
 function cable(start,end){
  // Posts stand across the direction of travel.
  const tx=Math.abs(end.z-start.z)>=Math.abs(end.x-start.x)?1:0,tz=1-tx
  for(const p of [start,end]){
   if(p===end)for(const side of [-1,1])M(yellow,p.x+side*1.45*tx,p.y-3.4,p.z+side*1.45*tz,.16,1.8,.16)
   for(const s of [-1,1])M(yellow,p.x+s*1.45*tx,p.y-1.5,p.z+s*1.45*tz,.16,3.2,.16)
   M(yellow,p.x,p.y,p.z,tx?3.3:.18,.18,tz?3.3:.18)
  }
  pipe(dark,.045,[...start],[...end])
 }
 for(const line of lines)cable(...line)
 for(const [index,hub] of shelters.entries()){
  const y=hub.y,z=hub.z-2
  for(const side of [-1,1]){
   const x=side*2
   solid(x,y,z,.22,4,6)
   M(0x353640,x,y,z,.2,4,6)
   for(let t of [-2.95,2.95])pipe(white,.04,[x*1.065,y-1.85,z+t],[x*1.065,y+1.96,z+t],glow)
   for(let h of [-1.8,1.85])pipe(white,.04,[x*1.065,y+h,z-3],[x*1.065,y+h,z+3],glow)
   for(let s of [-1,1])put(box,glow,white,x*1.065,y,z,.1,s>0?1.5:.34,s<0?1.5:.34)
   for(let i=-3;i<=3;i+=.28)M(0x635250,x*.94,y,z+i,.1,4,.08)
   for(let h of [-1.7,0,1.8])M(0x696761,x*.92,y+h,z,.18,.14,6)
  }
  for(const k of [-3,0,3]){
   for(const side of [-1,1])pipe(white,.055,[side*1.77,y-1.92,z+k],[side*1.77,y+1.78,z+k],glow)
   pipe(white,.062,[-1.77,y+1.78,z+k],[1.77,y+1.78,z+k],glow)
  }
  M(dark,0,y+2,z,4.6,.31,6.5)
  if(index===2){
   M(dark,0,y,z-3,4.4,4,.25)
   solid(0,y,z-3,4.4,4,.25)
  }
  const h=index===2?y:y+2.66
  const sign=index===2?z-2.77:z+3.2
  for(const s of [-1,1])put(box,glow,white,0,h,sign,s>0?1.1:.31,s<0?1.1:.31,.15)
 }
 const inside=new T.PointLight(0xb29dff,26,6)
 inside.position.set(0,-1.2,-72);scene.add(inside)
 const light=new T.PointLight(0x832aff,115,12)
 light.position.set(0,-2,-68);scene.add(light)
 flush()
 finish([...shelters.map(h=>({x:0,y:h.y-2,z:h.z-2})),...hubs])
 light.userData.detail=concrete;light.userData.feet=road.userData.feet;light.userData.inside=inside;light.userData.lit=lit;return light
}
// The collapsed service bridge meets the shaft rim behind the starting roof.
blocks.push({x:-2.5,X:2.5,y:-.6,Y:0,z:10.5,Z:17.5})
