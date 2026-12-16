// 2 km x 2 km city around the original route. Only the blocks near the runner exist:
// each 2x2 group of cells is built on approach and freed when left behind. Everything is
// seeded by cell number, so a place looks the same every time it is rebuilt.
import * as T from 'three'
import {siteCell,siteAt} from './sites'

export const STREET=-18
export const BOUNDS={x0:-996,x1:996,z0:-1001,z1:1001}
export const ladders=[],hubs=[],beams=[],roamers=[],loaded=new Map()
const CW=24,CD=26,I=41,J=38
const LOAD=165,DROP=215

// The original route keeps its own buildings.
const reserved=(i,j)=>siteCell(i,j)||(i===0?j*CD>-212&&j*CD<30:Math.abs(i)===1&&j>=-5&&j<=-3)
function seeded(i,j,salt=0){
 let s=(Math.imul(i+512,73856093)^Math.imul(j+512,19349663)^Math.imul(salt+1,83492791))>>>0
 const next=()=>{s=(s+0x6D2B79F5)>>>0;let t=Math.imul(s^s>>>15,1|s);t^=t+Math.imul(t^t>>>7,61|t);return((t^t>>>14)>>>0)/4294967296}
 next();return next
}

export const districts=[
 {name:'OLD TOWN',map:'#8a7a68',walls:[0x978679,0xb1a99a,0x747d80,0x987264,0xafa894],levels:[-7,-4.5,-2,.5],tall:.06,park:0},
 {name:'DOWNTOWN',map:'#5f7590',walls:[0x6d7b8a,0x8f9aa3,0x59636e,0xa3a7a6],levels:[-4.5,-2,.5,3],tall:.34,park:0},
 {name:'DOCKS',map:'#8d5e43',walls:[0x8a5a43,0x70584a,0x6c7370,0x9a7650],levels:[-10,-8.5,-7],tall:0,park:0},
 {name:'GARDENS',map:'#5c7a46',walls:[0xc0b69c,0xa8a58c,0xb59a82],levels:[-9,-7,-4.5],tall:0,park:.42},
 {name:'HILLSIDE',map:'#8c6a72',walls:[0xc19a82,0xa9897f,0xc2b49a,0x8c8f9c],levels:[-9,-7,-4.5,-2,.5,3],tall:.03,park:.08}
]
// Districts are about 240 m across. The one around the start is Old Town.
export function districtAt(x,z){
 const a=Math.floor((x+132)/240),b=Math.floor((z+230)/260)
 if(a===0&&(b===0||b===-1))return districts[0]
 return districts[Math.floor(seeded(a,b,9)()*districts.length)]
}

// One shelter in every 9 x 8 cells.
const shelterKind=new Map()
for(let a=-5;a<=4;a++)for(let b=-5;b<=4;b++){
 const r=seeded(a,b,7),i=a*9+2+Math.floor(r()*5),j=b*8+2+Math.floor(r()*4)
 if(Math.abs(i)>I||Math.abs(j)>J||reserved(i,j)||Math.abs(i)<2&&j>-10&&j<3)continue
 const t=r()
 shelterKind.set(i+','+j,t<.55?'roof':t<.85?'street':'tall')
}

const memo=new Map()
export function cell(i,j){
 if(Math.abs(i)>I||Math.abs(j)>J||reserved(i,j))return null
 const key=i+','+j
 if(memo.has(key))return memo.get(key)
 const r=seeded(i,j),kind=shelterKind.get(key),near=Math.abs(i)===1
 const d=districtAt(i*CW,j*CD)
 const c={i,j,kind,district:d,
  w:near?14+r():15.5+r()*2,d:18+r()*2,
  x:i*CW+(near?0:(r()-.5)*.8),z:j*CD+(r()-.5)*.8,
  y:d.levels[Math.floor(r()*d.levels.length)],
  park:!kind&&Math.abs(i)>1&&r()<d.park}
 if(!near&&r()<d.tall)c.y=7+r()*14
 if(i===1&&j===-1)c.y=8 // carries the original rooftop water tank
 if(kind==='tall')c.y=16
 memo.set(key,c);return c
}

// Where each shelter stands, known before its block is built.
for(const [key,kind] of shelterKind){
 const [i,j]=key.split(',').map(Number),c=cell(i,j)
 hubs.push(kind==='street'?{x:i*CW+12,y:STREET,z:j*CD+13}:{x:c.x,y:c.y,z:c.z})
}

let kit
function ladder(out,x,z,nx,nz,top){
 const {M,pipe,put,box,beacon,rust}=kit
 const lx=x+nx*.34,lz=z+nz*.34,tx=-nz,tz=nx
 for(const s of [-.36,.36]){
  const a=lx+tx*s,b=lz+tz*s
  pipe(0xffbc16,.055,[a,STREET,b],[a,top+1.05,b],rust)
  pipe(0xffbc16,.055,[a,top+1.05,b],[a-nx*.75,top+1.05,b-nz*.75],rust)
 }
 for(let h=STREET+.45;h<top+.2;h+=.55)M(0xc79a2a,lx,h,lz,tx?.72:.06,.055,tz?.72:.06)
 put(box,beacon,0xddd7be,lx+nx*.5,STREET+.04,lz+nz*.5,.9,.05,.9)
 put(box,beacon,0xddd7be,lx,top+.12,lz,.3,.09,.3)
 const l={x:lx,z:lz,nx,nz,top,bottom:STREET}
 ladders.push(l);out.push(l)
}

function building(c,r,out){
 const {put,box,stone,plain,concrete,street,rust,glass,lit,beacon,B,M,pipe,solid,hvac,tank}=kit
 const {x,z,w,d,y}=c,dark=0x323739,yellow=0xffbc16,white=0xddd7be,bare=!!c.kind
 const walls=c.district.walls,col=walls[Math.floor(r()*walls.length)]
 const body=y-.16-STREET
 put(box,concrete,col,x,STREET+body/2,z,w,body,d)
 put(box,street,0x88857b,x,y-.08,z,w,.16,d)
 B(dark,x,y-.33,z,w+.36,.3,d+.36)
 solid(x,(y+STREET-1)/2,z,w,y-STREET+1,d)
 // Downtown has wide glazing, the docks only a few small windows.
 const docks=c.district.name==='DOCKS',tower=c.district.name==='DOWNTOWN'
 const step=tower?2.7:docks?4.2:3,ww=tower?2.3:docks?1.1:1.75
 const pane=(px,py,pz,pw,pd)=>put(box,r()<.06?lit:glass,r()<.76?(tower?0x48657b:0x2c3d4c):0x8d989a,px,py,pz,pw,1.9,pd)
 for(let a=y-2.1;a>STREET+1.3;a-=3.3){
  B(0x605d58,x,a-1.18,z,w+.24,.2,d+.24)
  for(let i=-w/2+1.8;i<w/2-1.2;i+=step)for(const s of [-1,1]){
   pane(x+i,a,z+s*d/2,ww,.17);B(col,x+i,a,z+s*(d/2+.1),.08,2,.08)
  }
  for(let i=-d/2+1.8;i<d/2-1.2;i+=step)for(const s of [-1,1]){
   pane(x+s*w/2,a,z+i,.17,ww);B(col,x+s*(w/2+.1),a,z+i,.08,2,.08)
  }
 }
 // Yellow edge marks show where to run off the roof.
 for(const s of [-1,1]){
  M(yellow,x,y+.02,z+s*(d/2-.14),3.6,.05,.2)
  M(yellow,x+s*(w/2-.14),y+.02,z,.2,.05,3.6)
  for(const t of [-1,1])put(box,beacon,white,x+s*(w/2-.3),y+.07,z+t*(d/2-.3),.3,.08,.3)
 }
 for(let n=0;n<22;n++){
  const s=r()**3*.22+.03
  put(stone,concrete,0x99968c,x+(r()-.5)*(w-1),y+s*.19,z+(r()-.5)*(d-1),s,s*.6,s*.85,[r(),r(),r()])
 }
 for(let n=0;n<18;n++){
  const gx=x+(r()<.5?-1:1)*(w/2-.5-r()*1.2),gz=z+(r()-.5)*(d-1),h=.14+r()*.45
  put(stone,plain,r()<.55?0x98ad34:0x42611b,gx,y+.26*h,gz,.016,h*.6,.024,[r()-.5,0,r()*1.6-.8])
 }
 if(!bare){
  const side=r()<.5?-1:1
  if(r()<.55)hvac(x+side*(w/2-2.6),y,z+d/2-2.4)
  if(y<6&&r()<(docks?.45:.12))tank(x-side*(w/2-3),y,z-d/2+3.2)
  else if(r()<.5)pipe(0x8e7256,.17,[x-side*(w/2-1.4),y+.31,z-d/2+1],[x-side*(w/2-1.4),y+.31,z+d/2-1],rust)
  for(let n=0;n<2;n++){
   const px=x+(r()-.5)*w*.45,pz=z+(r()-.5)*d*.45
   if(r()<.6){M(0x848879,px,y+.42,pz,1.4,.84,1.3);M(dark,px,y+.88,pz,1.52,.09,1.42);solid(px,y+.45,pz,1.4,.9,1.3)}
  }
 }
 if(y>6){pipe(dark,.09,[x+w/2-1,y,z-d/2+1],[x+w/2-1,y+9,z-d/2+1]);put(box,beacon,0xff5533,x+w/2-1,y+9.1,z-d/2+1,.24,.24,.24)}
 // Ladders on two opposite faces.
 if(r()<.5)for(const s of [-1,1])ladder(out,x+s*w/2,z+(r()-.5)*(d-8),s,0,y)
 else for(const s of [-1,1])ladder(out,x+(r()-.5)*(w-8),z+s*d/2,0,s,y)
}

function park(c,r){
 const {put,box,stone,plain,pipe,M,solid}=kit
 const {x,z,w,d}=c
 put(box,plain,0x46522f,x,STREET+.03,z,w,.06,d)
 put(box,plain,0x8d8878,x,STREET+.07,z,2,.04,d)
 for(let n=0;n<9;n++){
  const tx=x+(r()<.5?-1:1)*(1.8+r()*(w/2-2.6)),tz=z+(r()-.5)*(d-2),h=3+r()*3
  pipe(0x493325,.18,[tx,STREET,tz],[tx+(r()-.5)*.5,STREET+h,tz+(r()-.5)*.5],plain)
  solid(tx,STREET+h/2,tz,.34,h,.34)
  for(let k=0;k<44;k++)put(stone,plain,[0x395721,0x78942b,0x4f711f,0x798431][k%4],tx+(r()-.5)*2.6,STREET+h+(r()-.3)*1.8,tz+(r()-.5)*2.6,.34,.16,.4,[r()*3,k,0])
 }
 for(let n=0;n<110;n++){
  const gx=x+(r()-.5)*(w-.6),gz=z+(r()-.5)*(d-.6),h=.2+r()*.6
  put(stone,plain,r()<.55?0x98ad34:0x42611b,gx,STREET+.3*h,gz,.02,h*.6,.03,[r()-.5,0,r()*1.6-.8])
 }
 for(const s of [-1,1])M(0x6e5b45,x+s*1.7,STREET+.5,z+s*3,.5,.14,2)
}

function shelter(x,y,z){
 const {put,box,glow,M,pipe}=kit,white=0xddd7be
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
}

// Plank bridge to a neighbour of the same height.
function plank(a,b,alongX){
 const {M,pipe,solid,rust}=kit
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
  pipe(0x323739,.09,[ax,y-.28,az],[bx,y-.28,bz])
  pipe(0xffbc16,.035,[ax,y+.06,az],[bx,y+.06,bz],rust)
 }
}

// The street beside a cell: paving marks, lamp, parked car, rubble.
function streetside(i,j,r){
 const {put,box,stone,plain,concrete,glass,beacon,M,solid}=kit
 const x=i*CW+12,z=j*CD-13,dark=0x323739
 const original=Math.abs(x)<30&&z>-240&&z<40
 for(let t=2;t<26;t+=6)if(!(Math.abs(x)<13&&z+t>8&&z+t<40))put(box,plain,0xd8d2b8,x,STREET+.012,z+t,.16,.02,2.6)
 if(original)return
 const s=r()<.5?-1:1
 M(dark,x+s*2.9,STREET+2.6,z+13,.16,5.2,.16);M(dark,x+s*2.3,STREET+5.15,z+13,1.3,.12,.12)
 put(box,beacon,0xddd7be,x+s*1.75,STREET+5.02,z+13,.42,.14,.3)
 if(r()<.55&&shelterKind.get(i+','+j)!=='street'&&shelterKind.get(i+','+(j-1))!=='street'){
  const cz=z+6+r()*13,col=[0x7d3b2c,0x39556a,0x8c8a82,0x6d6a31,0x2e3033][Math.floor(r()*5)],cx=x-s*2.2
  M(col,cx,STREET+.66,cz,1.9,.72,3.9);put(box,glass,0x223040,cx,STREET+1.24,cz-.25,1.75,.56,2)
  M(col,cx,STREET+1.56,cz-.25,1.8,.1,1.9)
  for(const a of [-.9,.9])for(const b of [-1.3,1.3])put(box,plain,0x111214,cx+a,STREET+.36,cz+b,.22,.68,.68)
  solid(cx,STREET+.55,cz,1.9,1.1,3.9);solid(cx,STREET+1.3,cz-.25,1.8,.6,2)
 }
 for(let n=0;n<3;n++){
  const s=.12+r()*.3
  put(stone,concrete,0x8d8a80,x+(r()-.5)*6,STREET+s*.4,z+r()*26,s,s*.6,s,[r(),r(),r()])
 }
}

// Road slab of one chunk, leaving a square open over the breach at (0, 24).
function paving(x0,x1,z0,z1){
 const {put,box,street}=kit
 const slab=(a,b,c,d)=>{if(b-a>.1&&d-c>.1)put(box,street,0x6b6a66,(a+b)/2,STREET-.3,(c+d)/2,b-a,.6,d-c)}
 if(x1<=-12||x0>=12||z1<=12||z0>=36)return slab(x0,x1,z0,z1)
 slab(x0,Math.min(x1,-12),z0,z1);slab(Math.max(x0,12),x1,z0,z1)
 slab(Math.max(x0,-12),Math.min(x1,12),z0,12);slab(Math.max(x0,-12),Math.min(x1,12),36,z1)
}

function build(ci,cj){
 const chunk={cells:[],ladders:[],lines:[]}
 const center=new T.Vector2((ci*2+.5)*CW,(cj*2+.5)*CD)
 const made=kit.capture(center,()=>{
  paving(ci*2*CW-12,ci*2*CW+36,cj*2*CD-13,cj*2*CD+39)
  for(let i=ci*2;i<ci*2+2;i++)for(let j=cj*2;j<cj*2+2;j++){
   if(Math.abs(i)>I||Math.abs(j)>J)continue
   const r=seeded(i,j,1)
   // No parked cars or lamps along the edge of a settlement.
   if(!siteAt(i*CW+12,j*CD,4))streetside(i,j,seeded(i,j,2))
   const c=cell(i,j)
   if(!c)continue
   chunk.cells.push(c)
   if(c.park)park(c,r);else building(c,r,chunk.ladders)
   if(c.kind==='street')shelter(i*CW+12,STREET,j*CD+13)
   else if(c.kind)shelter(c.x,c.y,c.z)
   if(c.park)continue
   for(const [di,dj] of [[1,0],[0,1]]){
    const n=cell(i+di,j+dj)
    if(n&&!n.park&&Math.abs(n.y-c.y)<.1&&r()<.8)plank(c,n,!!di)
   }
   // A cable from a tall tower down to a lower roof two blocks away.
   if(c.y>=6)for(const [di,dj] of [[2,0],[-2,0],[0,2],[0,-2]]){
    const b=cell(i+di,j+dj),m=cell(i+di/2,j+dj/2)
    if(!b||b.park||b.y>c.y-6||(m&&!m.park&&m.y>(c.y+b.y)/2-.5))continue
    const s=new T.Vector3(c.x+Math.sign(di)*(c.w/2-1.3),c.y+3,c.z+Math.sign(dj)*(c.d/2-1.3))
    const line=[s,new T.Vector3(b.x,b.y+2.5,b.z)]
    kit.cable(...line);kit.lines.push(line);chunk.lines.push(line)
    break
   }
  }
 })
 return Object.assign(chunk,made,{center})
}

function drop(list,gone){
 if(!gone.length)return
 const set=new Set(gone)
 let n=0
 for(const a of list)if(!set.has(a))list[n++]=a
 list.length=n
}
function free(key){
 const c=loaded.get(key);loaded.delete(key)
 for(const m of c.meshes){m.removeFromParent();m.dispose()}
 drop(kit.blocks,c.blocks);drop(ladders,c.ladders);drop(kit.lines,c.lines)
}

// Call every frame. Blocks underfoot are built at once; farther ones one per call.
export function stream(p){
 if(!kit)return
 for(const [key,c] of loaded)if(Math.hypot(c.center.x-p.x,c.center.y-p.z)>DROP)free(key)
 let best,near=LOAD
 const ci=Math.floor(p.x/(2*CW)),cj=Math.floor(p.z/(2*CD))
 for(let a=ci-4;a<=ci+4;a++)for(let b=cj-4;b<=cj+4;b++){
  const key=a+','+b,d=Math.hypot((a*2+.5)*CW-p.x,(b*2+.5)*CD-p.z)
  if(loaded.has(key)||d>LOAD||Math.abs(a*2+.5)>I+.5||Math.abs(b*2+.5)>J+.5)continue
  if(d<80)loaded.set(key,build(a,b))
  else if(d<near){near=d;best=[a,b,key]}
 }
 if(best)loaded.set(best[2],build(best[0],best[1]))
}

// Wandering infected: move the ones left behind to streets and roofs near the runner.
for(let n=0;n<36;n++)roamers.push([-960,STREET,-960+n,-950+n,5])
export function wander(agents,p){
 const groups=new Map()
 for(const a of agents)if(a.roam!=null){if(!groups.has(a.roam))groups.set(a.roam,[]);groups.get(a.roam).push(a)}
 for(const list of groups.values()){
  if(list.some(a=>a.hunt||a.p.distanceTo(p)<85))continue
  const angle=Math.random()*Math.PI*2,far=24+Math.random()*50
  const tx=p.x+Math.cos(angle)*far,tz=p.z+Math.sin(angle)*far
  const c=cell(Math.round(tx/CW),Math.round(tz/CD))
  let x,y,min,max
  // Down on the street, a good share of the hordes gather on the one you are walking.
  const mine=p.y<STREET+3&&Math.random()<.35,mz=p.z+(Math.random()<.5?-1:1)*(24+Math.random()*48)
  if(mine){x=Math.round((p.x-12)/CW)*CW+12;y=STREET;min=mz-12;max=mz+12}
  else if(c&&!c.park&&!c.kind&&Math.random()<(p.y>STREET+3?.75:.12)){x=c.x;y=c.y;min=c.z-c.d/2+2;max=c.z+c.d/2-2}
  else{x=Math.round((tx-12)/CW)*CW+12;y=STREET;min=tz-12;max=tz+12}
  if(siteAt(x,(min+max)/2,16)||Math.hypot(x-p.x,(min+max)/2-p.z)<22||Math.abs(x)>BOUNDS.x1||Math.abs((min+max)/2)>BOUNDS.z1||Math.abs(x)<30&&min<50&&max>-240)continue
  list.forEach((a,k)=>{
   a.x=x;a.min=min;a.max=max;a.home.set(x+[-1.6,.6,1.9,-.5,1.2][k%5],y,min+(max-min)*(k+1)/(list.length+1))
   a.p.copy(a.home);a.dead=a.gone=false;a.hp=a.full??2;a.stun=0;a.kick.setScalar(0);a.rage=a.leap=a.lift=a.rest=0
  })
 }
}

export function openCity(k){
 kit=k
 const {scene,blocks}=k
 // Ladders back up the original buildings.
 const fixed=[]
 for(const [x,y,z] of [[0,0,3],[0,1,-14],[0,1,-33],[0,-4,-74],[0,-3,-150],[0,-8,-181],[0,-8,-205]])for(const s of [-1,1])ladder(fixed,x+s*7.1,z,s,0,y)
 for(const s of [-1,1])for(const [y,z] of [[-4,-90],[-3,-107],[-3,-130]])ladder(fixed,s*29.1,z,s,0,y)

 // The ground is solid everywhere except over the breach.
 const {x0,x1,z0,z1}=BOUNDS
 for(const [a,b,c,d] of [[x0-20,-12,z0-20,z1+20],[12,x1+20,z0-20,z1+20],[-12,12,z0-20,12],[-12,12,36,z1+20]])
  blocks.push({x:a,X:b,y:STREET-4,Y:STREET,z:c,Z:d})

 // A wall of far towers closes the edge of the map.
 const edge=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshStandardMaterial({roughness:.9}),600),o=new T.Object3D()
 const r=seeded(0,0,5)
 for(let n=0;n<600;n++){
  const t=r(),side=n%4,h=18+r()*46,w=14+r()*18,far=10+r()*45
  const x=side===0?x0-far:side===1?x1+far:x0+t*(x1-x0)
  const z=side===2?z0-far:side===3?z1+far:z0+t*(z1-z0)
  o.position.set(x,STREET+h/2,z);o.scale.set(w,h,w*.9);o.updateMatrix()
  edge.setMatrixAt(n,o.matrix);edge.setColorAt(n,new T.Color([0x6f7479,0x7d746c,0x666c70][n%3]))
 }
 scene.add(edge)

 // Light beams mark every shelter.
 const shaft=new T.CylinderGeometry(.34,.34,70,8,1,true)
 return all=>{
  for(const h of all){
   const beam=new T.Mesh(shaft,new T.MeshBasicMaterial({color:0x9b4dff,transparent:true,opacity:.3,blending:T.AdditiveBlending,depthWrite:false,fog:false}))
   beam.position.set(h.x,h.y+40,h.z);scene.add(beam);beams.push(beam)
  }
 }
}
