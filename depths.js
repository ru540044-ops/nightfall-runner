import * as T from 'three'
import {group,mesh,box,gem,rock,orb,rod,cone,matte,glow,red,ice,cyan,gold,V,TAU,rand,up,batch} from './deep-forms'
import {world,floor,depth,pools} from './cavern'
import {blocks} from './city'
import {diver} from './diver'
const {sin,cos,hypot,PI}=Math
const {damp,smoothstep,clamp,lerp}=T.MathUtils
const ground=(x,z)=>floor(-x,50-z)-70
const globalPoint=(x,y,z)=>new V(-x,y-70,50-z)
function spores(parent){
 const geo=new T.BufferGeometry(),p=[]
 for(let k=0;k<2100;k++)p.push(rand()*48-24,rand()*26-13,rand()*48-24)
 geo.setAttribute('position',new T.Float32BufferAttribute(p,3))
 const m=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,
 uniforms:{clock:{value:0},shaft:{value:0}},
 vertexShader:`uniform float clock,shaft;varying float f;
 void main(){
 vec3 a=position;
 a.y=mod(a.y+clock*(.27+shaft*2.),26.)-13.;
 a.x+=sin(clock*.6+a.z)*.6;
 vec4 v=modelViewMatrix*vec4(a,1.);
 gl_Position=projectionMatrix*v;
 gl_PointSize=clamp(26./max(1.,-v.z),1.,5.);
 f=(.6+.4*sin(a.z*14.+clock*1.4))*smoothstep(0.,3.,-v.z)*(1.-smoothstep(4.,19.,-v.z));
 }`,
 fragmentShader:`uniform float shaft;varying float f;
 void main(){
 float r=length(gl_PointCoord-.5);
 gl_FragColor=vec4(mix(vec3(.78,1.7,2.),vec3(4.,.16,.023),shaft),f*(1.-smoothstep(.08,.5,r)));
 }`})
 const swarm=new T.Points(geo,m);swarm.frustumCulled=false;parent.add(swarm)
 return (p,t,shaft)=>{swarm.position.copy(p);m.uniforms.clock.value=t;m.uniforms.shaft.value=shaft}
}
function flower(parent,q,normal){
 const petals=new T.Group()
 const bud=group(parent,...q)
 bud.quaternion.setFromUnitVectors(up,normal)
 mesh(bud,rod,cyan,0,.22,0,.028,.48,.028)
 for(let k=0;k<9;k++){
  const a=k*TAU/9
  const petal=group(petals,0,.4,0);petal.rotation.y=a
  mesh(petal,rock,k%3?ice:gold,.18,.086,0,.221,.067,.09,0,0,.54)
 }
 batch(petals,bud)
 mesh(bud,orb,gold,0,.57,0,.135,.19,.135)
 return bud
}
// Rising embers and eddies of luminous vapour, sampled in a cylindrical volume.
function vent(parent){
 const geo=new T.BufferGeometry(),p=[]
 for(let i=0;i<780;i++)p.push(rand()*TAU,rand()*54,rand())
 geo.setAttribute('position',new T.Float32BufferAttribute(p,3))
 const m=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  uniforms:{clock:{value:0}},
  vertexShader:`uniform float clock;varying float alpha;varying float spark;
  void main(){
   float k=position.z;
   float y=mod(position.y+clock*(2.8+3.*k),54.)-46.;
   float a=position.x+.22*clock+.17*y;
   float r=3.5+4.8*k+.49*sin(3.*a);
   spark=step(.24,k);
   vec3 p=vec3(cos(a)*r,y,24.+sin(a)*r);
   vec4 v=modelViewMatrix*vec4(p,1.);
   gl_Position=projectionMatrix*v;
   alpha=(1.-smoothstep(0.,8.,y))*smoothstep(0.,4.,-v.z)*(.5+.5*sin(position.y*21.+clock));
   gl_PointSize=clamp(mix(980.,33.,spark)/max(1.,-v.z),1.,200.);
  }`,
  fragmentShader:`varying float alpha;varying float spark;
  void main(){
   float r=length(gl_PointCoord-.5);
   float glow=pow(max(0.,1.-r*2.),2.);
   gl_FragColor=vec4(mix(vec3(.93,.002,.04),vec3(6.,.33,.03),spark),glow*alpha*mix(.22,1.,spark));
  }`})
 const plume=new T.Points(geo,m);plume.frustumCulled=false;parent.add(plume)
 return plume
}

export function depths(scene,player,crowd,sound){
 const land=group(scene,0,-70,50);land.rotation.y=PI
 const {base,outer,roots,obstacles,hazard,ground:floorMesh,roof}=world(land)
 const effects=group(scene),lights=group(scene),diving=diver(effects)
 const plume=vent(scene)
 const dust=spores(effects)
 const shadow=mesh(effects,orb,new T.MeshBasicMaterial({color:0x010208,transparent:true,opacity:.64,depthWrite:false}),0,0,0,.57,.03,.35)
 const lanterns=Array.from({length:6},()=>{const light=new T.PointLight(0xffffff,0,15,1.5);lights.add(light);return light})
 const poolsLight=group(scene)
 // Blocks come and go with the streamed city, so read them as they are now.
 const box=new T.Box3(),impact=new V()
 function cityImpact(distance){
  let best
  for(const b of blocks){
   box.min.set(b.x,b.y,b.z);box.max.set(b.X,b.Y,b.Z)
   if(!ray.ray.intersectBox(box,impact))continue
   const d=impact.distanceTo(ray.ray.origin)
   if(d>distance)continue
   distance=d
   const n=new V()
   for(const axis of ['x','y','z']){
    if(Math.abs(impact[axis]-box.min[axis])<.0001){n[axis]=-1;break}
    if(Math.abs(impact[axis]-box.max[axis])<.0001){n[axis]=1;break}
   }
   best={point:impact.clone(),normal:n}
  }
  return best
 }
 const flowers=[],shots=[]
 const ray=new T.Raycaster()
 let active=false,age=0,lastThrow=-1,descent=false
 const p=player.p,v=player.v
 for(const r of roots){
  r.p=globalPoint(r.x,r.y,r.z)
  r.trunk.emissive.set(0x321407)
 }
 const nearest=()=>roots.slice().sort((a,b)=>a.p.distanceToSquared(p)-b.p.distanceToSquared(p))[0]
 const saved=()=>roots.filter(r=>r.on).length
 const protectedAt=q=>roots.some(r=>r.on&&r.p.distanceTo(q)<9)
 const bloomAt=(q,normal=up)=>{
  const bud=flower(poolsLight,q,normal)
  const halo=mesh(bud,new T.TorusGeometry(1,.012,6,50),ice,0,.12,0,1,1,1,PI/2)
  const spray=group(bud,0,.57,0)
  const sparks=new T.Group()
  for(let i=0;i<22;i++){
   const a=TAU*rand()
   mesh(sparks,gem,i%4===0?gold:ice,cos(a)*rand(),rand()*1.28,sin(a)*rand(),.014,.036,.014)
  }
  batch(sparks,spray)
  const lamp=q.clone().addScaledVector(normal,.92)
  flowers.push({p:lamp,bud,halo,spray,age:0})
 }
 function clear(){
  for(const a of flowers){a.halo.geometry.dispose();a.bud.traverse(o=>{if(o.isInstancedMesh)o.dispose()});a.bud.removeFromParent()}
  for(const a of shots)a.obj.removeFromParent()
  flowers.length=shots.length=0
  for(const r of roots){r.on=false;r.age=0}
  lastThrow=-1
 }
 function enable(on){
  active=on;player.deep=on;player.glide=player.climbing=false
  document.body.classList.toggle('deep',on)
  document.getElementById('Space')?.setAttribute('aria-label',on?'Jump / Glide':'Jump / Mantle')
  document.getElementById("breach").textContent=on?"RETURN ↑":"DEEP ZONE ↓"
  effects.visible=on;lights.visible=on;base.visible=on
 }
 // Underground pack shares the same combat targets and death states as the city.
 for(const [x,z] of [[-3,14],[5,8],[-6,0],[-9,-6],[7,-7],[13,-12],[18,-24],[-18,-24],[-29,-20],[-21,-33],[30,-23],[12,4],[1,-30],[0,-13],
  [-50,-46],[-55,-58],[52,-50],[62,-48],[-54,48],[-62,44],[50,44],[60,36],[-46,6],[46,4],[4,-58],[-20,52],[30,44],[-44,-20]]){
  const home=globalPoint(x,floor(x,z),z)
  crowd.agents.push({mutant:true,home,p:home.clone(),phase:rand()*TAU,kick:new V(),hp:2,dead:false,stun:0})
 }
 function hunt(dt,safe,uv){
  let count=0,source=null,nearest=Infinity
  for(const a of crowd.agents){
   if(!a.mutant)continue
   if(a.stun>0){a.stun=Math.max(0,a.stun-dt);a.p.addScaledVector(a.kick,dt);a.kick.multiplyScalar(Math.exp(-6*dt));continue}
   if(a.dead)continue
   const d=a.p.distanceTo(p)
   if(d>25)continue
   const normal=a.p.clone().sub(p);normal.y=0;normal.normalize()
   const lit=uv&&d<8&&normal.dot(new V(-sin(player.yaw),0,-cos(player.yaw)))>.64
   const bloom=flowers.find(f=>f.p.distanceTo(a.p)<6)
   const root=roots.find(r=>r.on&&r.p.distanceTo(a.p)<10.5)
   const next=a.p.clone()
   if(lit||root||bloom||safe){
    const threat=(root||bloom)?.p||p
    const away=a.p.clone().sub(threat);away.y=0
    next.addScaledVector(away.normalize(),dt*4.2)
    if(lit||bloom)a.hp-=dt*(lit?1.4:.78)
    if(a.hp<=0){a.dead=true;a.stun=.56}
   }else if(d<14&&!descent){
    count++
    if(d>1.28)next.addScaledVector(normal,-dt*(2.45+.46*sin(a.phase)))
    if(d<nearest){source=a;nearest=d}
   }
   for(const b of crowd.agents){
    if(!b.mutant||a===b||b.dead)continue
    const gap=a.p.distanceTo(b.p)
    if(gap<1)next.addScaledVector(a.p.clone().sub(b.p),dt*(1-gap)*8)
   }
   const y=ground(next.x,next.z)
   if(Math.abs(next.x)<75&&next.z>-25&&next.z<125&&y<a.p.y+.38)a.p.copy(next)
   a.p.y=ground(a.p.x,a.p.z)
  }
  return {count,nearest,source}
 }
 function enter(){
  enable(true);descent=true
  player.slide=player.jump=player.impact=player.tumble=player.boost=0
  player.ground=false;player.pitch=-.91;player.yaw=PI
  v.x=0;v.z=5
 }
 function exit(){
  enable(false);player.reset()
  p.set(0,0,9);player.yaw=0;descent=false
 }
 function launch(fast=false){
  if(age-lastThrow<.35)return
  floorMesh.updateWorldMatrix(true,false);roof.updateWorldMatrix(true,false);lastThrow=age
  const q=p.clone().add(new V(0,1.34,0))
  const pitch=clamp(player.pitch,-1.2,1.42)
  const u=new V(-sin(player.yaw)*cos(pitch),sin(pitch),-cos(player.yaw)*cos(pitch)).multiplyScalar(fast?30:13)
  if(!fast)u.y+=3.5
  shots.push({obj:mesh(poolsLight,orb,ice,...q,.12,.12,.12),u,fast,time:0})
  sound(520,1320,.18)
 }
 function fly(dt){
  for(let i=shots.length-1;i>=0;i--){
   const a=shots[i],q=a.obj.position
   a.time+=dt
   a.u.y-=dt*(a.fast?0:14)
   const step=a.u.clone().multiplyScalar(dt)
   ray.set(q,step.clone().normalize());ray.far=step.length()+.015
   const shaft=q.y<0&&hypot(q.x,q.z-24)<10
   const surface=q.y>-43&&!shaft
   const hit=surface?cityImpact(ray.far):ray.intersectObjects([floorMesh,roof],false)[0]
   q.add(step)
   let normal
   if(hit){
    q.copy(hit.point)
    normal=hit.normal??hit.face.normal.clone().transformDirection(hit.object.matrixWorld)
    if(normal.dot(a.u)>0)normal.negate()
   }
   if(!surface&&!normal&&q.y<=ground(q.x,q.z)){q.y=ground(q.x,q.z);normal=up}
   if(!normal&&q.y<-46)for(const o of obstacles){
    if(q.y>o.top-70||q.y<o.y-70)continue
    const dx=q.x+o.x,dz=q.z-50+o.z,d=hypot(dx,dz)
    if(d<o.r){
     normal=new V(dx,0,dz).normalize()
     q.x=-o.x+normal.x*o.r;q.z=50-o.z+normal.z*o.r
     break
    }
   }
   if(!surface&&q.y>-47&&hypot(q.x,q.z-24)>9.1)normal=new V(-q.x,0,24-q.z).normalize()
   if(normal||a.time>4){
    if(normal){bloomAt(q,normal);sound(770,1840,.48)}
    a.obj.removeFromParent();shots.splice(i,1)
   }
  }
 }
 function step(dt,k){
  const {yaw}=player,forward=k.forward||Number(!!k.KeyW)-Number(!!k.KeyS),right=k.horizontal||Number(!!k.KeyD)-Number(!!k.KeyA)
  const wish=new V(right*cos(yaw)-forward*sin(yaw),0,-forward*cos(yaw)-right*sin(yaw)).clampLength(0,1)
  const jump=player.jump>0
  player.jump=0;player.slide=Math.max(0,player.slide-dt)
  player.slideBuffer=Math.max(0,player.slideBuffer-dt)
  if(jump){
   if(player.ground){v.y=7.25;player.ground=false}
   else if(!player.climbing){player.glide=!player.glide;sound(440,97,.32)}
  }
  if(player.ground&&(k.KeyC||player.slideBuffer)&&!player.held){player.slide=.72;player.held=true}
  if(!k.KeyC&&!player.slideBuffer)player.held=false
  const dash=(k.ShiftLeft||k.ShiftRight)&&player.energy>.05&&wish.lengthSq()>.1
  const speed=player.slide?10:dash?8.9:player.glide?7:5.9
  for(const a of ['x','z'])v[a]=damp(v[a],wish[a]*speed,player.ground?12:3,dt)
  v.y=Math.max(-30,v.y-23*dt)
  if(player.glide)v.y=damp(v.y,-3.25,10,dt)
  const q=p.clone().addScaledVector(v,dt)
  if(q.y>-49){
   const r=hypot(q.x,q.z-24)
   if(r>7.45){q.x*=7.45/r;q.z=24+(q.z-24)*7.45/r}
  }
  q.x=clamp(q.x,-76,76);q.z=clamp(q.z,-26,126)
  for(const o of obstacles){
   const dx=q.x+o.x,dz=q.z-50+o.z,d=hypot(dx,dz)
   if(d<o.r+.23&&q.y<o.top-70&&d>.001){
    q.x=-o.x+dx*(o.r+.23)/d;q.z=50-o.z+dz*(o.r+.23)/d
   }
  }
  const h=ground(q.x,q.z),diff=h-p.y
  player.climbing=false
  if(diff>.035&&diff>hypot(q.x-p.x,q.z-p.z)*.85){
   if((k.Space||player.ground||diff<.34)&&wish.lengthSq()>.05){
    player.climbing=true;q.y=p.y+dt*3
    const f=clamp(dt*3/diff,0,1)
    q.x=lerp(p.x,q.x,f);q.z=lerp(p.z,q.z,f);v.y=0
   }else{q.x=p.x;q.z=p.z}
  }
  const landed=q.y<=ground(q.x,q.z)+.023
  if(landed){
   if(!player.ground&&v.y< -12){player.fallDamage=32;sound(91,24,.44)}
   q.y=ground(q.x,q.z);v.y=0;player.glide=false;descent=false
  }
  p.copy(q);player.ground=landed
  player.energy=clamp(player.energy+dt*(player.climbing?-.15:dash?-.095:.12),0,1)
  player.stride+=dt*(player.climbing?6:hypot(v.x,v.z)*1.75)
  if(descent)player.pitch=damp(player.pitch,p.y< -46?-.21:-.96,1.8,dt)
 }
 function pulse(dt){
  age+=dt
  fly(dt)
  for(const f of flowers)f.age+=dt
  if(!active)return
  for(const r of roots){
   if(!r.on&&p.distanceTo(r.p)<3.9&&player.ground){r.on=true;sound(220,1300,1.45,.2)}
   if(r.on)r.age+=dt
  }
 }
 function addFlares(add){
  for(const a of flowers){
   a.bud.visible=p.distanceToSquared(a.p)<35*35
   if(!a.bud.visible)continue
   a.bud.scale.setScalar(.54+.71*smoothstep(a.age,0,.34))
   a.halo.visible=a.age<.5;a.halo.scale.setScalar(.2+3.2*a.age)
   a.spray.visible=a.age<.74
   a.spray.scale.setScalar(a.age*2.8)
   a.spray.rotation.y=a.age*3
   add(a.p,0x81f6ff,20+Math.max(0,.6-a.age)*19,15)
  }
  for(const a of shots)add(a.obj.position,0xbaf8ff,24,9)
 }
 function surfaceLights(){
  const sources=[]
  addFlares((q,color,power,radius)=>sources.push({q,color,power,radius}))
  sources.sort((a,b)=>p.distanceToSquared(a.q)-p.distanceToSquared(b.q))
  lights.visible=sources.length>0
  if(!lights.visible)return
  lanterns.forEach((l,i)=>{
   const a=sources[i]
   l.intensity=a?.power??0
   if(a){l.position.copy(a.q);l.color.set(a.color);l.distance=a.radius}
  })
 }
 function view(camera,hemi,sun,lamp,bloom,uv,uvInside,ultraviolet,strike){
  const y=p.y,shaft=smoothstep(y,-57,-43)
  const r=nearest(),range=r.p.distanceTo(p)
  const light=Math.max(...roots.map(a=>a.on?(1-smoothstep(p.distanceTo(a.p),7,23))*smoothstep(a.age,0,1.25):0))
  const dir=new V(0,0,-1).applyEuler(new T.Euler(player.pitch,player.yaw,0,'YXZ'))
  camera.position.copy(p);camera.position.y+=player.slide?1:1.48
  camera.position.addScaledVector(dir,-(descent?lerp(1,5.4,smoothstep(-y,-.3,4)):3.42))
  if(descent&&player.glide){
   camera.position.y+=.96
   camera.position.addScaledVector(dir,-.9)
  }
  if(!descent){
   const shoulder=camera.aspect<.8?.46:.83
   camera.position.x+=cos(player.yaw)*shoulder
   camera.position.z-=sin(player.yaw)*shoulder
   camera.position.y+=.33
  }
  // Pull the orbit camera forward before it crosses the ground or a cliff.
  if(y< -49){
   const pivot=new V(p.x,p.y+1.44,p.z)
   const desired=camera.position.clone()
   for(let k=1;k<=14;k++){
    const sample=camera.position.lerpVectors(pivot,desired,k/14)
    if(sample.y<ground(sample.x,sample.z)+.22||obstacles.some(o=>sample.y<o.top-70&&hypot(sample.x+o.x,sample.z+o.z-50)<o.r+.14)){
     camera.position.lerpVectors(pivot,desired,Math.max(.14,(k-1)/14))
     break
    }
   }
  }
  camera.rotation.set(player.pitch,player.yaw,0,'YXZ')
  camera.fov=camera.aspect<.8?78:descent?77:66;camera.updateProjectionMatrix()
  diving.pose(player,age,strike)
  shadow.visible=player.ground
  shadow.position.copy(p);shadow.position.y+=.025
  shadow.rotation.set(-Math.atan2(ground(p.x,p.z+.12)-ground(p.x,p.z-.12),.24),0,Math.atan2(ground(p.x+.12,p.z)-ground(p.x-.12,p.z),.24))
  sun.intensity=0;hemi.color.set(0x699abc);hemi.intensity=.017+light*1.39+shaft*.41
  uv.intensity=uvInside.intensity=0
  lamp.intensity=ultraviolet?15:0
  lamp.color.set(0x813cff)
  scene.environmentIntensity=0
  scene.background=new T.Color(0x01030a)
  scene.fog.color.set(0x01050d).lerp(new T.Color(0x144364),light).lerp(new T.Color(0x230512),shaft)
  scene.fog.density=lerp(lerp(.091,.027,light),.046,shaft)
  hazard.uniforms.time.value=age
  bloom.strength=.54-light*.22;bloom.threshold=1.1;bloom.radius=.48
  dust(p,age,shaft)
  const sources=[]
  const add=(q,color,power,radius)=>sources.push({q,color,power,radius})
  for(const a of roots){
   const f=smoothstep(a.age,0,1.25)
   a.group.visible=a.p.distanceTo(p)<(a.on?80:55)||p.y>-49
   a.aurora.visible=a.on
   a.aurora.rotation.y=-a.age*.28
   a.shaft.opacity=.46+.24*sin(age*2)+.46*Math.exp(-a.age)
   a.ring.visible=a.on
   a.ring.scale.set(1.5+((a.age*3)%8),1.5+((a.age*3)%8),.38)
   a.beam.visible=a.on;a.beam.material.opacity=.38+.37*Math.exp(-a.age)
   a.beam.scale.x=a.beam.scale.z= .34+.05*sin(age*3)+1.35*Math.exp(-a.age*2)
   a.veins.color.set(a.on?0xffb74b:0xb35621).multiplyScalar(a.on?2.12:1.35)
   a.trunk.emissive.set(a.on?0x57220f:0x351605)
   add(a.p.clone().add(new V(0,3,0)),0xffae41,10+f*84,7+f*18)
  }
  addFlares(add)
  for(const [x,z] of pools){
   add(globalPoint(x,floor(x,z)+1,z),0xff1334,19,9)
  }
  sources.sort((a,b)=>p.distanceToSquared(a.q)-p.distanceToSquared(b.q))
  sources.unshift({q:p.clone().add(new V(sin(player.yaw)*.8,2.35,cos(player.yaw)*.8)),color:0x89c7ff,power:1.5,radius:4.6})
  if(shaft) sources.unshift({q:new V(0,y-5,24),color:0xff2536,power:465,radius:26})
  lanterns.forEach((l,i)=>{
   const a=sources[i];l.position.copy(a.q);l.color.set(a.color);l.intensity=a.power;l.distance=a.radius
  })
 }
 function picture(i,glide=false){
  clear();enable(true);player.reset();player.deep=true;age=3;descent=i===0
  const [x,z,y,pitch,yaw]=[[0,27,63,-1.07,0],[1.6,22,0,-.24,0],[-1,10,0,.21,.09],[2,20,0,-.26,-.31]][i]
  p.copy(globalPoint(x,y||floor(x,z),z));player.yaw=PI+yaw;player.pitch=pitch
  player.ground=!descent;player.glide=i===0&&glide
  if(i===1){
   land.updateMatrixWorld(true)
   launch(false)
   for(let j=0;j<90&&shots.length;j++)fly(1/120)
   for(const f of flowers)f.age=.31
  }
  if(i===3){bloomAt(globalPoint(0,floor(0,16),16));flowers[0].age=3}
  if(i===2){
   const vantage=p.clone()
   p.copy(roots[0].p);pulse(1.4);p.copy(vantage)
  }
 }
 function guide(camera){
  const goal=roots.filter(a=>!a.on).sort((a,b)=>a.p.distanceToSquared(p)-b.p.distanceToSquared(p))[0]
  const marker=document.querySelector('#marker')
  marker.hidden=!goal||descent||goal.p.distanceTo(p)<6
  if(marker.hidden)return
  const projected=goal.p.clone().add(new V(0,3,0)).project(camera)
  let dx=projected.z>1?(projected.x<0?1:-1):projected.x
  marker.style.left=clamp(50+50*dx,11,89)+'%'
  marker.style.top=clamp(48-50*projected.y,32,50)+'%'
  marker.classList.add('waypoint')
  marker.querySelector('i').textContent=dx<-.83?'❮':dx>.83?'❯':'✧'
  marker.querySelector('span').textContent=Math.ceil(p.distanceTo(goal.p))+' m'
 }
 function locate(x,z){
  enable(true);player.reset();descent=false;p.copy(globalPoint(x,floor(x,z),z));player.yaw=PI;player.pitch=-.17
 }
 function show(elapsed=0){
  if(!active)surfaceLights()
  plume.visible=active?p.y> -53:p.z> -8
  plume.material.uniforms.clock.value=elapsed
  outer.visible=active?p.y> -60:p.z> -23
  base.visible=active
 }
 return {locate,guide,hunt,enter,exit,launch,step,pulse,view,clear,enable,show,picture,roots,nearest,saved,flowers,shots,
 get active(){return active},get descent(){return descent},get safe(){return protectedAt(p)},get toxic(){return player.ground&&depth(-p.x,50-p.z)<1}}
}
