// Friendly soldiers. Squads of spears, bows, swords and guns march in by themselves and follow
// the runner; every building big enough also raises its own guards.
import * as T from 'three'
import {blocks} from './city'

export const KINDS={
 spear:{name:'槍隊',size:5,hp:7,dmg:1.5,reach:3.3,every:1.1,knock:5,armor:0x9c2a22,
  slots:[[-1.7,6],[1.7,6],[-2.8,7.6],[2.8,7.6],[-2.3,4.6]]},
 bow:{name:'弓隊',size:4,hp:5,dmg:1.3,reach:18,every:1.9,knock:2,ranged:true,armor:0x2f6b35,
  slots:[[-2,-2.2],[2,-2.2],[-3.2,-3],[3.2,-3]]},
 sword:{name:'剣士隊',size:4,hp:9,dmg:1.8,reach:2.1,every:.85,knock:3,cut:true,armor:0x2b4f9a,
  slots:[[2.3,4.6],[-3.4,5.8],[3.4,5.8],[-4,7.4]]},
 gun:{name:'鉄砲隊',size:4,hp:5,dmg:3,reach:22,every:3.1,knock:7,ranged:true,armor:0x2b2b30,
  slots:[[-1,-3.4],[1,-3.4],[-2.4,-4.2],[2.4,-4.2]]}
}
const ORDER=['spear','bow','sword','gun']
// How many infected you must put down before each squad will follow you.
export const NEED={spear:20,bow:40,sword:70,gun:110}
export const MODES={follow:'追従',hold:'守れ',off:'なし'}
const GARRISON={poor:['spear','spear','spear'],std:['spear','spear','spear','bow','bow'],rich:['spear','spear','spear','spear','spear','bow','bow','bow']}
const MAX=44,PARTS=24

export function troops(scene,player,hooks){
 const mesh=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshStandardMaterial({roughness:.7,metalness:.15}),MAX*PARTS+80)
 mesh.count=0;mesh.frustumCulled=false;mesh.castShadow=true;scene.add(mesh)
 const colour=new T.Color(),base=new T.Object3D(),part=new T.Object3D(),out=new T.Matrix4()
 const ray=new T.Ray(),box=new T.Box3(),hit=new T.Vector3()
 let soldiers=[],garrisons=[],shots=[],near=[],mode='follow',heading=0,clock=0,nextSquad=0,refresh=0,survey=0,sounded=0,kills=0
 // Soldiers only join someone who has proved themselves.
 const open=kind=>kills>=NEED[kind]

 // Only the blocks around the runner matter; gather them a few times a second.
 function gather(){
  const {p}=player
  near=blocks.filter(b=>!b.soft&&b.X>p.x-55&&b.x<p.x+55&&b.Z>p.z-55&&b.z<p.z+55)
 }
 function ground(x,z,y){
  let best=null
  for(const b of near)if(x>b.x-.15&&x<b.X+.15&&z>b.z-.15&&z<b.Z+.15&&b.Y<=y+1.2&&b.Y>y-5&&(best===null||b.Y>best))best=b.Y
  return best
 }
 const wall=(x,z,y)=>near.some(b=>x>b.x-.25&&x<b.X+.25&&z>b.z-.25&&z<b.Z+.25&&b.y<y+1.5&&b.Y>y+1.2)
 const spot=(x,z,y)=>{const g=ground(x,z,y);return g!==null&&!wall(x,z,g)?new T.Vector3(x,g,z):null}
 function sees(from,to){
  const a=from.clone(),c=to.clone();a.y+=1.4;c.y+=1.2
  const d=a.distanceTo(c);ray.origin.copy(a);ray.direction.copy(c).sub(a).normalize()
  return !near.some(b=>{box.min.set(b.x,b.y,b.z);box.max.set(b.X,b.Y,b.Z);return ray.intersectBox(box,hit)&&hit.distanceTo(a)<d})
 }
 // Somewhere to stand close to the runner, preferring the given side.
 function beside(side,ahead){
  const {p}=player,f={x:-Math.sin(heading),z:-Math.cos(heading)},r={x:Math.cos(heading),z:-Math.sin(heading)}
  for(const [s,a] of [[side,ahead],[side*.5,ahead*.5],[side*.5,-2.5],[side,-4],[0,-2],[1.2,0],[-1.2,0],[0,1.5]]){
   const at=spot(p.x+f.x*a+r.x*s,p.z+f.z*a+r.z*s,p.y+.3)
   if(at)return at
  }
  return null
 }
 const make=(kind,at,extra)=>({kind,p:at.clone(),yaw:heading+Math.PI,hp:KINDS[kind].hp,cool:Math.random(),swing:0,walk:Math.random()*6,moving:false,dead:0,bite:0,lost:0,...extra})
 const count=()=>soldiers.filter(s=>!s.dead).length
 function summon(kind){
  const k=KINDS[kind]
  let came=0
  for(let n=0;n<k.size&&count()<MAX;n++){
   const [side,ahead]=k.slots[n],at=beside(side,ahead)
   if(!at)continue
   soldiers.push(make(kind,at,{squad:kind,slot:n,banner:!came}));came++
  }
  if(came){hooks.toast(k.name+' が来た！');hooks.sound(330,520,.3,.1)}
  return came
 }
 // Follow squads arrive one after another and are topped up after losses.
 function reinforce(){
  if(mode!=='follow'||clock<nextSquad||player.p.y<-12&&!ground(player.p.x,player.p.z,player.p.y))return
  const short=ORDER.filter(open).find(kind=>soldiers.filter(s=>!s.dead&&s.squad===kind).length<(soldiers.some(s=>s.squad===kind)?KINDS[kind].size-1:1))
  if(!short){nextSquad=clock+10;return}
  const alive=new Set(soldiers.filter(s=>!s.dead&&s.squad===short).map(s=>s.slot))
  if(!alive.size){nextSquad=clock+(summon(short)?22:3);return}
  const k=KINDS[short]
  for(let n=0;n<k.size;n++)if(!alive.has(n)){const at=beside(...k.slots[n]);if(at)soldiers.push(make(short,at,{squad:short,slot:n}))}
  hooks.toast(k.name+' に援軍！');nextSquad=clock+22
 }
 // Every group of built parts that is big enough gets guards around it.
 function survery(){
  const groups=[]
  for(const piece of hooks.pieces()){
   const x=piece.i*3,z=piece.k*3
   let g=groups.find(o=>x>o.x0-10&&x<o.x1+10&&z>o.z0-10&&z<o.z1+10)
   if(!g)groups.push(g={x0:x,x1:x,z0:z,z1:z,low:piece.base,n:0,grades:{poor:0,std:0,rich:0}})
   g.x0=Math.min(g.x0,x);g.x1=Math.max(g.x1,x);g.z0=Math.min(g.z0,z);g.z1=Math.max(g.z1,z);g.low=Math.min(g.low,piece.base);g.n++;g.grades[piece.g]++
  }
  const {p}=player,live=groups.filter(g=>g.n>=12&&Math.hypot((g.x0+g.x1)/2-p.x,(g.z0+g.z1)/2-p.z)<45&&Math.abs(g.low-p.y)<20)
  // Guards of buildings that are gone or far behind leave.
  garrisons=garrisons.filter(o=>{
   const still=live.some(g=>Math.hypot((g.x0+g.x1)/2-o.x,(g.z0+g.z1)/2-o.z)<9)
   if(!still)soldiers=soldiers.filter(s=>s.home!==o)
   return still
  })
  for(const g of kills>=NEED.spear?live:[]){
   const x=(g.x0+g.x1)/2,z=(g.z0+g.z1)/2
   if(garrisons.some(o=>Math.hypot(o.x-x,o.z-z)<9))continue
   const posts=[]
   for(const out of [3.2,1.8,0]){
    const x0=g.x0-out,x1=g.x1+out,z0=g.z0-out,z1=g.z1+out
    for(let u=x0;u<=x1;u+=2.6)for(const v of [z1,z0]){const at=spot(u,v,g.low+.3);if(at)posts.push(at)}
    for(let v=z0+2.6;v<z1;v+=2.6)for(const u of [x0,x1]){const at=spot(u,v,g.low+.3);if(at)posts.push(at)}
    if(posts.length>8)break
   }
   if(!posts.length)continue
   const grade=['rich','std','poor'].reduce((a,b)=>g.grades[b]>g.grades[a]?b:a)
   const o={x,z,grade};garrisons.push(o)
   const list=GARRISON[grade].map(kind=>open(kind)?kind:'spear')
   list.forEach((kind,n)=>{
    if(count()>=MAX)return
    const post=posts[Math.floor(n*posts.length/list.length)]
    soldiers.push(make(kind,post,{home:o,post:post.clone(),banner:n===0,gold:grade==='rich',yaw:Math.atan2(post.x-x,post.z-z)}))
   })
   hooks.toast('守備兵が配置についた')
  }
 }

 function move(s,to,speed,dt){
  const dx=to.x-s.p.x,dz=to.z-s.p.z,d=Math.hypot(dx,dz)
  if(d<.25)return
  const step=Math.min(d,speed*dt),ux=dx/d*step,uz=dz/d*step
  for(const [ax,az] of [[ux,uz],[ux,0],[0,uz],[-uz,ux],[uz,-ux]]){
   if(!ax&&!az)continue
   const at=spot(s.p.x+ax,s.p.z+az,s.p.y)
   if(!at)continue
   s.p.x=at.x;s.p.z=at.z;s.p.y=at.y>s.p.y?at.y:Math.max(at.y,s.p.y-9*dt)
   s.moving=true;s.walk+=step*3.4;s.yaw=Math.atan2(dx,dz)
   return
  }
 }
 const chest=o=>{const c=o.p.clone();c.y+=1.2;return c}
 function act(s,dt){
  const k=KINDS[s.kind],{p}=player
  s.moving=false;s.cool-=dt;s.swing=Math.max(0,s.swing-dt)
  // Where this soldier belongs.
  let place
  if(s.home)place=s.post
  else if(mode==='hold')place=s.post||(s.post=s.p.clone())
  else{
   s.post=null
   const [side,ahead]=k.slots[s.slot]
   place=new T.Vector3(p.x-Math.sin(heading)*ahead+Math.cos(heading)*side,p.y,p.z-Math.cos(heading)*ahead-Math.sin(heading)*side)
   if(ground(place.x,place.z,p.y+.3)===null)place=p
   const far=Math.hypot(p.x-s.p.x,p.z-s.p.z)
   s.lost=far>15||Math.abs(p.y-s.p.y)>3.5?s.lost+dt:0
   if(far>30||s.lost>1&&player.ground){const at=beside(...k.slots[s.slot]);if(at){s.p.copy(at);s.lost=0}}
  }
  const centre=s.home||mode==='hold'?place:p,leash=k.ranged?k.reach:12
  let foe=null,best=1e9
  for(const a of hooks.agents){
   if(a.dead||Math.abs(a.p.y-s.p.y)>(k.ranged?9:2.2)||Math.hypot(a.p.x-centre.x,a.p.z-centre.z)>leash)continue
   const d=a.p.distanceTo(s.p)
   if(d<best){best=d;foe=a}
  }
  if(foe){
   const face=Math.atan2(foe.p.x-s.p.x,foe.p.z-s.p.z)
   if(!k.ranged&&best>k.reach*.8)move(s,foe.p,5.4,dt)
   else if(k.ranged&&Math.hypot(place.x-s.p.x,place.z-s.p.z)>2)move(s,place,7,dt)
   if(!s.moving)s.yaw=face
   if(s.cool<=0&&best<=k.reach&&(!k.ranged||sees(s.p,foe.p))){
    s.cool=k.every*(.85+Math.random()*.3);s.swing=.34;s.yaw=face
    const dir=foe.p.clone().sub(s.p).setY(0).normalize()
    if(k.ranged)shots.push({from:chest(s),to:chest(foe),foe,dir,kind:s.kind,t:0,life:s.kind==='gun'?.09:Math.min(.45,best/38)})
    else hooks.hurt(foe,k.dmg,dir,{knock:k.knock,stun:.6,cut:k.cut,ally:true})
    if(s.kind==='gun'&&clock-sounded>.12){sounded=clock;hooks.sound(150,40,.2,.12)}
    else if(!k.ranged&&clock-sounded>.2){sounded=clock;hooks.sound(260,130,.07,.05)}
   }
  }else{
   const d=Math.hypot(place.x-s.p.x,place.z-s.p.z)
   if(d>(s.home?.3:1))move(s,place,d>5?9:d>2?6:2.5,dt)
   else if(!s.home&&mode==='follow')s.yaw=Math.atan2(-Math.sin(heading),-Math.cos(heading))
  }
  // The infected claw at whoever is within reach.
  if(hooks.agents.some(a=>!a.dead&&a.stun<=0&&Math.abs(a.p.y-s.p.y)<1.6&&Math.hypot(a.p.x-s.p.x,a.p.z-s.p.z)<1.3)){
   if((s.bite+=dt)>1.3){s.bite=0;if(--s.hp<=0){s.dead=.001;hooks.sound(200,60,.3,.1)}}
  }else s.bite=Math.max(0,s.bite-dt)
 }

 // ---- drawing
 let n=0
 function cube(x,y,z,w,h,d,c,rx=0){
  part.position.set(x,y,z);part.rotation.set(rx,0,0);part.scale.set(w,h,d);part.updateMatrix()
  out.multiplyMatrices(base.matrix,part.matrix);mesh.setMatrixAt(n,out);mesh.setColorAt(n,colour.set(c));n++
 }
 function draw(s){
  const k=KINDS[s.kind],leg=s.moving?Math.sin(s.walk)*.5:0,jab=s.swing?Math.sin(Math.PI*(1-s.swing/.34)):0
  const armor=s.gold?0xc8962c:k.armor,steel=0xc9d2da,wood=0x6b4a2c,skin=0xc99a74,dark=0x23211f
  base.position.copy(s.p);base.rotation.set(0,s.yaw,0,'YXZ')
  if(s.dead){base.rotation.x=-Math.min(1,s.dead*3)*1.5;base.position.y+=.1}
  base.scale.setScalar(1);base.updateMatrix()
  for(const [side,a] of [[-1,leg],[1,-leg]])cube(side*.12,.4-(1-Math.cos(a))*.3,Math.sin(a)*.3,.17,.8,.19,dark,-a)
  cube(0,1.1,0,.48,.62,.28,armor);cube(0,.82,0,.52,.16,.32,dark);cube(0,1.24,.15,.3,.14,.03,s.gold?0xfff0b0:0xe8e2d2)
  cube(0,1.58,0,.29,.3,.29,skin);cube(-.07,1.61,.15,.05,.05,.02,dark);cube(.07,1.61,.15,.05,.05,.02,dark)
  // A wide soldier's hat.
  cube(0,1.76,0,.52,.07,.52,s.gold?0xe8b83a:0x3b3a38);cube(0,1.84,0,.26,.12,.26,armor)
  cube(-.31,1.14,.04,.14,.56,.16,armor,k.ranged?-1.2:-.2)
  cube(.31,1.14,.04+jab*.18,.14,.56,.16,armor,-.5-jab*.9)
  if(s.kind==='spear'){
   // Upright on the march, levelled to strike.
   const level=s.swing>0||s.cool<.5&&s.cool>-.2?1:0
   if(level){cube(.34,1.08,.6+jab*.9,.055,.055,2.5,wood);cube(.34,1.08,1.98+jab*.9,.09,.04,.34,steel)}
   else{cube(.38,1.45,.16,.055,2.6,.055,wood);cube(.38,2.9,.16,.09,.34,.04,steel);cube(.38,2.68,.16,.11,.07,.11,0xc23a2e)}
  }else if(s.kind==='bow'){
   cube(-.34,1.3,.5,.04,.46,.05,wood);for(const t of [-1,1]){cube(-.34,1.3+t*.34,.44,.04,.26,.05,wood,-t*.45);cube(-.34,1.3+t*.22,.32+jab*.1,.012,.46,.012,0xe8e2d2,t*.5)}
   cube(.14,1.16,-.2,.14,.56,.12,0x5a3b22,-.3);for(const t of [-.04,.04])cube(.14+t,1.5,-.29,.02,.2,.02,0xe8e2d2,-.3)
  }else if(s.kind==='sword'){
   const r=-.9+jab*2
   cube(.34,1.12+Math.cos(r)*.45,.3+Math.sin(r)*.45,.07,.9,.025,steel,r);cube(.34,1.12,.3,.2,.05,.07,0xd9a62e,r)
   cube(-.34,1.05,.26,.44,.56,.07,armor);cube(-.34,1.05,.31,.14,.14,.04,0xd9a62e)
  }else{
   cube(.14,1.2,.5-jab*.1,.09,.11,.8,wood);cube(.14,1.25,.96-jab*.1,.055,.055,.56,0x55595e)
   if(s.swing>.26){cube(.14,1.25,1.38,.22,.22,.3,0xffd27a);cube(.14,1.3,1.6,.34,.34,.2,0xfff3c8)}
  }
  if(s.banner&&!s.dead){cube(-.14,2.05,-.2,.035,1.9,.035,wood);cube(.1,2.66,-.2,.46,.66,.025,armor);cube(.1,2.66,-.2,.18,.18,.04,0xfff0b0)}
 }
 function tracers(dt){
  for(let i=shots.length-1;i>=0;i--){
   const o=shots[i];o.t+=dt
   const u=Math.min(1,o.t/o.life),to=o.foe.dead?o.to:chest(o.foe)
   base.position.lerpVectors(o.from,to,o.kind==='gun'?.5:u);base.scale.setScalar(1);base.lookAt(to);base.updateMatrix()
   if(o.kind==='gun')cube(0,0,0,.025,.025,o.from.distanceTo(to),0xfff0b0)
   else{cube(0,0,0,.028,.028,.7,0xd8b884);cube(0,0,.38,.06,.06,.12,0xdfe6ee);cube(0,0,-.34,.09,.09,.1,0xf2f2f2)}
   if(u>=1){
    shots.splice(i,1)
    if(!o.foe.dead){const k=KINDS[o.kind];hooks.hurt(o.foe,k.dmg,o.dir,{knock:k.knock,stun:.6,ally:true})}
   }
  }
 }

 function tick(dt){
  clock+=dt
  if((refresh-=dt)<=0){refresh=.4;gather()}
  if(Math.hypot(player.v.x,player.v.z)>2){let turn=player.yaw-heading;turn=Math.atan2(Math.sin(turn),Math.cos(turn));heading+=turn*Math.min(1,dt*3)}
  if((survey-=dt)<=0){survey=1.5;if(!hooks.building())survery()}
  reinforce()
  for(const s of soldiers){
   if(s.dead){s.dead+=dt;s.moving=false}
   else act(s,dt)
  }
  soldiers=soldiers.filter(s=>s.dead<4)
  // Keep a little room between neighbours.
  for(let i=0;i<soldiers.length;i++)for(let j=i+1;j<soldiers.length;j++){
   const a=soldiers[i],b=soldiers[j],dx=b.p.x-a.p.x,dz=b.p.z-a.p.z,d=Math.hypot(dx,dz)
   if(a.dead||b.dead||d>.8||d<.001||Math.abs(a.p.y-b.p.y)>1)continue
   const push=(.8-d)/d*.5
   for(const [s,sign] of [[a,-1],[b,1]]){const at=spot(s.p.x+dx*push*sign,s.p.z+dz*push*sign,s.p.y);if(at&&Math.abs(at.y-s.p.y)<.5){s.p.x=at.x;s.p.z=at.z}}
  }
  n=0
  for(const s of soldiers)if(s.p.distanceTo(player.p)<60)draw(s)
  tracers(dt)
  mesh.count=n;mesh.instanceMatrix.needsUpdate=true
  if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true
 }
 function cycle(){
  const list=Object.keys(MODES);mode=list[(list.indexOf(mode)+1)%3]
  if(mode==='off')soldiers=soldiers.filter(s=>s.home)
  if(mode==='follow'){nextSquad=clock+1.5;heading=player.yaw;for(const s of soldiers)if(!s.home)s.post=null}
  hooks.toast({follow:'部隊：ついて来い',hold:'部隊：ここで守れ',off:'部隊：帰れ（守備兵は残る）'}[mode])
 }
 function reset(fresh=true){if(fresh)kills=0;soldiers=[];garrisons=[];shots=[];mode='follow';clock=0;nextSquad=6;refresh=survey=0;heading=player.yaw;mesh.count=0}
 reset()
 function kill(){
  kills++
  const next=ORDER.find(kind=>NEED[kind]===kills)
  if(next){hooks.toast(`${kills}体倒した！ ${KINDS[next].name}が仲間になる`);nextSquad=Math.min(nextSquad,clock+2)}
 }
 return {tick,cycle,reset,kill,data:()=>kills,load(n){kills=n||0},show(v){mesh.visible=v},get ready(){return kills>=NEED.spear},get mode(){return mode},get list(){return soldiers}}
}
