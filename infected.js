import * as T from 'three'
import {roamers} from './world'

import {TYPES,breed} from './breeds'
import {blocks} from './city'
export {TYPES}

// Blotched, veined, rotting skin drawn once; every part tints it with its own colour.
function rot(){
 const c=document.createElement('canvas');c.width=c.height=256
 const g=c.getContext('2d')
 let seed=91
 const r=()=>((seed=seed*16807%2147483647)/2147483647)
 g.fillStyle='#c9c6b4';g.fillRect(0,0,256,256)
 const dab=(x,y,size,color)=>{g.fillStyle=color;g.beginPath();g.ellipse(x,y,size,size*(.4+r()*.8),r()*6,0,7);g.fill()}
 for(let i=0;i<700;i++)dab(r()*256,r()*256,1+r()*9,['#8f9a7266','#6d5a6e55','#e0dcc444','#4a3a2c44'][i%4])
 for(let i=0;i<26;i++){
  const x=r()*256,y=r()*256,s=4+r()*13
  dab(x,y,s*1.5,'#7a2a3066');dab(x,y,s,'#8e1410dd');dab(x,y,s*.5,'#2c0505ee');dab(x+s*.2,y-s*.2,s*.14,'#e8b0a0cc')
 }
 g.lineCap='round'
 for(let i=0;i<55;i++){
  let x=r()*256,y=r()*256,a=r()*7,w=2.6
  g.strokeStyle=i%3?'#46235099':'#2a3a5599'
  for(let j=0;j<16;j++){
   g.lineWidth=w*=.9;g.beginPath();g.moveTo(x,y)
   a+=(r()-.5)*1.6;x+=Math.cos(a)*7;y+=Math.sin(a)*7;g.lineTo(x,y);g.stroke()
  }
 }
 for(let i=0;i<90;i++){const x=r()*256,y=r()*256;dab(x,y,2.4,'#5a5a18aa');dab(x-.6,y-.6,1.3,'#d8d86acc')}
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping
 return map
}

export function infected(scene){
 const group=new T.Group(),body=new T.Group(),head=new T.Group()
 group.add(body);body.add(head)
 const skin=0x8d8f74,wound=0x6e1410,raw=0x8c1f18,cloth=0x382d28,pants=0x1e2025,black=0x0e090a,bone=0xd8ceae,pus=0xb9b84a,gum=0x4a0f1c,vein=0x53294f
 let seed=736
 const rand=()=>((seed=seed*16807%2147483647)/2147483647)
 const mats=new Map(),shape=new T.SphereGeometry(1,8,6)
 function part(parent,c,x,y,z,w,h,d,rx=0,rz=0){
  if(!mats.has(c))mats.set(c,['eye','sac','bile'].includes(c)?new T.MeshBasicMaterial({name:c,color:new T.Color(14,2,.04)}):new T.MeshStandardMaterial({color:c,roughness:.6}))
  const m=new T.Mesh(shape,mats.get(c))
  m.position.set(x,y,z);m.scale.set(w,h,d);m.rotation.set(rx,0,rz);parent.add(m)
  return m
 }
 const joint=(parent,x,y,z)=>{const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g}
 // A hanging or writhing chain of segments.
 const chains=[]
 function chain(parent,c,x,y,z,n,length,width,dx,dy,dz,wild){
  const links=[]
  let at=joint(parent,x,y,z)
  for(let i=0;i<n;i++){
   const thick=width*(1-i/n*.55)
   part(at,c,dx*length/2,dy*length/2,dz*length/2,thick+Math.abs(dx)*length*.6,thick+Math.abs(dy)*length*.6,thick+Math.abs(dz)*length*.6)
   links.push(at);at=joint(at,dx*length,dy*length,dz*length)
  }
  chains.push({links,wild,phase:chains.length*1.9})
  return links[0]
 }

 body.position.y=.88
 part(body,pants,0,.02,0,.2,.157,.14)
 const belly=joint(body,0,.24,.04),torso=joint(body,0,0,0)
 part(belly,cloth,0,.04,0,.185,.27,.12,.19)
 part(torso,cloth,0,.505,.095,.275,.195,.165,.28)
 part(torso,skin,0,.66,.184,.092,.161,.086,.69)
 // Torn open flank with ribs showing.
 part(torso,gum,-.13,.34,.17,.1,.14,.075,.19)
 for(let i=0;i<5;i++){
  part(torso,bone,-.13,.25+i*.052,.235+i*.006,.105,.012,.022,.19,.16)
  part(torso,bone,-.22,.242+i*.052,.19+i*.006,.02,.012,.08)
 }
 // Spine knobs breaking through the back.
 for(let i=0;i<7;i++){
  part(torso,raw,0,.2+i*.072,-.075+i*.017,.052,.03,.036)
  part(torso,bone,0,.21+i*.072,-.112+i*.02,.022,.022,.055,-.5)
 }
 for(let i=0;i<22;i++){
  const x=(rand()-.5)*.36
  part(torso,[wound,raw,gum][i%3],x,rand()*.46+.12,.2+.03*Math.cos(x*17),rand()*.05+.01,.07*rand()+.025,.018,.15,rand()*.6-.3)
 }
 // Guts spilling from the stomach.
 for(let i=0;i<3;i++)chain(torso,i===1?vein:raw,-.08+i*.075,.17-i*.025,.17,4+i%2,.075,.028,.12*(i-1),-1,.14,.22)
 // Tumours on one shoulder.
 for(let i=0;i<13;i++){
  const x=.17+rand()*.17,y=.52+rand()*.19,z=(rand()-.45)*.24,s=.025+rand()*.055
  part(torso,i%3?skin:vein,x,y,z+.06,s,s*.9,s)
  if(i%3===0)part(torso,pus,x+s*.5,y+s*.5,z+.06,s*.45,s*.45,s*.45)
 }

 head.position.set(.035,.777,.265)
 head.rotation.set(.06,0,-.23)
 const face=joint(head,0,0,0),split=joint(head,0,0,0),jaw=joint(head,0,-.05,.02)
 part(face,skin,0,.018,0,.126,.157,.134)
 part(face,raw,-.075,.05,.06,.07,.09,.072)
 part(face,bone,-.074,.066,.092,.048,.062,.046)
 part(face,black,-.066,.02,.128,.033,.03,.016)
 part(face,black,.055,.014,.12,.047,.038,.019,0,.24)
 part(face,'eye',.055,.011,.143,.019,.012,.01,0,.24)
 part(face,skin,.056,.052,.125,.066,.022,.03,0,.32)
 part(face,skin,.01,-.028,.14,.022,.04,.026,.25)
 part(face,black,.008,-.047,.152,.012,.009,.008)
 for(let i=0;i<9;i++)part(face,i%2?vein:wound,(rand()-.5)*.17,(rand()-.3)*.17,.112+rand()*.02,.008+rand()*.014,.03+rand()*.035,.008,0,rand()*2-1)
 // One eye hangs out on its cord.
 const dangling=chain(face,raw,-.066,.02,.14,3,.028,.009,-.1,-1,.35,.3)
 part(dangling.children[1].children[1].children[1],0xd9d2c0,0,-.022,0,.027,.027,.027)
 // Dislocated jaw full of long teeth, and a tongue.
 part(jaw,0x524338,0,-.055,.05,.098,.048,.092)
 part(jaw,black,0,-.012,.075,.075,.045,.062)
 part(jaw,gum,0,-.03,.098,.078,.02,.05)
 for(let j=-3;j<=3;j++){
  part(jaw,bone,j*.019,-.012,.14-Math.abs(j)*.008,.007,.02+rand()*.016,.007)
  part(face,bone,j*.019,-.058,.142-Math.abs(j)*.008,.007,.018+rand()*.018,.007)
 }
 chain(jaw,0x9a3b4a,0,-.03,.12,5,.045,.022,0,-.55,.83,.55)
 // Split head: two peeled halves lined with teeth, tentacles writhing out of the middle.
 for(const s of [-1,1]){
  const half=joint(split,s*.03,-.04,0);half.rotation.z=-s*.62
  part(half,skin,s*.052,.12,0,.062,.165,.12)
  part(half,raw,s*.012,.12,.012,.036,.152,.102)
  part(half,'eye',s*.092,.13,.102,.015,.01,.01)
  for(let i=0;i<7;i++)part(half,bone,-s*.022,.02+i*.038,.09,.028,.009,.009,0,s*.3)
 }
 for(let i=0;i<5;i++){
  const a=i/5*Math.PI*2
  chain(split,i%2?raw:vein,Math.cos(a)*.03,.03,Math.sin(a)*.03,7,.062,.022,Math.cos(a)*.45,.86,Math.sin(a)*.45,.7)
 }
 // Bloater: distended belly crusted with boils.
 const bloat=joint(body,0,.24,.06)
 part(bloat,skin,0,.06,.09,.3,.28,.25)
 part(bloat,vein,.06,.1,.3,.07,.11,.05)
 for(let i=0;i<22;i++){
  const a=(rand()-.5)*2.4,b=(rand()-.5)*2.1,s=.022+rand()*.045
  part(bloat,i%3?pus:raw,Math.sin(a)*Math.cos(b)*.29,.06+Math.sin(b)*.27,.09+Math.cos(a)*Math.cos(b)*.245,s,s,s)
 }
 // Extra clothing differs between bodies.
 const hood=joint(face,0,.056,-.042),strap=joint(torso,0,.376,.239)
 part(hood,0x2c3337,0,0,0,.159,.174,.161)
 part(strap,0x171b1b,0,0,0,.039,.32,.019,.25,-.57)

 // Plates and a helmet for the armoured, a crown for the king, sacs that glow, a screamer's hair.
 const plates=joint(torso,0,0,0),helmet=joint(face,0,0,0),crown=joint(face,0,0,0),sac=joint(body,0,.24,.06),bile=joint(torso,0,.5,.16),hair=joint(face,0,0,0)
 const steel=0x59636e,gold=0xd9a62e
 part(plates,steel,0,.47,.22,.27,.2,.085,.25);part(plates,steel,0,.2,.2,.22,.11,.085,.2)
 for(const s of [-1,1]){part(plates,steel,s*.27,.57,.09,.12,.09,.13,0,s*.3);part(plates,0x2c3238,s*.13,.5,.3,.03,.03,.02)}
 part(helmet,steel,0,.09,-.005,.15,.11,.16);part(helmet,0x2c3238,0,.06,.135,.12,.022,.03);part(helmet,steel,0,.2,0,.022,.06,.13)
 for(let i=0;i<9;i++){const a=i/9*Math.PI*2;part(crown,gold,Math.sin(a)*.12,.17,Math.cos(a)*.12,.03,.035,.03);part(crown,gold,Math.sin(a)*.125,.23,Math.cos(a)*.125,.016,i%2?.05:.09,.016)}
 part(crown,0x8c1f18,0,.17,.125,.028,.028,.02)
 part(sac,'sac',0,.04,.15,.2,.19,.14);part(sac,'sac',.17,.2,.05,.09,.1,.09);part(sac,'sac',-.19,-.03,.07,.08,.08,.08)
 for(let i=0;i<9;i++){const a=i*2.3;part(sac,vein,Math.sin(a)*.17,.04+Math.cos(a)*.16,.24,.016,.075,.02,0,a)}
 part(bile,'bile',0,.12,.08,.085,.075,.07);for(let i=0;i<6;i++){const a=i*1.9;part(bile,'bile',Math.sin(a)*.2,-.06+Math.cos(a)*.14,.05,.028,.028,.028)}
 for(let i=0;i<14;i++){const a=(i/14-.5)*4.6;part(hair,black,Math.sin(a)*.13,-.07,-Math.cos(a)*.11+.01,.022,.21+rand()*.09,.022,rand()*.2-.1,Math.sin(a)*.22)}

 const limbs=[]
 for(const s of [-1,1]){
  const leg=joint(group,s*.115,.88,0),arm=joint(body,.263*s,.531,.091)
  const upper=joint(arm,0,0,0),claw=joint(arm,.02*s,-.66,.2)
  part(leg,pants,0,-.215,.055,.112,.28,.113,-.23,s*.085)
  part(leg,raw,.02*s,-.45,.09,.05,.07,.05)
  part(leg,bone,.04*s,-.45,.122,.02,.04,.02,.5)
  part(leg,skin,.028*s,-.604,.042,.066,.218,.082,.28,s*.055)
  part(leg,black,.044*s,-.816,.064,.086,.071,.154)
  part(upper,cloth,0,-.115,0,.106,.214,.098,0,s*.17)
  part(upper,raw,.03*s,-.276,.013,.07,.132,.068,-.21)
  part(upper,bone,.072*s,-.31,.03,.017,.09,.017,-.3,s*.3)
  part(upper,skin,.026*s,-.461,.109,.058,.185,.062,-.47)
  for(let i=0;i<5;i++)part(upper,vein,.026*s+(rand()-.5)*.09,-.36-rand()*.25,.12+rand()*.07,.009,.05,.009,-.47,rand()-.5)
  part(claw,wound,0,0,0,.053,.075,.042,-.2)
  for(let i=0;i<4;i++){
   part(claw,skin,(i-1.5)*.027*s,-.08,.015,.01,.062,.012,.14,.09*i*s)
   part(claw,bone,(i-1.5)*.038*s,-.172,.04,.006,.062,.008,-.45,.11*i*s)
  }
  limbs.push({arm,leg,upper,claw,s})
 }

 const TINY=1e-4,put=(g,v)=>g.scale.setScalar(v||TINY)
 let type='walker'
 group.userData.outfit=(kind,i)=>{
  type=kind
  const ripper=kind==='ripper',huge=kind==='giant'||kind==='king',thin=kind==='runner'||kind==='leaper'||kind==='screamer'||kind==='hunter',wide=kind==='bloater'
  put(face,!ripper);put(jaw,!ripper);put(split,ripper)
  jaw.scale.setScalar(kind==='screamer'?1.6:1)
  put(bloat,wide);put(belly,wide||kind==='exploder'?.01:1)
  put(plates,kind==='armored'||kind==='king');put(helmet,kind==='armored');put(crown,kind==='king')
  put(sac,kind==='exploder');put(bile,kind==='spitter');put(hair,kind==='screamer')
  put(hood,i%3===1&&!ripper&&!['armored','king','screamer','shadow','giant'].includes(kind));put(strap,i%2===0&&!wide&&kind!=='armored')
  for(const {upper,claw,leg,arm,s} of limbs){
   const big=ripper&&s===1||huge,long=thin||kind==='crawler'
   upper.scale.set(big?2:kind==='runner'?.78:kind==='armored'?1.3:1,big?1.12:1,big?2:long?.78:1)
   claw.position.y=big?-.74:-.66
   claw.scale.setScalar(big?huge?2.2:2.5:long?1.5:1)
   arm.position.x=(wide||huge?.32:.263)*s
   leg.scale.set(wide||huge?1.35:thin?.82:kind==='armored'?1.2:1,1,wide||huge?1.3:1)
  }
 }
 const PACE={hunter:11,runner:11,leaper:9,shadow:9,crawler:8,bloater:4.5,giant:3.8,king:3.6,armored:5}
 group.userData.pace=kind=>PACE[kind]||6.4
 group.userData.pose=(t,attack)=>{
  const runner=type==='runner'||type==='shadow'||type==='hunter',crawl=type==='crawler',speed=PACE[type]||6.4
  const gait=Math.sin(t*speed+.7),jolt=Math.sin(t*.9)**12*Math.sin(t*41)
  head.rotation.set(.06+jolt*.35,jolt*.5,-.23+Math.sin(t*3)*.1+jolt*.3)
  jaw.rotation.x=.24+Math.sin(t*5.3)*.15+attack*.55
  body.position.y=crawl?.3:.88
  body.rotation.set((runner?.62:.21)+Math.cos(t*speed*2)*.04+attack*.18,gait*.12+jolt*.1,.075+(type==='ripper'?.13:0))
  for(const {arm,leg,s} of limbs){
   leg.position.y=crawl?.2:.88
   // One leg drags behind.
   leg.rotation.x=gait*s*(runner?.62:s<0?.16:.36)
   leg.rotation.z=s<0&&!runner?-.08:0
   if(runner)arm.rotation.set(.55+gait*s*.7-attack*2.2,0,s*.55)
   else arm.rotation.set(-.54-gait*s*.4-.36*s-attack*.75+jolt*.3,0,s*.3)
  }
  if(crawl){
   // Flat on the floor, hauling itself along by its arms.
   body.rotation.set(1.4,gait*.16,0);head.rotation.x=-1.15+jolt*.3
   for(const {arm,leg,s} of limbs){leg.rotation.set(1.5+gait*s*.08,0,s*.12);arm.rotation.set(-2.55+gait*s*.55-attack*.4,0,s*.45)}
  }
  if(type==='screamer'){head.rotation.x=-.5+Math.sin(t*23)*.06;jaw.rotation.x=.85;for(const {arm,s} of limbs)arm.rotation.set(-.3+gait*s*.2-attack,0,s*1.05)}
  if(type==='leaper'){body.rotation.x=.8+attack*.2;body.position.y=.76;for(const {arm,s} of limbs)arm.rotation.set(-1.1-attack*.9+gait*s*.3,0,s*.7)}
  if(type==='giant'||type==='king'){body.rotation.z=gait*.09;for(const {arm,s} of limbs)arm.rotation.set(-.2-gait*s*.35-attack*1.6,0,s*.42)}
  for(const {links,wild,phase} of chains)links.forEach((l,i)=>l.rotation.set(Math.sin(t*(3+wild*4)+phase+i*.8)*wild*.55,0,Math.cos(t*(2.6+wild*3)+phase+i*.7)*wild*.55))
 }
 group.userData.head=head;group.userData.limbs=limbs
 group.userData.outfit('walker',0);group.userData.pose(0,.36)
 scene.add(group);return group
}

// Flat blood pools that stay where something died.
function pools(scene){
 const c=document.createElement('canvas');c.width=c.height=128
 const g=c.getContext('2d')
 g.fillStyle='#fff'
 for(let i=0;i<60;i++){
  const a=i*2.4,d=i<14?i*1.6:(i*37%46),s=i<14?20-i*.6:2+i%5
  g.beginPath();g.arc(64+Math.cos(a)*d,64+Math.sin(a)*d,s,0,7);g.fill()
 }
 const geo=new T.PlaneGeometry(1,1);geo.rotateX(-Math.PI/2)
 const list=Array.from({length:24},()=>{
  const m=new T.Mesh(geo,new T.MeshStandardMaterial({color:0x3d0506,roughness:.18,map:new T.CanvasTexture(c),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}))
  m.visible=false;scene.add(m);return {m,age:99,size:1}
 })
 let next=0
 return {
  add(p,size,color){
   const o=list[next++%list.length]
   o.age=0;o.size=size;o.m.material.color.set(color);o.m.position.set(p.x,p.y+.025+(next%8)*.002,p.z);o.m.rotation.y=Math.random()*7;o.m.visible=true
  },
  tick(dt){
   for(const o of list){
    if(!o.m.visible)continue
    o.age+=dt;o.m.scale.setScalar(o.size*(.35+.65*Math.min(1,o.age*1.6)))
    o.m.material.opacity=Math.min(.94,(30-o.age)/6)
    if(o.age>30)o.m.visible=false
   }
  },
  clear(){for(const o of list)o.m.visible=false}
 }
}

// Animate one joint hierarchy, then transfer the pose of each runner to GPU batches.
export function swarm(scene,detail){
 const rig=infected(new T.Group()),parts=[],eyes=[]
 rig.traverse(o=>{if(o.isMesh)(o.material.isMeshBasicMaterial?eyes:parts).push(o)})
 // Which piece of the body each part belongs to, for when it comes apart.
 const joints=[rig.userData.head,...rig.userData.limbs.flatMap(l=>[l.arm,l.leg])]
 const pieceOf=parts.map(m=>{for(let o=m;o;o=o.parent){const k=joints.indexOf(o);if(k>=0)return k+1}return 0})
 const regions=[
  [0,1,-38,-26,3],[0,-4,-67,-57,8],
  ...[-22,22].flatMap(x=>[[x,-4,-95,-80,6],[x,-3,-116,-102,7],[x,-3,-138,-122,6]]),
  [0,-3,-157,-144,5],[0,-8,-188,-175,8],[0,-8,-207,-195,10]
 ]
 const agents=[]
 const fixed=regions.length,OFFSETS=[-1.9,.8,2.2,-.6,-2.3,1.6,.12,-1.2,1.1,2.6,-2.6]
 for(const [index,[x,y,min,max,count]] of [...regions,...roamers].entries()){
  for(let j=0;j<count;j++){
   const home=new T.Vector3(x+OFFSETS[j],y,min+1+(max-min-2)*((j*3+1)%(count+1))/(count+1))
   // The first roof stays plain; further on every kind turns up.
   const n=agents.length,type=n<3?'walker':breed(n,index<fixed)
   agents.push({roam:index<fixed?null:index,type,hp:TYPES[type].hp,full:TYPES[type].hp,dead:false,gone:false,stun:0,kick:new T.Vector3(),home,p:home.clone(),min,max,x,phase:n*2.31,rage:0,wait:Math.random()*4,leap:0,lift:0,rest:0})
  }
 }
 const map=rot()
 const flesh=new T.MeshStandardMaterial({map,bumpMap:detail.bumpMap,bumpScale:.006,roughness:.55})
 function batch(size,geometry,material,tinted){
  const mesh=new T.InstancedMesh(geometry,material,size)
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.frustumCulled=false;mesh.count=0
  if(tinted){mesh.castShadow=mesh.receiveShadow=true;for(let i=0;i<size;i++)mesh.setColorAt(i,new T.Color(1,1,1))}
  scene.add(mesh)
  return mesh
 }
 // The nearest are posed one by one; the crowd behind reuses a few ready-made frames of fewer parts.
 const NEAR=10,FAR=40,CORPSES=10,FRAMES=10
 const sphere=new T.SphereGeometry(1,7,5),rough=new T.SphereGeometry(1,5,4)
 const bodies=batch(parts.length*NEAR,sphere,flesh,true)
 const crowdFar=batch(72*FAR,rough,flesh,true);crowdFar.castShadow=false
 const debris=batch(parts.length*CORPSES,sphere,flesh,true)
 const pupils=batch(eyes.length*(NEAR+FAR),rough,new T.MeshBasicMaterial(),false)
 pupils.setColorAt(0,new T.Color())
 const clothColor=0x382d28,skinColor=0x8d8f74
 const palette=[0x5e3c2f,0x49432f,0x344658,0x42393b,0x564749].map(c=>new T.Color(c))
 const skins=[0x8d8f74,0x9a8578,0x7d8a86,0x94907a].map(c=>new T.Color(c))
 const own={}
 for(const [k,o] of Object.entries(TYPES))own[k]={skin:o.skin&&new T.Color(o.skin),cloth:o.cloth&&new T.Color(o.cloth),eye:new T.Color(...o.eye)}
 const dim=new T.Color()
 const tint=(m,a)=>{
  const hex=m.material.color.getHex(),mine=own[a.type||'walker']
  if(hex===clothColor)return mine.cloth||palette[Math.floor(a.phase)%palette.length]
  if(hex===skinColor)return mine.skin||skins[Math.floor(a.phase*3)%skins.length]
  return a.type==='shadow'?dim.copy(m.material.color).multiplyScalar(.12):m.material.color
 }
 const size=a=>(a.mutant?1.19:TYPES[a.type||'walker'].size)*(1+.05*Math.sin(a.phase))
 function pose(a,time,yaw,attack){
  rig.position.copy(a.p);rig.position.y+=a.lift||0;rig.rotation.set(0,yaw,0);rig.scale.setScalar(size(a))
  rig.userData.outfit(a.type||'walker',Math.round(a.phase/2.31))
  rig.userData.pose(time+a.phase,attack)
  rig.updateMatrixWorld(true)
 }
 const shown=m=>m.matrixWorld.getMaxScaleOnAxis()>.002
 // Frames of each kind's walk, holding only the parts big enough to read at a distance.
 const frames={}
 function walk(kind){
  if(frames[kind])return frames[kind]
  const pace=rig.userData.pace(kind)
  return frames[kind]=Array.from({length:FRAMES},(_,f)=>{
   rig.position.set(0,0,0);rig.rotation.set(0,0,0);rig.scale.setScalar(1)
   rig.userData.outfit(kind,0);rig.userData.pose(f/FRAMES*Math.PI*2/pace,.2);rig.updateMatrixWorld(true)
   const solid=parts.filter(m=>shown(m)&&m.matrixWorld.getMaxScaleOnAxis()>.055).sort((a,c)=>c.matrixWorld.getMaxScaleOnAxis()-a.matrixWorld.getMaxScaleOnAxis()).slice(0,72)
   return {solid:solid.map(m=>[m,m.matrixWorld.clone()]),lit:eyes.filter(shown).map(m=>[m,m.matrixWorld.clone()])}
  })
 }
 const glowing=new T.Color()
 function glow(m,a,day){
  const name=m.material.name
  if(name==='sac')return glowing.setRGB(8,2.4,.15).multiplyScalar(.55+.45*Math.sin(clock*9+a.phase))
  if(name==='bile')return glowing.setRGB(.9,5,.3).multiplyScalar(1-day*.6)
  return glowing.copy(own[a.type||'walker'].eye).multiplyScalar(1-day*.93)
 }
 // Acid in the air.
 const spits=[],acid=batch(24,rough,new T.MeshBasicMaterial({color:new T.Color(.7,5,.2)}),false)

 // Death: freeze the pose and hand the pieces to a little simulation.
 const corpses=[],splats=pools(scene)
 let clock=0,view=new T.Vector3(),last=0
 const one=new T.Vector3(1,1,1)
 function die(a,mode,dir,force=4){
  if(a.gone)return
  a.gone=true;a.lift=0
  pose(a,clock,Math.atan2(view.x-a.p.x,view.z-a.p.z),.6)
  const away=dir.clone().setY(0).normalize(),floor=a.p.y
  const groups=new Map()
  parts.forEach((m,j)=>{
   if(!shown(m))return
   let key=pieceOf[j]
   if(mode==='topple')key=0
   else if(mode==='dismember'&&key!==1&&!(key===2&&a.phase%2<1)&&!(key===4&&a.phase%2>=1))key=0
   if(!groups.has(key))groups.set(key,[])
   groups.get(key).push({world:m.matrixWorld.clone(),color:tint(m,a).clone()})
  })
  const pieces=[...groups].map(([key,list])=>{
   const pivot=new T.Vector3(),point=new T.Vector3()
   for(const e of list)pivot.add(point.setFromMatrixPosition(e.world))
   pivot.divideScalar(list.length)
   const topple=key===0&&mode!=='explode'
   if(topple)pivot.set(a.p.x,a.p.y,a.p.z)
   const back=new T.Matrix4().makeTranslation(-pivot.x,-pivot.y,-pivot.z)
   for(const e of list)e.rel=back.clone().multiply(e.world)
   const piece={list,p:pivot.clone(),q:new T.Quaternion(),topple,angle:0,spin:0,
    axis:new T.Vector3(away.z,0,-away.x).normalize(),v:new T.Vector3(),w:new T.Vector3(),rest:false}
   if(topple){piece.spin=.6+force*.12;piece.v.copy(away).multiplyScalar(Math.min(5,force*.4))}
   else{
    const wild=mode==='explode'?1:.45
    piece.v.copy(away).multiplyScalar(2+force*.3).add(new T.Vector3((Math.random()-.5)*7*wild,3+Math.random()*3.5,(Math.random()-.5)*7*wild))
    piece.w.set(Math.random()-.5,Math.random()-.5,Math.random()-.5).multiplyScalar(17)
   }
   return piece
  })
  corpses.push({pieces,floor,age:0,at:a.p.clone(),type:a.type})
  if(corpses.length>CORPSES)corpses.shift()
  const goo=a.type==='bloater'||a.type==='spitter'?0x3f4a08:0x3d0506
  splats.add(a.p,a.type==='bloater'?3.4:2*TYPES[a.type||'walker'].size,goo)
  if(mode!=='topple')for(let i=0;i<3;i++)splats.add({x:a.p.x+away.x*(1+i)+Math.random()-.5,y:floor,z:a.p.z+away.z*(1+i)+Math.random()-.5},.5+Math.random(),goo)
 }
 const turn=new T.Quaternion(),matrix=new T.Matrix4(),shrunk=new T.Vector3()
 function fall(dt){
  splats.tick(dt)
  let n=0
  for(let c=corpses.length-1;c>=0;c--){
   const corpse=corpses[c];corpse.age+=dt
   if(corpse.age>10){corpses.splice(c,1);continue}
   for(const o of corpse.pieces){
    if(o.topple){
     if(o.angle<1.52){o.spin+=dt*9*Math.max(.12,Math.sin(o.angle+.1));o.angle+=o.spin*dt
      if(o.angle>=1.52){o.angle=1.52;if(o.spin>2.2){o.spin*=-.22;o.angle=1.5}else o.spin=0}}
     else o.angle=1.52
     o.q.setFromAxisAngle(o.axis,-o.angle)
     o.p.addScaledVector(o.v,dt);o.v.multiplyScalar(Math.exp(-4*dt));o.p.y=corpse.floor+Math.sin(o.angle)*.13
    }else if(!o.rest){
     o.v.y-=16*dt;o.p.addScaledVector(o.v,dt)
     const spin=o.w.length()
     if(spin>.01)o.q.premultiply(turn.setFromAxisAngle(shrunk.copy(o.w).divideScalar(spin),spin*dt))
     if(o.p.y<corpse.floor+.13){
      o.p.y=corpse.floor+.13
      if(o.v.y<-4.5&&corpse.age<2&&Math.random()<.5)splats.add({x:o.p.x,y:corpse.floor,z:o.p.z},.4+Math.random()*.5,corpse.type==='bloater'?0x3f4a08:0x3d0506)
      o.v.y*=-.32;o.v.x*=.62;o.v.z*=.62;o.w.multiplyScalar(.5)
      if(Math.abs(o.v.y)<.6&&o.v.lengthSq()<1){o.rest=true}
     }
    }
    // Sink away at the end.
    const sink=Math.max(0,corpse.age-8.5)/1.5
    shrunk.copy(one).multiplyScalar(Math.max(.001,1-sink))
    matrix.compose(o.p,o.q,shrunk)
    for(const e of o.list){
     if(n>=parts.length*CORPSES)break
     debris.setMatrixAt(n,scratch.multiplyMatrices(matrix,e.rel));debris.setColorAt(n,e.color);n++
    }
   }
  }
  debris.count=n;debris.instanceMatrix.needsUpdate=true
  if(debris.instanceColor)debris.instanceColor.needsUpdate=true
 }
 const scratch=new T.Matrix4()
 const ahead=new T.Vector3()
 const root=new T.Matrix4(),rootQ=new T.Quaternion(),rootP=new T.Vector3(),rootS=new T.Vector3(),euler=new T.Euler(0,0,0,'YXZ'),world=new T.Matrix4()
 function draw(camera,time,day){
  const dt=Math.max(0,Math.min(.05,time-last));last=time;clock=time;view.copy(camera.position)
  let n=0,far=0,lit=0,count=0
  camera.getWorldDirection(ahead)
  const near=agents.filter(a=>{
   // Anything killed elsewhere (flares, UV light) still gets its fall.
   if(a.dead&&!a.gone&&a.p.distanceTo(view)<40)die(a,'topple',a.p.clone().sub(view),2)
   if(a.dead)return false
   const d=a.p.distanceTo(view)
   // The ones well behind you are not worth a place in the crowd.
   return d<8||d<64&&(a.p.x-view.x)*ahead.x+(a.p.z-view.z)*ahead.z>-.25*d
  }).sort((a,b)=>a.p.distanceToSquared(view)-b.p.distanceToSquared(view))
  const light=(m,matrix,a)=>{pupils.setMatrixAt(lit,matrix);pupils.setColorAt(lit,glow(m,a,day));lit++}
  for(const a of near){
   const yaw=Math.atan2(view.x-a.p.x,view.z-a.p.z),tilt=a.stun?-.45*Math.min(1,a.stun*2):0,roll=a.stun?.28*Math.min(1,a.stun*3):0
   if(count<NEAR){
    pose(a,time,yaw,a.stun?0:a.p.distanceTo(view)<3+TYPES[a.type||'walker'].reach?.97:.15)
    if(a.stun){rig.rotation.x=tilt;rig.rotation.z=roll;rig.updateMatrixWorld(true)}
    for(const m of parts)if(shown(m)){bodies.setMatrixAt(n,m.matrixWorld);bodies.setColorAt(n,tint(m,a));n++}
    for(const m of eyes)if(shown(m))light(m,m.matrixWorld,a)
   }else if(count<NEAR+FAR){
    const set=walk(a.type||'walker'),frame=set[Math.floor((time+a.phase)*rig.userData.pace(a.type)/(Math.PI*2)*FRAMES)%FRAMES]
    rootP.copy(a.p);rootP.y+=a.lift||0;euler.set(tilt,yaw,roll);rootQ.setFromEuler(euler);rootS.setScalar(size(a));root.compose(rootP,rootQ,rootS)
    for(const [m,rel] of frame.solid){crowdFar.setMatrixAt(far,world.multiplyMatrices(root,rel));crowdFar.setColorAt(far,tint(m,a));far++}
    for(const [m,rel] of frame.lit)light(m,world.multiplyMatrices(root,rel),a)
   }else break
   count++
  }
  for(const [mesh,used] of [[bodies,n],[crowdFar,far],[pupils,lit]]){mesh.count=used;mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true}
  spits.forEach((o,i)=>{const u=o.t/o.life;world.makeScale(.13,.13,.13).setPosition(o.from.x+(o.to.x-o.from.x)*u,o.from.y+(o.to.y-o.from.y)*u+Math.sin(u*Math.PI)*1.6,o.from.z+(o.to.z-o.from.z)*u);acid.setMatrixAt(i,world)})
  acid.count=spits.length;acid.instanceMatrix.needsUpdate=true
  fall(dt)
 }
 let home=null,events={}
 // A raider walks round the city's walls rather than through them.
 const walled=(x,y,z)=>blocks.some(b=>!b.soft&&x>b.x-.3&&x<b.X+.3&&z>b.z-.3&&z<b.Z+.3&&b.Y>y+.5&&b.y<y+1.6)
 function stalk(a,dx,dz){
  const {x,y,z}=a.p
  if(!walled(x+dx,y,z+dz)){a.p.x+=dx;a.p.z+=dz}
  else if(!walled(x+dx*1.4,y,z))a.p.x+=dx*1.4
  else if(!walled(x,y,z+dz*1.4))a.p.z+=dz*1.4
 }
 // Night hunters go up walls after you, and drop back down.
 function scramble(a,p,dx,dz,dt,d){
  if(d>1.2){
   if(walled(a.p.x+dx,a.p.y,a.p.z+dz)){a.p.y+=dt*7;return}
   a.p.x+=dx;a.p.z+=dz
  }
  let under=null
  for(const b of blocks)if(!b.soft&&a.p.x>b.x&&a.p.x<b.X&&a.p.z>b.z&&a.p.z<b.Z&&b.Y<=a.p.y+.4&&(under===null||b.Y>under))under=b.Y
  const want=Math.max(p.y,under??p.y)
  a.p.y+=T.MathUtils.clamp(want-a.p.y,-dt*14,dt*4)
 }
 // Open floor around the runner, level with their feet.
 function ring(p,count,low,high){
  const floor=(x,z)=>blocks.some(b=>!b.soft&&x>b.x&&x<b.X&&z>b.z&&z<b.Z&&Math.abs(b.Y-p.y)<.6)
  const places=[]
  for(let tries=0;tries<600&&places.length<count;tries++){
   const turn=Math.random()*Math.PI*2,far=low+Math.random()*(high-low),x=p.x+Math.cos(turn)*far,z=p.z+Math.sin(turn)*far
   if(floor(x,z)&&!walled(x,p.y,z))places.push([x,z])
  }
  return places
 }
 const spares=(p,n)=>agents.filter(a=>a.roam!=null&&!a.boss&&!a.hunt&&!a.mutant).sort((a,b)=>b.p.distanceToSquared(p)-a.p.distanceToSquared(p)).slice(0,n)
 const ready=a=>{a.hp=a.full;a.hunt=true;a.dead=a.gone=false;a.stun=0;a.kick.setScalar(0);a.rage=8;a.lift=a.leap=a.rest=0;a.burn=null}
 function hunters(p,count){
  const places=ring(p,count,19,32)
  if(!places.length)return 0
  spares(p,places.length).forEach((a,i)=>{
   a.was=a.type;a.type='hunter';a.night=true;a.full=TYPES.hunter.hp;ready(a)
   a.p.set(places[i][0],p.y,places[i][1])
  })
  return places.length
 }
 // Gather the farthest of the crowd into a band around the runner, led by a boss.
 function raid(p,count,wave){
  const places=ring(p,count+1,13,29)
  if(places.length<7)return null
  let boss=null
  spares(p,places.length).forEach((a,i)=>{
   if(!i){a.was=a.type;a.type=wave%3===2?'king':'giant';a.boss=true;a.full=40+wave*30;boss=a}
   else a.full=TYPES[a.type].hp
   ready(a);a.p.set(places[i][0],p.y,places[i][1])
  })
  return boss
 }
 // The raid is over: the boss withdraws; its followers fight on until left behind.
 function calm(){
  for(const a of agents){
   if(!a.boss&&!a.night)continue
   const dead=a.dead
   a.boss=a.night=a.hunt=false;a.type=a.was;a.full=TYPES[a.type].hp
   if(!dead){a.hp=a.full;a.p.copy(a.home);a.dead=a.gone=true;a.rest=0}
  }
 }
 const seen=new Set()
 function chase(p,dt,day,safe,uv,yaw){
  let nearest=Infinity,source=null,count=0
  for(let i=spits.length-1;i>=0;i--){
   const o=spits[i];o.t+=dt
   if(o.t<o.life)continue
   spits.splice(i,1)
   splats.add({x:o.to.x,y:o.to.y-1.2,z:o.to.z},1,0x3f4a08)
   if(!safe&&Math.hypot(p.x-o.to.x,p.z-o.to.z)<1.3&&Math.abs(p.y+1.2-o.to.y)<1.5)events.harm?.(TYPES.spitter.dmg,o.from)
  }
  for(const a of agents){
   if(a.mutant)continue
   // A raider left far behind goes back to its own street.
   if(a.hunt&&!a.boss&&!a.night&&a.p.distanceTo(p)>60){a.hunt=false;a.p.copy(a.home)}
   if(a.stun>0){
    a.stun=Math.max(0,a.stun-dt);a.leap=a.lift=0
    a.p.addScaledVector(a.kick,dt)
    a.kick.multiplyScalar(Math.exp(-6*dt))
    if(!a.hunt){
     a.p.x=T.MathUtils.clamp(a.p.x,a.x-3,a.x+2.8)
     a.p.z=T.MathUtils.clamp(a.p.z,a.min,a.max)
    }
    continue
   }
   if(a.dead){
    // The streets fill up again once you have moved away.
    a.hunt=false
    if(a.roam!=null&&(a.rest+=dt)>30&&a.home.distanceTo(p)>22){a.p.copy(a.home);a.dead=a.gone=false;a.hp=a.full;a.rest=a.lift=a.rage=0}
    continue
   }
   // Raiders come after you wherever you are on their level; the rest keep to their stretch.
   if(a.hunt?!a.night&&Math.abs(p.y-a.p.y)>3:Math.abs(p.y-a.home.y)>2.2||p.z<a.min-3||p.z>a.max+3||Math.abs(p.x-a.x)>7)continue
   const kind=TYPES[a.type]
   const delta=p.clone().sub(a.p);delta.y=0
   const d=delta.length()
   delta.normalize()
   const flee=uv&&d<7&&delta.x*Math.sin(yaw)+delta.z*Math.cos(yaw)>.74
   a.rage=Math.max(0,a.rage-dt);a.wait-=dt
   const pace=(3.4-day*2+.34*Math.sin(a.phase))*kind.speed*(a.rage?1.6:1)*(kind.night&&day<.5?kind.night:1)
   const awake=!safe&&!flee
   if(d<20&&!seen.has(a.type)){seen.add(a.type);events.seen?.(a.type)}
   if(flee||safe){a.p.lerp(a.home,dt*2);a.leap=a.lift=0}
   else if(a.leap>0){
    a.leap=Math.max(0,a.leap-dt);a.lift=Math.sin(Math.PI*(1-a.leap/.6))*1.7
    if(d>1)a.p.addScaledVector(a.dir,dt*9.5)
   }else if(a.type==='spitter'&&(!a.hunt||d<13)){
    // Keeps its distance and spits.
    if(d<15&&d>9)a.p.addScaledVector(delta,dt*pace)
    else if(d<5)a.p.addScaledVector(delta,-dt*pace*.7)
    if(d<13&&a.wait<=0&&spits.length<24){
     a.wait=3+Math.random()
     const from=a.p.clone();from.y+=1.5;const to=p.clone();to.y+=1.2
     spits.push({from,to,t:0,life:.45+d*.05})
    }
   }else if(a.night&&a.hunt)scramble(a,p,delta.x*dt*pace,delta.z*dt*pace,dt,d)
   else if(a.hunt){
    if(d>1.05+kind.reach)stalk(a,delta.x*dt*Math.max(2.4,pace),delta.z*dt*Math.max(2.4,pace))
   }else if(d<15&&d>1.05+kind.reach)a.p.addScaledVector(delta,dt*pace)
   if(awake&&a.type==='leaper'&&a.wait<=0&&d<8&&d>3){a.leap=.6;a.wait=4;a.dir=delta.clone()}
   if(awake&&a.type==='screamer'&&a.wait<=0&&d<14){
    a.wait=14
    for(const b of agents)if(!b.dead&&b.p.distanceTo(a.p)<20)b.rage=6
    events.scream?.(a)
   }
   for(const b of agents){
    if(b.dead||a===b||(a.hunt?!b.hunt:b.min!==a.min||a.x!==b.x))continue
    const gap=a.p.distanceTo(b.p),room=.85+kind.girth
    if(gap<room)a.p.addScaledVector(a.p.clone().sub(b.p),dt*(room-gap)*9)
   }
   if(!a.hunt){
    a.p.x=T.MathUtils.clamp(a.p.x,a.x-3,a.x+2.8)
    a.p.z=T.MathUtils.clamp(a.p.z,a.min,a.max)
   }
   home?.block(a.p)
   if(awake){
    if(d<13)count++
    // An exploder goes off instead of clawing.
    if(a.type==='exploder'){if(a.p.distanceTo(p)<1.7)events.detonate?.(a);continue}
    if(a.type==='spitter'&&d>2)continue
    const close=a.p.distanceTo(p)-kind.reach
    if(close<nearest){nearest=close;source=a}
   }
  }
  return {nearest,source,count}
 }
 function reset(){
  for(const a of agents){if(a.boss||a.night){a.boss=a.night=false;a.type=a.was;a.full=TYPES[a.type].hp}a.hunt=false;a.p.copy(a.home);a.dead=a.gone=false;a.hp=a.full??2;a.stun=0;a.kick.setScalar(0);a.rage=a.leap=a.lift=a.rest=0}
  corpses.length=0;debris.count=0;spits.length=0;splats.clear();seen.clear()
 }
 return {draw,chase,raid,hunters,calm,agents,die,reset,house(h){home=h},on(e){events=e},get corpses(){return corpses.length}}
}
