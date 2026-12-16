// Open city around the original route: walkable roofs, streets, ladders, planks, cables and UV shelters.
// Everything is drawn with the same materials and instanced batches as the route in city.js.
import * as T from 'three'
import {rand} from './surface'

export const STREET=-18
export const BOUNDS={x0:-156,x1:156,z0:-324,z1:96}
export const ladders=[],hubs=[],beams=[],roamers=[]
const CW=24,CD=26
const levels=[-7,-4.5,-2,.5]
// Cells that carry a UV shelter: on a roof, at a street crossing, or on top of a tall tower.
const special={'-4,-1':'roof','4,-2':'roof','-3,-8':'street','3,-7':'roof','-5,2':'street','5,1':'roof','0,-11':'roof','2,-10':'tall'}
// The original route keeps its own buildings.
const reserved=(i,j)=>i===0?j*CD>-212&&j*CD<30:Math.abs(i)===1&&j>=-5&&j<=-3

export function openCity(k){
 const {put,box,stone,plain,concrete,street,rust,glass,lit,glow,beacon,B,M,pipe,solid,hvac,tank,lines,scene}=k
 const dark=0x323739,yellow=0xffbc16,white=0xddd7be
 const cells=new Map()

 function ladder(x,z,nx,nz,top){
  const lx=x+nx*.34,lz=z+nz*.34,tx=-nz,tz=nx
  for(const s of [-.36,.36]){
   const a=lx+tx*s,b=lz+tz*s
   pipe(yellow,.055,[a,STREET,b],[a,top+1.05,b],rust)
   pipe(yellow,.055,[a,top+1.05,b],[a-nx*.75,top+1.05,b-nz*.75],rust)
  }
  for(let h=STREET+.45;h<top+.2;h+=.55)M(0xc79a2a,lx,h,lz,tx?.72:.06,.055,tz?.72:.06)
  put(box,beacon,white,lx+nx*.5,STREET+.04,lz+nz*.5,.9,.05,.9)
  put(box,beacon,white,lx,top+.12,lz,.3,.09,.3)
  ladders.push({x:lx,z:lz,nx,nz,top,bottom:STREET})
 }

 function building(x,z,w,d,y,bare){
  const col=[0x978679,0xb1a99a,0x747d80,0x987264,0xafa894][Math.floor(rand()*5)]
  const body=y-.16-STREET
  put(box,concrete,col,x,STREET+body/2,z,w,body,d)
  put(box,street,0x88857b,x,y-.08,z,w,.16,d)
  B(dark,x,y-.33,z,w+.36,.3,d+.36)
  solid(x,(y+STREET-1)/2,z,w,y-STREET+1,d)
  const pane=(px,py,pz,pw,pd)=>put(box,rand()<.06?lit:glass,rand()<.76?0x2c3d4c:0x8d989a,px,py,pz,pw,1.9,pd)
  for(let a=y-2.1;a>STREET+1.3;a-=3.3){
   B(0x605d58,x,a-1.18,z,w+.24,.2,d+.24)
   for(let i=-w/2+1.8;i<w/2-1.2;i+=3)for(const s of [-1,1]){
    pane(x+i,a,z+s*d/2,1.75,.17);B(col,x+i,a,z+s*(d/2+.1),.08,2,.08)
   }
   for(let i=-d/2+1.8;i<d/2-1.2;i+=3)for(const s of [-1,1]){
    pane(x+s*w/2,a,z+i,.17,1.75);B(col,x+s*(w/2+.1),a,z+i,.08,2,.08)
   }
  }
  // Yellow edge marks show where to run off the roof.
  for(const s of [-1,1]){
   M(yellow,x,y+.02,z+s*(d/2-.14),3.6,.05,.2)
   M(yellow,x+s*(w/2-.14),y+.02,z,.2,.05,3.6)
   for(const t of [-1,1])put(box,beacon,white,x+s*(w/2-.3),y+.07,z+t*(d/2-.3),.3,.08,.3)
  }
  for(let n=0;n<26;n++){
   const r=rand()**3*.22+.03
   put(stone,concrete,0x99968c,x+(rand()-.5)*(w-1),y+r*.19,z+(rand()-.5)*(d-1),r,r*.6,r*.85,[rand(),rand(),rand()])
  }
  for(let n=0;n<22;n++){
   const gx=x+(rand()<.5?-1:1)*(w/2-.5-rand()*1.2),gz=z+(rand()-.5)*(d-1),h=.14+rand()*.45
   put(stone,plain,rand()<.55?0x98ad34:0x42611b,gx,y+.26*h,gz,.016,h*.6,.024,[rand()-.5,0,rand()*1.6-.8])
  }
  if(!bare){
   const side=rand()<.5?-1:1
   if(rand()<.55)hvac(x+side*(w/2-2.6),y,z+d/2-2.4)
   if(y<6&&rand()<.14)tank(x-side*(w/2-3),y,z-d/2+3.2)
   else if(rand()<.5){
    pipe(0x8e7256,.17,[x-side*(w/2-1.4),y+.31,z-d/2+1],[x-side*(w/2-1.4),y+.31,z+d/2-1],rust)
   }
   for(let n=0;n<2;n++){
    const px=x+(rand()-.5)*w*.45,pz=z+(rand()-.5)*d*.45
    if(rand()<.6){M(0x848879,px,y+.42,pz,1.4,.84,1.3);M(dark,px,y+.88,pz,1.52,.09,1.42);solid(px,y+.45,pz,1.4,.9,1.3)}
   }
  }
  if(y>6){pipe(dark,.09,[x+w/2-1,y,z-d/2+1],[x+w/2-1,y+9,z-d/2+1]);put(box,beacon,0xff5533,x+w/2-1,y+9.1,z-d/2+1,.24,.24,.24)}
  // Ladders on two opposite faces.
  if(rand()<.5)for(const s of [-1,1])ladder(x+s*w/2,z+(rand()-.5)*(d-8),s,0,y)
  else for(const s of [-1,1])ladder(x+(rand()-.5)*(w-8),z+s*d/2,0,s,y)
 }

 function shelter(x,y,z){
  M(0x353640,x,y+.03,z,4.6,.06,5.6)
  for(const s of [-1,1])for(const t of [-1,1]){
   M(0x353640,x+s*2.1,y+1.6,z+t*2.6,.2,3.2,.2)
   pipe(white,.05,[x+s*1.96,y+.2,z+t*2.6],[x+s*1.96,y+3,z+t*2.6],glow)
  }
  for(const s of [-1,1]){
   pipe(white,.06,[x+s*2.1,y+3.2,z-2.6],[x+s*2.1,y+3.2,z+2.6],glow)
   pipe(white,.06,[x-2.1,y+3.2,z+s*2.6],[x+2.1,y+3.2,z+s*2.6],glow)
   put(box,glow,white,x,y+3.7,z+s*2.62,.9,.26,.1);put(box,glow,white,x,y+3.7,z+s*2.62,.26,.9,.1)
  }
  hubs.push({x,y,z})
 }

 // Buildings.
 for(let i=-6;i<=6;i++)for(let j=-12;j<=3;j++){
  if(reserved(i,j))continue
  const kind=special[i+','+j]
  const near=Math.abs(i)===1
  const w=near?14+rand():15.5+rand()*2,d=18+rand()*2
  const x=i*CW+(near?0:(rand()-.5)*.8),z=j*CD+(rand()-.5)*.8
  let y=levels[Math.floor(rand()*levels.length)]
  if(!near&&rand()<.07)y=7+rand()*9
  if(i===1&&j===-1)y=8 // carries the original rooftop water tank
  if(kind==='tall')y=16
  cells.set(i+','+j,{i,j,x,z,w,d,y})
  building(x,z,w,d,y,!!kind)
  if(kind==='street')shelter(i*CW+12,STREET,j*CD+13)
  else if(kind)shelter(x,y,z)
 }

 // Plank bridges between neighbours of the same height.
 function plank(a,b,alongX){
  const span=alongX?[Math.max(a.z-a.d/2,b.z-b.d/2),Math.min(a.z+a.d/2,b.z+b.d/2)]:[Math.max(a.x-a.w/2,b.x-b.w/2),Math.min(a.x+a.w/2,b.x+b.w/2)]
  if(span[1]-span[0]<5)return
  const lo=alongX?a.x+a.w/2:a.z+a.d/2,hi=alongX?b.x-b.w/2:b.z-b.d/2
  if(hi<=lo)return
  const mid=(lo+hi)/2,len=hi-lo+.3,c=(span[0]+span[1])/2,y=a.y
  const at=(u,v)=>alongX?[u,v]:[v,u]
  const [sx,sz]=at(mid,c),[sw,sd]=at(len,2.6)
  solid(sx,y-.16,sz,sw,.32,sd)
  for(let u=lo+.1;u<hi;u+=.45){const [px,pz]=at(u,c),[pw,pd]=at(.4,2.7);M(0x948373,px,y-.06,pz,pw,.12,pd)}
  for(const s of [-1.3,1.3]){
   const [ax,az]=at(lo,c+s),[bx,bz]=at(hi,c+s)
   pipe(dark,.09,[ax,y-.28,az],[bx,y-.28,bz])
   pipe(yellow,.035,[ax,y+.06,az],[bx,y+.06,bz],rust)
  }
 }
 for(const a of cells.values()){
  const e=cells.get((a.i+1)+','+a.j),n=cells.get(a.i+','+(a.j+1))
  if(e&&Math.abs(e.y-a.y)<.1&&rand()<.8)plank(a,e,true)
  if(n&&Math.abs(n.y-a.y)<.1&&rand()<.8)plank(a,n,false)
 }

 // Ladders back up the original buildings.
 for(const [x,y,z] of [[0,0,3],[0,1,-14],[0,1,-33],[0,-4,-74],[0,-3,-150],[0,-8,-181],[0,-8,-205]])for(const s of [-1,1])ladder(x+s*7.1,z,s,0,y)
 for(const s of [-1,1])for(const [y,z] of [[-4,-90],[-3,-107],[-3,-130]])ladder(s*29.1,z,s,0,y)

 // Cables: from each tall tower down to a lower roof two blocks away.
 let cables=0
 for(const a of cells.values()){
  if(a.y<6||cables>=9)continue
  for(const [di,dj] of [[2,0],[-2,0],[0,2],[0,-2]]){
   const b=cells.get((a.i+di)+','+(a.j+dj))
   const m=cells.get((a.i+di/2)+','+(a.j+dj/2))
   if(!b||b.y>a.y-6||(m&&m.y>(a.y+b.y)/2-.5))continue
   const s=new T.Vector3(a.x+Math.sign(di)*(a.w/2-1.3),a.y+3,a.z+Math.sign(dj)*(a.d/2-1.3))
   lines.push([s,new T.Vector3(b.x,b.y+2.5,b.z)]);cables++
   break
  }
 }

 // Streets. A square is left open over the breach at (0, 24).
 for(let x=-162;x<162;x+=12)for(let z=-336;z<108;z+=12){
  if(x>=-12&&x<12&&z>=12&&z<36)continue
  put(box,street,0x6b6a66,x+6,STREET-.3,z+6,12,.6,12)
 }
 for(const [x0,x1,z0,z1] of [[-170,-12,-345,115],[12,170,-345,115],[-12,12,-345,12],[-12,12,36,115]])
  solid((x0+x1)/2,STREET-2,(z0+z1)/2,x1-x0,4,z1-z0)
 for(let i=-7;i<=6;i++){
  const x=i*CW+12
  for(let z=BOUNDS.z0;z<BOUNDS.z1;z+=6)if(!(Math.abs(x)<13&&z>8&&z<40))put(box,plain,0xd8d2b8,x,STREET+.012,z,.16,.02,2.6)
  for(let z=BOUNDS.z0+13;z<BOUNDS.z1;z+=26){
   if(Math.abs(x)<30&&z>-230&&z<40)continue
   const s=rand()<.5?-1:1
   M(dark,x+s*2.9,STREET+2.6,z,.16,5.2,.16);M(dark,x+s*2.3,STREET+5.15,z,1.3,.12,.12)
   put(box,beacon,white,x+s*1.75,STREET+5.02,z,.42,.14,.3)
   const parked=rand()<.7
   if(parked&&!hubs.some(h=>h.y===STREET&&Math.abs(h.x-x)<1&&Math.abs(h.z-z-11)<15)){
    const cz=z+4+rand()*14,c=[0x7d3b2c,0x39556a,0x8c8a82,0x6d6a31,0x2e3033][Math.floor(rand()*5)]
    M(c,x-s*2.2,STREET+.66,cz,1.9,.72,3.9);put(box,glass,0x223040,x-s*2.2,STREET+1.24,cz-.25,1.75,.56,2)
    M(c,x-s*2.2,STREET+1.56,cz-.25,1.8,.1,1.9)
    for(const a of [-.9,.9])for(const b of [-1.3,1.3])put(box,plain,0x111214,x-s*2.2+a,STREET+.36,cz+b,.22,.68,.68)
    solid(x-s*2.2,STREET+.55,cz,1.9,1.1,3.9);solid(x-s*2.2,STREET+1.3,cz-.25,1.8,.6,2)
   }
   for(let n=0;n<3;n++){
    const tz=z+rand()*24,r=.12+rand()*.3
    put(stone,concrete,0x8d8a80,x+(rand()-.5)*6,STREET+r*.4,tz,r,r*.6,r,[rand(),rand(),rand()])
   }
  }
  if(i>-7&&i<6&&Math.abs(x)>30)for(const [z0,z1] of [[-290,-240],[-200,-150],[-100,-50],[0,60]])if(rand()<.55)roamers.push([x,STREET,z0,z1,3])
 }
 for(const a of cells.values())if(a.y<5&&Math.abs(a.i)>2&&!special[a.i+','+a.j]&&rand()<.12)roamers.push([a.x,a.y,a.z-a.d/2+2,a.z+a.d/2-2,3])

 // Distant skyline beyond the walkable area.
 const skyline=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshStandardMaterial({roughness:.9}),150),o=new T.Object3D()
 for(let n=0;n<150;n++){
  const t=rand(),side=n%4,h=14+rand()*38,w=12+rand()*16,far=14+rand()*60
  const x=side===0?BOUNDS.x0-far:side===1?BOUNDS.x1+far:BOUNDS.x0-40+t*(BOUNDS.x1-BOUNDS.x0+80)
  const z=side===2?BOUNDS.z0-far:side===3?BOUNDS.z1+far:BOUNDS.z0-40+t*(BOUNDS.z1-BOUNDS.z0+80)
  o.position.set(x,STREET+h/2,z);o.scale.set(w,h,w*.9);o.updateMatrix()
  skyline.setMatrixAt(n,o.matrix);skyline.setColorAt(n,new T.Color([0x6f7479,0x7d746c,0x666c70][n%3]))
 }
 scene.add(skyline)

 // Light beams mark every shelter across the city (the first three are the original route).
 const shaft=new T.CylinderGeometry(.34,.34,70,8,1,true)
 return all=>{
  for(const h of all){
   const beam=new T.Mesh(shaft,new T.MeshBasicMaterial({color:0x9b4dff,transparent:true,opacity:.3,blending:T.AdditiveBlending,depthWrite:false,fog:false}))
   beam.position.set(h.x,h.y+40,h.z);scene.add(beam);beams.push(beam)
  }
 }
}
