// Driving: a handle and pedals for cars, bikes, trucks, balloons, helicopters and planes.
import * as T from 'three'
import {blocks} from './city'
import {STREET,BOUNDS} from './world'
import {rideModel,disposeRide} from './ride-models'
import {TYPES} from './breeds'

const GRADE=['poor','std','rich']
// Per grade where listed. speed m/s, len and width of the part that bumps into things, hurt: share of a claw that reaches the driver.
export const RIDES={
 bike:{label:'バイク',kind:'ground',names:['ボロ自転車','オートバイ','黄金の大型バイク'],price:[15,40,110],speed:[10,19,28],accel:[5,10,16],turn:[2.5,2.6,2.7],
  width:[.7,.8,.9],len:[1.8,2.1,3],high:[1.4,1.5,1.6],hurt:[1,.8,.5],ram:[.5,.8,1.3],cam:[4.2,4.6,5.4]},
 car:{label:'車',kind:'ground',names:['ポンコツ車','乗用車','黄金の超高級リムジン'],price:[30,70,180],speed:[11,20,29],accel:[4,9,14],turn:[1.7,2,2],
  width:[1.7,2,2.2],len:[3,3.8,6.2],high:[1.6,1.6,1.8],hurt:[.7,.35,0],ram:[.8,1.2,2],cam:[6,6.4,8.6]},
 truck:{label:'大型トラック',kind:'ground',names:['荷車トラック','トラック','移動要塞'],price:[50,120,300],speed:[8,15,21],accel:[3,6,9],turn:[1.4,1.5,1.5],
  width:[2,2.4,2.9],len:[3.8,5.8,7.6],high:[2.1,2.8,3.4],hurt:[.6,.2,0],ram:[1.4,2.4,5],cam:[7,9,11.5]},
 balloon:{label:'気球',kind:'balloon',names:['つぎはぎ気球','熱気球','豪華飛行船'],price:[40,100,260],speed:[3.5,6,13],accel:[2,3,5],turn:[.7,.9,1],climb:[2.5,4,6.5],
  width:[1.4,1.8,2.6],len:[1.4,1.8,5],high:[2.4,2.6,3],hurt:[.5,.3,0],ram:[.3,.5,1],cam:[9,11.5,16]},
 heli:{label:'ヘリコプター',kind:'heli',names:['手作りジャイロ','ヘリコプター','王室専用ヘリ'],price:[70,170,400],speed:[11,20,28],accel:[4,8,12],turn:[1.5,1.8,2],climb:[3,6,9],
  width:[1.5,1.9,2.4],len:[2.4,3.4,5],high:[2.4,2.6,3.4],hurt:[.8,.4,0],ram:[.6,1,1.6],cam:[7,8.5,11]},
 plane:{label:'飛行機',kind:'plane',names:['木と布の飛行機','プロペラ機','黄金ジェット'],price:[80,190,450],speed:[17,26,34],accel:[5,8,12],turn:[1.1,1.3,1.4],climb:[4,7,11],lift:[8,10,11],
  width:[1.4,1.4,1.9],len:[3.2,4.6,8],high:[2.4,2.2,2.6],hurt:[.8,.3,0],ram:[1,1.6,3],cam:[8.5,10,13]}
}
const CEILING=STREET+90

export function rides(scene,camera,player,crowd,hooks){
 const garage=new Map(),owned=new Set(),input={wheel:0,held:new Set()}
 let driving=null,grade='std',look=0,lastYaw=0,view='chase',engine=0,clock=0
 const index=()=>GRADE.indexOf(grade)
 const spec=(v,key)=>RIDES[v.type][key][GRADE.indexOf(v.grade)]

 // ---- the handle and pedals ----
 const panel=document.createElement('div');panel.id='drive';panel.hidden=true
 panel.innerHTML=`<div id="handle" aria-label="ハンドル"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="42"/><circle cx="50" cy="50" r="12"/><path d="M38 52L9 46M62 52l29-6M50 62v30"/><path class="top" d="M50 3v12"/></svg></div>
<button type="button" data-d="gas">アクセル</button><button type="button" data-d="brake">ブレーキ<small>バック</small></button>
<button type="button" data-d="up">▲<small>上昇</small></button><button type="button" data-d="down">▼<small>下降</small></button>
<button type="button" data-d="exit">降りる</button><button type="button" data-d="view">視点</button>`
 document.body.append(panel)
 const handle=panel.firstElementChild,art=handle.firstElementChild
 let grip=null,angle=0,lastX=0
 const bearing=e=>{const r=handle.getBoundingClientRect();return {a:Math.atan2(e.clientY-r.top-r.height/2,e.clientX-r.left-r.width/2),d:Math.hypot(e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2)/r.width}}
 handle.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();grip=e.pointerId;angle=bearing(e).a;lastX=e.clientX;handle.setPointerCapture?.(e.pointerId)})
 handle.addEventListener('pointermove',e=>{
  if(e.pointerId!==grip)return
  const {a,d}=bearing(e)
  // Turn it round like a real wheel; near the middle a sideways drag works too.
  let turn=d>.22?Math.atan2(Math.sin(a-angle),Math.cos(a-angle)):(e.clientX-lastX)/60
  angle=a;lastX=e.clientX
  input.wheel=T.MathUtils.clamp(input.wheel+turn/1.9,-1,1)
 })
 for(const type of ['pointerup','pointercancel','lostpointercapture'])handle.addEventListener(type,e=>{if(e.pointerId===grip)grip=null})
 const fingers=new Map()
 panel.addEventListener('pointerdown',e=>{
  const b=e.target.closest('button[data-d]')
  if(!b)return
  e.preventDefault();e.stopPropagation()
  const d=b.dataset.d
  if(d==='exit')return leave()
  if(d==='view')return flip()
  fingers.set(e.pointerId,d);input.held.add(d);b.classList.add('on');b.setPointerCapture?.(e.pointerId)
 })
 function lifted(e){
  const d=fingers.get(e.pointerId)
  if(!d)return
  fingers.delete(e.pointerId)
  if(![...fingers.values()].includes(d)){input.held.delete(d);panel.querySelector(`[data-d=${d}]`).classList.remove('on')}
 }
 for(const type of ['pointerup','pointercancel','lostpointercapture'])panel.addEventListener(type,lifted)
 function release(){
  fingers.clear();input.held.clear();input.wheel=0;grip=null
  panel.querySelectorAll('.on').forEach(b=>b.classList.remove('on'))
 }
 const flip=()=>{view=view==='chase'?'seat':'chase';player.pitch=view==='chase'?-.14:-.08}

 // ---- bumping into the city ----
 let near=[]
 const gather=v=>{near=blocks.filter(b=>!b.soft&&b.X>v.p.x-22&&b.x<v.p.x+22&&b.Z>v.p.z-22&&b.z<v.p.z+22)}
 // Circles along the length of the body, as small square boxes.
 function points(v,x,z,yaw){
  const r=spec(v,'width')/2,reach=Math.max(0,spec(v,'len')/2-r),fx=-Math.sin(yaw),fz=-Math.cos(yaw)
  const n=Math.ceil(reach/Math.max(.5,r))
  const out=[]
  for(let i=-n;i<=n;i++){const o=n?reach*i/n:0;out.push([x+fx*o,z+fz*o])}
  return out
 }
 function blocked(v,x,y,z,yaw,step){
  const r=spec(v,'width')/2,h=spec(v,'high')
  for(const [cx,cz] of points(v,x,z,yaw))for(const b of near)if(b.Y>y+step&&b.y<y+h&&cx+r>b.x&&cx-r<b.X&&cz+r>b.z&&cz-r<b.Z)return true
  return false
 }
 function floorUnder(v,x,y,z,yaw,step){
  const r=spec(v,'width')*.3
  let top=-Infinity
  for(const [cx,cz] of points(v,x,z,yaw))for(const b of near)if(b.Y<=y+step&&b.Y>top&&cx+r>b.x&&cx-r<b.X&&cz+r>b.z&&cz-r<b.Z)top=b.Y
  return top
 }

 function drive(v,dt,occupied){
  const kind=RIDES[v.type].kind,held=occupied?input.held:new Set(),keys=occupied?hooks.keys:{}
  const gas=held.has('gas')||keys.KeyW,brake=held.has('brake')||keys.KeyS
  const up=held.has('up')||keys.Space,down=held.has('down')||keys.KeyC
  const key=occupied?(keys.KeyD?1:0)-(keys.KeyA?1:0):0
  const want=T.MathUtils.clamp((occupied?input.wheel:0)+key,-1,1)
  v.steer+=(want-v.steer)*Math.min(1,dt*9)
  gather(v)
  const top=spec(v,'speed'),accel=spec(v,'accel'),floor=floorUnder(v,v.p.x,v.p.y,v.p.z,v.yaw,.7)
  const airborne=v.p.y>floor+.25
  // Pedals.
  if(gas)v.speed=Math.min(top,v.speed+accel*dt*(v.speed<0?2.5:1))
  else if(brake)v.speed=Math.max(kind==='plane'?(airborne?spec(v,'lift')*.9:0):-top*.3,v.speed-accel*dt*(v.speed>0?2.2:1))
  else v.speed*=Math.exp(-dt*(!occupied?3:kind==='plane'?(airborne?.06:.5):airborne&&kind==='ground'?.1:.7))
  if(!gas&&!brake&&Math.abs(v.speed)<.05)v.speed=0
  // The handle.
  const bite=kind==='ground'?T.MathUtils.clamp(v.speed/5,-1,1):kind==='plane'?Math.min(1,Math.abs(v.speed)/8):1
  if(bite&&v.steer){
   const yaw=v.yaw-v.steer*spec(v,'turn')*bite*dt
   if(!blocked(v,v.p.x,v.p.y,v.p.z,yaw,.7)||blocked(v,v.p.x,v.p.y,v.p.z,v.yaw,.7))v.yaw=yaw
  }
  // Up and down.
  if(kind==='ground')v.vy-=22*dt
  else if(kind==='plane'){
   if(v.speed>=spec(v,'lift'))v.vy+=((up?spec(v,'climb'):down?-spec(v,'climb'):0)-v.vy)*Math.min(1,dt*3)
   else v.vy=Math.max(-8,v.vy-7*dt)
  }else v.vy+=((up?spec(v,'climb'):down?-spec(v,'climb'):occupied?0:-3)-v.vy)*Math.min(1,dt*2)
  if(v.p.y>=CEILING&&v.vy>0)v.vy=0
  let y=v.p.y+v.vy*dt
  if(v.vy>0&&blocked(v,v.p.x,y,v.p.z,v.yaw,.05)&&!blocked(v,v.p.x,v.p.y,v.p.z,v.yaw,.05)){v.vy=0;y=v.p.y}
  const rest=floorUnder(v,v.p.x,v.p.y,v.p.z,v.yaw,kind==='ground'?.7:.3)
  if(y<=rest){y=rest;v.vy=0}
  v.p.y=y
  // Forward, sliding along whatever is in the way.
  const step=kind==='ground'?.7:.12,dx=-Math.sin(v.yaw)*v.speed*dt,dz=-Math.cos(v.yaw)*v.speed*dt
  if(dx||dz){
   const stuck=blocked(v,v.p.x,v.p.y,v.p.z,v.yaw,step)
   const free=(x,z)=>stuck||!blocked(v,x,v.p.y,z,v.yaw,step)
   if(free(v.p.x+dx,v.p.z+dz)){v.p.x+=dx;v.p.z+=dz}
   else{
    const fast=Math.abs(v.speed)
    if(free(v.p.x+dx,v.p.z)){v.p.x+=dx;v.speed*=Math.exp(-dt*3)}
    else if(free(v.p.x,v.p.z+dz)){v.p.z+=dz;v.speed*=Math.exp(-dt*3)}
    else v.speed*=-.25
    if(fast>9&&occupied&&Math.abs(v.speed)<fast*.5)hooks.sound(90,30,.25,.3)
   }
   // Climb the ledge just driven onto.
   if(kind==='ground'){const lip=floorUnder(v,v.p.x,v.p.y,v.p.z,v.yaw,.7);if(lip>v.p.y)v.p.y=lip}
  }
  v.p.x=T.MathUtils.clamp(v.p.x,BOUNDS.x0,BOUNDS.x1);v.p.z=T.MathUtils.clamp(v.p.z,BOUNDS.z0,BOUNDS.z1)
  if(v.p.y<STREET-25){v.p.y=STREET+1;v.p.x=Math.round((v.p.x-12)/24)*24+12;v.vy=v.speed=0}
  if(occupied)plough(v)
 }
 // Running infected over, and holding them outside the bodywork.
 function plough(v){
  const fx=-Math.sin(v.yaw),fz=-Math.cos(v.yaw),half=spec(v,'len')/2+.35,side=spec(v,'width')/2+.35,fast=Math.abs(v.speed)
  for(const foe of crowd.agents){
   if(foe.dead||foe.p.y>v.p.y+spec(v,'high')||foe.p.y+1.7<v.p.y)continue
   const dx=foe.p.x-v.p.x,dz=foe.p.z-v.p.z
   if(Math.abs(dx)>9||Math.abs(dz)>9)continue
   const big=TYPES[foe.type]?.girth||0,along=dx*fx+dz*fz,across=dx*-fz+dz*fx
   if(Math.abs(along)>half+big||Math.abs(across)>side+big)continue
   if(fast>3.5){
    if(foe.stun>0)continue
    hooks.hurt(foe,fast*.3*spec(v,'ram'),new T.Vector3(fx,0,fz).multiplyScalar(Math.sign(v.speed)),{knock:fast*1.1,stun:.8,blast:fast>20})
    v.speed*=1-.12/spec(v,'ram')
   }else{
    const out=(side+big-Math.abs(across))*(across<0?-1:1)
    foe.p.x+=-fz*out;foe.p.z+=fx*out
   }
  }
 }

 function show(v,dt){
  const {model}=v,kind=RIDES[v.type].kind,occupied=v===driving
  model.group.position.copy(v.p);model.group.rotation.y=v.yaw
  const flying=kind==='heli'||kind==='plane'
  model.body.rotation.x=flying?T.MathUtils.clamp(kind==='plane'?v.vy*.028:-v.speed*.006,-.3,.3):0
  model.body.rotation.z=flying?-v.steer*(kind==='plane'?.35:.18):v.type==='bike'?-v.steer*.28*Math.min(1,Math.abs(v.speed)/10):0
  for(const s of model.spin){
   if(s.rate==='road')s.g.rotation.x-=v.speed*dt*2.4
   else if(occupied||v.vy<0)s.g.rotation[s.axis]+=dt*(occupied?19+Math.abs(v.speed):6)
  }
  for(const g of model.steer)g.rotation.y=-v.steer*.45
  const burning=occupied&&(kind==='balloon'?input.held.has('up')||!!hooks.keys.Space:input.held.has('gas')||!!hooks.keys.KeyW||kind==='heli')
  for(const {f,len} of model.flames){f.visible=burning;if(burning)f.scale.y=len*(.75+Math.random()*.5)}
  model.rider.visible=occupied&&view==='chase'
 }

 // ---- getting in and out ----
 function nearest(){
  if(driving)return null
  let best=null,score=3.2
  for(const v of garage.values()){
   const fx=-Math.sin(v.yaw),fz=-Math.cos(v.yaw),dx=player.p.x-v.p.x,dz=player.p.z-v.p.z
   const d=Math.hypot(Math.max(0,Math.abs(dx*fx+dz*fz)-spec(v,'len')/2),Math.max(0,Math.abs(dx*-fz+dz*fx)-spec(v,'width')/2),Math.max(0,Math.abs(player.p.y-v.p.y)-2))
   if(d<score){score=d;best=v}
  }
  return best
 }
 function enter(v=nearest()){
  if(!v)return false
  release();driving=v
  Object.assign(player,{ride:null,climb:null,ladder:null,cling:null,slide:0,tumble:0,jump:0,wall:0,onPart:false,fallDamage:0})
  look=0;player.yaw=lastYaw=v.yaw;player.pitch=-.14;view='chase'
  panel.hidden=false;panel.dataset.kind=RIDES[v.type].kind==='ground'?'ground':'air'
  document.body.classList.add('driving')
  hooks.sound(90,160,.4,.18);hooks.toast(spec(v,'names')+' に乗った')
  return true
 }
 function leave(force=false){
  const v=driving
  if(!v)return false
  gather(v)
  const under=floorUnder(v,v.p.x,v.p.y,v.p.z,v.yaw,.7)
  if(!force&&!(v.p.y-under<4)){hooks.toast('着陸してから降りてね（▼で下降）');return false}
  const fx=-Math.sin(v.yaw),fz=-Math.cos(v.yaw),side=spec(v,'width')/2+.9,end=spec(v,'len')/2+.9
  const open=(x,y,z)=>!near.some(b=>x>b.x-.3&&x<b.X+.3&&z>b.z-.3&&z<b.Z+.3&&b.Y>y+.3&&b.y<y+1.7)
  let spot=null
  for(const [a,s] of [[0,-side],[0,side],[-end,0],[end,0],[0,0]]){
   const x=v.p.x+fx*a-fz*s,z=v.p.z+fz*a+fx*s
   let y=-Infinity
   for(const b of near)if(x>b.x-.26&&x<b.X+.26&&z>b.z-.26&&z<b.Z+.26&&b.Y<=v.p.y+1.2&&b.Y>y)y=b.Y
   if(y>v.p.y-5&&open(x,y,z)){spot=[x,y,z];break}
  }
  driving=null;release();v.speed=0
  panel.hidden=true;document.body.classList.remove('driving')
  player.p.set(...(spot||[v.p.x,v.p.y,v.p.z]));player.v.set(0,0,0);player.peak=player.p.y;player.yaw=v.yaw;player.pitch=-.08;player.ground=false
  show(v,0)
  return true
 }

 // ---- making and calling ----
 const id=(type,g)=>type+'.'+g
 // Somewhere flat and clear in front of the runner.
 function park(v){
  const {p,yaw}=player,gap=spec(v,'len')/2+2.2
  for(const turn of [0,.5,-.5,1.2,-1.2,Math.PI/2,-Math.PI/2,Math.PI])for(const far of [gap,gap+3,gap+7]){
   const a=yaw+turn,x=p.x-Math.sin(a)*far,z=p.z-Math.cos(a)*far
   v.p.set(x,p.y,z);gather(v)
   for(const face of [yaw,a+Math.PI/2,a]){
    const y=floorUnder(v,x,p.y,z,face,1.2)
    if(y<p.y-4||blocked(v,x,y,z,face,.3))continue
    v.p.y=y;v.yaw=face;v.speed=v.vy=v.steer=0
    return true
   }
  }
  return false
 }
 function make(type,g){
  const v={type,grade:g,model:rideModel(type,g),p:new T.Vector3(),yaw:0,speed:0,vy:0,steer:0}
  return v
 }
 function buy(type){
  if(!RIDES[type])return false
  if(owned.has(id(type,grade)))return call(type,grade)
  const v=make(type,grade)
  if(!park(v)){disposeRide(v.model);hooks.toast('ここは狭い。広い道で作ってね');return false}
  if(!hooks.spend(RIDES[type].price[index()])){disposeRide(v.model);return false}
  garage.set(id(type,grade),v);owned.add(id(type,grade));scene.add(v.model.group);show(v,0)
  hooks.sound(200,900,.7,.14);hooks.toast(spec(v,'names')+' ができた！　近づいて「乗る」')
  return true
 }
 function call(type,g){
  const key=id(type,g)
  if(!owned.has(key))return false
  const made=!garage.has(key),v=garage.get(key)||make(type,g)
  if(v===driving)return false
  const old=[v.p.clone(),v.yaw]
  if(!park(v)){v.p.copy(old[0]);v.yaw=old[1];if(made)disposeRide(v.model);hooks.toast('ここは狭い。広い道で呼んでね');return false}
  if(made){garage.set(key,v);scene.add(v.model.group)}
  show(v,0);hooks.toast(spec(v,'names')+' を呼んだ')
  return true
 }

 function tick(dt){
  clock+=dt
  for(const v of garage.values()){
   const occupied=v===driving,away=Math.hypot(v.p.x-player.p.x,v.p.z-player.p.z)
   v.model.group.visible=away<140
   if(!occupied&&away>50)continue
   for(let left=Math.min(dt,.1);left>0;left-=1/60)drive(v,Math.min(left,1/60),occupied)
   show(v,dt)
  }
  const v=driving
  if(!v)return
  player.p.copy(v.p);player.v.set(0,0,0);player.peak=v.p.y;player.ground=true;player.energy=Math.min(1,player.energy+dt*.15)
  // The handle swings back when let go.
  if(grip===null)input.wheel*=Math.exp(-dt*7)
  art.style.transform=`rotate(${input.wheel*120}deg)`
  if((engine-=dt)<0&&Math.abs(v.speed)+Math.abs(v.vy)>.5){engine=.14;const f=RIDES[v.type].kind==='balloon'?48:58+Math.abs(v.speed)*3;hooks.sound(f,f*.8,.15,.025)}
 }
 const target=new T.Vector3(),seat=new T.Vector3(),want=new T.Vector3(),ray=new T.Ray(),box=new T.Box3(),hit=new T.Vector3()
 // After the walking camera: follow from behind, or sit in the driver's seat.
 function aim(dt){
  const v=driving
  if(!v)return
  look+=Math.atan2(Math.sin(player.yaw-lastYaw),Math.cos(player.yaw-lastYaw))
  if(Math.abs(v.speed)>2)look*=Math.exp(-dt*.9)
  player.yaw=lastYaw=v.yaw+look
  const pitch=T.MathUtils.clamp(player.pitch,-1.2,.9),yaw=player.yaw
  camera.rotation.set(pitch,yaw,0,'YXZ')
  if(view==='seat'){
   const m=v.model.rider.position
   // Eyes: higher in the open, lower under a roof.
   const open=v.type==='bike'||v.type==='balloon'||v.grade==='poor'&&v.type!=='truck'
   seat.set(m.x,m.y+(open?.98:.56),m.z-.1).applyAxisAngle(camera.up,v.yaw)
   camera.position.copy(v.p).add(seat)
  }else{
   const dist=spec(v,'cam')*(camera.aspect<.8?1.12:1),tall=spec(v,'high')
   target.copy(v.p);target.y+=tall*.8+(v.type==='balloon'?tall*.7:0)
   want.set(Math.sin(yaw)*Math.cos(pitch),-Math.sin(pitch)+.22,Math.cos(yaw)*Math.cos(pitch)).normalize()
   // Do not put the camera inside a wall.
   let far=dist
   ray.origin.copy(target);ray.direction.copy(want)
   for(const b of near){box.min.set(b.x,b.y,b.z);box.max.set(b.X,b.Y,b.Z);if(ray.intersectBox(box,hit))far=Math.min(far,Math.max(1.5,hit.distanceTo(target)-.4))}
   camera.position.copy(target).addScaledVector(want,far)
   camera.rotation.set(Math.atan2(-want.y,Math.hypot(want.x,want.z))+.08,yaw,0,'YXZ')
  }
 }

 function menu(card,button,scrap,ranks){
  const rows=Object.entries(RIDES).map(([k,r])=>{
   const i=index(),have=owned.has(id(k,grade))
   return card(r.names[i],`${r.label}　時速 ${Math.round(r.speed[i]*3.6)}km${r.climb?'　空を飛ぶ':''}　${have?'持っている':'ネジ '+r.price[i]}`,
    have?button('rcall:'+k,'呼ぶ',!!driving&&garage.get(id(k,grade))===driving):button('rbuy:'+k,'作る',scrap<r.price[i]))
  }).join('')
  return '<h3>乗り物（ハンドルで運転）</h3><p>ネジは敵を倒すと手に入る。一度作れば何度でも呼べる。</p>'+ranks('rgrade',grade)+rows
 }
 function act(kind,arg){
  if(kind==='rgrade'){grade=arg;return false}
  if(kind==='rbuy')return buy(arg)
  if(kind==='rcall')return call(arg,grade)
  return false
 }
 function reset(){
  if(driving)leave(true)
  for(const v of garage.values()){scene.remove(v.model.group);disposeRide(v.model)}
 
  garage.clear();owned.clear();release()
 }
 return {tick,aim,menu,act,buy,call,enter,leave,reset,release,flip,nearest,input,
  data:()=>[...owned],load(list){for(const k of list||[])if(RIDES[k.split('.')[0]])owned.add(k)},
  show(v){for(const r of garage.values())r.model.group.visible=v},
  get driving(){return driving},get garage(){return garage},
  // How much of a claw gets through to the driver.
  get armor(){return driving?spec(driving,'hurt'):1},
  get status(){
   const v=driving
   if(!v)return ''
   const speed=Math.round(Math.abs(v.speed)*3.6)+' km/h'
   if(RIDES[v.type].kind==='ground')return spec(v,'names')+'　'+speed
   const high=Math.max(0,Math.round(v.p.y-STREET))
   return v.type==='plane'&&v.speed<spec(v,'lift')&&high<2?`アクセルで加速 ${speed} → ${Math.round(spec(v,'lift')*3.6)}で▲`:`高度 ${high}m　${speed}`
  }
 }
}
