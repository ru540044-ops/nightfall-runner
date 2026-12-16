// Loose parts, the grip hand that moves and joins them, their simple physics, and blueprints.
// Parts stay axis aligned (quarter turns only), so they share the city's box collision.
import * as T from 'three'
import {blocks} from './city'
import {STREET,BOUNDS} from './world'

export const PARTS={
 plank:{name:'板',cost:1,s:[3,.24,1.2],mass:1},
 plate:{name:'鉄板',cost:3,s:[2.4,.24,3.2],mass:3},
 crate:{name:'木箱',cost:1,s:[1,1,1],mass:1},
 barrel:{name:'ドラム缶',cost:2,s:[.8,1.1,.8],mass:1.5},
 wheel:{name:'タイヤ',cost:2,s:[.34,.9,.9],mass:.6},
 fan:{name:'扇風機',cost:4,s:[1,1,.5],mass:1.4},
 rocket:{name:'ロケット',cost:5,s:[.5,.5,1.5],mass:1},
 balloon:{name:'気球',cost:3,s:[1.2,1.5,1.2],mass:.2},
 stick:{name:'操縦桿',cost:3,s:[.5,.8,.5],mass:.5}
}
const DEVICES=['fan','rocket','balloon']
const p_=(type,x,y,z,yaw=0)=>({type,x,y,z,yaw})
const wheels=(x,y,z)=>[p_('wheel',-x,y,-z),p_('wheel',x,y,-z),p_('wheel',-x,y,z),p_('wheel',x,y,z)]
const PRESETS=[
 {name:'くるま',parts:[p_('plate',0,0,0),...wheels(1,-.57,1.05),p_('fan',0,.62,1.3),p_('stick',0,.52,-1.1)]},
 {name:'ひこうき',parts:[p_('plate',0,0,0),p_('plank',-1.8,0,0,1),p_('plank',1.8,0,0,1),...wheels(.8,-.57,1.1),p_('fan',-.65,.62,1.35),p_('fan',.65,.62,1.35),p_('stick',0,.52,-.9)]},
 {name:'気球エレベーター',parts:[p_('plate',0,0,0),p_('balloon',-1.8,.63,0),p_('balloon',1.8,.63,0)]},
 {name:'渡り橋',parts:[p_('plank',-3,0,0),p_('plank',0,0,0),p_('plank',3,0,0)]}
]

function grain(base,line,metal){
 const c=document.createElement('canvas');c.width=c.height=128
 const g=c.getContext('2d');let seed=base.charCodeAt(1)*97
 const r=()=>((seed=seed*16807%2147483647)/2147483647)
 g.fillStyle=base;g.fillRect(0,0,128,128)
 for(let i=0;i<150;i++){
  g.strokeStyle=line;g.globalAlpha=.1+r()*.4;g.lineWidth=metal?.6:.6+r()*2.4
  const x=r()*128,y=r()*128;g.beginPath();g.moveTo(x,y);g.lineTo(x+20+r()*90,y+(r()-.5)*(metal?40:5));g.stroke()
 }
 g.globalAlpha=1;g.strokeStyle=line;g.lineWidth=6;g.strokeRect(0,0,128,128)
 g.fillStyle=metal?'#c9ced2':'#2a1c10';for(const x of [13,115])for(const y of [13,115]){g.beginPath();g.arc(x,y,3.5,0,7);g.fill()}
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;return map
}
let looks
function materials(){
 if(looks)return looks
 const m=(color,extra)=>new T.MeshStandardMaterial({color,roughness:.7,...extra})
 return looks={
  wood:m(0xffffff,{map:grain('#96713f','#4a3018')}),metal:m(0xffffff,{map:grain('#7d858b','#3c4247',true),metalness:.55,roughness:.45}),
  rubber:m(0x17181a,{roughness:.92}),hub:m(0xd8a21c,{metalness:.5,roughness:.4}),dark:m(0x2a2f34,{metalness:.4}),
  red:m(0xa92a20,{metalness:.3,roughness:.5}),white:m(0xd9d4c4),
  cloth:m(0xd9602a,{roughness:.85}),cloth2:m(0xe8d7a8,{roughness:.85}),
  glow:m(0x9cf3ff,{emissive:0x35d8ff,emissiveIntensity:1.6}),
  flame:new T.MeshBasicMaterial({color:new T.Color(7,2.6,.4),transparent:true,opacity:.85,blending:T.AdditiveBlending,depthWrite:false})
 }
}
const geo={box:new T.BoxGeometry(),cyl:new T.CylinderGeometry(.5,.5,1,20),cone:new T.ConeGeometry(.5,1,16),ball:new T.SphereGeometry(.5,20,14),ring:new T.TorusGeometry(.45,.05,8,28)}

// One part, centred on its own origin, facing -Z.
function mesh(type){
 const L=materials(),g=new T.Group(),[w,h,d]=PARTS[type].s
 function add(shape,m,x,y,z,sx,sy,sz,rx=0,ry=0,rz=0,parent=g){
  const o=new T.Mesh(geo[shape],L[m]);o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.rotation.set(rx,ry,rz);o.castShadow=o.receiveShadow=true;parent.add(o);return o
 }
 if(type==='plank')for(let i=0;i<3;i++)add('box','wood',0,0,(i-1)*.4,w,h,.385)
 if(type==='plate'){add('box','metal',0,0,0,w,h,d);for(const s of [-1,1])add('box','dark',s*(w/2-.05),h/2+.01,0,.09,.03,d)}
 if(type==='crate'){add('box','wood',0,0,0,.96,.96,.96);for(const x of [-.47,.47])for(const z of [-.47,.47])add('box','dark',x,0,z,.08,1,.08)}
 if(type==='barrel'){add('cyl','red',0,0,0,.8,1.1,.8);for(const y of [-.32,.32])add('cyl','dark',0,y,0,.84,.07,.84)}
 if(type==='wheel'){
  const spin=new T.Group();g.add(spin);g.userData.spin=spin
  add('cyl','rubber',0,0,0,.9,.32,.9,0,0,Math.PI/2,spin);add('cyl','hub',0,0,0,.42,.35,.42,0,0,Math.PI/2,spin)
  for(let i=0;i<8;i++){const a=i*Math.PI/4;add('box','rubber',0,Math.sin(a)*.44,Math.cos(a)*.44,.34,.09,.07,-a,0,0,spin)}
 }
 if(type==='fan'){
  add('ring','hub',0,0,-.14,1.05,1.05,2);add('ring','dark',0,0,.14,1.05,1.05,2)
  add('cyl','dark',0,0,.1,.26,.3,.26,Math.PI/2)
  for(const a of [-1,1])add('box','dark',a*.4,-.34,.1,.07,.34,.1,0,0,a*.7)
  const spin=new T.Group();spin.position.z=-.08;g.add(spin);g.userData.spin=spin
  for(let i=0;i<4;i++){const a=i*Math.PI/2;add('box','white',Math.cos(a)*.22,Math.sin(a)*.22,0,.38,.15,.025,.4,0,a,spin)}
  add('ball','glow',0,0,-.08,.14,.14,.12)
 }
 if(type==='rocket'){
  add('cyl','red',0,0,0,.42,1.1,.42,Math.PI/2);add('cone','white',0,0,-.73,.42,.36,.42,-Math.PI/2)
  for(let i=0;i<3;i++){const a=i*Math.PI*2/3;add('box','dark',Math.sin(a)*.22,Math.cos(a)*.22,.45,.04,.24,.34,0,0,-a)}
  g.userData.flame=add('cone','flame',0,0,1.05,.34,.9,.34,Math.PI/2)
 }
 if(type==='balloon'){
  add('ball','cloth',0,.16,0,1.2,1.18,1.2);add('ball','cloth2',0,.16,0,1.21,.42,1.21)
  add('cyl','dark',0,-.62,0,.34,.2,.34);for(const a of [-1,1])add('box','dark',a*.2,-.44,0,.02,.36,.02,0,0,-a*.4)
  g.userData.flame=add('cone','flame',0,-.4,0,.18,.34,.18)
 }
 if(type==='stick'){
  add('box','dark',0,-.3,0,.5,.2,.5);add('cyl','metal',0,.04,.04,.09,.55,.09,.25);add('ball','glow',0,.32,.11,.18,.18,.18)
 }
 if(g.userData.flame)g.userData.flame.visible=false
 return g
}

const size=part=>{const [a,b,c]=PARTS[part.type].s;return part.yaw%2?[c,b,a]:[a,b,c]}
const facing=yaw=>new T.Vector3(-Math.round(Math.sin(yaw*Math.PI/2)),0,-Math.round(Math.cos(yaw*Math.PI/2)))
const turn=v=>v.set(v.z,v.y,-v.x)
const overlap=(a,b)=>a.x<b.X-.002&&a.X>b.x+.002&&a.y<b.Y-.002&&a.Y>b.y+.002&&a.z<b.Z-.002&&a.Z>b.z+.002

export function builder(scene,camera,player,crowd,hooks){
 const root=new T.Group();scene.add(root)
 let list=[],nextId=1,on=false,held=null,dist=4,aimed=null,snap=null,riding=null,last=null,saved=[]
 try{saved=JSON.parse(localStorage.getItem('nr-blueprints'))||[]}catch{}
 saved=saved.filter(b=>b?.parts?.every(p=>PARTS[p.type]))
 const store=()=>{try{localStorage.setItem('nr-blueprints',JSON.stringify(saved))}catch{}}

 const lineMat=c=>new T.LineBasicMaterial({color:new T.Color(...c),depthTest:false,transparent:true})
 const edges=new T.EdgesGeometry(geo.box)
 function frames(color){
  const g=new T.Group();scene.add(g)
  return {g,set(boxes,delta){
   while(g.children.length<boxes.length)g.add(new T.LineSegments(edges,lineMat(color)))
   g.children.forEach((o,i)=>{
    const b=boxes[i];o.visible=!!b
    if(!b)return
    o.position.set((b.x+b.X)/2,(b.y+b.Y)/2,(b.z+b.Z)/2);o.scale.set(b.X-b.x+.04,b.Y-b.y+.04,b.Z-b.z+.04)
    if(delta)o.position.add(delta)
   })
   g.visible=boxes.length>0
  }}
 }
 const outline=frames([.3,2.4,3]),ghost=frames([.6,3,.5])
 const beam=new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(),new T.Vector3()]),new T.LineBasicMaterial({color:new T.Color(.5,3,2.4),transparent:true,opacity:.7}))
 beam.visible=false;beam.frustumCulled=false;scene.add(beam)

 function sync(a){
  for(const part of a.parts){
   const [w,h,d]=size(part),x=a.p.x+part.off.x,y=a.p.y+part.off.y,z=a.p.z+part.off.z
   const b=part.box
   b.x=x-w/2;b.X=x+w/2;b.y=y-h/2;b.Y=y+h/2;b.z=z-d/2;b.Z=z+d/2
   part.mesh.position.set(x,y,z);part.mesh.rotation.y=part.yaw*Math.PI/2
  }
 }
 function solid(a,yes){
  for(const part of a.parts){
   const i=blocks.indexOf(part.box)
   if(yes&&i<0)blocks.push(part.box)
   if(!yes&&i>=0)blocks.splice(i,1)
  }
 }
 function bounds(a){
  const b={x:1e9,y:1e9,z:1e9,X:-1e9,Y:-1e9,Z:-1e9}
  for(const {box} of a.parts)for(const k of ['x','y','z']){b[k]=Math.min(b[k],box[k]);const K=k.toUpperCase();b[K]=Math.max(b[K],box[K])}
  return b
 }
 const middle=a=>{const b=bounds(a);return new T.Vector3((b.x+b.X)/2,(b.y+b.Y)/2,(b.z+b.Z)/2)}
 const obstacles=(a,margin=3)=>{
  const b=bounds(a)
  return blocks.filter(o=>o.owner!==a&&o.X>b.x-margin&&o.x<b.X+margin&&o.Z>b.z-margin&&o.z<b.Z+margin&&o.Y>b.y-margin&&o.y<b.Y+margin)
 }
 // Raise until nothing solid is inside.
 function lift(a,near=obstacles(a,40)){
  for(let i=0;i<8;i++){
   let up=0
   for(const {box} of a.parts)for(const o of near)if(overlap(box,o))up=Math.max(up,o.Y-box.y)
   if(!up)return
   a.p.y+=up+.003;sync(a)
  }
 }
 function create(parts,at,{flying=false}={}){
  const a={id:nextId++,p:at.clone(),v:new T.Vector3(),parts:[],on:false,burn:0,ground:false,flying:null,spin:0}
  for(const s of parts){
   const part={type:s.type,yaw:s.yaw||0,off:new T.Vector3(s.x,s.y,s.z),mesh:mesh(s.type),box:{owner:a,soft:s.type==='stick'}}
   root.add(part.mesh);a.parts.push(part)
  }
  sync(a);list.push(a)
  if(flying)a.flying={t:0,from:a.parts.map(()=>new T.Vector3(Math.random()*8-4,3+Math.random()*4,Math.random()*8-4))}
  else solid(a,true)
  return a
 }
 function remove(a){
  solid(a,false)
  for(const {mesh} of a.parts)root.remove(mesh)
  list=list.filter(o=>o!==a)
  if(held===a)held=null
  if(last===a)last=null
  if(riding===a)riding=null
 }
 // Keep the phone alive: the oldest, farthest parts go first.
 function trim(){
  let total=list.reduce((n,a)=>n+a.parts.length,0)
  while(total>60){
   const spare=list.filter(a=>a!==held&&a!==riding&&a!==last).sort((a,b)=>b.p.distanceToSquared(player.p)-a.p.distanceToSquared(player.p))[0]
   if(!spare)break
   total-=spare.parts.length;remove(spare)
  }
 }
 const ahead=distance=>new T.Vector3(-Math.sin(player.yaw),0,-Math.cos(player.yaw)).multiplyScalar(distance).add(player.p)

 function dispense(type){
  if(!hooks.spend(PARTS[type].cost))return false
  const at=ahead(3);at.y=player.p.y+PARTS[type].s[1]/2+.3
  const a=create([{type,x:0,y:0,z:0,yaw:Math.round(player.yaw/(Math.PI/2)+8)%4}],at)
  lift(a);trim();hooks.sound(300,620,.18,.1);hooks.toast(PARTS[type].name+' を出した')
  return true
 }
 const cost=b=>b.parts.reduce((n,p)=>n+PARTS[p.type].cost,0)
 function assemble(print){
  if(!hooks.spend(cost(print)))return false
  const q=Math.round(player.yaw/(Math.PI/2)+8)%4
  const parts=print.parts.map(s=>{
   const v=new T.Vector3(s.x,s.y,s.z)
   for(let i=0;i<q;i++)turn(v)
   return {type:s.type,x:v.x,y:v.y,z:v.z,yaw:(s.yaw+q)%4}
  })
  const f=facing(q)
  let back=0,low=1e9
  for(const s of parts){const [w,h,d]=size(s);back=Math.max(back,-(s.x*f.x+s.z*f.z)+(f.x?w:d)/2);low=Math.min(low,s.y-h/2)}
  const at=f.clone().multiplyScalar(back+3.4).add(player.p);at.y=player.p.y-low+.05
  const a=create(parts,at,{flying:true})
  lift(a);last=a;trim();hooks.sound(200,900,.7,.14);hooks.toast(print.name+' を組み立てた')
  return true
 }
 function save(){
  const a=held||aimed||riding||last
  if(!a||!list.includes(a))return hooks.toast('保存したい物を見て押してね')
  if(a.parts.length<2)return hooks.toast('2個以上くっつけてから保存')
  const b=bounds(a),c=new T.Vector3((b.x+b.X)/2,b.y,(b.z+b.Z)/2)
  const round=n=>Math.round(n*100)/100
  if(saved.length>=6)saved.shift()
  const n=(saved.reduce((m,s)=>Math.max(m,s.n||0),0))+1
  saved.push({n,name:'設計図 '+n,parts:a.parts.map(p=>({type:p.type,x:round(a.p.x+p.off.x-c.x),y:round(a.p.y+p.off.y-c.y),z:round(a.p.z+p.off.z-c.z),yaw:p.yaw}))})
  store();hooks.sound(600,1200,.25,.12);hooks.toast('設計図 '+n+' を保存した')
 }

 // ---- grip hand ----
 const ray=new T.Raycaster(),hit=new T.Vector3(),testBox=new T.Box3()
 function look(){
  camera.getWorldPosition(ray.ray.origin);camera.getWorldDirection(ray.ray.direction)
  let best=null,near=15
  for(const a of list){
   if(a.flying||a===held)continue
   for(const {box} of a.parts){
    testBox.min.set(box.x,box.y,box.z).subScalar(.08);testBox.max.set(box.X,box.Y,box.Z).addScalar(.08)
    if(!ray.ray.intersectBox(testBox,hit))continue
    const d=hit.distanceTo(ray.ray.origin)
    if(d<near){near=d;best=a}
   }
  }
  return best
 }
 function toggle(value=!on){
  on=value
  if(!on)release()
  return on
 }
 function release(){
  if(!held)return
  held.v.set(0,0,0);solid(held,true);last=held;held=null;snap=null
 }
 function grab(){
  if(!on)return
  if(held){release();hooks.sound(240,120,.12,.08);return}
  const a=look()
  if(!a)return hooks.toast('掴める物に照準を合わせて')
  if(a===riding)return hooks.toast('乗っている物は掴めない')
  held=a;a.on=false;a.burn=0;solid(a,false)
  dist=T.MathUtils.clamp(middle(a).distanceTo(ray.ray.origin),3,12)
  hooks.sound(380,760,.2,.12)
 }
 // The nearest face-to-face fit between the held object and anything else.
 function fit(){
  let best=null,score=1.1
  for(const other of list){
   if(other===held||other.flying)continue
   for(const {box:a} of held.parts)for(const {box:b} of other.parts){
    for(const k of ['x','y','z']){
     const K=k.toUpperCase(),rest=['x','y','z'].filter(n=>n!==k)
     if(!rest.every(n=>Math.min(a[n.toUpperCase()],b[n.toUpperCase()])-Math.max(a[n],b[n])>-.35))continue
     const gap=(a[k]+a[K]<b[k]+b[K])?b[k]-a[K]:b[K]-a[k]
     if(Math.abs(gap)>=score)continue
     const delta=new T.Vector3();delta[k]=gap
     // Line the centres up when they are nearly there.
     for(const n of rest){const off=(b[n]+b[n.toUpperCase()]-a[n]-a[n.toUpperCase()])/2;if(Math.abs(off)<.4)delta[n]=off}
     score=Math.abs(gap);best={other,delta}
    }
   }
  }
  return best
 }
 function glue(){
  if(!held)return hooks.toast('先に掴んでね')
  if(!snap)return hooks.toast('もっと近づけると緑の枠が出る')
  const a=held,{other,delta}=snap
  a.p.add(delta);sync(a)
  solid(other,false)
  for(const part of a.parts){part.off.add(a.p).sub(other.p);part.box.owner=other;other.parts.push(part)}
  list=list.filter(o=>o!==a);held=null;snap=null
  other.on=false;other.v.set(0,0,0);sync(other);solid(other,true);last=other
  hooks.sound(700,1400,.22,.14);hooks.toast('くっつけた！')
 }
 function rotate(){
  if(!held)return hooks.toast('先に掴んでね')
  const c=middle(held)
  for(const part of held.parts){
   const rel=part.off.clone().add(held.p).sub(c)
   part.off.copy(turn(rel).add(c).sub(held.p));part.yaw=(part.yaw+1)%4
  }
  sync(held);hooks.sound(500,700,.07,.07)
 }
 function split(){
  const a=held||look()
  if(!a||a.parts.length<2)return hooks.toast('ばらせる物がない')
  if(a===riding)return hooks.toast('乗っている物はばらせない')
  const pieces=a.parts.map(p=>({type:p.type,yaw:p.yaw,at:p.off.clone().add(a.p)}))
  remove(a)
  for(const s of pieces){
   const o=create([{type:s.type,x:0,y:0,z:0,yaw:s.yaw}],s.at)
   o.v.set(Math.random()*2-1,2+Math.random()*2,Math.random()*2-1)
  }
  snap=null;hooks.sound(160,60,.3,.2)
 }
 const push=d=>{dist=T.MathUtils.clamp(dist+d,2.5,13)}

 // ---- devices and physics ----
 const powered=a=>a.parts.some(p=>DEVICES.includes(p.type))
 function device(){
  if(riding&&powered(riding))return riding
  let best=null,near=6
  for(const a of list){
   if(a===held||a.flying||!powered(a))continue
   const b=bounds(a),d=Math.hypot(Math.max(b.x-player.p.x,0,player.p.x-b.X),Math.max(b.y-player.p.y,0,player.p.y-b.Y),Math.max(b.z-player.p.z,0,player.p.z-b.Z))
   if(d<near&&(d<2.5||a.parts.length>1)){near=d;best=a}
  }
  return best
 }
 function power(a=device()){
  if(!a)return false
  a.on=!a.on
  if(a.on&&a.parts.some(p=>p.type==='rocket'))a.burn=4
  hooks.sound(a.on?120:420,a.on?520:90,.35,.16)
  return true
 }
 // The top of the part under the runner's feet, if this assembly has one there.
 function floorOf(a){
  const {p}=player
  let top=null
  if(player.climb||player.ride||player.ladder||player.cling||player.v.y>.5)return top
  for(const {box:b} of a.parts)if(!b.soft&&Math.abs(p.y-b.Y)<.14&&p.x>b.x-.25&&p.x<b.X+.25&&p.z>b.z-.25&&p.z<b.Z+.25&&(top===null||b.Y>top))top=b.Y
  return top
 }
 // Something solid just beneath, so it can rest without jittering.
 function supported(a,near){
  return a.parts.some(({box:b})=>{
   const low={x:b.x,X:b.X,y:b.y-.03,Y:b.Y-.03,z:b.z,Z:b.Z}
   return near.some(o=>overlap(low,o))
  })
 }
 function slide(a,axis,d,near){
  if(!d)return false
  a.p[axis]+=d;sync(a)
  const K=axis.toUpperCase()
  let back=0
  for(const {box} of a.parts)for(const o of near){
   if(!overlap(box,o))continue
   const fix=d>0?o[axis]-box[K]:o[K]-box[axis]
   if(Math.abs(fix)<=Math.abs(d)+.4&&Math.abs(fix)>Math.abs(back))back=fix
  }
  if(!back)return false
  a.p[axis]+=back;sync(a)
  return true
 }
 function physics(a,dt){
  if(!a.on&&a.ground&&a.v.lengthSq()<1e-4&&supported(a,obstacles(a,1))){a.v.set(0,0,0);return}
  const count={}
  let mass=0
  for(const p of a.parts){count[p.type]=(count[p.type]||0)+1;mass+=PARTS[p.type].mass}
  const steer=a.on&&count.stick&&a===riding
  const aim=new T.Vector3(-Math.sin(player.yaw),0,-Math.cos(player.yaw))
  const force=new T.Vector3()
  if(a.on){
   for(const p of a.parts){
    if(p.type==='fan')force.addScaledVector(steer?aim:facing(p.yaw),62)
    if(p.type==='rocket'&&a.burn>0)force.addScaledVector(steer?aim:facing(p.yaw),170)
    if(p.type==='balloon')force.y+=56
   }
   if(a.burn>0&&(a.burn-=dt)<=0){
    for(const p of a.parts.filter(p=>p.type==='rocket')){solid(a,false);root.remove(p.mesh);a.parts.splice(a.parts.indexOf(p),1);if(a.parts.length)solid(a,true)}
    if(!a.parts.length)return remove(a)
    hooks.toast('ロケットが燃え尽きた')
   }
  }
  const speed=Math.hypot(a.v.x,a.v.z)
  // Wings (a deck, two planks, two fans and a stick) fly where you look: up climbs, level hovers.
  const wing=steer&&count.plate&&count.fan>=2&&count.plank>=2
  if(wing)a.v.y+=(Math.sin(player.pitch)*16-a.v.y)*Math.min(1,dt*3)
  else a.v.y-=18*dt
  a.v.addScaledVector(force,dt/mass)
  if(steer&&speed>.5){
   const k=Math.min(1,dt*2.6)
   a.v.x+=(aim.x*speed-a.v.x)*k;a.v.z+=(aim.z*speed-a.v.z)*k
  }
  const drag=Math.exp(-dt*(a.ground?(count.wheel?.45:5):.3))
  a.v.x*=drag;a.v.z*=drag
  const run=Math.hypot(a.v.x,a.v.z)
  if(run>20){a.v.x*=20/run;a.v.z*=20/run}
  a.v.y=T.MathUtils.clamp(a.v.y,count.balloon&&a.on?-4:-30,count.balloon?4:13)
  if(a.p.y>STREET+75&&a.v.y>0)a.v.y=0
  if(a.ground&&!a.on&&a.v.lengthSq()<.02){a.v.x=a.v.z=0}
  const near=obstacles(a,2)
  a.ground=false
  if(slide(a,'y',a.v.y*dt,near)){a.ground=a.v.y<0;a.v.y=0}
  else if(a.v.y<=0&&supported(a,near)){a.ground=true;a.v.y=0}
  for(const k of ['x','z'])if(slide(a,k,a.v[k]*dt,near)){
   // Wheels roll up over small ledges.
   const y=a.p.y
   if(count.wheel&&Math.abs(a.v[k])>2){a.p.y+=.3;sync(a);if(!slide(a,k,a.v[k]*dt,near))continue;a.p.y=y;sync(a)}
   a.v[k]*=-.15
  }
  a.p.x=T.MathUtils.clamp(a.p.x,BOUNDS.x0,BOUNDS.x1);a.p.z=T.MathUtils.clamp(a.p.z,BOUNDS.z0,BOUNDS.z1)
  if(a.p.y<STREET-30)return remove(a)
  // Running things over.
  const fast=Math.hypot(a.v.x,a.v.z)
  if(fast>4)for(const foe of crowd.agents){
   if(foe.dead||foe.stun>0||foe.p.distanceToSquared(a.p)>80)continue
   if(a.parts.some(({box:b})=>foe.p.x>b.x-.55&&foe.p.x<b.X+.55&&foe.p.z>b.z-.55&&foe.p.z<b.Z+.55&&foe.p.y<b.Y+.4&&foe.p.y+1.7>b.y))
    hooks.hurt(foe,fast*.4,a.v.clone(),{knock:fast*1.3,stun:.8,blast:fast>11})
  }
 }

 let clock=0
 function tick(dt){
  clock+=dt
  riding=list.find(a=>a!==held&&!a.flying&&floorOf(a)!==null)||null
  player.onPart=!!riding
  if(riding)last=riding
  for(const a of [...list]){
   if(a.flying){
    const f=a.flying;f.t+=dt
    sync(a)
    a.parts.forEach((p,i)=>{
     const t=T.MathUtils.clamp((f.t-i*.07)/.55,0,1),k=1-(1-t)**3
     p.mesh.position.addScaledVector(f.from[i],1-k);p.mesh.rotation.y+=(1-k)*5
    })
    if(f.t>.55+a.parts.length*.07){a.flying=null;sync(a);lift(a);solid(a,true);hooks.sound(700,300,.2,.14)}
    continue
   }
   if(a===held||a.p.distanceToSquared(player.p)>4900)continue
   const before=a.p.clone(),carried=a===riding
   for(let left=Math.min(dt,.1);left>0&&list.includes(a);left-=1/60)physics(a,Math.min(left,1/60))
   // Carry the runner along and keep their feet on the deck.
   if(carried&&list.includes(a)){
    player.p.add(a.p.clone().sub(before))
    const top=floorOf(a)
    if(top!==null){player.p.y=top;player.v.y=0;player.ground=true;player.peak=top}
   }
  }
  if(on){
   if(held){
    camera.getWorldPosition(ray.ray.origin);camera.getWorldDirection(ray.ray.direction)
    const goal=ray.ray.direction.clone().multiplyScalar(dist).add(ray.ray.origin)
    held.p.addScaledVector(goal.sub(middle(held)),1-Math.exp(-14*dt));sync(held)
    lift(held,obstacles(held,3).filter(o=>!o.owner))
    snap=fit();aimed=held
   }else aimed=look()
  }else aimed=null
  outline.set(on&&aimed?aimed.parts.map(p=>p.box):[])
  ghost.set(on&&held&&snap?held.parts.map(p=>p.box):[],snap?.delta)
  beam.visible=!!held
  if(held){
   const from=camera.localToWorld(new T.Vector3(.3,-.25,-.6))
   beam.geometry.setFromPoints([from,middle(held)])
  }
  // Moving pieces.
  for(const a of list){
   const speed=Math.hypot(a.v.x,a.v.z)
   for(const p of a.parts){
    const {spin,flame}=p.mesh.userData
    if(spin){if(p.type==='wheel')spin.rotation.x-=speed*dt/.45;else spin.rotation.z+=dt*(a.on?22:0)}
    if(flame){flame.visible=a.on&&(p.type==='balloon'||a.burn>0);flame.scale.y=(p.type==='balloon'?.34:.9)*(.8+Math.random()*.4)}
   }
  }
 }

 function reset(){
  for(const a of [...list])remove(a)
  on=false;snap=aimed=null
  for(const [type,x,y,z] of [['plank',4.4,.2,4.6],['crate',-4.6,.55,3.4],['wheel',-4.8,.5,6.4],['wheel',-4.8,.5,7.8],['wheel',4.8,.5,7],['wheel',4.8,.5,8.4],['fan',4.6,.55,1.8],['balloon',-4.4,.8,8.8]])
   lift(create([{type,x:0,y:0,z:0}],new T.Vector3(x,y,z)))
 }

 function menu(card,button,scrap){
  const prints=[...PRESETS,...saved]
  return '<h3>設計図（一瞬で組み立て）</h3>'+prints.map((b,i)=>card(b.name,`パーツ ${b.parts.length}個　ネジ ${cost(b)}`,
   button('make:'+i,'組み立てる',scrap<cost(b))+(i<PRESETS.length?'':button('forget:'+(i-PRESETS.length),'削除')))).join('')+
   '<h3>パーツを1個出す</h3>'+Object.entries(PARTS).map(([k,p])=>card(p.name,'ネジ '+p.cost,button('part:'+k,'出す',scrap<p.cost))).join('')
 }
 function act(kind,arg){
  if(kind==='part')return dispense(arg)
  if(kind==='make')return assemble([...PRESETS,...saved][+arg])
  if(kind==='forget'){saved.splice(+arg,1);store()}
  return false
 }
 return {tick,reset,toggle,grab,glue,rotate,split,save,push,power,device,release,menu,act,assemble,dispense,
  show(v){root.visible=v;if(!v){toggle(false);outline.set([]);ghost.set([]);beam.visible=false}},
  get on(){return on},get held(){return held},get aimed(){return aimed},get snap(){return snap},get riding(){return riding},get list(){return list},presets:PRESETS,get saved(){return saved}}
}
