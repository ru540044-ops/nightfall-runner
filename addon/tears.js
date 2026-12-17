// Added on top of the graphics-enhanced build (addon/base.html), which has no source here.
// Everything it needs from the game comes in through G (see addon/build.py).
// Fast travel only to places walked to, launch pads, sky islands, cooking and rewinding.
const V=G.V,STREET=G.STREET,player=G.player
const SAVE='nr-tears'
const FOOD={
 herb:{name:'薬草',color:0x6dff7a},shroom:{name:'きのこ',color:0xffb35c},pepper:{name:'辛い実',color:0xff5040},
 wind:{name:'風の草',color:0x66e6ff},sky:{name:'空の実',color:0xffe95a}
}
const DISHES=[
 {name:'回復スープ',icon:'✚',need:{herb:2},text:'薬草×2　体力を全回復',eat(){G.heal()}},
 {name:'力のいため物',icon:'⚔',need:{pepper:2},text:'辛い実×2　90秒 攻撃力+50%',eat(){buff.power=90}},
 {name:'きのこ汁',icon:'≋',need:{shroom:2},text:'きのこ×2　45秒 スタミナが減らない',eat(){buff.stamina=45}},
 {name:'風のサラダ',icon:'➤',need:{wind:2},text:'風の草×2　90秒 足が速い',eat(){buff.speed=90}},
 {name:'空のごちそう',icon:'★',need:{sky:1},text:'空の実×1　全回復して全部の効果',eat(){G.heal();buff.power=buff.speed=90;buff.stamina=45}}
]
const buff={power:0,stamina:0,speed:0}
let found=new Set(),opened=new Set(),bag={},launched=false,flown=false

const root=new G.Group();G.scene.add(root)
const solid=(color,extra={})=>new G.Std({color,roughness:.92,...extra})
const rock=solid(0x7a6a58,{flatShading:true}),grass=solid(0x5f7d3a),wood=solid(0x6b4a2f),leaf=solid(0x3f6b33),gold=solid(0xffc83d,{metalness:.7,roughness:.35,emissive:0x6a4a00}),iron=solid(0x3c424a,{metalness:.6,roughness:.5})
const glow=(color,opacity=1)=>new G.Basic({color,transparent:opacity<1,opacity,depthWrite:opacity===1,side:G.DoubleSide,fog:false,...(opacity<1?{blending:G.Additive}:{})})
function mesh(parent,geometry,material,x=0,y=0,z=0){const m=new G.Mesh(geometry,material);m.position.set(x,y,z);parent.add(m);return m}
const block=(x,z,w,d,top,thick)=>G.blocks.push({x:x-w/2,X:x+w/2,y:top-thick,Y:top,z:z-d/2,Z:z+d/2})

// ---- launch pads: an old one near the start, and every restarted wind tower ----
const START={x:36,z:39}
function pad(x,z){
 const g=new G.Group();g.position.set(x,STREET,z);root.add(g)
 mesh(g,new G.Cyl(1.7,1.9,.24,24),iron,0,.12,0)
 mesh(g,new G.Torus(1.2,.11,8,32).rotateX(Math.PI/2),glow(0xffd23a),0,.3,0)
 mesh(g,new G.Torus(.6,.08,8,24).rotateX(Math.PI/2),glow(0xffd23a),0,.3,0)
 mesh(g,new G.Cyl(1.1,1.1,60,16,1,true),glow(0xffd23a,.09),0,30,0)
 return g
}
pad(START.x,START.z)

// ---- the sky islands, each a short glide from a pad ----
const HIGH=STREET+68
const islands=[[START.x+34,START.z-52,0],...G.land.towers.map((t,i)=>[t.x+(i%2?-38:38),t.z+(i%3?44:-50),(i%3-1)*3])].map(([x,z,lift],id)=>({id,x,z,top:HIGH+lift}))
for(const s of islands){
 const g=new G.Group();g.position.set(s.x,s.top,s.z);root.add(g);s.group=g
 mesh(g,new G.Box(14,.5,14),grass,0,-.25,0)
 mesh(g,new G.Box(13.4,1.6,13.4),rock,0,-1.3,0)
 mesh(g,new G.Cyl(7.4,2.6,5,7),rock,0,-4.6,0)
 for(const [rx,rz,r,h] of [[-3,-2,3.4,8],[2.6,1.4,2.8,11],[.4,3.6,2,6],[3.8,-3.4,1.8,5]])mesh(g,new G.Cyl(r,0,h,5),rock,rx,-2-h/2,rz)
 mesh(g,new G.Torus(9.2,.16,6,40).rotateX(Math.PI/2),glow(0x7fe7ff,.8),0,-2.4,0)
 for(const [x,z,h] of [[-4.6,-4.2,3.4],[4.8,3.6,2.6]]){
  mesh(g,new G.Cyl(.22,.36,h,7),wood,x,h/2,z)
  mesh(g,new G.Sphere(1.5,10,8),leaf,x,h+.7,z)
 }
 for(const [x,z] of [[5.2,-5],[-5.4,4.6],[1,5.6]])mesh(g,new G.Cyl(0,.42,1.5,5),glow(0x7fe7ff),x,.75,z)
 const box=new G.Group();g.add(box)
 mesh(box,new G.Box(1.3,.7,.85),wood,0,.35,0);s.lid=mesh(box,new G.Box(1.36,.22,.9),gold,0,.81,0)
 mesh(box,new G.Box(.16,.95,.92),gold,0,.46,0)
 s.light=mesh(g,new G.Cyl(.5,.5,40,10,1,true),glow(0xffe95a,.18),0,21,0)
 block(s.x,s.z,14,14,s.top,2)
}
function shut(s){const done=opened.has(s.id);s.light.visible=!done;s.lid.rotation.x=done?-1.1:0;s.lid.position.z=done?-.4:0;s.lid.position.y=done?1.05:.81}

// ---- cooking pots: by the old pad, each settlement and each restarted tower ----
const pots=[]
function pot(x,z,seen){
 const g=new G.Group();g.position.set(x,STREET,z);root.add(g)
 mesh(g,new G.Cyl(.55,.4,.55,16),iron,0,.6,0)
 mesh(g,new G.Torus(.55,.07,6,20).rotateX(Math.PI/2),iron,0,.88,0)
 mesh(g,new G.Cyl(.5,.5,.06,16),glow(0x9fd36a),0,.82,0)
 for(const a of [0,2.1,4.2])mesh(g,new G.Cyl(.05,.05,.5,5),iron,Math.cos(a)*.42,.22,Math.sin(a)*.42)
 mesh(g,new G.Cyl(0,.3,.42,8),glow(0xff8a2a),0,.2,0)
 const p={x,z,group:g,seen};pots.push(p);return p
}
pot(START.x+3.2,START.z)
for(const s of G.sites)pot(s.x0+1.6,s.z0+1.6)
const towerPots=G.land.towers.map(t=>pot(t.x-3.6,t.z,()=>!!t.owner))

// ---- wild ingredients ----
const plants=[]
const floorAt=(x,z,top)=>{let y=null;for(const b of G.blocks)if(!b.soft&&x>b.x&&x<b.X&&z>b.z&&z<b.Z&&b.Y<=top&&(y===null||b.Y>y))y=b.Y;return y}
function sprout(kind,x,y,z,island){
 const g=new G.Group();g.position.set(x,y,z);root.add(g)
 const paint=glow(FOOD[kind].color)
 mesh(g,new G.Cyl(.04,.06,.45,6),leaf,0,.22,0)
 mesh(g,new G.Sphere(kind==='shroom'?.26:.18,10,8),paint,0,.52,0)
 mesh(g,new G.Cyl(.07,.07,3.2,6,1,true),glow(FOOD[kind].color,.35),0,1.9,0)
 plants.push({kind,group:g,island})
}
function grow(){
 const wild=plants.filter(p=>p.island===undefined).length
 for(let n=0;n<30&&wild<9;n++){
  const turn=Math.random()*Math.PI*2,far=9+Math.random()*45,x=player.p.x+Math.cos(turn)*far,z=player.p.z+Math.sin(turn)*far
  const y=floorAt(x,z,player.p.y+3)
  if(y===null||y<STREET-.5)continue
  if(G.blocks.some(b=>!b.soft&&x>b.x-.4&&x<b.X+.4&&z>b.z-.4&&z<b.Z+.4&&b.Y>y+.4&&b.y<y+1.5))continue
  sprout(['herb','herb','shroom','pepper','wind'][Math.random()*5|0],x,y,z);break
 }
}
const skyPlants=()=>{for(const s of islands)if(!opened.has(s.id)&&!plants.some(p=>p.island===s.id))sprout('sky',s.x-2.5,s.top,s.z+2,s.id)}

// ---- buttons ----
const hud=document.querySelector('#thrill')
const make=(id,tag='button')=>{const el=document.createElement(tag);el.id=id;if(tag==='button')el.type='button';hud.append(el);return el}
const act=make('t-act'),back=make('t-back'),info=make('t-info','div')
act.hidden=true
const press=(el,fn)=>el.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();if(G.active)fn()})
let doing=null
press(act,()=>doing?.())

function launch(){
 player.v.set(player.v.x*.3,62,player.v.z*.3);player.p.y+=.4;player.ground=false;player.climb=player.cling=player.ladder=player.hook=null
 player.energy=1;player.tired=false;launched=true;flown=false
 G.sound(160,1400,1.1,.3);G.announce('打ち上げ！','帆は自動で開く。向いた方向に飛ぶ')
}
function cook(){
 const can=DISHES.filter(d=>Object.entries(d.need).every(([k,n])=>(bag[k]||0)>=n))
 if(!can.length){G.toast('材料が足りない（同じ材料を2つ集めよう）');return}
 G.ask('鍋で料理','何を作る？',[...can.map(d=>({icon:d.icon,name:d.name,text:d.text})),{icon:'✕',name:'やめる',text:'材料はとっておく'}],i=>{
  const d=can[i];if(!d)return
  for(const [k,n] of Object.entries(d.need))bag[k]-=n
  d.eat();save();G.announce(d.name,'いただきます！');G.sound(520,1040,.5,.2)
 })
}

// ---- rewinding: the runner and the infected nearby walk back the way they came ----
const past=[]
let rewinding=null,ready=0,since=0
function rewind(){
 if(ready>0||rewinding||past.length<8)return
 if(player.ride||G.driving||G.deep){G.toast('今は巻き戻せない');return}
 rewinding={t:0,frames:past.splice(0).reverse()};ready=18
 player.hook=player.climb=player.cling=player.ladder=null;launched=false
 G.sound(1400,180,1.2,.22);G.announce('巻き戻し')
 document.body.classList.add('rewinding')
}
press(back,rewind)
function playBack(dt){
 const {frames}=rewinding
 rewinding.t+=dt
 const at=Math.min(frames.length-1,rewinding.t/1.3*(frames.length-1)),i=at|0,k=at-i,a=frames[i],b=frames[Math.min(frames.length-1,i+1)]
 player.p.lerpVectors(a.p,b.p,k);player.v.set(0,0,0);player.peak=player.p.y
 for(const [foe,p] of a.foes)if(!foe.dead)foe.p.copy(p)
 if(at>=frames.length-1){rewinding=null;document.body.classList.remove('rewinding')}
}
function record(dt){
 if((since+=dt)<.1)return
 since=0
 const last=past[past.length-1]
 // A teleport or a restart starts the memory over.
 if(last&&last.p.distanceTo(player.p)>9)past.length=0
 past.push({p:player.p.clone(),foes:G.crowd.agents.filter(a=>!a.dead&&a.p.distanceTo(player.p)<28).map(a=>[a,a.p.clone()])})
 if(past.length>50)past.shift()
}

// ---- fast travel only to places you have been on foot ----
const compass=(x,z)=>['北','北東','東','南東','南','南西','西','北西'][Math.round(Math.atan2(x-player.p.x,player.p.z-z)/(Math.PI/4)+8)%8]
const {menu,go}=G.towns
G.towns.menu=(row,button)=>{
 let at=0
 // The game's own list, one row per settlement in order; unfound ones lose their name and button.
 return menu((name,text,html)=>{
  const s=G.sites[at++],known=found.has(s.id)
  return row(known?name:'？？？の'+s.kind,`${text}　${compass(s.x,s.z)}の方角`,known?html:button('go:'+s.id,'未発見',true))
 },button).replace('人が暮らす場所</h3>','人が暮らす場所（歩いて見つけると「行く」が使える）</h3>')
}
G.towns.go=id=>{
 if(!found.has(id)){G.toast('まだ行ったことがない。まず歩いて行こう');return false}
 if(G.chased){G.toast('追われている間は移動できない');return false}
 past.length=0
 return go(id)
}

// Extra marks on the maps, and extra strength from a good meal.
const marks=G.land.marks
G.land.marks=()=>[...marks(),{x:START.x,z:START.z,kind:'pad',color:'#ffd23a'},...islands.filter(s=>!opened.has(s.id)).map(s=>({x:s.x,z:s.z,kind:'island',color:'#7fe7ff'}))]
const might=Object.getOwnPropertyDescriptor(G.land,'might').get
Object.defineProperty(G.land,'might',{configurable:true,get:()=>might.call(G.land)*(buff.power>0?1.5:1)})

// ---- keeping it ----
function save(){if(G.wiped)return;try{localStorage.setItem(SAVE,JSON.stringify({found:[...found],opened:[...opened],bag}))}catch{}}
try{
 const d=JSON.parse(localStorage.getItem(SAVE))
 if(d){found=new Set(d.found);opened=new Set(d.opened);bag=d.bag||{}}
}catch{}
islands.forEach(shut);skyPlants()
addEventListener('pagehide',save)
addEventListener('visibilitychange',()=>{if(document.hidden)save()})

let clock=0,shown=''
function tick(dt){
 const off=G.deep
 root.visible=!off
 act.hidden=back.hidden=info.hidden=off||!!G.driving
 if(off)return
 clock+=dt
 ready=Math.max(0,ready-dt)
 if(rewinding)playBack(dt);else record(dt)
 for(const k in buff)buff[k]=Math.max(0,buff[k]-dt)
 player.haste=G.haste*(buff.speed>0?1.3:1)
 if(buff.stamina>0){player.energy=1;player.tired=false}
 const p=player.p
 // Finding a settlement.
 for(const s of G.sites)if(!found.has(s.id)&&p.y<STREET+6&&p.x>s.x0-4&&p.x<s.x1+4&&p.z>s.z0-4&&p.z<s.z1+4){
  found.add(s.id);save();G.announce('発見！',`${s.name}　次から「行く」が使える`);G.sound(440,1320,.7,.2)
 }
 // The canopy opens by itself after a launch; the slide button folds it.
 if(launched){
  if(!player.ground)flown=true
  if(flown&&(player.ground||player.cling||player.climb||G.keys.KeyC)){launched=false;G.keys.Space=false}
  else if(player.v.y<-3)G.keys.Space=true
 }
 grow()
 for(let i=plants.length-1;i>=0;i--){
  const plant=plants[i],q=plant.group.position,d=q.distanceTo(p)
  plant.group.children[1].position.y=.52+Math.sin(clock*3+i)*.06
  if(d<1.5){bag[plant.kind]=(bag[plant.kind]||0)+1;root.remove(plant.group);plants.splice(i,1);save();G.toast(`${FOOD[plant.kind].name}を手に入れた（${bag[plant.kind]}）`);G.sound(700,1100,.12,.12)}
  else if(plant.island===undefined&&d>90){root.remove(plant.group);plants.splice(i,1)}
 }
 for(const s of islands){
  if(opened.has(s.id)||Math.abs(p.y-s.top)>2.5||Math.hypot(p.x-s.x,p.z-s.z)>1.9)continue
  opened.add(s.id);shut(s);save();G.chest();G.reward(50,80);G.announce('空の宝箱！','豪華な宝箱・ネジ50・経験値80');G.sound(392,1568,1,.22)
 }
 for(const pot of pots){const on=!pot.seen||pot.seen();pot.group.visible=on}
 // What the big button does here.
 let label='';doing=null
 const atPad=p.y<STREET+1.2&&Math.hypot(p.x-START.x,p.z-START.z)<1.9
 const atTower=G.land.towers.find(t=>t.owner&&Math.abs(p.x-t.x)<2.3&&Math.abs(p.z-t.z)<2.3&&p.y>STREET+20&&p.y<STREET+32)
 const atPot=pots.find(o=>o.group.visible&&p.y<STREET+1.5&&Math.hypot(p.x-o.x,p.z-o.z)<2.4)
 if(!rewinding){
  if((atPad||atTower)&&player.ground){label='空へ打ち上げる';doing=launch}
  else if(atPot){label='鍋で料理する';doing=cook}
 }
 act.hidden=!label;if(act.textContent!==label)act.textContent=label
 const wait=ready>0?Math.ceil(ready):''
 const text='↺<small>'+(wait||'巻戻し')+'</small>'
 if(back.dataset.text!==text){back.dataset.text=text;back.innerHTML=text}
 back.classList.toggle('cool',ready>0)
 const line=Object.keys(FOOD).filter(k=>bag[k]).map(k=>`<span><i style="background:#${FOOD[k].color.toString(16).padStart(6,'0')}"></i>${FOOD[k].name} ${bag[k]}</span>`).join('')
  +[['power','力'],['speed','速'],['stamina','持']].filter(([k])=>buff[k]>0).map(([k,n])=>`<span class="on">${n} ${Math.ceil(buff[k])}秒</span>`).join('')
 if(line!==shown){shown=line;info.innerHTML=line}
}
G.onUpdate(tick)
G.onReset(fresh=>{
 past.length=0;rewinding=null;ready=0;launched=false;document.body.classList.remove('rewinding')
 for(const k in buff)buff[k]=0
 if(fresh){bag={};save()}
})
addEventListener('keydown',e=>{if(!G.active||e.repeat)return;if(e.code==='KeyV')rewind();if(e.code==='KeyE'&&doing)doing()})
G.debug?.({found:()=>found,opened:()=>opened,bag:()=>bag,buff,islands,pots,plants,START,launch,cook,rewind,past,tick,get launched(){return launched},get rewinding(){return !!rewinding}})
