import * as T from 'three'
import {blocks} from './city'
import {model,dim} from './gear'
import {TYPES} from './breeds'

const {smoothstep}=T.MathUtils
// Draw the player's glove and the equipped weapon in camera space.
function prop(camera){
 const arm=new T.Group(),club=new T.Group()
 arm.add(club);camera.add(arm)
 const dark=dim(new T.MeshStandardMaterial({color:0x262324,roughness:.66}))
 const fabric=dim(new T.MeshStandardMaterial({color:0x384451,roughness:.88}))
 const oval=new T.SphereGeometry(1,12,9)
 function add(m,x,y,z){const mesh=new T.Mesh(oval,m);mesh.position.set(x,y,z);arm.add(mesh);return mesh}
 const sleeve=add(fabric,.067,-.085,.165)
 sleeve.scale.set(.074,.075,.254);sleeve.rotation.set(.48,.34,0)
 add(dark,0,0,0).scale.set(.072,.08,.058)
 for(let i=0;i<4;i++)add(i===0?fabric:dark,-.022,i*.033-.046,-.032).scale.set(.055,.019,.034)
 add(fabric,-.046,.034,.008).scale.set(.034,.035,.055)
 let shown=''
 function hold(w){
  const key=w.type+':'+w.mat+':'+w.grade
  if(key===shown)return
  shown=key;club.clear();club.add(model(w.type,w.mat,undefined,w.grade))
 }
 return {hold,pose(t,show,phase,kind='melee',busy=false){
  arm.visible=show
  if(!show)return
  // A phone held upright is narrow: bring the hand in and stand the weapon up so it can be seen.
  const narrow=Math.max(0,Math.min(1,(1.1-camera.aspect)/.65))
  club.scale.setScalar(1-(kind==='melee'||kind==='sweep'?.36:.16)*narrow)
  const bob=.009*Math.sin(phase),kick=Math.max(0,1-t/.2),shake=busy?Math.sin(performance.now()*.09)*.012:0
  if(kind==='gun'||kind==='spray'||kind==='saw'||kind==='rocket'){
   arm.position.set(.23-.11*narrow+shake,-.25+bob-shake,-.46+(kind==='gun'||kind==='rocket'?kick*.08:busy?-.08:0))
   club.rotation.set(-Math.PI/2+(kind==='gun'||kind==='rocket'?kick*.3:kind==='saw'?.52:0),kind==='saw'?.34+shake*9:.04,0)
   return
  }
  if(kind==='bow'){arm.position.set(.19-.07*narrow,-.21+bob,-.55+kick*.06);club.rotation.set(0,.42,-.24);return}
  if(kind==='throw'){
   const out=smoothstep(t,0,.18),back=smoothstep(t,.3,.51)
   arm.position.set(.3-.15*narrow,-.28+bob+.2*(out-back),-.45-.3*(out-back));club.rotation.set(-.3-1.6*(out-back),0,-.2);return
  }
  const wind=smoothstep(t,0,.105),strike=smoothstep(t,.105,.24),back=smoothstep(t,.265,.51)
  const arc=strike-back,guard=wind-back
  const wide=kind==='sweep'?1.8:1
  arm.position.set(.34-.19*narrow+.09*guard*(1-.6*narrow)-.32*arc*wide*(1-.5*narrow),-.32-.025*narrow+.12*guard-.076*arc+bob,-.44-.08*narrow-.16*arc)
  club.rotation.set(-.63-.29*arc*wide,0,-.37+.22*narrow-.7*guard+2.73*arc*(kind==='sweep'?1.15:1))
 }}
}

function spray(scene){
 const pool=[],q=new T.Object3D(),axis=new T.Vector3(0,1,0)
 const glow={spark:[6,2,.23],zap:[.6,3,6],venom:[.7,5,.15],ice:[2.4,4.5,6]}
 for(const kind of ['spark','blood','zap','venom','ice']){
  const n=kind==='blood'?160:60
  const material=kind==='blood'?new T.MeshStandardMaterial({color:0x76090b,emissive:0x400304,roughness:.5}):new T.MeshBasicMaterial({color:new T.Color(...glow[kind])})
  const mesh=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),material,n)
  mesh.count=0;mesh.frustumCulled=false;scene.add(mesh)
  pool.push({kind,mesh,next:0,parts:Array.from({length:n},()=>({p:new T.Vector3(),v:new T.Vector3(),life:0}))})
 }
 function burst(kind,origin,count,speed=3){
  const set=pool.find(s=>s.kind===kind)
  for(let i=0;i<count;i++){
   const a=set.parts[set.next++%set.parts.length]
   a.p.copy(origin)
   a.v.set(Math.random()*2-1,Math.random()*1.6-.4,Math.random()*2-1).multiplyScalar(speed)
   a.life=.25+Math.random()*.45
   a.r=kind==='blood'?.008+Math.random()*.028:.008
   a.p.addScaledVector(a.v,.03)
  }
 }
 // Explosion fireball.
 const ball=new T.Mesh(new T.IcosahedronGeometry(1,2),new T.MeshBasicMaterial({color:new T.Color(7,2.4,.3),transparent:true,blending:T.AdditiveBlending,depthWrite:false}))
 ball.visible=false;scene.add(ball)
 let fire=0
 function boom(at){ball.position.copy(at);fire=.35;burst('spark',at,30,9)}
 function tick(dt){
  fire=Math.max(0,fire-dt);ball.visible=fire>0
  if(fire){ball.scale.setScalar(.4+(1-fire/.35)*3);ball.material.opacity=fire/.35}
  for(const {mesh,kind,parts} of pool){
   mesh.count=0
   for(const a of parts){
    a.life-=dt
    if(a.life<=0)continue
    a.v.y-=dt*11;a.p.addScaledVector(a.v,dt)
    q.position.copy(a.p)
    q.quaternion.setFromUnitVectors(axis,a.v.clone().normalize())
    q.scale.set(a.r,a.r*(kind==='blood'?2.1:6),a.r).multiplyScalar(Math.min(1,a.life*8))
    q.updateMatrix()
    mesh.setMatrixAt(mesh.count++,q.matrix)
   }
   mesh.instanceMatrix.needsUpdate=true
  }
 }
 return {tick,burst,boom}
}

function clearPath(a,b){
 const ray=new T.Ray(a,b.clone().sub(a).normalize()),box=new T.Box3(),point=new T.Vector3()
 for(const o of blocks){
  if(o.Y<=Math.min(a.y,b.y)||o.z>Math.max(a.z,b.z)||o.Z<Math.min(a.z,b.z))continue
  box.min.set(o.x,o.y,o.z);box.max.set(o.X,o.Y,o.Z)
  if(ray.intersectBox(box,point)&&point.distanceTo(a)<a.distanceTo(b))return false
 }
 return true
}

export function combat(scene,camera,crowd,player,sound,hooks){
 const {pose,hold}=prop(camera),fx=spray(scene)
 let t=1,freeze=0,flash=0,queue=0,readied=0,slowmo=0,leeched=0
 function request(){queue=.18}
 const girth=foe=>TYPES[foe.type]?.girth||0,tall=foe=>Math.max(1,TYPES[foe.type]?.size||1)
 const chest=foe=>{const c=foe.p.clone();c.y+=foe.type==='crawler'?.45:1.25*tall(foe);return c}

 // Every way of hurting an enemy goes through here: swings, chains, blasts, vehicles.
 function hurt(foe,damage,dir,{knock=3.3,stun=.65,cut=false,blast=false,ally=false,quiet=false}={}){
  if(foe.dead)return false
  // The runner's own blows can be strengthened or critical; soldiers' are not.
  const own=ally?null:hooks.boost?.()
  if(own)damage*=own.power
  foe.stun=stun;foe.hp-=damage
  if(!ally)hooks.hit?.(foe,damage,own?.crit,quiet)
  foe.kick.copy(dir).setY(0).normalize().multiplyScalar(knock*(TYPES[foe.type]?.push??1))
  const at=chest(foe).addScaledVector(dir,-.18)
  fx.burst('blood',at,ally?6:14)
  if(foe.hp>0)return false
  foe.dead=true;foe.stun=Math.min(.65,stun)
  const mode=blast||foe.type==='bloater'||foe.type==='exploder'?'explode':cut||knock>12?'dismember':Math.random()<.35?'dismember':'topple'
  crowd.die(foe,mode,dir,knock)
  fx.burst('blood',at,mode==='topple'?26:60,4.5)
  // A soldier's kill still pays out, without stopping the world for it.
  if(!ally&&!quiet)slowmo=own?.crit?.4:.22
  hooks.loot(foe,ally)
  sound(120,30,ally||quiet?.2:.5,ally||quiet?.1:.3)
  // Its sac goes off, taking whatever stands close.
  if(foe.type==='exploder'){explode(at,.8);hooks.burst?.(at)}
  return true
 }
 function explode(at,power=1){
  fx.boom(at);sound(90,20,.7,.5);sound(300,30,.5,.3)
  for(const foe of crowd.agents){
   if(foe.dead||foe.p.distanceTo(at)>4.5*Math.sqrt(power))continue
   hurt(foe,6*power,foe.p.clone().sub(at),{knock:9,stun:1,blast:true})
  }
 }
 // One blow from the weapon in hand, with whatever is fused to it.
 function strike(foe,s,dir,stun=s.stun){
  if(foe.dead)return
  const killed=hurt(foe,s.dmg,dir,{knock:s.knock,stun,cut:s.cut})
  if(killed&&s.gold)hooks.gold?.(s.gold)
  if(s.drain&&leeched<=0){leeched=.35;hooks.leech?.(s.drain)}
  if(s.ice){fx.burst('ice',chest(foe),16,2.6);if(!foe.dead)foe.kick.setScalar(0)}
  if(s.dot&&!foe.dead)foe.burn={dps:s.dot[0],left:s.dot[1],wait:.3,look:s.dot[2]}
  if(s.zap)shock(foe,s.zap)
  if(s.splash){
   fx.burst('spark',chest(foe),14,6)
   for(const o of crowd.agents)if(o!==foe&&!o.dead&&o.p.distanceTo(foe.p)<3)hurt(o,s.dmg*s.splash,o.p.clone().sub(foe.p),{knock:7,stun:.9})
  }
 }
 function land(best,front){
  const s=hooks.stats()
  if(s.boom)explode(chest(best),s.boom)
  strike(best,s,front)
  hooks.wear()
 }
 // Fire, poison and bleeding keep on hurting.
 function smoulder(dt){
  leeched-=dt
  for(const foe of crowd.agents){
   const b=foe.burn
   if(!b)continue
   if(foe.dead){foe.burn=null;continue}
   b.left-=dt;b.wait-=dt
   if(b.wait<=0){
    b.wait=.5;fx.burst(b.look,chest(foe),6,1.6)
    hurt(foe,b.dps*.5,foe.p.clone().sub(player.p),{knock:0,stun:foe.stun,quiet:true})
   }
   if(b.left<=0)foe.burn=null
  }
 }
 // Arrows, nails and shot: a short bright streak from the muzzle.
 const streaks=Array.from({length:10},()=>{
  const line=new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(),new T.Vector3()]),new T.LineBasicMaterial({color:new T.Color(6,4,1),transparent:true}))
  line.visible=false;line.frustumCulled=false;scene.add(line);return {line,life:0}
 })
 let streak=0
 function trace(from,to){const s=streaks[streak++%streaks.length];s.line.geometry.setFromPoints([from,to]);s.life=.09;s.line.visible=true}
 const eye=new T.Vector3(),aim=new T.Vector3()
 // How far off the line of sight an enemy is, and how far along it.
 function sighted(foe){
  let best={off:1e9,along:0,at:null}
  for(const h of [1.55*tall(foe),1.15*tall(foe),.6*tall(foe),.3]){
   const c=foe.p.clone();c.y+=h
   const v=c.clone().sub(eye),along=v.dot(aim)
   if(along<0)continue
   const off=v.addScaledVector(aim,-along).length()
   if(off<best.off)best={off,along,at:c}
  }
  return best
 }
 function shoot(s){
  camera.getWorldPosition(eye);camera.getWorldDirection(aim)
  const muzzle=camera.localToWorld(new T.Vector3(.18,-.17,-.75)),assist=player.assist?1:.5
  let hits=[]
  for(const foe of crowd.agents){
   if(foe.dead)continue
   const {off,along,at}=sighted(foe)
   if(!at||along>s.reach)continue
   const room=(s.cone?along*s.cone+.5:.45+along*.04*assist)+girth(foe)
   if(off<room&&clearPath(eye,at))hits.push({foe,along,at})
  }
  hits.sort((a,b)=>a.along-b.along)
  if(!s.cone&&!s.pierce)hits=hits.slice(0,1)
  if(s.cone){for(let i=0;i<6;i++)trace(muzzle,eye.clone().addScaledVector(aim,s.reach*.8).add(new T.Vector3(Math.random()-.5,Math.random()-.5,Math.random()-.5).multiplyScalar(4)));fx.burst('spark',muzzle,8,3)}
  else if(s.pierce){trace(muzzle,eye.clone().addScaledVector(aim,s.reach));for(let i=1;i<24;i++)fx.burst('zap',eye.clone().addScaledVector(aim,i*1.3),2,1.5)}
  else trace(muzzle,hits[0]?.at??eye.clone().addScaledVector(aim,Math.min(30,s.reach)))
  for(const h of hits){if(s.boom)explode(h.at,s.boom);strike(h.foe,s,aim.clone())}
  if(hits.length){flash=.1}
  if(s.cone||s.pierce){sound(90,25,.35,.4);sound(s.pierce?1800:600,80,.15,.2)}else if(s.kind==='bow')sound(500,160,.18,.14);else sound(700,120,.07,.12)
 }
 function shock(from,power=1.5){
  fx.burst('zap',chest(from),16,4)
  for(const foe of crowd.agents){
   if(foe===from||foe.dead||foe.p.distanceTo(from.p)>5)continue
   fx.burst('zap',chest(foe),10,3);hurt(foe,power,foe.p.clone().sub(from.p),{knock:1,stun:1.4})
  }
  sound(1600,200,.25,.12)
 }
 // Chainsaw and flamethrower work for as long as the button is held.
 function grind(s){
  const front=new T.Vector3(-Math.sin(player.yaw),0,-Math.cos(player.yaw))
  const flame=s.kind==='spray'
  if(flame){
   camera.getWorldPosition(eye);camera.getWorldDirection(aim)
   const long=Math.round(s.reach*.85)
   for(let i=1;i<=long;i++)fx.burst('spark',eye.clone().addScaledVector(aim,i*s.reach/(long+.5)).add(new T.Vector3(0,-.25,0)),3,.6+i*.45)
   sound(130+Math.random()*60,60,.12,.09)
  }else sound(95+Math.random()*25,80,.11,.13)
  let any=false
  for(const foe of crowd.agents){
   if(foe.dead||Math.abs(foe.p.y-player.p.y)>1.8)continue
   const diff=foe.p.clone().sub(player.p).setY(0),d=diff.length()
   if(d>s.reach+girth(foe)||diff.normalize().dot(front)<(flame?.85:.55)&&d>.7)continue
   any=true
   strike(foe,s,front,s.ice||(flame?.3:.45))
   if(s.boom)explode(chest(foe),s.boom)
   if(!flame)break
  }
  if(any)flash=.05
  return any
 }
 // Fire bottles and bombs fly in an arc.
 const thrown=[],fires=[]
 function lob(type,s){
  camera.getWorldPosition(eye);camera.getWorldDirection(aim)
  // A rocket flies straight; everything else is thrown in an arc.
  const rocket=s.kind==='rocket'
  const mesh=rocket?new T.Group():model(type,null,undefined,s.grade);if(rocket){const shell=new T.Mesh(new T.ConeGeometry(.11,.45,8),new T.MeshBasicMaterial({color:new T.Color(5,1.4,.3)}));shell.rotation.x=Math.PI;mesh.add(shell)}mesh.traverse(o=>{if(o.material){o.material=o.material.clone();o.material.onBeforeCompile=()=>{}}})
  mesh.scale.setScalar(1.2);scene.add(mesh)
  const p=eye.clone().addScaledVector(aim,.6)
  thrown.push({rocket,effect:s.fx,dmg:s.dmg,knock:s.knock,mesh,p,v:aim.clone().multiplyScalar(rocket?32:15).add(new T.Vector3(0,rocket?0:3.2,0)),age:0})
  if(rocket){sound(160,40,.4,.3);fx.burst('spark',p,14,4)}else sound(300,90,.2,.12)
 }
 function fly(dt){
  for(let i=thrown.length-1;i>=0;i--){
   const o=thrown[i];o.age+=dt;if(!o.rocket)o.v.y-=16*dt
   const next=o.p.clone().addScaledVector(o.v,dt)
   const foe=crowd.agents.find(a=>!a.dead&&Math.hypot(a.p.x-next.x,a.p.z-next.z)<.7+girth(a)&&next.y>a.p.y&&next.y<a.p.y+2*tall(a))
   const solid=blocks.some(b=>next.x>b.x&&next.x<b.X&&next.z>b.z&&next.z<b.Z&&next.y>b.y&&next.y<b.Y)
   if(foe||solid||o.age>3||next.y<-40){
    scene.remove(o.mesh);thrown.splice(i,1)
    if(o.effect==='blast')explode(o.p,o.dmg/6)
    else if(o.effect==='fire'){const power=o.dmg/2;fires.push({p:o.p.clone(),life:6*power,wait:0,power});sound(900,100,.3,.2);fx.boom(o.p)}
    else if(foe){hurt(foe,o.dmg,o.v.clone(),{knock:o.knock});sound(240,60,.12,.2)}
    continue
   }
   o.p.copy(next);o.mesh.position.copy(next)
   if(o.rocket){o.mesh.quaternion.setFromUnitVectors(new T.Vector3(0,-1,0),o.v.clone().normalize());fx.burst('spark',next,3,1.2)}else o.mesh.rotation.x+=dt*9
  }
  for(let i=fires.length-1;i>=0;i--){
   const f=fires[i];f.life-=dt;f.wait-=dt
   if(f.life<=0){fires.splice(i,1);continue}
   const at=f.p.clone().add(new T.Vector3((Math.random()-.5)*4,0,(Math.random()-.5)*4))
   fx.burst('spark',at,2,1.4)
   if(f.wait>0)continue
   f.wait=.4
   for(const foe of crowd.agents)if(!foe.dead&&foe.p.distanceTo(f.p)<3.2)hurt(foe,.9*f.power,foe.p.clone().sub(f.p),{knock:.6,stun:.5})
  }
  for(const s of streaks){if(s.life>0&&(s.life-=dt)<=0)s.line.visible=false}
 }
 let working=false,kind='melee'
 function tick(dt,safe){
  if(slowmo>0){slowmo-=dt;dt*=.35}
  const held=Math.min(freeze,dt)
  freeze-=held;dt-=held
  flash=Math.max(0,flash-dt);readied=Math.max(0,readied-dt)
  const blocked=player.climb||player.ride||player.tumble||player.cling||safe
  const s=hooks.stats(),pressing=hooks.held()
  kind=s.kind;working=false
  if(s.auto&&pressing&&!blocked){queue=.1;working=true}
  if(queue>0&&!blocked&&t>=.51&&player.energy>=s.cost/(player.vigor||1)){
   player.energy-=s.cost/(player.vigor||1);t=queue=0;readied=2.3
   if(s.kind==='melee'||s.kind==='sweep')sound(210,49,.21,.085)
   else if(s.kind==='throw'||s.kind==='rocket'){lob(hooks.weapon().type,s);hooks.wear()}
   else if(s.kind==='gun'||s.kind==='bow'){shoot(s);if(s.kick){flash=Math.max(flash,.075)}hooks.wear()}
   else if(grind(s))hooks.wear()
   else if(s.kind==='spray')hooks.wear()
  }
  queue=Math.max(0,queue-dt)
  const before=t;t+=dt*.51/s.cool
  if((s.kind==='melee'||s.kind==='sweep')&&!blocked&&before<.184&&t>=.184){
   const front=new T.Vector3(-Math.sin(player.yaw),0,-Math.cos(player.yaw))
   const source=player.p.clone();source.y+=player.height*.8
   let best,score=Infinity;const caught=[]
   for(const foe of crowd.agents){
    if(foe.dead||Math.abs(foe.p.y-player.p.y)>1.45)continue
    const diff=foe.p.clone().sub(player.p),d=diff.length()
    if(d>s.reach+girth(foe))continue
    const facing=diff.normalize().dot(front)
    const wide=s.kind==='sweep'
    if(facing<(wide?.05:.43)||!wide&&d-facing>score)continue
    if(!clearPath(source,chest(foe)))continue
    if(wide)caught.push(foe)
    if(d-facing<score){best=foe;score=d-facing}
   }
   if(best){
    freeze=.068;flash=.18;t=.184
    // A wide swing catches everything in front.
    for(const foe of caught)if(foe!==best)strike(foe,s,front)
    land(best,front)
    sound(146,28,.16,.38);sound(880,290,.095,.065)
   }
  }
  smoulder(dt);fx.tick(dt);fly(dt)
  document.querySelector('#dot').classList.toggle('hit',flash>.065)
  return dt
 }
 function draw(){
  const free=!player.deep&&!player.ride&&!player.climb&&!player.tumble&&!player.cling&&!hooks.busy()
  hold(hooks.weapon())
  pose(t,free&&(kind!=='melee'&&kind!=='sweep'||readied>0||crowd.agents.some(a=>!a.dead&&a.p.distanceTo(player.p)<4.7)),player.stride,kind,working)
  camera.rotation.z+=flash*.26
  camera.rotation.x-=flash*.16
 }
 function reset(){document.querySelector('#dot').classList.remove('hit');queue=freeze=flash=readied=slowmo=0;t=1;fx.tick(1);pose(1,false,0)
  for(const o of thrown)scene.remove(o.mesh);thrown.length=fires.length=0;for(const s of streaks){s.life=0;s.line.visible=false}}
 function show(){readied=2.3}
 return {tick,request,draw,reset,hurt,explode,show,get frozen(){return freeze>0},get swinging(){return t<.5}}
}
