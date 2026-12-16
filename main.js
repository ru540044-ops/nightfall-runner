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
 renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=day>0&&(Math.abs(sun.target.position.z-camera.position.z+9)>3||Math.abs(sun.target.position.x-camera.position.x)>4||Math.abs((sun.userData.day??-1)-day)>.04)
 if(renderer.shadowMap.needsUpdate){
 sun.userData.day=day
 sun.target.position.set(camera.position.x,0,camera.position.z-9)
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
import {swarm} from "./infected"
const crowd=swarm(scene,uv.userData.detail)
let immune=45,safe=false,checkpoint=0
import {gloves} from "./hands"
const reach=gloves(camera)
function render(day){
 deep.show(elapsed)
 skyline.visible=skybox.visible=!deep.active
 if(deep.active){
  renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=false
  deep.view(camera,hemi,sun,lamp,bloom,uv,uv.userData.inside,ultraviolet,action.swinging)
  camera.updateMatrixWorld()
  crowd.draw(camera,elapsed,0)
  const roots=deep.saved()
  $('#depthTrack').hidden=deep.descent
  $('#depthTrack').classList.toggle('secured',roots===3)
  document.querySelectorAll('#depthTrack i').forEach((e,k)=>e.classList.toggle('lit',deep.roots[k].on))
  $('#depthTrack span').textContent=roots===3?'NETWORK RESTORED':'UV ROOTS'
  deep.guide(camera)
  $('#breach').textContent='RETURN ↑'
  document.body.classList.toggle('gliding',!!player.glide)
  $('section b').textContent=deep.descent?'THE BREACH':'DEEP ZONE'
  $('section div').textContent=deep.descent?'Jump to glide':roots===3?'Network restored':'Awaken the UV roots'
  $('#time').textContent=Math.max(0,Math.round(-player.p.y))+' m'
  $('#phase').textContent=deep.descent?'DIVE':'DEPTH'
  $('#sun').textContent='↓'
  composer.render();return
 }
 scene.background=null;hemi.color.set(0x92bcff);uv.userData.inside.intensity=26
 for(const mesh of skyline.children)if(mesh.userData.center!=null){
  mesh.visible=Math.abs(mesh.userData.center-camera.position.z)<(day<.1?60:125)
 }
 const foes=crowd.agents.filter(a=>a.p.distanceToSquared(camera.position)<256)
 foes.sort((a,b)=>a.p.distanceToSquared(camera.position)-b.p.distanceToSquared(camera.position))
 uv.userData.feet.forEach((f,i)=>foes[i]?f.set(foes[i].p.x,foes[i].p.z):f.set(800,800))
 crowd.draw(camera,elapsed,day);lighting(day);skybox.position.copy(camera.position)
 camera.updateMatrixWorld()
 const atRim=player.p.z>10&&Math.abs(player.p.x)<4
 const goal=atRim?new T.Vector3(0,-2.8,24):target(camera.position)
 let p=goal.clone().project(camera)
 const hub=shelters.reduce((a,b)=>camera.position.distanceTo(a)<camera.position.distanceTo(b)?a:b)
 uv.position.copy(hub);uv.position.z+=2
 uv.userData.inside.position.copy(hub);uv.userData.inside.position.z-=2
 $('section b').textContent='0'+Math.min(checkpoint+1,3)+'  /  03    '+['OLD TOWN','CROSSING','TERMINAL'][Math.min(checkpoint,2)]
 $('section div').textContent=checkpoint===1?'Cross to the next UV shelter':checkpoint===2?'Reach extraction':'Reach the UV shelter' 
 if(atRim){
  $('section b').textContent='THE BREACH'
  $('section div').textContent='Drop into the deep zone'
 }
 const marker=$('#marker')
 const dx=p.z>1?(p.x>0?-1:1):p.x
 marker.style.left=T.MathUtils.clamp(50+50*dx,8,92)+'%';marker.style.top=T.MathUtils.clamp(46-50*p.y,36,64)+'%'
 $('#marker div i').textContent=atRim?'↓':shelters.includes(goal)?'✚':dx<-.32?'❮':dx>.32?'❯':'◆'
 marker.classList.toggle('waypoint',!shelters.includes(goal))
 marker.hidden=camera.position.distanceTo(goal)<(shelters.includes(goal)?14:3)
 $('#marker span').textContent=Math.round(camera.position.distanceTo(goal))+' m'
 const minutes=Math.floor(940+390*(1-day))
 $('#time').textContent=Math.floor(minutes/60)+':'+String(minutes%60).padStart(2,'0')
 $('#phase').textContent=day>.6?'DAYLIGHT':day>.1?'DUSK':'NIGHT'
 $('#sun').textContent=day>.1?'☀︎':'☾'
 composer.render()
}
function target(p){
 if(checkpoint===1){
  const side=p.x<0?-1:1
  if(p.z>-82&&Math.abs(p.x)<7)return new T.Vector3(0,-2,-86)
  if(p.z>-92&&Math.abs(p.x)<17)return new T.Vector3(side*22,-2,-86)
  if(p.z>-124)return new T.Vector3(side*22,-1,-126)
  if(Math.abs(p.x)>5)return new T.Vector3(0,-1,-126)
 }
 return shelters[Math.min(checkpoint,2)]
}
function frame(i){
 reach(i===1?1:0,2,0)
 const [y,z,day,x=0,yaw=0,cp=0]=[[1.68,6,1],[3.03,-4.45,.43],[-2.32,-60,0],[-2.32,-59,0],
 [-2.32,-86,1,3,-Math.PI/2,1],[-2.32,-57,0],
 [-2.32,-91,.52,-22,0,1],[-1.32,-126,0,14,Math.PI/2,1],
 [-1.32,-149,.36,0,0,2],[-6.32,-199,0,0,0,2],
 [-2.32,-86,.68,-4,Math.PI/2,1],[-6.32,-202,0,0,0,2],[-2.32,-63,.37,0,0,0],[-6.32,-201,0,0,0,2],[-2.32,-61,0,0,0,0]][i]
 checkpoint=cp;camera.position.set(x,y,z);camera.rotation.set(i===1?-.44:-.125,yaw,i===1?.055:0,'YXZ')
 ultraviolet=i===11;document.body.classList.toggle('uv',ultraviolet);immune=(i===3||i===11)?8:45;biomarker()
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
let active=false,won=false,hp=100,elapsed=0,last=0,attack=0,mode=-1,audio
const deep=depths(scene,player,crowd,sound)
const action=combat(scene,camera,crowd,player,sound)
let pursuit=0
const modes=[1,.43,0]
function daylight(){
 if(mode>=0)return modes[mode]
 return 1-T.MathUtils.smoothstep(elapsed,1.2,6.4)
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
 player.reset();action.reset();pursuit=0;hp=100;attack=0;won=false
 if(!retry||checkpoint===3){elapsed=0;checkpoint=0}
 if(checkpoint){
  const h=shelters[checkpoint-1];player.p.set(0,h.y-2,h.z-2)
 }
 crowd.reset();immune=45;safe=false
}
function pause(){
 document.body.classList.remove("playing");clearTouch()
 active=false;$("#help").hidden=false;Object.keys(keys).forEach(k=>delete keys[k])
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
document.onpointerlockchange=()=>{if(!document.pointerLockElement)pause()}
window.onblur=()=>{if(active)pause()}
onmousemove=e=>{
 if(!active||touch)return
 player.yaw-=e.movementX*.002
 player.pitch=T.MathUtils.clamp(player.pitch-e.movementY*.002,-1.39,1.39)
}
addEventListener('mousedown',e=>{if(e.button===0&&active&&!touch)action.request()})
onkeydown=e=>{
 if(e.repeat)return
 keys[e.code]=true
 if(e.code==='KeyN'){mode=mode===2?-1:mode+1;if(!active)render(daylight())}
 if(!active)return
 if(e.code==='Escape'){pause();return}
 if(e.code==='KeyQ')action.request()
 if(e.code==='KeyC')player.slideBuffer=.25
 if(e.code==='Space'){player.jump=.15;e.preventDefault()}
 if(e.code==='KeyR')reset()
 if(e.code==='KeyF')flash()
 if(e.code==='KeyG')deep.launch(e.shiftKey)
 if(e.code==='KeyT'&&deep.active)back()
}
onkeyup=e=>keys[e.code]=false
function update(dt){
 dt=action.tick(dt,safe)
 elapsed+=dt
 const {p}=player
 const before=player.ground
 for(let left=dt;left>0;left-=1/120){
  if(deep.active)deep.step(Math.min(left,1/120),keys)
  else{
   player.step(Math.min(left,1/120),keys)
   if(p.z>17.72&&Math.hypot(p.x,p.z-24)<8.25&&!player.ground)deep.enter()
  }
 }
 deep.pulse(dt)
 if(!before&&player.ground){
  sound(104,27,.25)
  if(player.tumble)sound(240,650,.34,.07)
 }
 if(!deep.active&&p.y<-13){reset(true);sound(182,29,.54)}
 const entered=shelters.findIndex(h=>Math.abs(p.x)<1.75&&Math.abs(h.z-2-p.z)<3.25&&Math.abs(p.y-h.y+2)<1.9)
 safe=deep.active?deep.safe:entered>=0
 if(safe){player.energy=1;if(deep.active)hp=Math.min(100,hp+dt*8)}
 if(entered===checkpoint){checkpoint++;hp=100;immune=45;sound(360,720,.42)}
 const day=deep.active?0:daylight()
 if(player.fallDamage){hp-=player.fallDamage;player.fallDamage=0;attack=.92}
 if(deep.active&&deep.toxic){immune=Math.max(0,immune-5*dt);hp-=16*dt;attack=Math.max(attack,.73)}
 immune=T.MathUtils.clamp(immune+dt*(safe?12:day<.28?-1:3),0,45)
 const {nearest:d,source,count}=deep.active?deep.hunt(dt,safe,ultraviolet):crowd.chase(p,dt,day,safe,ultraviolet,player.yaw)
 pursuit=safe||day>.28?0:Math.max(count,pursuit-dt*1.6)
 ambience(dt,d);attack-=dt
 if(d<1.5&&attack<=0&&!player.tumble){
  attack=.96;hp-=25;sound(138,27,.46,.36)
  const delta=source.p.clone().sub(p)
  const side=delta.x*Math.cos(player.yaw)-delta.z*Math.sin(player.yaw)
  $('#wound').style.setProperty('--side',side<0?'0%':'100%')
 }
 if(hp<=0||immune<=0)reset(true)
 biomarker();hud(day)
 if(checkpoint===3){
  won=true;pause();document.exitPointerLock?.();sound(330,880,.7)
 }
 $('#health').textContent=Math.ceil(hp);$('#meter').style.transform='scaleX('+hp/100+')'
 $('#wound').style.opacity=Math.min(1,Math.max(0,attack-.39)*1.72+(hp===25?.16:0))
 $('#hint').textContent=!active?'':player.boost?'ROLL  /  SPEED BOOST':player.ride?.t>.83||(!player.ground&&player.peak-p.y>.65&&player.v.y< -5)?(touch?'Tap slide to roll':'C  /  Roll'):player.ride?'ZIPLINE':player.climb?'MANTLE':player.wall?'WALL RUN':
 checkpoint===1&&p.z< -77&&p.z> -91&&Math.abs(p.x)<5?'←  Choose a bridge  →':
 lines.some(([a])=>p.distanceTo(a)<5)?(touch?'Walk into the zipline':'E　Ride zipline'):p.z<-14&&p.z>-22?'Sprint along right wall + jump':
 p.z<0&&p.z>-8?(touch?'Push forward to climb':'Hold SPACE to climb'):''
 if(touch){
  const cable=!deep.active&&lines.some(([a])=>p.distanceTo(a)<5)
  document.body.classList.toggle('cable',cable)
  $("#KeyE").classList.toggle("ready",cable&&!player.ride)
 }
 if(deep.active){
  deepHint()
  action.draw();reach(0,2,0);return
 }
 if(p.z>10&&Math.abs(p.x)<4)$('#hint').textContent='DIVE   /   Jump into the breach'
 player.pose(dt,camera);action.draw()
 reach(action.swinging?0:player.tumble?.93:player.climb?1.15:player.ride?0:player.slide?.7:player.ground?0:1,dt,player.stride*.28)
}
function deepHint(){
  $('#hint').textContent=deep.descent?(player.glide?'GLIDING':'Jump to glide'):deep.toxic?'MIASMA':deep.safe?(deep.saved()===3?'RESTORED  /  Pause to return':'UV ROOT  /  SAFE'):deep.flowers.length===0?(touch?'Tap ✧ to light the dark':'G  /  Throw flare'):''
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
 update(dt)
 render(daylight())
 if(active)requestAnimationFrame(loop)
}
reset()

onresize=()=>{size();if(!active)render(daylight())}

function back(){deep.exit();action.reset();safe=false;attack=0;pursuit=0}
function flash(){
 ultraviolet=!ultraviolet
 document.body.classList.toggle('uv',ultraviolet)
}
const clearTouch=controls(player,keys,{active:()=>active,pause,flash,strike:action.request,flare:fast=>deep.launch(fast),back})
$('#cycle').onclick=()=>{mode=mode===2?-1:mode+1;$('#cycle').textContent=['AUTO','DAY','DUSK','NIGHT'][mode+1];render(daylight())}
$('#restart').onclick=()=>{reset();$('button').click()}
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
 $('#bio strong').textContent='00:'+String(Math.ceil(immune)).padStart(2,'0')
 $('#bio div').style.transform='scaleX('+immune/45+')'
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
 const level=day<.28&&!safe?Math.min(4,Math.ceil(threat/2)):0
 $('#chase').hidden=!level
 $('#chase span').textContent='CHASE 0'+level
 document.querySelectorAll('#chase i').forEach((pip,i)=>pip.classList.toggle('hot',level>i))
 $('#stamina').style.transform='scaleX('+(player.energy??1)+')'
}
