// Build your own house: snap pieces to a 3 m grid. They stay put, block the infected and are saved.
import * as T from 'three'
import {blocks} from './city'

const CELL=3,H=3.2,MAX=400
// [x,y,z, w,h,d, material, kind] around the cell centre, facing -Z. kind: 1 solid, 2 step, 0 looks only.
const b=(x,y,z,w,h,d,m,k=1)=>[x,y,z,w,h,d,m,k]
export const PIECES={
 floor:{name:'床',slot:'f',boxes:[b(0,.1,0,3,.2,3,'wood',2)]},
 wall:{name:'壁',slot:'w',boxes:[b(0,1.6,-1.5,3,3.2,.2,'plaster'),b(0,.12,-1.5,3.02,.24,.24,'dark',0)]},
 door:{name:'ドア',slot:'w',boxes:[b(-1.1,1.6,-1.5,.8,3.2,.2,'plaster'),b(1.1,1.6,-1.5,.8,3.2,.2,'plaster'),b(0,2.8,-1.5,1.4,.8,.2,'plaster'),
  b(-.72,1.2,-1.5,.09,2.4,.26,'dark',0),b(.72,1.2,-1.5,.09,2.4,.26,'dark',0),b(0,2.44,-1.5,1.52,.09,.26,'dark',0)]},
 window:{name:'窓',slot:'w',boxes:[b(0,.55,-1.5,3,1.1,.2,'plaster'),b(0,2.8,-1.5,3,.8,.2,'plaster'),b(-1.2,1.75,-1.5,.6,1.3,.2,'plaster'),b(1.2,1.75,-1.5,.6,1.3,.2,'plaster'),
  b(0,1.75,-1.5,1.8,1.3,.04,'glass'),b(0,1.75,-1.5,.07,1.3,.24,'dark',0),b(0,1.1,-1.5,1.9,.08,.34,'wood',0)]},
 ceiling:{name:'天井',slot:'c',boxes:[b(0,3.1,0,3,.2,3,'wood',2)]},
 gable:{name:'屋根',slot:'c',boxes:[b(0,3.1,0,3.3,.2,3.3,'wood',2),...[0,1,2,3,4].map(i=>b(0,3.34+i*.27,0,3.3,.28,3.2-i*.66,'tile',2))]},
 stairs:{name:'階段',slot:'o',boxes:[0,1,2,3,4,5,6,7].map(i=>b(0,(i+1)*.2,.844-i*.3125,1.6,(i+1)*.4,.3125,'wood',2))},
 fence:{name:'柵',slot:'w',boxes:[b(0,.6,-1.5,3,1.2,.14,null),b(0,1.1,-1.5,3,.12,.14,'wood',0),b(0,.6,-1.5,3,.1,.1,'wood',0),
  ...[-1.4,-.7,0,.7,1.4].map(x=>b(x,.6,-1.5,.12,1.2,.12,'wood',0))]},
 pillar:{name:'柱',slot:'o',boxes:[b(0,1.6,0,.4,3.2,.4,'wood')]},
 bed:{name:'ベッド',slot:'o',boxes:[b(0,.35,0,1.2,.3,2.2,'wood'),b(0,.57,.1,1.1,.16,1.9,'cloth',0),b(0,.68,-.75,.8,.16,.42,'white',0),b(0,.75,-1.06,1.2,.7,.12,'wood',0)]},
 table:{name:'机',slot:'o',boxes:[b(0,.82,0,1.5,.1,.9,'wood'),...[-.65,.65].flatMap(x=>[-.36,.36].map(z=>b(x,.39,z,.1,.78,.1,'dark',0))),b(.3,.95,.1,.18,.16,.18,'white',0)]},
 lamp:{name:'UV灯',slot:'o',boxes:[b(0,.08,0,.6,.16,.6,'dark',0),b(0,.9,0,.1,1.6,.1,'dark'),b(0,1.85,0,.34,.42,.34,'uv',0),b(0,2.1,0,.46,.08,.46,'dark',0)]}
}

// One-tap houses: [piece, cell x, cell z, storey, quarter turns]
function room(storey,{door=false}={}){
 const out=[]
 for(const x of [0,1])for(const z of [0,1]){
  if(!storey)out.push(['floor',x,z,0,0])
  out.push([x?'wall':'window',x,z,storey,x?3:1])
  out.push([z?door&&!x?'door':'window':'wall',x,z,storey,z?2:0])
 }
 return out
}
export const HOUSES=[
 {name:'一軒家',pieces:[...room(0,{door:true}),...[0,1].flatMap(x=>[0,1].map(z=>['gable',x,z,0,0])),['bed',0,0,0,0],['lamp',1,0,0,0],['table',1,1,0,0]]},
 {name:'2階建て',pieces:[...room(0,{door:true}),['ceiling',0,0,0,0],['ceiling',1,0,0,0],['ceiling',0,1,0,0],['stairs',1,1,0,2],...room(1),...[0,1].flatMap(x=>[0,1].map(z=>['gable',x,z,1,0])),['bed',0,0,1,0],['table',0,1,1,0],['lamp',1,0,1,0],['lamp',0,0,0,0]]},
 {name:'見張り台',pieces:[['pillar',0,0,0,0],['ceiling',0,0,0,0],['pillar',0,0,1,0],['ceiling',0,0,1,0],['stairs',0,1,0,0],['ceiling',0,-1,0,0],['stairs',0,-1,1,2],['fence',0,0,2,1],['fence',0,0,2,2],['fence',0,0,2,3],['lamp',0,0,2,0]]}
]

function texture(kind){
 const c=document.createElement('canvas');c.width=c.height=128
 const g=c.getContext('2d');let seed=kind.length*311+7
 const r=()=>((seed=seed*16807%2147483647)/2147483647)
 g.fillStyle={wood:'#9a764a',plaster:'#cfc6ae',tile:'#8d3f31'}[kind];g.fillRect(0,0,128,128)
 for(let i=0;i<900;i++){g.fillStyle=r()<.5?'#00000018':'#ffffff18';g.fillRect(r()*128,r()*128,1+r()*3,1+r()*3)}
 g.strokeStyle='#2a1a1066';g.lineWidth=2
 if(kind==='wood')for(let y=0;y<128;y+=21){g.beginPath();g.moveTo(0,y);g.lineTo(128,y);g.stroke();const x=r()*128;g.beginPath();g.moveTo(x,y);g.lineTo(x,y+21);g.stroke()}
 if(kind==='tile')for(let y=0;y<128;y+=26)for(let x=y%52?0:13;x<128;x+=26){g.beginPath();g.arc(x+13,y+13,13,0,Math.PI);g.stroke()}
 if(kind==='plaster'){g.strokeStyle='#6b5a4444';for(let i=0;i<6;i++){let x=r()*128,y=r()*128;g.beginPath();g.moveTo(x,y);for(let j=0;j<5;j++){x+=r()*16-8;y+=r()*14;g.lineTo(x,y)}g.stroke()}}
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;return map
}
const turned=([x,y,z,w,h,d,m,k],q)=>{for(let i=0;i<q;i++)[x,z,w,d]=[z,-x,d,w];return [x,y,z,w,h,d,m,k]}
const AHEAD=[[0,-1],[-1,0],[0,1],[1,0]]

export function house(scene,player,hooks){
 const root=new T.Group();scene.add(root)
 const M=(color,extra)=>new T.MeshStandardMaterial({color,roughness:.82,...extra})
 const looks={wood:M(0xffffff,{map:texture('wood')}),plaster:M(0xffffff,{map:texture('plaster')}),tile:M(0xffffff,{map:texture('tile')}),
  dark:M(0x3a2c22),white:M(0xe8e2d2),cloth:M(0x8a2f35),glass:M(0x8fc4d8,{roughness:.12,metalness:.4,transparent:true,opacity:.34,depthWrite:false}),
  uv:M(0xd2a8ff,{emissive:0x8a32ff,emissiveIntensity:2.6})}
 const cube=new T.BoxGeometry(),meshes={}
 for(const [name,material] of Object.entries(looks)){
  const mesh=meshes[name]=new T.InstancedMesh(cube,material,2400)
  mesh.count=0;mesh.frustumCulled=false;mesh.castShadow=name!=='glass';mesh.receiveShadow=true;root.add(mesh)
 }
 let pieces=[],queue=[],on=false,type='floor',spin=0,storey=0,plan=null
 const slotOf=(t,i,k,base,q)=>{
  const s=PIECES[t].slot,y=Math.round(base*5)
  // A wall between two cells is one slot, whichever side it is placed from.
  if(s==='w')return `w:${i*2+AHEAD[q][0]}:${k*2+AHEAD[q][1]}:${y}`
  return `${s}:${i}:${k}:${y}`
 }
 const boxesOf=(t,i,k,base,q)=>PIECES[t].boxes.map(src=>{
  const [x,y,z,w,h,d,m,kind]=turned(src,q),cx=i*CELL+x,cy=base+y,cz=k*CELL+z
  return {x:cx-w/2,X:cx+w/2,y:cy-h/2,Y:cy+h/2,z:cz-d/2,Z:cz+d/2,m,kind}
 })
 const dummy=new T.Object3D()
 function redraw(){
  for(const m of Object.values(meshes))m.count=0
  for(const piece of pieces)for(const o of piece.boxes){
   const mesh=meshes[o.m]
   if(!mesh||mesh.count>=2400)continue
   dummy.position.set((o.x+o.X)/2,(o.y+o.Y)/2,(o.z+o.Z)/2);dummy.scale.set(o.X-o.x,o.Y-o.y,o.Z-o.z);dummy.updateMatrix()
   mesh.setMatrixAt(mesh.count++,dummy.matrix)
  }
  for(const m of Object.values(meshes))m.instanceMatrix.needsUpdate=true
 }
 function add(t,i,k,base,q){
  const slot=slotOf(t,i,k,base,q)
  if(pieces.length>=MAX||pieces.some(p=>p.slot===slot))return false
  const piece={t,i,k,base,q,slot,boxes:boxesOf(t,i,k,base,q)}
  piece.solids=piece.boxes.filter(o=>o.kind).map(o=>({x:o.x,X:o.X,y:o.y,Y:o.Y,z:o.z,Z:o.Z,step:true,home:true}))
  blocks.push(...piece.solids);pieces.push(piece)
  return true
 }
 function drop(piece){
  for(const s of piece.solids){const n=blocks.indexOf(s);if(n>=0)blocks.splice(n,1)}
  pieces.splice(pieces.indexOf(piece),1)
 }
 function store(){try{localStorage.setItem('nr-home',JSON.stringify(pieces.map(p=>[p.t,p.i,p.k,p.base,p.q])))}catch{}}
 try{
  for(const [t,i,k,base,q] of JSON.parse(localStorage.getItem('nr-home'))||[])if(PIECES[t]&&[i,k,base,q].every(Number.isFinite))add(t,i,k,base,q&3)
  redraw()
 }catch{}

 const quarter=()=>Math.round(player.yaw/(Math.PI/2)+8)%4
 // Keep to the floors of whatever is already built nearby.
 function level(x,z){
  let best=player.p.y,near=1.2
  for(const p of pieces){
   if(Math.abs(p.i*CELL-x)>7||Math.abs(p.k*CELL-z)>7)continue
   const base=p.base+Math.round((player.p.y-p.base)/H)*H,d=Math.abs(base-player.p.y)
   if(d<near){near=d;best=base}
  }
  return Math.round(best*20)/20
 }
 const hitsRunner=list=>list.some(o=>o.kind&&o.Y>player.p.y+.46&&o.y<player.p.y+1.7&&player.p.x>o.x-.27&&player.p.x<o.X+.27&&player.p.z>o.z-.27&&player.p.z<o.Z+.27)
 // Where the chosen piece would go, from where the runner is looking.
 function aim(){
  const look=quarter(),q=(look+spin)%4
  const reach=player.pitch<-.15?T.MathUtils.clamp(1.68/Math.tan(-player.pitch),1.6,9):4.5
  let x=player.p.x-Math.sin(player.yaw)*reach,z=player.p.z-Math.cos(player.yaw)*reach
  if(PIECES[type].slot==='w'){x-=AHEAD[q][0]*CELL/2;z-=AHEAD[q][1]*CELL/2}
  const i=Math.round(x/CELL),k=Math.round(z/CELL),base=level(i*CELL,k*CELL)+storey*H
  const list=boxesOf(type,i,k,base,q),slot=slotOf(type,i,k,base,q)
  return {i,k,base,q,list,ok:!pieces.some(p=>p.slot===slot)&&!hitsRunner(list)&&pieces.length<MAX}
 }

 const ghost=new T.Group();scene.add(ghost)
 const ghostMat=new T.MeshBasicMaterial({color:0x66ff99,transparent:true,opacity:.32,depthWrite:false})
 const mark=new T.LineSegments(new T.EdgesGeometry(cube),new T.LineBasicMaterial({color:new T.Color(3,.5,.3),depthTest:false,transparent:true}))
 mark.visible=false;scene.add(mark)
 const ray=new T.Ray(),hit=new T.Vector3(),box=new T.Box3()
 let target=null
 function looked(camera){
  camera.getWorldPosition(ray.origin);camera.getWorldDirection(ray.direction)
  let best=null,near=11
  for(const p of pieces)for(const o of p.boxes){
   box.min.set(o.x,o.y,o.z);box.max.set(o.X,o.Y,o.Z)
   if(!ray.intersectBox(box,hit))continue
   const d=hit.distanceTo(ray.origin)
   if(d<near){near=d;best=p}
  }
  return best
 }
 function place(){
  plan=aim()
  if(!plan.ok)return hooks.toast('ここには置けない')
  add(type,plan.i,plan.k,plan.base,plan.q);redraw();store();hooks.sound(260,110,.14,.16)
 }
 function destroy(){
  if(!target)return hooks.toast('壊したい所に照準を合わせて')
  drop(target);target=null;redraw();store();hooks.sound(120,40,.25,.22)
 }
 function preset(index){
  const h=HOUSES[index],q=quarter(),spot=player.p
  // Turn the plan to face the runner and set it just ahead.
  const list=h.pieces.map(([t,x,z,s,r])=>{
   let dx=x-.5,dz=z-1
   for(let n=0;n<q;n++)[dx,dz]=[dz,-dx]
   return {t,dx,dz,s,r:(r+q)%4}
  })
  const half=h.pieces.some(p=>p[1]===1),ci=Math.round((spot.x+AHEAD[q][0]*7.5)/CELL),ck=Math.round((spot.z+AHEAD[q][1]*7.5)/CELL)
  const base=level(ci*CELL,ck*CELL)
  // With an even-sized plan the half cells are folded back onto the grid.
  const fold=(values)=>Math.min(...values.map(v=>v-Math.floor(v)))
  const ox=half?fold(list.map(o=>o.dx)):list[0].dx-Math.round(list[0].dx),oz=half?fold(list.map(o=>o.dz)):list[0].dz-Math.round(list[0].dz)
  const next=list.map(o=>[o.t,ci+Math.round(o.dx-ox),ck+Math.round(o.dz-oz),base+o.s*H,o.r])
  // Not inside a building: clutter on a roof is fine, a tall wall in the way is not.
  const buried=next.some(([,i,k])=>blocks.some(o=>!o.home&&o.Y>base+2.5&&o.y<base+2&&o.x<i*CELL+1.4&&o.X>i*CELL-1.4&&o.z<k*CELL+1.4&&o.Z>k*CELL-1.4))
  if(buried){hooks.toast('建物にぶつかる。広い所を向いて');return false}
  queue=next
  hooks.toast(h.name+' を建てる');return true
 }
 let wait=0
 function tick(dt,camera){
  if(queue.length&&(wait-=dt)<=0){
   wait=.06
   const [t,i,k,base,q]=queue.shift(),list=boxesOf(t,i,k,base,q)
   if(!hitsRunner(list)&&add(t,i,k,base,q)){redraw();hooks.sound(200+Math.random()*200,90,.1,.1)}
   if(!queue.length)store()
  }
  ghost.visible=on
  mark.visible=false
  if(!on)return
  plan=aim()
  while(ghost.children.length<plan.list.length)ghost.add(new T.Mesh(cube,ghostMat))
  ghost.children.forEach((m,n)=>{
   const o=plan.list[n];m.visible=!!o
   if(o){m.position.set((o.x+o.X)/2,(o.y+o.Y)/2,(o.z+o.Z)/2);m.scale.set(o.X-o.x+.03,o.Y-o.y+.03,o.Z-o.z+.03)}
  })
  ghostMat.color.set(plan.ok?0x66ff99:0xff5540)
  target=looked(camera)
  if(target){
   const min=new T.Vector3(1e9,1e9,1e9),max=min.clone().negate()
   for(const o of target.boxes){min.x=Math.min(min.x,o.x);min.y=Math.min(min.y,o.y);min.z=Math.min(min.z,o.z);max.x=Math.max(max.x,o.X);max.y=Math.max(max.y,o.Y);max.z=Math.max(max.z,o.Z)}
   mark.position.copy(min).add(max).multiplyScalar(.5);mark.scale.copy(max).sub(min);mark.visible=true
  }
 }
 // A lamp keeps the dark away, like a shelter.
 const safe=p=>pieces.some(o=>o.t==='lamp'&&Math.abs(p.y-o.base)<2&&Math.hypot(p.x-o.i*CELL,p.z-o.k*CELL)<4.5)
 // Push an infected body back out of the walls.
 function block(p){
  for(const piece of pieces){
   if(Math.abs(piece.i*CELL-p.x)>3||Math.abs(piece.k*CELL-p.z)>3)continue
   for(const o of piece.solids){
    const r=.36
    if(o.Y<p.y+.46||o.y>p.y+1.7||p.x<=o.x-r||p.x>=o.X+r||p.z<=o.z-r||p.z>=o.Z+r)continue
    const out=[[o.x-r-p.x,'x'],[o.X+r-p.x,'x'],[o.z-r-p.z,'z'],[o.Z+r-p.z,'z']].sort((a,b)=>Math.abs(a[0])-Math.abs(b[0]))[0]
    p[out[1]]+=out[0]
   }
  }
 }
 function walled(a,c){
  const from=a.clone(),to=c.clone();from.y+=1.2;to.y+=1.2
  const d=from.distanceTo(to);ray.origin.copy(from);ray.direction.copy(to).sub(from).normalize()
  return pieces.some(piece=>Math.abs(piece.i*CELL-a.x)<6&&Math.abs(piece.k*CELL-a.z)<6&&piece.solids.some(o=>{
   box.min.set(o.x,o.y,o.z);box.max.set(o.X,o.Y,o.Z)
   return ray.intersectBox(box,hit)&&hit.distanceTo(from)<d
  }))
 }
 return {tick,place,destroy,preset,safe,block,walled,
  toggle(v=!on){on=v;if(!v){spin=storey=0;ghost.visible=mark.visible=false;target=null}return on},
  pick(t){type=t;spin=0},turn(){spin=(spin+1)%4;hooks.sound(500,700,.07,.07)},
  lift(n){storey=T.MathUtils.clamp(storey+n,-2,4);hooks.toast(storey?(storey>0?'+':'')+storey+' 階の高さ':'今の高さ')},
  clear(){queue=[];while(pieces.length)drop(pieces[0]);redraw();store();hooks.toast('家を全部こわした')},
  show(v){root.visible=v;if(!v){ghost.visible=mark.visible=false}},
  get on(){return on},get type(){return type},get count(){return pieces.length},get building(){return queue.length>0},get plan(){return plan},get pieces(){return pieces}
 }
}
