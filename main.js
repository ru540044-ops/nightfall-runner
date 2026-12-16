import './style.css'
import {depths} from './depths'
import {combat} from './combat'
import {touch,controls} from './touch'
let ultraviolet=false
import * as T from 'three'
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js'
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js'
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js'
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js'
import {city,shelters,lines} from './city'
import {hubs,beams,STREET,stream,wander,districtAt} from './world'
import {cityMap} from './map'
import {gear} from './gear'
import {builder} from './build'
import {intro} from './intro'
import {house,PIECES,PAGES} from './home'
import {troops,MODES} from './troops'
import {thrill} from './thrill'
import {frontier} from './frontier'
import {rides} from './rides'
import {BUILDINGS} from './estates'
import {GRADES} from './gear'
import {levels} from './level'
import {villages} from './village'
import {talker} from './talk'
import {SITES} from './sites'
import {sky} from './surface'
const $=q=>document.querySelector(q)
const renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'})
document.body.prepend(renderer.domElement)
renderer.toneMapping=T.ACESFilmicToneMapping
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
const scene=new T.Scene(),camera=new T.PerspectiveCamera(75,1,.045,450)
scene.add(camera)
const skyline=new T.Group();scene.add(skyline)
const uv=city(skyline),skybox=sky()
scene.add(skybox)
const hemi=new T.HemisphereLight(0x92bcff,0x8b796b),sun=new T.DirectionalLight(0xffdfaf)
sun.castShadow=true
sun.shadow.mapSize.set(2048,2048)
Object.assign(sun.shadow.camera,{left:-29,right:29,top:29,bottom:-29,near:.5,far:160})
sun.shadow.normalBias=.023;sun.shadow.bias=-.00023
scene.add(hemi,sun,sun.target)
const lamp=new T.SpotLight(0xffeccd,0,23,.65,.68)
lamp.decay=1.15;lamp.position.set(.16,-.12,-.22);lamp.target.position.set(0,-.5,-9)
camera.add(lamp,lamp.target)
const composer=new EffectComposer(renderer)
composer.addPass(new RenderPass(scene,camera))
const bloom=new UnrealBloomPass(new T.Vector2(512,320),.38,.42,1.6)
composer.addPass(bloom);composer.addPass(new OutputPass())
let scale=1,slow=0
function size(){
 camera.aspect=innerWidth/innerHeight;camera.fov=camera.aspect<.8?90:75;camera.updateProjectionMatrix()
 renderer.setPixelRatio(scale*Math.min(devicePixelRatio,touch?1.15:1.5,(touch?1120:1920)/Math.max(innerWidth,innerHeight)))
 renderer.setSize(innerWidth,innerHeight);composer.setPixelRatio(renderer.getPixelRatio());composer.setSize(innerWidth,innerHeight)
 bloom.setSize(innerWidth*.55*scale,innerHeight*.55*scale)
}
size()
const pm=new T.PMREMGenerator(renderer),env=new T.Scene()
env.add(skybox.clone())
scene.fog=new T.FogExp2(0xf5dabb,.014)
let lastDay=-1
function lighting(day){
 let u=skybox.material.uniforms,dusk=Math.sin(day*Math.PI)
 u.day.value=day;u.sun.value.set(-.39,.055+.255*day,-.9).normalize()
 renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=day>0&&(Math.abs(sun.target.position.z-camera.position.z+9)>3||Math.abs(sun.target.position.x-camera.position.x)>4||Math.abs(sun.target.position.y-Math.min(0,camera.position.y-2))>3||Math.abs((sun.userData.day??-1)-day)>.04)
 if(renderer.shadowMap.needsUpdate){
 sun.userData.day=day
 sun.target.position.set(camera.position.x,Math.min(0,camera.position.y-2),camera.position.z-9)
 sun.position.copy(sun.target.position).addScaledVector(u.sun.value,75)
 }
 sun.intensity=day*5.25;sun.color.set(0xffcc8e).lerp(new T.Color(0xff7a36),dusk)
 hemi.intensity=.33+day*.61+dusk*.49
 scene.fog.color.set(0x203a56).lerp(new T.Color(0xa9bfcd),day).lerp(new T.Color(0xf58c57),.56*dusk)
 scene.fog.density=.0105+.046*(1-day)**3
 uv.userData.lit.emissiveIntensity=1.8*(1-day)**3;lamp.color.set(ultraviolet?0x8032ff:0xffeccd);lamp.intensity=ultraviolet?22:1.6+10*(1-day)**2;uv.intensity=92-day*55
 scene.environmentIntensity=.105+day*.34
 bloom.threshold=.91+.38*day
 bloom.strength=.396-.12*day
 bloom.radius=.48
 renderer.toneMappingExposure=1.06-.08*day
 if(lastDay<0){
  scene.environment?.dispose();scene.environment=pm.fromScene(env,0,.1,500,{size:32}).texture;lastDay=day
 }
}
import {swarm,TYPES} from "./infected"
const crowd=swarm(scene,uv.userData.detail)
const IMMUNE=90
// Original route shelters first, then the ones out in the city. Any order.
const spots=[...shelters.map(h=>({x:0,y:h.y-2,z:h.z-2})),...hubs]
const visited=new Set()
let immune=IMMUNE,safe=false,checkpoint=0,lastSpot=-1,cleared=false
import {gloves} from "./hands"
const reach=gloves(camera)
function render(day){
 deep.show(elapsed)
 build.show(!deep.active);home.show(!deep.active);town.show(!deep.active);inv.show(!deep.active);toolbar()
 skyline.visible=skybox.visible=!deep.active
 if(deep.active){
  renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=false
  deep.view(camera,hemi,sun,lamp,bloom,uv,uv.userData.inside,ultraviolet,action.swinging)
  camera.updateMatrixWorld()
  crowd.draw(camera,elapsed,0)
  const roots=deep.saved()
  $('#depthTrack').hidden=deep.descent
  $('#depthTrack').classList.toggle('secured',roots===deep.roots.length)
  document.querySelectorAll('#depthTrack i').forEach((e,k)=>e.classList.toggle('lit',deep.roots[k].on))
  $('#depthTrack span').textContent=roots===deep.roots.length?'NETWORK RESTORED':'UV ROOTS'
  deep.guide(camera)
  $('#breach').textContent='RETURN ↑'
  document.body.classList.toggle('gliding',!!player.glide)
  $('section b').textContent=deep.descent?'THE BREACH':'DEEP ZONE'
  $('section div').textContent=deep.descent?'Jump to glide':roots===deep.roots.length?'Network restored':'Awaken the UV roots  '+roots+' / '+deep.roots.length
  $('#time').textContent=Math.max(0,Math.round(-player.p.y))+' m'
  $('#phase').textContent=deep.descent?'DIVE':'DEPTH'
  $('#sun').textContent='↓'
  composer.render();return
 }
 scene.background=null;hemi.color.set(0x92bcff);uv.userData.inside.intensity=26
 const range=55+55*day
 for(const mesh of skyline.children)if(mesh.userData.center){
  const d=Math.hypot(mesh.userData.center.x-camera.position.x,mesh.userData.center.y-camera.position.z)
  mesh.visible=d<range+40;mesh.castShadow=mesh.userData.shadow&&d<62
 }
 const foes=crowd.agents.filter(a=>a.p.distanceToSquared(camera.position)<256)
 foes.sort((a,b)=>a.p.distanceToSquared(camera.position)-b.p.distanceToSquared(camera.position))
 uv.userData.feet.forEach((f,i)=>foes[i]?f.set(foes[i].p.x,foes[i].p.z):f.set(800,800))
 crowd.draw(camera,elapsed,day);lighting(day);skybox.position.copy(camera.position)
 camera.updateMatrixWorld()
 const atRim=player.p.z>10&&player.p.z<30&&Math.abs(player.p.x)<4&&player.p.y>-3
 const spot=target(camera.position)
 const goal=atRim?new T.Vector3(0,-2.8,24):new T.Vector3(spot.x,spot.y+2,spot.z)
 let p=goal.clone().project(camera)
 const hub=spots.reduce((a,b)=>camera.position.distanceTo(a)<camera.position.distanceTo(b)?a:b)
 uv.position.set(hub.x,hub.y+2,hub.z);uv.userData.inside.position.set(hub.x,hub.y+.8,hub.z-2)
 beams.forEach((b,i)=>{b.visible=Math.hypot(b.position.x-camera.position.x,b.position.z-camera.position.z)<340;b.material.color.set(visited.has(i)?0x35d6a0:0x9b4dff);b.material.opacity=visited.has(i)?.1:.2+.18*(1-day)})
 $('section b').textContent=districtAt(player.p.x,player.p.z).name+'  ·  UV '+visited.size+' / '+spots.length
 $('section div').textContent=visited.size===0?'Reach the UV shelter':cleared?'City secured. Explore freely':'Light up any shelter'
 if(atRim){
  $('section b').textContent='THE BREACH'
  $('section div').textContent='Drop into the deep zone'
 }
 const marker=$('#marker')
 const dx=p.z>1?(p.x>0?-1:1):p.x
 marker.style.left=T.MathUtils.clamp(50+50*dx,8,92)+'%';marker.style.top=T.MathUtils.clamp(46-50*p.y,36,64)+'%'
 $('#marker div i').textContent=atRim?'↓':dx<-.32?'❮':dx>.32?'❯':'✚'
 marker.classList.toggle('waypoint',atRim)
 marker.hidden=cleared||camera.position.distanceTo(goal)<(atRim?3:9)
 $('#marker span').textContent=Math.round(camera.position.distanceTo(goal))+' m'
 const minutes=Math.floor(940+390*(1-day))
 $('#time').textContent=Math.floor(minutes/60)+':'+String(minutes%60).padStart(2,'0')
 $('#phase').textContent=day>.6?'DAYLIGHT':day>.1?'DUSK':'NIGHT'
 $('#sun').textContent=day>.1?'☀︎':'☾'
 composer.render()
}
function target(p){
 if(!visited.has(0))return spots[0]
 let best=spots[0],near=Infinity
 spots.forEach((h,i)=>{const d=p.distanceTo(h);if(!visited.has(i)&&d<near){near=d;best=h}})
 return best
}
function frame(i){
 reach(i===1?1:0,2,0)
 const [y,z,day,x=0,yaw=0,cp=0]=[[1.68,6,1],[3.03,-4.45,.43],[-2.32,-60,0],[-2.32,-59,0],
 [-2.32,-86,1,3,-Math.PI/2,1],[-2.32,-57,0],
 [-2.32,-91,.52,-22,0,1],[-1.32,-126,0,14,Math.PI/2,1],
 [-1.32,-149,.36,0,0,2],[-6.32,-199,0,0,0,2],
 [-2.32,-86,.68,-4,Math.PI/2,1],[-6.32,-202,0,0,0,2],[-2.32,-63,.37,0,0,0],[-6.32,-201,0,0,0,2],[-2.32,-61,0,0,0,0]][i]
 checkpoint=cp;camera.position.set(x,y,z);camera.rotation.set(i===1?-.44:-.125,yaw,i===1?.055:0,'YXZ')
 ultraviolet=i===11;document.body.classList.toggle('uv',ultraviolet);immune=(i===3||i===11)?8:IMMUNE;biomarker()
 $("#menu").hidden=i!==0;$("#help").hidden=i!==0
 action.reset();crowd.reset();player.reset()
 $('#wound').style.opacity=0
 camera.fov=camera.aspect<.8?90:75;camera.updateProjectionMatrix()
 if(i===13||i===14){
  player.p.set(0,y-1.68,z);player.pitch=-.125
  const a=crowd.agents.filter(a=>Math.abs(a.p.z-z)<3).sort((a,b)=>a.p.distanceTo(player.p)-b.p.distanceTo(player.p))[0]
  a.p.set(-.18,y-1.68,z-1.48)
  if(i===13){action.request();action.tick(.184,false)}
  if(i===14){$('#wound').style.opacity=.78;$('#wound').style.setProperty('--side','0%')}
  action.draw()
 }
 if(i===12){
  player.reset();player.p.set(0,-4,-63);player.tumble=.285;player.boost=1.1;player.energy=.62
  player.v.z=-13;player.pose(.23,camera);reach(.93,.2,0)
  $('#hint').textContent='ROLL  /  SPEED BOOST'
 }else $('#hint').textContent=''
 hud(day)
 render(day)
}

import {Runner} from './motion'
const player=new Runner(),keys={}
const chart=cityMap(player,spots,visited,()=>active&&!deep.active&&!inv.isOpen&&!talk.active,SITES,{
 go:id=>villageMenu.go(id),marks:()=>land.marks(),homes:()=>home.pieces,errand:()=>talk.errand,
 opened(){clearTouch();Object.keys(keys).forEach(k=>delete keys[k]);mouseHeld=false;document.exitPointerLock?.()},
 closed(){if(active&&!touch)renderer.domElement.requestPointerLock?.()?.catch(()=>{})}
})
const level=levels()
player.vigor=level.vigor
let active=false,won=false,hp=level.maxHp,elapsed=0,last=0,attack=0,mode=-1,audio
const deep=depths(scene,player,crowd,sound)
const build=builder(scene,camera,player,crowd,{sound,toast:m=>inv.toast(m),spend:n=>inv.spend(n),hurt:(...a)=>action.hurt(...a)})
const home=house(scene,player,{sound,toast:m=>inv.toast(m)})
const town=villages(scene,player)
// Neither walls of the player's home nor a settlement's let the infected through.
crowd.house({block(p){home.block(p);town.block(p);land.block(p)}})
const talk=talker({
 opened(npc){town.talk(npc);clearTouch();Object.keys(keys).forEach(k=>delete keys[k]);mouseHeld=false;document.exitPointerLock?.()},
 closed(){town.talk(null);if(active&&!touch)renderer.domElement.requestPointerLock?.()?.catch(()=>{})},
 day:()=>daylight(),toast:m=>inv.toast(m),
 spend:n=>inv.spend(n),gain:n=>inv.gain(n),bandage:()=>inv.bandage(),material:()=>inv.material(),repairable:()=>inv.repairable(),repair:()=>{inv.repair();action.show()},
 heal(){if(hp>=level.maxHp)return false;hp=level.maxHp;immune=IMMUNE;vitals();sound(440,880,.4,.1);return true},
 stamina(){player.energy=1;player.tired=false},
 reward(screws,exp){inv.gain(screws);sound(520,1040,.3,.12);if(level.earn(exp))grown();else inv.toast(`ネジ +${screws}　経験値 +${exp}`)}
})
const villageMenu={
 menu(card,button){
  const {p}=player
  return '<h3>人が暮らす場所</h3>'+SITES.map(s=>card(s.name,`${s.kind}　人口 ${s.pop}人　${Math.round(Math.hypot(s.x-p.x,s.z-p.z))}m`,button('go:'+s.id,'行く',deep.active))).join('')+
   (talk.errand?`<p>依頼中：${talk.errand.place}の${talk.errand.name}　${talk.errand.got} / ${talk.errand.need}</p>`:'')
 },
 go(id){
  if(deep.active)return false
  grip(false);housing(false);car.leave(true)
  const at=town.arrive(id)
  player.reset();player.p.set(at.x,at.y,at.z);player.yaw=at.yaw
  inv.toast(SITES.find(s=>s.id===id).name+' に着いた')
  return true
 }
}
let mouseHeld=false
// The bag's building page also offers ready-made houses.
const workshop={
 menu(card,button,scrap,ranks){
  const rows=BUILDINGS.map((h,i)=>{const plan=h.grades[home.grade];return card(plan.name,`${plan.about}　部品 ${plan.pieces.length}個`,button('make:h'+i,'建てる'))}).join('')
  return `<h3>建物${BUILDINGS.length}種類（タダ・残ります）　ランクで形が変わる</h3>`+ranks('hgrade',home.grade)+rows+
   card('建てた家','部品 '+home.count+'個',button('forget:home','全部こわす',!home.count))+build.menu(card,button,scrap)
 },
 act(kind,arg){
  if(kind==='hgrade'){home.rank(arg);return false}
  if(kind==='make'&&arg[0]==='h'){if(deep.active)return false;return home.preset(+arg.slice(1))}
  if(kind==='forget'&&arg==='home'){home.clear();return false}
  return build.act(kind,arg)
 }
}
const inv=gear(scene,player,{sound,build:workshop,towns:villageMenu,rides:{menu:(...a)=>car.menu(...a),act(kind,arg){if(deep.active)return false;if(kind!=='rgrade'){grip(false);housing(false)}return car.act(kind,arg)}},
 changed:()=>action.show(),
 heal(n){if(hp>=level.maxHp){inv.toast('体力は満タン');return false}hp=Math.min(level.maxHp,hp+level.maxHp*n/100);vitals();return true},
 opened(){clearTouch();Object.keys(keys).forEach(k=>delete keys[k]);document.exitPointerLock?.()},
 closed(){if(active&&!touch)renderer.domElement.requestPointerLock?.()?.catch(()=>{})}
})
const action=combat(scene,camera,crowd,player,sound,{stats:()=>inv.stats(),weapon:()=>inv.current(),wear:()=>inv.wear(),loot:(f,ally)=>downed(f,ally),boost:()=>{const s=spree.strike();s.power*=land.might;return s},hit:(...a)=>spree.hit(...a),busy:()=>build.on||home.on||!!car.driving,held:()=>!build.on&&!home.on&&!car.driving&&!!(keys.Strike||keys.KeyQ||mouseHeld),burst:at=>{if(at.distanceTo(player.p)<4.5)harm(35,at)},gold:n=>inv.gain(n),leech:n=>{hp=Math.min(level.maxHp,hp+n);vitals()}})
// A hit that did not come from a claw: an exploding body or a mouthful of acid.
function harm(amount,from){
 if(safe||!active)return
 amount*=car.armor*spree.guard
 if(!amount)return
 hp-=amount;attack=Math.max(attack,.8);sound(138,27,.4,.3)
 const delta=from.clone().sub(player.p)
 $('#wound').style.setProperty('--side',delta.x*Math.cos(player.yaw)-delta.z*Math.sin(player.yaw)<0?'0%':'100%')
}
crowd.on({
 harm,
 detonate:a=>action.hurt(a,999,new T.Vector3(0,0,1),{blast:true,knock:9}),
 scream:()=>{land.scream();sound(900,1700,.5,.16);sound(700,300,.7,.1);inv.toast('叫び声！ゾンビが暴れ出した')},
 seen:type=>{if(!['walker','runner','bloater','ripper'].includes(type))inv.toast(`${TYPES[type].name}が現れた！`)}
})

const army=troops(scene,player,{agents:crowd.agents,hurt:(...a)=>action.hurt(...a),toast:m=>inv.toast(m),sound,pieces:()=>home.pieces,building:()=>home.building})
const car=rides(scene,camera,player,crowd,{keys,sound,toast:m=>inv.toast(m),spend:n=>inv.spend(n),hurt:(...a)=>action.hurt(...a)})
const spree=thrill(camera,{sound,
 gain:n=>inv.gain(n),exp:n=>{if(level.earn(n))grown()},heal:n=>{hp=Math.min(level.maxHp,hp+n);vitals()},
 prize:l=>inv.prize(l),blast:at=>{at.y+=1;action.explode(at,.7)},
 raid:(n,wave)=>safe||deep.active||land.level||player.p.y>-15?null:crowd.raid(player.p,n,wave),calm:()=>crowd.calm(),
 // Pick a moment when stopping costs nothing.
 calmEnough:()=>active&&!inv.isOpen&&!talk.active&&!chart.isOpen&&!deep.active&&!player.ride&&!player.climb,
 pause(){clearTouch();car.release();Object.keys(keys).forEach(k=>delete keys[k]);mouseHeld=false;document.exitPointerLock?.()},
 resume(){last=performance.now();if(active&&!touch)renderer.domElement.requestPointerLock?.()?.catch(()=>{})},
 perked(k){perks();if(k==='vital'){hp=Math.min(level.maxHp,hp+30);vitals()}}
})
function perks(){level.perks(spree.hearts+land.hearts,spree.wind*land.wind);player.haste=spree.haste;player.vigor=level.vigor}
const land=frontier(scene,camera,player,crowd,{sound,toast:t=>inv.toast(t),
 ask:(...a)=>spree.ask(...a),asking:()=>spree.asking,announce:(t,u)=>spree.announce(t,u),chest:k=>spree.chest(k),shake:v=>spree.jolt(v),raiding:()=>!!spree.raid,
 reward(screws,exp){inv.gain(screws);if(level.earn(exp))grown()},
 hurt:(...a)=>action.hurt(...a),save:()=>save(),perks(){perks();hp=level.maxHp;vitals()}
})
// The wire and the flying kick share the buttons of the moves they belong to.
function wire(){if(active&&!deep.active&&!car.driving&&!build.on&&!home.on)land.grapple()}
function attackNow(){if(deep.active||!land.kick())action.request()}
// Progress stays between visits; RESTART wipes the bag, the vehicles and the squads.
const SAVE='nr-save'
let saving=0,wiped=false
function save(){if(wiped)return;try{localStorage.setItem(SAVE,JSON.stringify({inv:inv.data(),rides:car.data(),kills:army.data(),spree:spree.data(),land:land.data()}))}catch{}}
function restore(){
 let d=null
 try{d=JSON.parse(localStorage.getItem(SAVE))}catch{}
 if(d){inv.load(d.inv);car.load(d.rides);army.load(d.kills);land.load(d.land)}
 spree.load(d?.spree,level.lv);perks()
}
addEventListener('pagehide',save)
addEventListener('visibilitychange',()=>{if(document.hidden)save()})
// Buttons for the bag, the grip hand and the weapon.
function bar(id,buttons){
 const el=document.createElement('div');el.id=id
 el.innerHTML=buttons.map(([name,label])=>`<button type="button" data-k="${name}">${label}</button>`).join('')
 document.body.append(el)
 return el
}
function grip(value){
 if(deep.active||!active||car?.driving)value=false
 if(value)housing(false)
 build.toggle(value)
 document.body.classList.toggle('grip',build.on)
 if(build.on){clearTouch();Object.keys(keys).forEach(k=>delete keys[k])}
}
function housing(value){
 if(deep.active||!active||car?.driving)value=false
 if(value)grip(false)
 home.toggle(value)
 document.body.classList.toggle('housing',home.on)
 if(home.on){clearTouch();Object.keys(keys).forEach(k=>delete keys[k])}
}
const press={
 house:()=>housing(!home.on),place:()=>home.place(),spin:()=>home.turn(),destroy:()=>home.destroy(),rank:()=>home.rank(),
 up:()=>home.lift(1),down:()=>home.lift(-1),leave:()=>housing(false),page:()=>turnPage(),troops:()=>army.cycle(),
 bag:()=>inv.open(),grip:()=>grip(!build.on),swap:()=>{inv.cycle();action.show()},power:()=>build.power(),
 grab:()=>build.grab(),glue:()=>build.glue(),turn:()=>build.rotate(),far:()=>build.push(1),near:()=>build.push(-1),
 split:()=>build.split(),save:()=>build.save(),jump:()=>{player.jump=.25},done:()=>grip(false),ride:()=>{grip(false);housing(false);car.enter()}
}
const tools=bar('tools',[['bag','持ち物'],['grip','組立'],['house','建築'],['troops','部隊'],['swap',''],['power','起動'],['ride','乗る']])
const gripbar=bar('gripbar',[['grab','掴む'],['glue','接着'],['turn','回転'],['far','遠く'],['near','近く'],['split','ばらす'],['save','設計図に保存'],['jump','ジャンプ'],['done','やめる']])
const piecebar=bar('piecebar',[...Object.entries(PIECES).filter(([,v])=>v.page).map(([k,v])=>['piece:'+k,v.name]),['page','']])
// The parts do not fit on one screen, so the bar shows one page of them at a time.
let page=0
function turnPage(next=(page+1)%PAGES.length){
 page=next
 for(const el of piecebar.children){
  const [name,arg]=el.dataset.k.split(':')
  if(name==='page')el.textContent=PAGES[(page+1)%PAGES.length][1]+'▶'
  else el.hidden=PIECES[arg].page!==PAGES[page][0]
 }
}
turnPage(0)
const housebar=bar('housebar',[['place','置く'],['spin','回転'],['destroy','壊す'],['up','上の階'],['down','下の階'],['rank','普通'],['jump','ジャンプ'],['leave','やめる']])
for(const el of [tools,gripbar,piecebar,housebar])el.addEventListener('pointerdown',e=>{
 const b=e.target.closest('button')
 if(!b||!active)return
 e.preventDefault();e.stopPropagation()
 const [name,arg]=b.dataset.k.split(':')
 name==='piece'?home.pick(arg):press[name]()
})
const actButton=document.createElement('button')
actButton.id='act';actButton.type='button';actButton.hidden=true
document.body.append(actButton)
actButton.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();if(active)land.press()})
const [,,,troopButton,swapButton,powerButton,rideButton]=tools.children,[grabButton,glueButton]=gripbar.children
let shownWeapon=''
function toolbar(){
 const w=inv.current(),label=inv.stats().name+(w.dur===Infinity?'':' '+w.dur)
 if(label!==shownWeapon)swapButton.textContent=shownWeapon=label
 const order='部隊：'+MODES[army.mode];if(troopButton.textContent!==order)troopButton.textContent=order
 troopButton.hidden=!army.ready
 rideButton.hidden=deep.active||!car.nearest()
 const act=deep.active||car.driving?'':land.button;actButton.hidden=!act;if(actButton.textContent!==act)actButton.textContent=act
 const device=!deep.active&&build.device()
 powerButton.hidden=!device;powerButton.textContent=device?.on?'停止':'起動'
 powerButton.classList.toggle('on',!!device?.on)
 if(home.on){for(const b of piecebar.children)b.classList.toggle('on',b.dataset.k==='piece:'+home.type);const b=housebar.querySelector('[data-k=rank]');b.textContent=GRADES[home.grade].label;b.className=home.grade}
 grabButton.textContent=build.held?'置く':'掴む'
 grabButton.classList.toggle('on',!!build.held||!!build.aimed)
 glueButton.classList.toggle('on',!!build.snap)
}
let pursuit=0
const modes=[1,.43,0]
function daylight(){
 if(mode>=0)return modes[mode]
 // 2.5 min day, dusk, 2.5 min night, dawn.
 const t=elapsed%380,s=T.MathUtils.smoothstep
 return t<150?1:t<190?1-s(t,150,190):t<340?0:s(t,340,380)
}
let stepId=0,heart=0
function ambience(dt,d){
 if(!player.ground)stepId=Math.floor(player.stride/Math.PI)
 const now=Math.floor(player.stride/Math.PI)
 if(player.ground&&now!==stepId&&!player.slide)sound(94+Math.random()*26,31,.095,.07)
 stepId=now;heart-=dt
 if(heart<0&&d<11&&daylight()<.5){
  sound(78,35,.23,.17)
  heart=.39+Math.min(.7,d*.071)
 }
}
function sound(f,to,duration,vol=.12){
 if(!audio)return
 const o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime
 o.frequency.value=f;o.frequency.exponentialRampToValueAtTime(to,t+duration)
 g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0001,t+duration)
 o.connect(g).connect(audio.destination);o.start();o.stop(t+duration)
}
function reset(retry=false){
 deep.enable(false);if(!retry)deep.clear()
 car.leave(true);land.reset();spree.reset(!retry)
 if(!retry){inv.reset();build.reset();car.reset()}else{grip(false);housing(false);inv.close()}
 player.reset();action.reset();pursuit=0;hp=level.maxHp;attack=0;won=false
 if(!retry){elapsed=0;visited.clear();lastSpot=-1;cleared=false}
 checkpoint=visited.size
 if(lastSpot>=0){const h=spots[lastSpot];player.p.set(h.x,h.y,h.z)}
 crowd.reset();army.reset(!retry);immune=IMMUNE;safe=false
 stream(player.p)
}
function pause(){
 document.body.classList.remove("playing");clearTouch()
 active=false;grip(false);housing(false);mouseHeld=false;car.release();inv.close();talk.close();talk.prompt(null);$("#help").hidden=false;Object.keys(keys).forEach(k=>delete keys[k])
 $('#menu').hidden=false;$('#hint').textContent=''
 $('h1').textContent=won?'SHELTER REACHED':''
 $('button').innerHTML=(won?'RUN AGAIN':'RESUME')+' <span>❯❯</span>'
}
$('button').onclick=()=>{
 if(won)reset()
 const Context=window.AudioContext||window.webkitAudioContext
 if(Context){audio??=new Context();audio.resume()}
 if(!touch)renderer.domElement.requestPointerLock?.()?.catch(()=>{})
 document.body.classList.add("playing")
 active=true;$("#help").hidden=true;$('#menu').hidden=true;last=performance.now()
 requestAnimationFrame(loop)
}
document.onpointerlockchange=()=>{if(!document.pointerLockElement&&!inv.isOpen&&!spree.choosing)pause()}
window.onblur=()=>{if(active)pause()}
onmousemove=e=>{
 if(!active||touch)return
 player.yaw-=e.movementX*.002
 player.pitch=T.MathUtils.clamp(player.pitch-e.movementY*.002,-1.39,1.39)
}
addEventListener('mousedown',e=>{if(e.button===0&&active&&!touch&&!spree.choosing&&!inv.isOpen&&!talk.active&&!chart.isOpen&&!car.driving){if(build.on)build.grab();else if(home.on)home.place();else{mouseHeld=true;attackNow()}}})
addEventListener('mouseup',()=>{mouseHeld=false})
addEventListener('wheel',e=>{if(active&&build.on&&!inv.isOpen)build.push(-Math.sign(e.deltaY)*.7)},{passive:true})
onkeydown=e=>{
 if(spree.choosing)return
 if(e.code==='Tab'||e.code==='KeyI'){e.preventDefault();if(active&&!e.repeat)inv.isOpen?inv.close():inv.open();return}
 if(inv.isOpen){if(e.code==='Escape')inv.close();return}
 if(chart.isOpen)return
 if(talk.active){if(e.code==='Escape'||e.code==='KeyE')talk.close();return}
 if(car.driving){
  if(e.code==='Escape'){pause();return}
  if(!e.repeat&&e.code==='KeyE'){car.leave();return}
  if(!e.repeat&&e.code==='KeyF'){car.flip();return}
  keys[e.code]=true;if(e.code==='Space')e.preventDefault();return
 }
 if(e.code==='KeyE'&&!e.repeat&&active&&!talk.near&&!build.on&&!home.on&&car.nearest()){press.ride();return}
 if(e.code==='KeyE'&&talk.near&&!e.repeat){talk.open(talk.near);return}
 if(e.repeat)return
 if(active){
  const gripKey=build.on&&{KeyE:'grab',KeyF:'glue',KeyR:'turn',KeyZ:'split',KeyB:'save'}[e.code]
  const houseKey=home.on&&{KeyE:'place',KeyR:'spin',KeyZ:'destroy',KeyF:'up',KeyB:'down',KeyQ:'rank'}[e.code]
  if(home.on&&/^Digit/.test(e.code)){const k=Object.keys(PIECES)[(+e.code[5]+9)%10];if(k)home.pick(k);return}
  const name=gripKey||houseKey||{KeyV:'grip',KeyH:'house',KeyX:'swap',KeyY:'troops',KeyT:deep.active?null:'power'}[e.code]
  if(name){press[name]();return}
 }
 keys[e.code]=true
 if(e.code==='KeyN'){mode=mode===2?-1:mode+1;if(!active)render(daylight())}
 if(!active)return
 if(e.code==='Escape'){pause();return}
 if(e.code==='KeyQ')attackNow()
 if(e.code==='KeyJ')wire()
 if(e.code==='KeyC')player.slideBuffer=.25
 if(e.code==='Space'){player.jump=.15;e.preventDefault()}
 if(e.code==='KeyR')reset()
 if(e.code==='KeyF')flash()
 if(e.code==='KeyG')deep.launch(e.shiftKey)
 if(e.code==='KeyT'&&deep.active)back()
}
onkeyup=e=>keys[e.code]=false
function vitals(){$('#health').textContent=Math.ceil(hp);$('#meter').style.transform='scaleX('+hp/level.maxHp+')'}
// Every downed enemy drops loot and gives experience; a new level refills health and stamina.
function downed(foe,ally){
 inv.loot(foe);talk.kill();army.kill()
 if(level.kill(foe.type))grown()
 // The night pays double.
 if(!deep.active&&daylight()<.28&&level.earn(TYPES[foe.type]?.exp||12))grown()
 // Kills your soldiers make do not add to your own chain.
 if(!ally)spree.kill(foe,{car:!!car.driving})
}
function grown(){
 player.vigor=level.vigor;hp=level.maxHp;player.energy=1;vitals()
 sound(330,990,.6,.16);inv.toast(`レベルアップ！ Lv ${level.lv}　体力 ${level.maxHp}`)
 spree.levelled()
}
function update(dt){
 dt=action.tick(dt,safe)
 elapsed+=dt
 const {p}=player
 if(!deep.active){stream(p);wander(crowd.agents,p);build.tick(dt);town.tick(dt)}else{if(build.on)grip(false);if(home.on)housing(false)}
 inv.tick(dt)
 if((saving+=dt)>3){saving=0;save()}
 const before=player.ground
 for(let left=dt;left>0;left-=1/120){
  if(deep.active)deep.step(Math.min(left,1/120),keys)
  else if(!car.driving){
   player.step(Math.min(left,1/120),keys)
   if(p.z>17.72&&Math.hypot(p.x,p.z-24)<8.25&&!player.ground)deep.enter()
  }
 }
 deep.pulse(dt)
 car.show(!deep.active);if(!deep.active)car.tick(dt)
 spree.show(!deep.active);spree.tick(dt)
 land.show(!deep.active);if(!deep.active&&active)land.tick(dt,{day:daylight(),safe})
 army.show(!deep.active);if(!deep.active)army.tick(dt)
 if(!before&&player.ground){
  sound(104,27,.25)
  if(player.tumble)sound(240,650,.34,.07)
 }
 if(!deep.active&&p.y<-30){reset(true);sound(182,29,.54)}
 const entered=spots.findIndex(h=>Math.abs(p.x-h.x)<2.2&&Math.abs(p.z-h.z)<3.25&&Math.abs(p.y-h.y)<1.9)
 safe=deep.active?deep.safe:entered>=0||home.safe(p)||town.safe(p)||land.safe(p)
 if(safe){player.energy=1;hp=Math.min(level.maxHp,hp+dt*level.maxHp*.08)}
 if(!deep.active&&entered>=0){
  lastSpot=entered
  if(!visited.has(entered)){visited.add(entered);checkpoint=visited.size;hp=level.maxHp;immune=IMMUNE;sound(360,720,.42)}
 }
 const day=deep.active?0:daylight()
 if(player.fallDamage){hp-=player.fallDamage;player.fallDamage=0;attack=.92}
 if(deep.active&&deep.toxic){immune=Math.max(0,immune-5*dt);hp-=16*dt;attack=Math.max(attack,.73)}
 immune=T.MathUtils.clamp(immune+dt*(safe?24:day<.28?-1:6),0,IMMUNE)
 const {nearest:d,source,count}=deep.active?deep.hunt(dt,safe,ultraviolet):crowd.chase(p,dt,day,safe,ultraviolet,player.yaw)
 pursuit=safe||day>.28?0:Math.max(count,pursuit-dt*1.6)
 ambience(dt,d);attack-=dt
 if(d<1.5&&attack<=0&&!player.tumble&&(deep.active||!home.walled(source.p,p))){
  attack=.96;const bite=(TYPES[source.type]?.dmg??25)*car.armor*spree.guard;hp-=bite;sound(138,27,.46,.36)
  if(!bite)attack=.3
  const delta=source.p.clone().sub(p)
  const side=delta.x*Math.cos(player.yaw)-delta.z*Math.sin(player.yaw)
  $('#wound').style.setProperty('--side',side<0?'0%':'100%')
 }
 if(hp<=0||immune<=0)reset(true)
 biomarker();hud(day)
 if(!cleared&&visited.size===spots.length){
  cleared=true;pause();document.exitPointerLock?.();sound(330,880,.7);$('h1').textContent='CITY SECURED'
 }
 vitals()
 $('#wound').style.opacity=Math.min(1,Math.max(0,attack-.39)*1.72+(hp<=25?.16:0))
 $('#hint').textContent=!active?'':player.boost?'ROLL  /  SPEED BOOST':player.ride?.t>.83||(!player.ground&&player.peak-p.y>.65&&player.v.y< -5&&p.y>STREET+.5)?(touch?'Tap slide to roll':'C  /  Roll'):player.ride?'ZIPLINE':player.cling?(touch?'Stick to climb  /  tap jump to let go':'WASD climb  /  SPACE let go'):player.ladder?(touch?'Stick up to climb  /  jump to let go':'W / S climb  /  SPACE let go'):player.climb?'MANTLE':player.wall?'WALL RUN':
 lines.some(([a])=>p.distanceTo(a)<5)?(touch?'Walk into the zipline':'E　Ride zipline'):p.y<STREET+.5?'Walk into a yellow ladder to climb':visited.size===0&&Math.abs(p.x)<7&&p.z<-14&&p.z>-22?'Sprint along right wall + jump':
 visited.size===0&&Math.abs(p.x)<7&&p.z<0&&p.z>-8?(touch?'Push forward to climb':'Hold SPACE to climb'):''
 if(touch){
  const cable=!deep.active&&lines.some(([a])=>p.distanceTo(a)<5)
  document.body.classList.toggle('cable',cable)
  $("#KeyE").classList.toggle("ready",cable&&!player.ride)
 }
 if(deep.active){
  deepHint()
  action.draw();reach(0,2,0);return
 }
 if(p.z>10&&p.z<30&&Math.abs(p.x)<4&&p.y>-3)$('#hint').textContent='DIVE   /   Jump into the breach'
 if(build.on)$('#hint').textContent=build.held?(build.snap?'緑の枠が出たら「接着」':'近づけると緑の枠が出る'):build.aimed?'「掴む」で持ち上げる':'板やタイヤに照準を合わせる'
 else if(build.riding?.parts.some(a=>a.type==='stick'))$('#hint').textContent=build.riding.on?'向いた方向に進む（翼があれば上を向くと上昇）':'「起動」で出発'
 if(town.safe(p)&&!player.climb&&!player.ladder)$('#hint').textContent=''
 if(home.on)$('#hint').textContent=home.plan?.ok===false?'赤：置けない（向きや場所を変える）':'緑の所に「置く」で建つ'
 player.pose(dt,camera);car.aim(dt);land.place();spree.quake(dt);home.tick(dt,camera);action.draw()
 if(player.gliding)$('#hint').textContent='滑空中'
 else if(!player.ground&&!player.hook&&!player.cling&&!player.climb&&player.v.y<-6)$('#hint').textContent=touch?'ジャンプ長押しで滑空':'Hold SPACE to glide'
 if(car.driving)$('#hint').textContent=car.status
 reach(build.held?.8:action.swinging?0:player.tumble?.93:player.climb||player.ladder||player.cling?1.15:player.ride?0:player.slide?.7:player.ground?0:1,dt,player.stride*.28)
}
function deepHint(){
  $('#hint').textContent=deep.descent?(player.glide?'GLIDING':'Jump to glide'):deep.toxic?'MIASMA':deep.safe?(deep.saved()===deep.roots.length?'RESTORED  /  Pause to return':'UV ROOT  /  SAFE'):deep.flowers.length===0?(touch?'Tap ✧ to light the dark':'G  /  Throw flare'):''
}
function loop(now){
 if(import.meta.env.DEV&&window.testGame)return
 if(!active)return
 const frameMs=now-last
 if(touch&&scale>.68){
  slow=frameMs>43?slow+1:Math.max(0,slow-2)
  if(slow>=10){scale=Math.max(.68,scale-.16);size();slow=0}
 }
 const dt=Math.max(0,Math.min(.1,frameMs/1000));last=now
 if(!inv.isOpen&&!talk.active&&!chart.isOpen&&!spree.choosing)update(dt)
 talk.prompt(active&&!inv.isOpen&&!deep.active&&!chart.isOpen&&!build.on&&!home.on?town.near:null)
 render(daylight())
 chart(now,active&&!deep.active)
 if(active)requestAnimationFrame(loop)
}
reset()
restore();hp=level.maxHp;vitals()

onresize=()=>{size();if(!active)render(daylight())}

function back(){deep.exit();action.reset();safe=false;attack=0;pursuit=0}
function flash(){
 ultraviolet=!ultraviolet
 document.body.classList.toggle('uv',ultraviolet)
}
const clearTouch=controls(player,keys,{active:()=>active,pause,flash,strike:attackNow,hook:wire,flare:fast=>deep.launch(fast),back})
$('#cycle').onclick=()=>{mode=mode===2?-1:mode+1;$('#cycle').textContent=['AUTO','DAY','DUSK','NIGHT'][mode+1];render(daylight())}
// Wiping saved progress takes a second tap.
let sure=0
$('#restart').onclick=()=>{
 const button=$('#restart')
 if(!sure){button.textContent='持ち物も消える。もう一度';sure=setTimeout(()=>{sure=0;button.textContent='RESTART'},3000);return}
 clearTimeout(sure);sure=0;button.textContent='RESTART'
 reset();save();$('button').click()
}
// Throwing the whole save away also takes a second tap, then starts the game clean.
let armed=0
$('#wipe').onclick=()=>{
 const button=$('#wipe')
 if(!armed){button.textContent='全部消えます。もう一度押す';armed=setTimeout(()=>{armed=0;button.textContent='セーブ全消し'},3000);return}
 clearTimeout(armed);wiped=true
 try{for(const key of Object.keys(localStorage))if(key.startsWith('nr-'))localStorage.removeItem(key)}catch{}
 location.reload()
}
$('#breach').onclick=()=>{
 if(deep.active)back()
 else{if(won)reset();action.reset();player.reset();player.p.set(0,0,13.5);player.yaw=Math.PI;player.pitch=-.58}
 $('button').click()
}
if(import.meta.env.DEV)window.frame=(i)=>{
 if(i===44){
  deep.enable(false);document.body.classList.add('playing');$('#menu').hidden=true
  reach(0,2,0);player.reset();player.p.set(0,0,16.45);player.yaw=Math.PI;player.pitch=-.67
  player.pose(.016,camera);safe=false;biomarker();hud(.55);$('#hint').textContent='DIVE   /   Jump into the breach';render(.55);return
 }
 if(i>=40){
  document.body.classList.add('playing');$('#menu').hidden=true
  reach(0,2,0);deep.picture(i===45?0:i-40,i===45);safe=deep.safe;biomarker();deepHint();hud(0);render(0);return
 }
 deep.enable(false)
document.body.classList.add('playing');frame(i);$('#menu').hidden=true}
if(!import.meta.env.DEV||!location.search.includes('review'))frame(0)

function biomarker(){
 const bio=$('#bio')
 bio.classList.toggle('low',immune<=10);bio.classList.toggle('safe',safe)
 const s=Math.ceil(immune)
 $('#bio strong').textContent=String(s/60|0).padStart(2,'0')+':'+String(s%60).padStart(2,'0')
 $('#bio div').style.transform='scaleX('+immune/IMMUNE+')'
 $('#bio span').textContent=safe?'UV SAFE':'IMMUNITY'
}
if(import.meta.env.DEV&&location.search.includes('test')){
 window.testGame={
  aim(yaw,pitch){player.yaw=yaw;player.pitch=pitch},
  bearing(a){player.yaw=a},
  underground(x,z){deep.locate(x,z)},
  encounter(){
   player.reset();mode=2;action.reset();crowd.reset()
   for(const other of crowd.agents.slice(1,3))other.p.z=-37
   const a=crowd.agents[0]
   a.p.set(0,1,-29.32);player.p.set(0,1,-27)
  },
  place(x,y,z){player.reset();player.p.set(x,y,z);mode=2;action.reset()},
  advance(n){
   for(let i=0;i<n;i++)update(1/60)
   return {deep:deep.active,glide:player.glide,ground:player.ground,flowers:deep.flowers.length,height:deep.flowers.at(-1)?.p.y,roots:deep.saved(),z:player.p.z,y:player.p.y,yaw:player.yaw,speed:player.v.length(),uv:ultraviolet,slide:player.slide,ride:!!player.ride,checkpoint,safe,hp,won,immune,energy:player.energy,boost:player.boost,frozen:action.frozen,hits:crowd.agents.filter(a=>a.hp<2).length,dead:crowd.agents.filter(a=>a.dead).length}
  }
 }
}

function hud(day){
 const threat=active?pursuit:crowd.agents.filter(a=>!a.dead&&a.p.distanceTo(deep.active?player.p:camera.position)<11).length
 const level=land.level||(day<.28&&!safe?Math.min(4,Math.ceil(threat/2)):0)
 $('#chase').hidden=!level
 $('#chase span').textContent='CHASE 0'+level
 document.querySelectorAll('#chase i').forEach((pip,i)=>pip.classList.toggle('hot',level>i))
 $('#stamina').style.transform='scaleX('+(player.energy??1)+')'
}
if(!import.meta.env.DEV||!location.search)intro()
