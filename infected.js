import * as T from 'three'
import {roamers} from './world'
export function infected(scene){
 const group=new T.Group(),body=new T.Group(),head=new T.Group()
 group.add(body);body.add(head)
 const skin=0x665c4d,wound=0x351010,cloth=0x382d28,pants=0x1e2025,black=0x0e090a
 let seed=736
 const rand=()=>((seed=seed*16807%2147483647)/2147483647)
 const mats=new Map(),shape=new T.SphereGeometry(1,12,9)
 function part(parent,c,x,y,z,w,h,d,rx=0,rz=0){
  if(!mats.has(c))mats.set(c,c==='eye'?new T.MeshBasicMaterial({color:new T.Color(14,2,.04)}):new T.MeshStandardMaterial({color:c,roughness:.84}))
  let m=new T.Mesh(shape,mats.get(c))
  m.position.set(x,y,z);m.scale.set(w,h,d);m.rotation.set(rx,0,rz);m.castShadow=true;parent.add(m)
  return m
 }
 body.position.y=.88
 part(body,pants,0,.02,0,.206,.157,.145)
 part(body,cloth,0,.29,.038,.205,.32,.135,.19)
 part(body,cloth,0,.505,.095,.278,.202,.168,.28)
 part(body,skin,0,.66,.184,.092,.161,.086,.69)
 for(let i=0;i<25;i++){
  const x=(rand()-.5)*.31
  part(body,i%3?wound:0x21191a,x,rand()*.44+.129,.19+.045*Math.cos(x*17),rand()*.046,.1*rand()+.034,.019,.15,rand()*.2)
 }
 head.position.set(.035,.777,.265)
 head.rotation.set(.06,0,-.23)
 part(head,skin,0,.018,0,.126,.157,.134)
 part(head,0x524338,0,-.077,.059,.099,.102,.091)
 part(head,black,0,-.093,.144,.063,.045,.015)
 part(head,skin,0,-.033,.144,.023,.041,.027,.25)
 for(let j=-3;j<4;j++)part(head,0x9f937c,j*.012,-.074,.155,.006,rand()*.008+.005,.006)
 // Extra clothing is hidden per pose for different silhouettes.
 const hood=part(head,0x2c3337,0,.056,-.042,.159,.174,.161)
 const brim=part(head,0x302d25,0,.121,.074,.163,.024,.161,.11)
 const cap=part(head,0x4b4535,0,.14,0,.145,.078,.145)
 const strap=part(body,0x171b1b,0,.376,.239,.039,.32,.019,.25,-.57)
 group.userData.outfit=i=>{
  hood.scale.setScalar(0.0001)
  if(i%3===1)hood.scale.set(.159,.174,.161)
  brim.scale.set(.163,.024,.161).multiplyScalar(i%3===0?1:.0001)
  cap.scale.set(.145,.078,.145).multiplyScalar(i%3===0?1:.0001)
  strap.scale.set(.039,.32,.019).multiplyScalar(i%2===0?1:.0001)
 }
 const limbs=[]
 for(let s of [-1,1]){
  part(head,black,.055*s,.014,.12,.047,.038,.019,0,s*.24)
  part(head,'eye',.055*s,.011,.143,.018,.011,.01,0,s*.24)
  part(head,skin,.056*s,.04,.125,.059,.019,.027,0,s*.32)
  part(head,wound,.073*s,-.05,.111,.022,.059,.019,0,s*.23)
  part(head,skin,s*.124,-.01,0,.023,.045,.023)
  const leg=new T.Group(),arm=new T.Group()
  leg.position.set(s*.115,.88,0);group.add(leg)
  arm.position.set(.263*s,.531,.091);body.add(arm)
  part(leg,pants,0,-.215,.055,.116,.28,.117,-.23,s*.085)
  part(leg,pants,.028*s,-.604,.042,.072,.218,.088,.28,s*.055)
  part(leg,black,.044*s,-.816,.064,.086,.071,.154)
  part(arm,cloth,0,-.115,0,.111,.214,.103,0,s*.17)
  part(arm,wound,.03*s,-.276,.013,.078,.132,.076,-.21)
  part(arm,skin,.026*s,-.461,.109,.061,.185,.066,-.47)
  part(arm,wound,.02*s,-.635,.192,.053,.08,.04,-.2)
  for(let i=0;i<4;i++)part(arm,skin,(i-1)*.023*s,-.718,.207,.009,.058,.01,.14,.07*i)
  limbs.push({arm,leg,s})
 }
 group.userData.pose=(t,attack)=>{
  const gait=Math.sin(t*7+.7)
  head.rotation.z=-.23+Math.sin(t*3)*.085
  body.rotation.set(.21+Math.cos(t*14)*.033,gait*.1,.075)
  for(let {arm,leg,s} of limbs){
   leg.rotation.x=gait*s*.32
   arm.rotation.set(-.54-gait*s*.4-.36*s-attack*.46,0,s*.3)
  }
 }
 group.userData.pose(0,.36)
 scene.add(group);return group
}
// Animate one joint hierarchy, then transfer the pose of each runner to two GPU batches.
export function swarm(scene,detail){
 const rig=infected(new T.Group()),parts=[],eyes=[]
 rig.traverse(o=>{if(o.isMesh)(o.material.isMeshBasicMaterial?eyes:parts).push(o)})
 const regions=[
  [0,1,-38,-26,3],[0,-4,-67,-57,6],
  ...[-22,22].flatMap(x=>[[x,-4,-95,-80,4],[x,-3,-116,-102,5],[x,-3,-138,-122,4]]),
  [0,-3,-157,-144,3],[0,-8,-188,-175,5],[0,-8,-207,-195,7]
 ]
 const agents=[]
 const fixed=regions.length
 for(const [index,[x,y,min,max,count]] of [...regions,...roamers].entries()){
  for(let j=0;j<count;j++){
   const home=new T.Vector3(x+[-1.9,.8,2.2,-.6,-2.3,1.6,.12][j],y,min+1+(max-min-2)*((j*3+1)%(count+1))/(count+1))
   agents.push({roam:index<fixed?null:index,hp:2,dead:false,stun:0,kick:new T.Vector3(),home,p:home.clone(),min,max,x,phase:agents.length*2.31})
  }
 }
 function batch(list,material){
  const mesh=new T.InstancedMesh(new T.SphereGeometry(1,list===parts?11:7,list===parts?8:5),material,list.length*18)
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.frustumCulled=false
  mesh.castShadow=list===parts;mesh.receiveShadow=list===parts
  if(list===parts)for(let i=0;i<18;i++)list.forEach((o,j)=>mesh.setColorAt(i*list.length+j,o.material.color))
  scene.add(mesh)
  return mesh
 }
 const bodies=batch(parts,new T.MeshStandardMaterial({map:detail.map,bumpMap:detail.bumpMap,bumpScale:.004,roughness:.9}))
 const clothColor=0x382d28,palette=[0x5e3c2f,0x49432f,0x344658,0x42393b,0x564749].map(c=>new T.Color(c))
 const pupils=batch(eyes,eyes[0].material)
 function draw(camera,time,day){
  let n=0
  pupils.material.color.setRGB(10,.78,.03).multiplyScalar(1-day*.97)
  for(const a of agents){
   if((a.dead&&a.stun<.12)||a.p.distanceTo(camera.position)>32||n>=18)continue
   rig.position.copy(a.p)
   const fall=a.dead?T.MathUtils.smoothstep(.65-a.stun,0,.45):0
   rig.rotation.x=0;rig.rotation.z=.28*Math.min(1,a.stun*3)+fall*1.22
   rig.position.y+=fall*.17
   rig.rotation.y=Math.atan2(camera.position.x-a.p.x,camera.position.z-a.p.z)
   rig.scale.setScalar((a.mutant?1.19:.97)+.06*Math.sin(a.phase))
   rig.userData.outfit(a.mutant?1:Math.round(a.phase/2.31))
   rig.userData.pose(time+a.phase,a.stun?0:a.p.distanceTo(camera.position)<3?.97:.15)
   rig.updateMatrixWorld(true)
   parts.forEach((m,j)=>{
    const i=n*parts.length+j
    bodies.setMatrixAt(i,m.matrixWorld)
    if(m.material.color.getHex()===clothColor)bodies.setColorAt(i,palette[Math.floor(a.phase)%palette.length])
   })
   eyes.forEach((m,j)=>pupils.setMatrixAt(n*eyes.length+j,m.matrixWorld))
   n++
  }
  if(bodies.instanceColor)bodies.instanceColor.needsUpdate=true
  bodies.count=n*parts.length;pupils.count=n*eyes.length
  bodies.instanceMatrix.needsUpdate=pupils.instanceMatrix.needsUpdate=true
 }
 function chase(p,dt,day,safe,uv,yaw){
  let nearest=Infinity,source=null,count=0
  for(const a of agents){
   if(a.mutant)continue
   if(a.stun>0){
    a.stun=Math.max(0,a.stun-dt)
    a.p.addScaledVector(a.kick,dt)
    a.kick.multiplyScalar(Math.exp(-6*dt))
    a.p.x=T.MathUtils.clamp(a.p.x,a.x-3,a.x+2.8)
    a.p.z=T.MathUtils.clamp(a.p.z,a.min,a.max)
    continue
   }
   if(a.dead)continue
   if(Math.abs(p.y-a.home.y)>2.2||p.z<a.min-3||p.z>a.max+3||Math.abs(p.x-a.x)>7)continue
   const delta=p.clone().sub(a.p);delta.y=0
   const d=delta.length()
   delta.normalize()
   const flee=uv&&d<7&&delta.x*Math.sin(yaw)+delta.z*Math.cos(yaw)>.74
   if(flee||safe)a.p.lerp(a.home,dt*2)
   else if(d<15&&d>1.05)a.p.addScaledVector(delta,dt*(3.4-day*2+.34*Math.sin(a.phase)))
   for(const b of agents){
    if(b.dead||a===b||b.min!==a.min||a.x!==b.x)continue
    const gap=a.p.distanceTo(b.p)
    if(gap<.85)a.p.addScaledVector(a.p.clone().sub(b.p),dt*(.85-gap)*9)
   }
   a.p.x=T.MathUtils.clamp(a.p.x,a.x-3,a.x+2.8)
   a.p.z=T.MathUtils.clamp(a.p.z,a.min,a.max)
   if(!safe&&!flee){
    if(d<13)count++
    if(a.p.distanceTo(p)<nearest){nearest=a.p.distanceTo(p);source=a}
   }
  }
  return {nearest,source,count}
 }
 return {draw,chase,agents,reset(){for(const a of agents){a.p.copy(a.home);a.dead=false;a.hp=2;a.stun=0;a.kick.setScalar(0)}}}
}
