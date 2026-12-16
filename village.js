// Settlements of 10 to 70 people: walls and gates, homes, stalls, fires and the residents who live there.
import * as T from 'three'
import {blocks} from './city'
import {STREET} from './world'
import {SITES} from './sites'
import {stamp,materials} from './home'

const Y=STREET
function rng(seed){
 let s=seed>>>0
 return ()=>{s=(s+0x6D2B79F5)>>>0;let t=Math.imul(s^s>>>15,1|s);t^=t+Math.imul(t^t>>>7,61|t);return((t^t>>>14)>>>0)/4294967296}
}

// Homes as [preset, x, z, turn] from the middle. Preset 0 shack, 1 house, 2 mansion, 3 two storeys, 4 watchtower.
// The turn puts each door towards the middle: 0 north of it, 2 south, 1 west, 3 east.
const PLANS={
 camp:{wall:1.5,homes:[[0,-7,-7,0],[0,7,-7,0]],tents:[[-7,7],[0,-8]],stalls:[['merchant',7,6]],farms:[]},
 hamlet:{wall:2.2,homes:[[0,-18,-6,0],[0,-9,-6,0],[1,9,-6,0],[0,18,-6,0],[4,-19,7,2]],tents:[[9,8]],stalls:[['merchant',-10,7],['doctor',17,7]],farms:[[3,9]]},
 village:{wall:2.6,homes:[[1,-15,-18,0],[1,-6,-18,0],[1,6,-18,0],[1,15,-18,0],[0,-18,-6,1],[0,-18,6,1],[0,18,-6,3],[4,18,18,2],[4,-18,18,2]],tents:[[-9,18]],stalls:[['merchant',-9,9],['doctor',9,9],['smith',18,6],['cook',8,-7]],farms:[[9,18],[-9,-7]]},
 fort:{wall:3.4,homes:[[4,-19,-20,0],[4,19,-20,0],[4,-19,20,2],[4,19,20,2],[3,-8,-18,0],[3,8,-18,0],[1,-18,-7,1],[1,-18,7,1],[1,18,-7,3],[1,18,7,3]],tents:[[-8,18],[9,19]],stalls:[['merchant',-9,8],['doctor',9,8],['smith',-9,-7],['cook',9,-7]],farms:[[0,19]]},
 citadel:{wall:4,homes:[[2,0,-27,0],[4,-31,-32,0],[4,31,-32,0],[4,-31,32,2],[4,31,32,2],[3,-20,-27,0],[3,20,-27,0],[3,-28,-12,1],[3,28,-12,3],[1,-28,2,1],[1,28,2,3],[1,-28,16,1],[1,28,16,3],[1,-17,28,2],[1,17,28,2]],tents:[[-9,29],[9,29]],stalls:[['merchant',-12,8],['merchant',12,8],['doctor',-12,-8],['smith',12,-8],['cook',0,12]],farms:[[-15,19],[15,19]]}
}
const NAMES='ケンジ ハルカ タケシ ミオ ゴロウ サクラ リュウ ナツミ ダイチ ユイ ショウタ アヤ コウヘイ リン マサル ヒナ ジン カエデ テツ ノゾミ レン スミレ イサム チヒロ ハヤト マドカ シゲル ツムギ ソウタ アカネ ゲン ミサキ トオル ホノカ カズマ シオリ ヨシオ メイ タイガ フミ ユウト サヤ ケイ モモ ダン ナオ シュン イオリ マコト ミドリ アキラ ココ ソラ ハジメ トモエ リク ワカバ セイジ ヒロ ミナミ キョウ ウタ ショウ アオイ ギンジ ハナ レオ チエ ユヅキ タツ ミホ コタロウ イト ジロウ'.split(' ')
export const ROLES={leader:'リーダー',merchant:'商人',doctor:'医者',smith:'鍛冶屋',cook:'料理人',guard:'見張り',farmer:'農家',child:'子供',resident:'住人'}
const SHIRTS=[0x8a4b3a,0x3d5a6b,0x6b6a45,0x7a5578,0x4a6b4f,0x9a7b3c,0x555b66,0x8c3b3b,0x2f4f7a,0xa06a4a],PANTS=[0x2c2f36,0x3b332b,0x4a4f43,0x23303f],HAIR=[0x17120f,0x3a2617,0x6b4a2a,0x8c8880,0x20242c],SKIN=[0xe8bd98,0xd7a57e,0xc08b62,0xf0c9a8]
const UNIFORM={merchant:0xb8862f,doctor:0xe9ebee,smith:0x4a3a32,cook:0xd8d2c4,guard:0x3f4a2f,leader:0x7a1230}

function signTexture(text,sub,colors=['#3a2c22','#ffe27a']){
 const c=document.createElement('canvas');c.width=512;c.height=sub?160:112
 const g=c.getContext('2d')
 g.fillStyle=colors[0];g.fillRect(0,0,c.width,c.height);g.strokeStyle=colors[1];g.lineWidth=8;g.strokeRect(6,6,c.width-12,c.height-12)
 g.fillStyle=colors[1];g.textAlign='center';g.textBaseline='middle'
 g.font='700 62px sans-serif';g.fillText(text,c.width/2,sub?62:58,c.width-40)
 if(sub){g.font='600 34px sans-serif';g.fillText(sub,c.width/2,122)}
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;return map
}

function plan(site){
 const p=PLANS[site.id],r=rng(site.pop*7919),boxes=[],flames=[],stations=[],guards=[]
 const {x:cx,z:cz}=site
 // [centre x, height above the street, centre z, size, material, solid]
 const box=(x,y,z,w,h,d,m,solid)=>boxes.push({x:x-w/2,X:x+w/2,y:Y+y-h/2,Y:Y+y+h/2,z:z-d/2,Z:z+d/2,m,kind:solid?1:0})
 // Walls with a five metre gate in the middle of every side.
 const tall=p.wall,x0=site.x0+.8,x1=site.x1-.8,z0=site.z0+.8,z1=site.z1-.8,gap=2.6
 function wall(a,b,fixed,alongX){
  const len=b-a,mid=(a+b)/2,put=(u,y,v,w,h,d,m,s)=>alongX?box(u,y,v,w,h,d,m,s):box(v,y,u,d,h,w,m,s)
  if(len<.2)return
  if(tall<2){
   put(mid,tall/2,fixed,len,tall,.18,null,true)
   for(let u=a+.3;u<b;u+=.62){const h=tall*(.8+r()*.35);put(u,h/2,fixed,.16,h,.16,'rot')}
   put(mid,tall*.6,fixed,len,.1,.1,'dark')
  }else if(tall<3){
   put(mid,tall/2,fixed,len,tall,.24,'wood',true)
   for(let u=a+.4;u<b;u+=2.4)put(u,tall*.55,fixed,.26,tall*1.14,.36,'dark')
  }else{
   put(mid,tall/2,fixed,len,tall,.6,'plaster',true);put(mid,tall+.14,fixed,len,.28,.8,'dark',true)
   for(let u=a+.8;u<b;u+=1.7)put(u,tall+.5,fixed,.7,.5,.7,tall>3.6?'blue':'dark')
   put(mid,.5,fixed,len,1,.72,'dark')
  }
 }
 for(const z of [z0,z1]){wall(x0,cx-gap,z,true);wall(cx+gap,x1,z,true)}
 for(const x of [x0,x1]){wall(z0,cz-gap,x,false);wall(cz+gap,z1,x,false)}
 const post=Math.max(3.4,tall+.6)
 const gates=[[cx,z1,true],[cx,z0,true],[x0,cz,false],[x1,cz,false]]
 for(const [x,z,alongX] of gates){
  for(const s of [-1,1]){
   const px=alongX?x+s*(gap+.25):x,pz=alongX?z:z+s*(gap+.25)
   box(px,post/2,pz,.6,post,.6,'dark',true);box(px,post+.18,pz,.34,.34,.34,'crystal')
  }
  box(x,post-.1,z,alongX?gap*2+1:.3,.26,alongX?.3:gap*2+1,'dark')
 }
 // Homes.
 for(const [preset,dx,dz,q] of p.homes)boxes.push(...stamp(preset,cx+dx,cz+dz,Y,q))
 for(const [dx,dz] of p.tents){
  const x=cx+dx,z=cz+dz,m=r()<.5?'tarp':'sack'
  for(let i=0;i<6;i++)box(x,.16+i*.3,z,2.8-i*.46,.3,3,m,i<4)
  box(x,.6,z+1.52,.8,1.2,.04,'dark')
 }
 // Stalls under an awning, one for each trade.
 const awning={merchant:'royal',doctor:'white',smith:'dark',cook:'tarp'}
 for(const [role,dx,dz] of p.stalls){
  const x=cx+dx,z=cz+dz,face=dz>0?-1:1
  for(const a of [-1.5,1.5])for(const b of [-1.2,1.2])box(x+a,1.3,z+b,.12,2.6,.12,'wood',true)
  box(x,2.66,z,3.5,.12,2.9,awning[role]);box(x,2.78,z,2.6,.12,2,awning[role])
  box(x,.5,z+face*.75,2.6,1,.7,'wood',true);box(x,1.04,z+face*.75,2.8,.08,.86,'dark')
  if(role==='merchant')for(let i=0;i<7;i++)box(x-1.1+i*.36,1.2,z+face*.75,.24,.24+r()*.2,.3,['gold','tarp','royal','sack','tin'][i%5])
  if(role==='doctor'){box(x,3.3,z,.3,.9,.12,'royal');box(x,3.3,z,.9,.3,.12,'royal');box(x-.7,1.2,z+face*.75,.5,.24,.34,'white')}
  if(role==='smith'){box(x+1,.3,z-face*.5,.5,.6,.5,'dark',true);box(x+1,.72,z-face*.5,.9,.24,.34,'tin',true);box(x-1,.45,z-face*.5,.9,.9,.9,'dark',true);flames.push([x-1,.95,z-face*.5,.5])}
  if(role==='cook'){box(x-.6,1.28,z+face*.75,.6,.4,.5,'dark');box(x+.6,1.2,z+face*.75,.5,.24,.5,'white')}
  stations.push({role,x,z:z-face*.35,yaw:face>0?0:Math.PI})
 }
 for(const [dx,dz] of p.farms){
  const x=cx+dx,z=cz+dz
  box(x,.06,z,5.4,.12,4.6,'soil')
  for(let i=0;i<6;i++)for(let k=0;k<7;k++){const h=.24+r()*.4;box(x-2.3+i*.92,.1+h/2,z-1.9+k*.63,.16,h,.16,'leaf')}
  stations.push({role:'farmer',x:x+3.1,z,yaw:-Math.PI/2})
 }
 // The fire everyone gathers round, with seats.
 for(let i=0;i<8;i++){const a=i*Math.PI/4;box(cx+Math.sin(a)*.95,.14,cz+Math.cos(a)*.95,.42,.28,.42,'dark')}
 box(cx,.2,cz,1.3,.18,.22,'wood');box(cx,.3,cz,.22,.18,1.3,'wood');flames.push([cx,.55,cz,1])
 for(const [a,b] of [[-2.6,0],[2.6,0],[0,-2.6]]){box(cx+a,.3,cz+b,a?.5:2,.24,a?2:.5,'wood',true)}
 // Lamps, barrels and crates.
 const wide=(site.x1-site.x0)/2,deep=(site.z1-site.z0)/2
 for(const a of [-1,1])for(const b of [-1,1]){
  const x=cx+a*5,z=cz+b*5
  box(x,1.3,z,.14,2.6,.14,'dark',true);box(x,2.72,z,.34,.34,.34,'uv');box(x,2.95,z,.46,.08,.46,'dark')
 }
 for(let i=0;i<site.pop/4;i++){
  const x=cx+(r()-.5)*(wide*2-6),z=cz+(r()<.5?-1:1)*(deep-2.4)
  if(Math.abs(x-cx)<4)continue
  if(r()<.5){box(x,.45,z,.62,.9,.62,'tin',true);box(x,.66,z,.66,.07,.66,'dark')}else box(x,.35,z,.7,.7,.7,'wood',true)
 }
 // Sentries inside each gate.
 for(const [x,z,alongX] of gates)for(const s of [-1,1]){
  const inx=alongX?x+s*(gap+1):x+(x<cx?1.6:-1.6),inz=alongX?z+(z<cz?1.6:-1.6):z+s*(gap+1)
  guards.push({x:inx,z:inz,yaw:Math.atan2(x-cx,z-cz)})
 }
 return {boxes,flames,stations,guards,gates}
}

// Who lives here. The first few always have a job; the rest are ordinary people and children.
function roster(site,info,blocked){
 const r=rng(site.pop*104729),pick=list=>list[r()*list.length|0],people=[]
 const spot=()=>{
  for(let n=0;n<60;n++){
   const big=n<30?Math.min(14,(site.x1-site.x0)/2-2):(site.x1-site.x0)/2-2,deep=n<30?Math.min(14,(site.z1-site.z0)/2-2):(site.z1-site.z0)/2-2
   const x=site.x+(r()*2-1)*big,z=site.z+(r()*2-1)*deep
   if(!blocked(x,z)&&Math.hypot(x-site.x,z-site.z)>1.9)return {x,z}
  }
  return {x:site.x+3,z:site.z+3}
 }
 const used=new Map()
 function add(role,at,still){
  let name=NAMES[(people.length*7+site.pop)%NAMES.length]
  const n=(used.get(name)||0)+1;used.set(name,n);if(n>1)name+=['','','二号','三号'][n]||n
  const child=role==='child'
  people.push({id:site.id+':'+people.length,site,role,name,still,x:at.x,z:at.z,yaw:at.yaw??r()*6.28,face:at.yaw,target:null,wait:r()*5,phase:r()*6,seed:r()*1e6|0,scale:child?.66:.95+r()*.12,
   shirt:UNIFORM[role]??pick(SHIRTS),pants:pick(PANTS),hair:pick(HAIR),skin:pick(SKIN),talks:0,moving:false})
 }
 add('leader',{x:site.x,z:site.z-4.2,yaw:0},true)
 for(const s of info.stations)if(people.length<site.pop)add(s.role,s,true)
 const sentries=Math.min(info.guards.length,Math.max(2,site.pop/8|0))
 for(let i=0;i<sentries&&people.length<site.pop;i++)add('guard',info.guards[i],true)
 while(people.length<site.pop)add(people.length%5===0?'child':'resident',spot(),false)
 return {people,spot}
}

export function villages(scene,player){
 const mats=materials(),cube=new T.BoxGeometry(),dummy=new T.Object3D(),colour=new T.Color()
 const skin=new T.MeshStandardMaterial({roughness:.85})
 const towns=SITES.map(site=>({site,info:null,group:null,solids:null,added:false,people:null}))
 // Is there something in the way of a body standing here?
 const blockedIn=town=>(x,z,r=.34)=>town.solids.some(b=>b.y<Y+1.4&&b.Y>Y+.3&&x>b.x-r&&x<b.X+r&&z>b.z-r&&z<b.Z+r)

 // Limb as [x, y, z, width, height, depth, swing] in the resident's own space.
 const LIMBS=[[-.12,.4,0,.18,.8,.2,1],[.12,.4,0,.18,.8,.2,-1],[0,1.1,0,.46,.64,.27,0],[-.32,1.12,0,.14,.6,.16,-1],[.32,1.12,0,.14,.6,.16,1],[0,1.58,0,.3,.3,.3,0],[0,1.76,-.02,.33,.12,.33,0],[0,1.02,.145,.34,.46,.03,0],[-.07,1.61,.153,.05,.055,.01,0],[.07,1.61,.153,.05,.055,.01,0]]
 function prepare(town){
  if(town.info)return
  const info=town.info=plan(town.site),group=town.group=new T.Group();group.visible=false;scene.add(group)
  town.solids=info.boxes.filter(b=>b.kind).map(b=>({x:b.x,X:b.X,y:b.y,Y:b.Y,z:b.z,Z:b.Z,step:true,home:true}))
  const by=new Map()
  for(const b of info.boxes)if(mats[b.m]){if(!by.has(b.m))by.set(b.m,[]);by.get(b.m).push(b)}
  for(const [name,list] of by){
   const mesh=new T.InstancedMesh(cube,mats[name],list.length)
   list.forEach((b,n)=>{dummy.position.set((b.x+b.X)/2,(b.y+b.Y)/2,(b.z+b.Z)/2);dummy.rotation.set(0,0,0);dummy.scale.set(b.X-b.x,b.Y-b.y,b.Z-b.z);dummy.updateMatrix();mesh.setMatrixAt(n,dummy.matrix)})
   mesh.castShadow=name!=='glass';mesh.receiveShadow=true;mesh.computeBoundingSphere();group.add(mesh)
  }
  // Name boards over every gate, readable from both sides.
  const board=new T.MeshBasicMaterial({map:signTexture(town.site.name,`人口 ${town.site.pop}人`),side:T.FrontSide})
  const post=Math.max(3.4,PLANS[town.site.id].wall+.6)
  for(const [x,z,alongX] of info.gates)for(const s of [0,Math.PI]){
   const sign=new T.Mesh(new T.PlaneGeometry(3.6,1.125),board)
   sign.position.set(x,Y+post+.55,z);sign.rotation.y=(alongX?0:Math.PI/2)+s
   sign.translateZ(.02);group.add(sign)
  }
  town.flames=info.flames.map(([x,y,z,s])=>[0,1,2].map(i=>{
   const m=new T.Mesh(cube,mats.flame);m.position.set(x+(i-1)*.16*s,Y+y+(i===1?.12:0)*s,z+(i%2-.5)*.14*s);m.userData={s:s*(i===1?.34:.24),y:m.position.y,i};group.add(m);return m
  }))
  const {people,spot}=roster(town.site,info,blockedIn(town))
  town.people=people;town.spot=spot
  // One instanced box per limb: two legs, two arms, body, head, hair, apron.
  const body=town.body=new T.InstancedMesh(cube,skin,people.length*LIMBS.length)
  people.forEach((p,n)=>[p.pants,p.pants,p.shirt,p.shirt,p.shirt,p.skin,p.hair,p.role==='doctor'?0xc0392b:p.role==='cook'?0xf2f0ea:p.role==='smith'?0x2a1c16:p.shirt,0x14100e,0x14100e].forEach((c,k)=>body.setColorAt(n*LIMBS.length+k,colour.setHex(c))))
  body.frustumCulled=false;body.castShadow=true;group.add(body)
  const tags=new Map()
  for(const p of people){
   if(!['leader','merchant','doctor','smith','cook'].includes(p.role))continue
   if(!tags.has(p.role))tags.set(p.role,new T.SpriteMaterial({map:signTexture(ROLES[p.role],null,['#0b1520','#8ff5ee']),transparent:true}))
   const tag=p.tag=new T.Sprite(tags.get(p.role));tag.scale.set(.58,.128,1);group.add(tag)
  }
 }
 function pose(town,p,n){
  const sin=Math.sin(p.yaw),cos=Math.cos(p.yaw),s=p.scale,swing=p.moving?Math.sin(p.phase)*.55:0,breathe=p.moving?0:Math.sin(p.phase*.45)*.008
  LIMBS.forEach(([x,y,z,w,h,d,dir],k)=>{
   let ly=y+(k>1?breathe:0),lz=z,rx=0
   if(dir){rx=swing*dir*(k<2?1:.8);const top=k<2?.8:1.4,len=top-y;ly=top-Math.cos(rx)*len;lz=-Math.sin(rx)*len}
   // Doctors, cooks and smiths wear an apron or cross; on everyone else it vanishes into the shirt.
   dummy.position.set(p.x+(x*cos+lz*sin)*s,Y+ly*s,p.z+(-x*sin+lz*cos)*s)
   dummy.rotation.set(rx,p.yaw,0,'YXZ');dummy.scale.set(w*s,h*s,d*s)
   if(k===7&&!['doctor','cook','smith'].includes(p.role))dummy.scale.setScalar(0)
   dummy.updateMatrix();town.body.setMatrixAt(n*LIMBS.length+k,dummy.matrix)
  })
  if(p.tag)p.tag.position.set(p.x,Y+2.2*s,p.z)
 }

 let near=null,clock=0,talking=null
 function walk(town,p,dt){
  p.moving=false
  const dx=player.p.x-p.x,dz=player.p.z-p.z,d=Math.hypot(dx,dz)
  if(p===talking||p===near){turn(p,Math.atan2(dx,dz),dt*8);p.phase+=dt*2;return}
  if(p.still){
   turn(p,d<5&&Math.abs(player.p.y-Y)<3?Math.atan2(dx,dz):p.face,dt*4);p.phase+=dt*2;return
  }
  if(!p.target){
   p.phase+=dt*2
   if((p.wait-=dt)<=0){
    // A short stroll to somewhere nearby with nothing in the way.
    const blocked=blockedIn(town)
    for(let n=0;n<8&&!p.target;n++){
     const a=Math.random()*6.28,far=2+Math.random()*7,x=p.x+Math.sin(a)*far,z=p.z+Math.cos(a)*far,s=town.site
     if(x<s.x0+1.6||x>s.x1-1.6||z<s.z0+1.6||z>s.z1-1.6||blocked(x,z))continue
     let clear=true
     for(let t=.5;t<far&&clear;t+=.5)clear=!blocked(p.x+Math.sin(a)*t,p.z+Math.cos(a)*t,.26)
     if(clear)p.target={x,z}
    }
    p.wait=1+Math.random()*4
   }
   return
  }
  const tx=p.target.x-p.x,tz=p.target.z-p.z,left=Math.hypot(tx,tz),speed=p.role==='child'?1.8:1.05
  if(left<.15){p.target=null;return}
  turn(p,Math.atan2(tx,tz),dt*7)
  const step=Math.min(left,speed*dt)
  p.x+=tx/left*step;p.z+=tz/left*step;p.phase+=dt*speed*5.5;p.moving=true
 }
 function turn(p,goal,k){
  if(goal==null)return
  p.yaw+=Math.atan2(Math.sin(goal-p.yaw),Math.cos(goal-p.yaw))*Math.min(1,k)
 }
 function attach(town,on){
  if(on===town.added)return
  town.added=on
  if(on)blocks.push(...town.solids)
  else{const gone=new Set(town.solids);let n=0;for(const b of blocks)if(!gone.has(b))blocks[n++]=b;blocks.length=n}
 }
 function tick(dt){
  clock+=dt;near=null
  const {p}=player
  for(const town of towns){
   const s=town.site,d=Math.hypot(Math.max(s.x0-p.x,0,p.x-s.x1),Math.max(s.z0-p.z,0,p.z-s.z1))
   if(d<130)prepare(town)
   if(!town.info)continue
   attach(town,d<60)
   town.group.visible=d<150
   if(d>=150)continue
   for(const flame of town.flames)for(const m of flame){
    const k=1+Math.sin(clock*(9+m.userData.i*3)+m.position.x)*.28
    m.scale.set(m.userData.s,m.userData.s*1.7*k,m.userData.s);m.position.y=m.userData.y+(k-1)*.14;m.rotation.y=clock*(1+m.userData.i)
   }
   // Whoever is closest in front of the runner can be spoken to.
   let best=3.2
   town.people.forEach(o=>{
    const dx=o.x-p.x,dz=o.z-p.z,far=Math.hypot(dx,dz)
    // Someone with a trade wins over a passer-by standing a little closer.
    const rank=far+(1-(-Math.sin(player.yaw)*dx-Math.cos(player.yaw)*dz)/(far||1))*1.5-(o.tag?.9:0)
    if(far>=3.2||rank>=best||Math.abs(p.y-Y)>1.6)return
    const facing=(-Math.sin(player.yaw)*dx-Math.cos(player.yaw)*dz)/(far||1)
    if(facing>.5||far<1){best=rank;near=o}
   })
   town.people.forEach((o,n)=>{walk(town,o,dt);pose(town,o,n)})
   town.body.instanceMatrix.needsUpdate=true
  }
 }
 return {tick,
  safe:p=>p.y<Y+14&&towns.some(({site:s})=>p.x>s.x0&&p.x<s.x1&&p.z>s.z0&&p.z<s.z1),
  // Infected are stopped at the walls, gates included.
  block(p){
   if(p.y>Y+5)return
   for(const {site:s} of towns){
    if(p.x<=s.x0||p.x>=s.x1||p.z<=s.z0||p.z>=s.z1)continue
    const out=[[s.x0-p.x,'x'],[s.x1-p.x,'x'],[s.z0-p.z,'z'],[s.z1-p.z,'z']].sort((a,b)=>Math.abs(a[0])-Math.abs(b[0]))[0]
    p[out[1]]+=out[0]
   }
  },
  // Just inside the south gate, looking in.
  arrive(id){
   const town=towns.find(t=>t.site.id===id),s=town.site
   prepare(town);attach(town,true)
   return {x:s.x,y:Y+.05,z:s.z1-3.4,yaw:0}
  },
  talk(o){talking=o},
  show(v){if(!v){near=null;for(const t of towns){if(t.group)t.group.visible=false}}},
  get near(){return near},towns
 }
}
