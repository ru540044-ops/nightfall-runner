// The open city's own adventures: wind towers to restart and hand to a faction, antibody
// cases, supply drops, night hunts, the grappling wire, the canopy and the flying kick.
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {blocks} from './city'
import {ladders,STREET} from './world'
import {siteAt} from './sites'

export const HEIGHT=30
// Grid crossings of the city, where the street is open.
const SPOTS=[[1,2],[-3,-3],[4,-4],[-6,4],[3,-10],[-12,-4],[12,10],[-8,12],[14,-13]]
const FACTIONS={
 guard:{name:'守備隊',color:0x3d8bff,icon:'⚔',text:'拠点を見張りが守る・攻撃力 +8%'},
 folk:{name:'住人の会',color:0xff9a2e,icon:'➤',text:'ジャンプ台が置かれる・ワイヤーと帆が強くなる'}
}
const ANTIBODY=[
 {icon:'✚',name:'体力の抗体',text:'最大体力 +20',key:'hp'},
 {icon:'≋',name:'持久の抗体',text:'スタミナの減り -12%',key:'wind'}
]
const metal=new T.MeshStandardMaterial({color:0x5b6570,metalness:.6,roughness:.55})
const deck=new T.MeshStandardMaterial({color:0x8a7a63,roughness:.9})
const paint=new T.MeshStandardMaterial({color:0xd8dde2,roughness:.7})
const glow=color=>new T.MeshBasicMaterial({color})
const beamGeo=new T.CylinderGeometry(1,1,1,8,1,true)
const beam=(color,radius,height,opacity)=>{
 const m=new T.Mesh(beamGeo,new T.MeshBasicMaterial({color,transparent:true,opacity,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,fog:false}))
 m.scale.set(radius,height,radius);m.position.y=height/2;return m
}
function merged(list,material){
 const g=mergeGeometries(list);list.forEach(o=>o.dispose())
 const m=new T.Mesh(g,material);m.castShadow=true;return m
}
const box=(w,h,d,x,y,z)=>new T.BoxGeometry(w,h,d).translate(x,y,z)
function rod(a,b,r=.07){
 const d=new T.Vector3().subVectors(b,a),g=new T.CylinderGeometry(r,r,d.length(),5)
 g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.normalize()))
 return g.translate((a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2)
}

export function frontier(scene,camera,player,crowd,hooks){
 const root=new T.Group();scene.add(root)
 let towers,got=0,bonus={hp:0,wind:0},cases=[],drop=null,dropWait=150,heat=0,hunt=null,wasNight=false
 let cooling=0,gust=0,slid=new Set(),clock=0

 // ---- the towers ----
 towers=SPOTS.map(([i,j],n)=>({id:n,x:i*24+12,z:j*26+13,owner:null,shot:0})).filter(o=>!siteAt(o.x,o.z,12))
 for(const o of towers){
  const g=new T.Group();g.position.set(o.x,STREET,o.z)
  const near=new T.Group(),H=HEIGHT,V=(x,y,z)=>new T.Vector3(x,y,z)
  const steel=[],white=[]
  for(const sx of [-1,1])for(const sz of [-1,1]){
   steel.push(rod(V(sx*2.1,0,sz*2.1),V(sx*2.1,H,sz*2.1),.13))
   for(let y=0;y<H-5;y+=6)steel.push(rod(V(sx*2.1,y,sz*2.1),V(-sx*2.1,y+6,sz*2.1)),rod(V(sx*2.1,y,sz*2.1),V(sx*2.1,y+6,-sz*2.1)))
   blocks.push({x:o.x+sx*2.1-.16,X:o.x+sx*2.1+.16,y:STREET,Y:STREET+H-.5,z:o.z+sz*2.1-.16,Z:o.z+sz*2.1+.16})
  }
  // The ladder up the east face.
  for(const s of [-.34,.34])steel.push(rod(V(2.5,0,s),V(2.5,H+.6,s),.05))
  for(let y=.4;y<H;y+=.45)white.push(box(.05,.05,.7,2.5,y,0))
  for(let s=-2.3;s<=2.31;s+=1.15){
   for(const [x,z] of [[s,-2.3],[s,2.3],[-2.3,s]])white.push(box(.06,1,.06,x,H+.5,z))
  }
  white.push(box(4.6,.06,.06,0,H+1,-2.3),box(4.6,.06,.06,0,H+1,2.3),box(.06,.06,4.6,-2.3,H+1,0))
  steel.push(rod(V(-1.6,H,0),V(-1.6,H+7,0),.18))
  near.add(merged(steel,metal),merged(white,paint))
  const floor=new T.Mesh(box(4.6,.5,4.6,0,H-.25,0),deck);floor.receiveShadow=true;near.add(floor)
  const rotor=new T.Group();rotor.position.set(-1.6,H+7,.3)
  const blades=[0,1,2].map(k=>box(.5,4.6,.08,0,2.4,0).rotateZ(k*Math.PI*2/3))
  blades.push(box(.7,.7,.4,0,0,0));rotor.add(merged(blades,paint))
  const flag=new T.Mesh(box(1.5,.9,.05,.85,0,0),glow(0x9b4dff));flag.position.set(-1.6,H+5,-.1)
  const lamp=new T.Mesh(new T.SphereGeometry(.35,10,8),glow(0x9b4dff));lamp.position.set(1.5,H+1.3,-1.5)
  // The button's post, and the spring pad the residents build.
  near.add(new T.Mesh(box(.5,1,.5,-.6,H+.5,.9),metal),rotor,flag,lamp)
  const pad=new T.Group();pad.position.set(0,0,3.6)
  pad.add(new T.Mesh(new T.CylinderGeometry(1,1.1,.22,20).translate(0,.11,0),metal),new T.Mesh(new T.TorusGeometry(.7,.09,6,24).rotateX(Math.PI/2).translate(0,.27,0),glow(0xff9a2e)))
  pad.visible=false;near.add(pad)
  const light=beam(0x9b4dff,.45,130,.16),ring=new T.Mesh(new T.TorusGeometry(10,.07,4,60).rotateX(Math.PI/2),glow(0x35d6a0))
  ring.position.y=.12;ring.visible=false;near.add(ring)
  // The signal starts above the rotor, so it never fills the view on the deck.
  light.position.y+=H+8
  g.add(near,light);root.add(g)
  blocks.push({x:o.x-2.3,X:o.x+2.3,y:STREET+H-.5,Y:STREET+H,z:o.z-2.3,Z:o.z+2.3})
  ladders.push({x:o.x+2.78,z:o.z,nx:1,nz:0,bottom:STREET,top:STREET+H})
  Object.assign(o,{group:g,near,rotor,flag,lamp,light,ring,pad})
 }
 function dress(o){
  const f=FACTIONS[o.owner],on=!!f
  o.light.material.color.set(on?f.color:0x9b4dff);o.light.material.opacity=on?.1:.16
  o.flag.material.color.set(on?f.color:0x9b4dff);o.lamp.material.color.set(on?0x35d6a0:0x9b4dff)
  o.ring.visible=on;o.pad.visible=o.owner==='folk'
 }
 const held=side=>towers.filter(o=>o.owner===side).length
 const onTop=o=>Math.abs(player.p.x-o.x)<2.3&&Math.abs(player.p.z-o.z)<2.3&&Math.abs(player.p.y-STREET-HEIGHT)<.7
 function restart(o){
  hooks.ask('風車が回り始めた！','この拠点を誰に任せる？',Object.values(FACTIONS),k=>{
   o.owner=Object.keys(FACTIONS)[k];dress(o);hooks.save()
   hooks.reward(60,200);hooks.chest('boss');hooks.announce('UV拠点 解放！',`${FACTIONS[o.owner].name}の旗が上がった`)
  })
  hooks.sound(120,520,1.4,.2)
 }

 const shots=[]
 function tracer(from,to){
  const line=new T.Line(new T.BufferGeometry().setFromPoints([from,new T.Vector3(to.x,to.y+1.2,to.z)]),new T.LineBasicMaterial({color:0x9fd0ff}))
  scene.add(line);shots.push({line,life:.09})
 }

 // ---- street places ----
 const floorAt=(x,z,top)=>{let y=null;for(const b of blocks)if(!b.soft&&x>b.x&&x<b.X&&z>b.z&&z<b.Z&&b.Y<=top&&(y===null||b.Y>y))y=b.Y;return y}
 function streetSpot(low,high){
  const p=player.p
  for(let n=0;n<120;n++){
   // Aim for the crossings and the lanes between buildings.
   const turn=Math.random()*Math.PI*2,far=low+Math.random()*(high-low)
   let x=p.x+Math.cos(turn)*far,z=p.z+Math.sin(turn)*far
   if(Math.random()<.5)x=Math.round((x-12)/24)*24+12+(Math.random()-.5)*3
   else z=Math.round((z-13)/26)*26+13+(Math.random()-.5)*3
   if(siteAt(x,z,4)||Math.abs(x)<30&&z<50&&z>-240)continue
   const y=floorAt(x,z,STREET+.5)
   if(y!==null&&!blocks.some(b=>!b.soft&&x>b.x-.6&&x<b.X+.6&&z>b.z-.6&&z<b.Z+.6&&b.Y>y+.5&&b.y<y+2))return new T.Vector3(x,y,z)
  }
  return null
 }
 const caseBody=new T.BoxGeometry(.7,.45,.45).translate(0,.23,0),caseMat=new T.MeshStandardMaterial({color:0x1d3b2a,emissive:0x1fbf6a,emissiveIntensity:.8})
 function crate(at,color,scale,tall){
  const g=new T.Group();g.position.copy(at)
  const body=new T.Mesh(caseBody,caseMat);body.scale.setScalar(scale)
  g.add(body,beam(color,.16*scale,tall,.3));root.add(g);return g
 }
 function cratesTick(dt){
  for(let i=cases.length-1;i>=0;i--){
   const c=cases[i],d=c.group.position.distanceTo(player.p)
   c.group.children[0].rotation.y+=dt*1.5
   if(d>170){root.remove(c.group);cases.splice(i,1);continue}
   if(d<1.8){
    root.remove(c.group);cases.splice(i,1);got++;cooling=Math.max(cooling,40);hooks.save()
    hooks.sound(660,1320,.4,.18)
    if(got%3)hooks.announce('抗体ケース',`${got%3} / 3`)
   }
  }
  if((cooling-=dt)<=0&&cases.length<3&&player.p.y<STREET+25){
   const at=streetSpot(30,90);cooling=cases.length<2?.5:25
   if(at)cases.push({group:crate(at,0x35ff9a,1,45)})
  }
  if(!drop&&(dropWait-=dt)<=0){
   const at=streetSpot(30,65)
   if(at){
    const group=crate(at,0xff4d2e,1.8,70),chute=new T.Mesh(new T.SphereGeometry(1.8,14,8,0,Math.PI*2,0,Math.PI/2.3),new T.MeshStandardMaterial({color:0xd8432c,side:T.DoubleSide,roughness:.8}))
    chute.position.y=3;group.add(chute);group.position.y+=45
    drop={group,chute,floor:at.y,left:150};hooks.announce('投下物資！','赤い光を目指せ');hooks.sound(200,90,1,.2)
   }else dropWait=10
  }
  if(drop){
   const {group,chute}=drop
   group.position.y=Math.max(drop.floor,group.position.y-dt*5)
   chute.visible=group.position.y>drop.floor+.05
   drop.left-=dt
   const taken=group.position.distanceTo(player.p)<2.4
   if(taken||drop.left<0||group.position.distanceTo(player.p)>260){
    root.remove(group);drop=null;dropWait=200
    if(taken){hooks.chest('boss');hooks.reward(30,50);hooks.announce('物資を確保','豪華な宝箱ゲット')}
   }
  }
 }

 // ---- night hunts ----
 function begin(){
  if(hunt||hooks.raiding())return false
  if(!crowd.hunters(player.p,4))return false
  hunt={level:1,next:14,lost:0,time:0};heat=0
  hooks.announce('見つかった！','夜狩りから逃げろ（拠点・UV・距離）');hooks.sound(1100,200,1.3,.28)
  return true
 }
 function finish(text,reward){
  const {level}=hunt;hunt=null;heat=-20;crowd.calm()
  if(reward){hooks.reward(15*level,60*level);hooks.announce(text,`追跡レベル${level}　ネジ +${15*level}・経験値 +${60*level}`);hooks.sound(392,1175,.7,.18)}
  else if(text)hooks.announce(text)
 }
 function nightTick(dt,day,safe){
  const night=day<.28
  if(night!==wasNight){
   wasNight=night
   hooks.announce(night?'夜が来た':'朝になった',night?'経験値2倍・追跡者に注意':'')
  }
  if(!hunt){
   if(night&&!safe&&player.p.y<STREET+4){if((heat+=dt)>40)begin()}
   else heat=Math.max(Math.min(heat,0),heat-dt)
   return
  }
  hunt.time+=dt
  if(!night){finish('朝日が追っ手を退けた',true);return}
  if(safe){finish('逃げ切った！',true);return}
  const chasers=crowd.agents.filter(a=>a.hunt&&!a.dead&&a.type==='hunter')
  if(!chasers.length&&hunt.time>1){finish('追っ手を全滅させた！',true);return}
  const near=Math.min(...chasers.map(a=>a.p.distanceTo(player.p)))
  hunt.lost=near>34?hunt.lost+dt:0
  if(hunt.lost>4){finish('まいた！',true);return}
  // No fresh ones arrive while you are getting away.
  if(!hunt.lost&&(hunt.next-=dt)<=0&&hunt.level<4){
   hunt.level++;hunt.next=16;crowd.hunters(player.p,2)
   hooks.announce('追跡レベル '+hunt.level,'数が増えてきた');hooks.sound(900,180,.9,.22)
  }
 }

 // ---- the grappling wire ----
 const rope=new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(),new T.Vector3()]),new T.LineBasicMaterial({color:0xfff2c0}))
 rope.frustumCulled=false;rope.visible=false;scene.add(rope)
 const aim=new T.Vector3(),eye=new T.Vector3()
 // The first face a ray meets: which block, how far, and through which side.
 function trace(o,d,far){
  let best=null
  for(const b of blocks){
   if(b.soft||b.X-b.x<.9||b.Z-b.z<.9)continue
   let lo=0,hi=far,axis=null
   for(const a of ['x','y','z']){
    const A=a.toUpperCase()
    if(Math.abs(d[a])<1e-6){if(o[a]<b[a]||o[a]>b[A]){hi=-1;break}continue}
    let t0=(b[a]-o[a])/d[a],t1=(b[A]-o[a])/d[a]
    if(t0>t1)[t0,t1]=[t1,t0]
    if(t0>lo){lo=t0;axis=a}
    hi=Math.min(hi,t1);if(lo>hi)break
   }
   if(axis&&lo<=hi&&(!best||lo<best.t))best={t:lo,b,axis}
  }
  return best
 }
 function grapple(){
  if(player.hook||player.ride||player.climb||player.ladder||player.cling)return false
  if(gust>0)return false
  if(player.energy<.12){hooks.toast('スタミナが足りない');return false}
  eye.copy(player.p);eye.y+=player.height
  const p=player.p
  // A thumb is not a mouse: look a little around the middle of the view for a ledge.
  for(const lift of [0,.14,.3,-.12,.48])for(const swing of [0,-.11,.11,-.24,.24]){
   const yaw=player.yaw+swing,pitch=Math.min(1.4,player.pitch+lift)
   aim.set(-Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch))
   const hit=trace(eye,aim,38)
   if(!hit||hit.t<3.5)continue
   const {b,axis}=hit,at=eye.clone().addScaledVector(aim,hit.t),A=axis.toUpperCase()
   let move
   if(axis==='y'){
    if(aim.y>0||Math.hypot(at.x-p.x,at.z-p.z)<6)continue
    move={to:at.clone().setY(b.Y),arc:2+hit.t*.07}
   }else{
    const dir=aim[axis]>0?1:-1,face=dir>0?b[axis]:b[A],along=axis==='x'?'z':'x'
    const to=at.clone();to[axis]=face-dir*.3
    to[along]=T.MathUtils.clamp(to[along],b[along]+.3,b[along.toUpperCase()]-.3)
    if(b.Y-p.y<1.5)continue
    if(b.Y-p.y<=34){
     to.y=b.Y-1.1
     const dest=to.clone();dest.y=b.Y;dest[axis]=face+dir*.6
     move={to,arc:.6,climb:{dest,dir:new T.Vector3(axis==='x'?dir:0,0,axis==='z'?dir:0)}}
    }else{to.y=at.y-1;move={to,arc:.4,cling:{b,axis,dir,t:0}}}
   }
   player.hook={a:p.clone(),t:0,dur:Math.max(.25,p.distanceTo(move.to)/27),anchor:at,...move}
   player.ground=false;player.slide=0
   player.energy=Math.max(0,player.energy-.1)
   gust=Math.max(.5,1.6-held('folk')*.3)
   hooks.sound(1600,500,.16,.12)
   return true
  }
  hooks.toast('ワイヤーが届く壁がない');return false
 }

 // ---- the canopy, seen from underneath ----
 const sail=new T.Group()
 {
  const cloth=new T.CylinderGeometry(2.2,2.2,1.5,16,1,true,Math.PI*.68,Math.PI*.64).rotateX(Math.PI/2)
  const wing=new T.Mesh(cloth,new T.MeshBasicMaterial({color:0xc9552f,side:T.DoubleSide,fog:false}))
  wing.position.set(0,-.72,-1.55);wing.rotation.x=.22;sail.add(wing)
  const strut=[]
  for(const s of [-1,1])strut.push(rod(new T.Vector3(s*.38,-.34,-.75),new T.Vector3(s*1.25,.62,-1.35),.012),rod(new T.Vector3(s*.38,-.34,-.75),new T.Vector3(s*.45,.34,-1.6),.012))
  sail.add(merged(strut,metal))
 }
 sail.visible=false;scene.add(sail)

 // ---- blows from the air and along the ground ----
 const ahead=()=>new T.Vector3(-Math.sin(player.yaw),0,-Math.cos(player.yaw))
 function foesAhead(range,cone){
  const d=ahead(),to=new T.Vector3()
  return crowd.agents.filter(a=>{
   if(a.dead||Math.abs(a.p.y-player.p.y)>3.2)return false
   to.subVectors(a.p,player.p).setY(0)
   const far=to.length()
   return far<range&&(far<.8||to.dot(d)/far>cone)
  })
 }
 // Attacking in mid-air turns into a two-footed kick when something is there to meet.
 function kick(){
  if(player.ground||player.ride||player.climb||player.ladder||player.cling||player.hook)return false
  const list=foesAhead(4.2,.55)
  if(!list.length)return false
  const d=ahead()
  for(const a of list)hooks.hurt(a,5,d,{knock:19,stun:1.7})
  player.v.x=-d.x*3.5;player.v.z=-d.z*3.5;player.v.y=5
  hooks.shake(.4);hooks.sound(160,40,.35,.4);hooks.toast('ドロップキック！')
  return true
 }

 function tick(dt,{day,safe}){
  clock+=dt;gust=Math.max(0,gust-dt)
  for(let i=shots.length-1;i>=0;i--)if((shots[i].life-=dt)<=0){scene.remove(shots[i].line);shots[i].line.geometry.dispose();shots.splice(i,1)}
  if(Math.floor(got/3)>bonus.hp+bonus.wind&&!hooks.asking())hooks.ask('抗体が3つそろった！','どちらを体に打つ？',ANTIBODY,k=>{bonus[ANTIBODY[k].key]++;hooks.perks();hooks.save();hooks.announce(ANTIBODY[k].name,ANTIBODY[k].text)})
  player.canopy=1-Math.min(.5,held('folk')*.12)
  for(const o of towers){
   const far=Math.hypot(o.x-player.p.x,o.z-player.p.z)
   o.near.visible=far<260
   if(o.near.visible)o.rotor.rotation.z+=dt*(o.owner?2.2:.12)
   if(o.owner==='folk'&&far<6&&player.ground&&Math.hypot(player.p.x-o.x,player.p.z-o.z-3.6)<1.1&&player.p.y<STREET+1){
    player.v.y=25;player.ground=false;player.p.y+=.3;hooks.sound(220,880,.3,.2)
   }
   if(o.owner==='guard'&&far<60&&(o.shot-=dt)<=0){
    o.shot=1.1
    const foe=crowd.agents.find(a=>!a.dead&&Math.hypot(a.p.x-o.x,a.p.z-o.z)<18&&Math.abs(a.p.y-STREET)<3)
    if(foe){tracer(new T.Vector3(o.x,STREET+9,o.z),foe.p);hooks.hurt(foe,4,new T.Vector3(foe.p.x-o.x,0,foe.p.z-o.z),{ally:true,knock:3})}
   }
  }
  // Sliding into the infected bowls them over.
  if(player.slide>0){
   for(const a of foesAhead(1.7,.2))if(!slid.has(a)){slid.add(a);hooks.hurt(a,1,ahead(),{knock:11,stun:1.5});hooks.shake(.15)}
  }else slid.clear()
  if(player.hook){
   rope.visible=true
   const points=rope.geometry.attributes.position
   points.setXYZ(0,player.p.x+Math.cos(player.yaw)*.3,player.p.y+1.1,player.p.z-Math.sin(player.yaw)*.3)
   const a=player.hook.anchor;points.setXYZ(1,a.x,a.y,a.z);points.needsUpdate=true
  }else rope.visible=false
  cratesTick(dt)
  nightTick(dt,day,safe)
 }
 function place(){
  sail.visible=!!player.gliding
  if(sail.visible){sail.position.copy(camera.position);sail.rotation.set(0,player.yaw,Math.sin(clock*2.3)*.035)}
 }
 const near=()=>towers.find(o=>!o.owner&&onTop(o))
 return {
  towers,grapple,kick,tick,place,begin,
  // Around a restarted tower, at its foot or on its deck, the infected keep out.
  safe:p=>towers.some(o=>o.owner&&Math.hypot(p.x-o.x,p.z-o.z)<10&&(p.y<STREET+4||Math.abs(p.y-STREET-HEIGHT)<2)),
  block(p){
   for(const o of towers){
    if(!o.owner||p.y>STREET+3)continue
    const dx=p.x-o.x,dz=p.z-o.z,d=Math.hypot(dx,dz)
    if(d<10&&d>.01){p.x=o.x+dx/d*10;p.z=o.z+dz/d*10}
   }
  },
  get button(){const o=near();return o?'風車を起動':''},
  press(){const o=near();if(o)restart(o)},
  scream(){if(!hunt)heat+=30},
  reset(){
   if(hunt){hunt=null;crowd.calm()}
   heat=-20;player.hook=null;player.gliding=false;rope.visible=sail.visible=false
  },
  show(v){root.visible=v;if(!v){rope.visible=sail.visible=false}},
  marks(){
   return [...towers.map(o=>({x:o.x,z:o.z,kind:'tower',color:o.owner?'#'+FACTIONS[o.owner].color.toString(16).padStart(6,'0'):'#ffffff'})),
    ...cases.map(c=>({x:c.group.position.x,z:c.group.position.z,kind:'case',color:'#35ff9a'})),
    ...(drop?[{x:drop.group.position.x,z:drop.group.position.z,kind:'drop',color:'#ff4d2e'}]:[])]
  },
  data:()=>({owners:Object.fromEntries(towers.filter(o=>o.owner).map(o=>[o.id,o.owner])),got,bonus}),
  load(d){
   if(!d)return
   got=d.got||0;bonus={hp:d.bonus?.hp||0,wind:d.bonus?.wind||0}
   for(const o of towers){const s=d.owners?.[o.id];o.owner=FACTIONS[s]?s:null;dress(o)}
  },
  get level(){return hunt?.level||0},get night(){return wasNight},get cases(){return cases},get drop(){return drop},get got(){return got},
  get hearts(){return bonus.hp*20},get wind(){return 1+bonus.wind*.14},get might(){return 1+held('guard')*.08},
  hasten(){dropWait=0}
 }
}
