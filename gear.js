// Weapons, fusing, materials, floor pickups and the bag screen.
import * as T from 'three'

export const WEAPONS={
 pipe:{name:'鉄パイプ',dmg:1,reach:2.45,cool:.51,cost:.12,knock:3.3,dur:Infinity},
 knife:{name:'ナイフ',dmg:1,reach:2.15,cool:.3,cost:.06,knock:2,dur:30},
 bat:{name:'金属バット',dmg:1.6,reach:2.6,cool:.52,cost:.12,knock:7,dur:28},
 machete:{name:'マチェット',dmg:2.2,reach:2.55,cool:.44,cost:.11,knock:3,dur:24,cut:true},
 spear:{name:'手製の槍',dmg:1.6,reach:3.7,cool:.55,cost:.11,knock:4,dur:22},
 axe:{name:'消防斧',dmg:3.4,reach:2.65,cool:.78,cost:.19,knock:6,dur:20,cut:true},
 katana:{name:'錆びた刀',dmg:3,reach:2.95,cool:.34,cost:.09,knock:3,dur:18,cut:true}
}
export const MATS={
 nails:{name:'釘の束',dmg:1,dur:8,text:'威力 +1'},
 saw:{name:'丸ノコ刃',dmg:2,dur:10,cut:true,text:'威力 +2・手足が飛ぶ'},
 rock:{name:'コンクリ塊',dmg:1.5,knock:4,dur:18,text:'威力 +1.5・壊れにくい'},
 spring:{name:'バネ',knock:16,dur:8,text:'ものすごく吹っ飛ばす'},
 battery:{name:'バッテリー',dmg:.5,dur:10,zap:true,text:'電撃が周りに連鎖'},
 fuel:{name:'燃料缶',dmg:1,dur:0,boom:true,text:'当てると大爆発（1回）'},
 uvlamp:{name:'UVランプ',dmg:.5,dur:12,stun:2.6,text:'長く気絶させる'},
 claw:{name:'変異爪',dmg:3,dur:12,cut:true,text:'威力 +3'}
}
const LOOT={
 walker:{weapons:['pipe','bat','knife','bat'],mats:['nails','rock','fuel'],chance:.55},
 runner:{weapons:['knife','machete','spear'],mats:['spring','battery','nails'],chance:.6},
 bloater:{weapons:['axe','bat','axe'],mats:['fuel','claw','uvlamp'],chance:1},
 ripper:{weapons:['katana','spear','machete'],mats:['claw','saw','battery'],chance:.9}
}
const SLOTS=10

// The camera lamp sits just ahead of the glove; keep it from washing out held objects.
export function dim(material){
 material.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <lights_fragment_begin>',
   T.ShaderChunk.lights_fragment_begin.replace('getSpotLightInfo( spotLight, geometryPosition, directLight );','getSpotLightInfo( spotLight, geometryPosition, directLight ); directLight.color *= 0.025;'))
 }
 return material
}
const M=(color,extra)=>new T.MeshStandardMaterial({color,roughness:.6,...extra})
const held={
 wood:dim(M(0x6b4a2c)),grip:dim(M(0x262324)),steel:dim(M(0x9aa2a8,{metalness:.7,roughness:.32})),
 rust:dim(M(0x824321,{metalness:.47,roughness:.62})),red:dim(M(0xa3201a)),alloy:dim(M(0x928376,{metalness:.68,roughness:.37})),
 stone:dim(M(0x8d8a80,{roughness:.95})),yellow:dim(M(0xe0a81c)),
 glow:dim(M(0xfeba36,{emissive:0xff8611,emissiveIntensity:1.4})),
 zap:dim(M(0x6fe8ff,{emissive:0x22c8ff,emissiveIntensity:2})),
 uv:dim(M(0xc79bff,{emissive:0x8a32ff,emissiveIntensity:2.2})),
 bone:dim(M(0xd8cfae))
}
const floor={}
for(const k in held)floor[k]=held[k].clone(),floor[k].onBeforeCompile=()=>{}

const box=new T.BoxGeometry(),cyl=new T.CylinderGeometry(1,1,1,10),cone=new T.ConeGeometry(1,1,8),ball=new T.IcosahedronGeometry(1,0),ring=new T.TorusGeometry(1,.22,6,16)
// A weapon pointing up +Y with the hand at the origin. `look` picks held or floor materials.
export function model(type,mat,look=held){
 const g=new T.Group()
 function add(geo,m,x,y,z,w,h,d,rx=0,ry=0,rz=0){
  const mesh=new T.Mesh(geo,look[m]);mesh.position.set(x,y,z);mesh.scale.set(w,h,d);mesh.rotation.set(rx,ry,rz);g.add(mesh);return mesh
 }
 let tip=type?.58:0
 if(type==='pipe'){
  add(cyl,'rust',0,.245,0,.028,.72,.028);add(cyl,'alloy',0,.38,0,.031,.35,.031)
  for(let i=0;i<9;i++)add(cyl,'grip',0,-.11+i*.024,0,.033,.019,.033)
  for(const y of [.19,.49,.6])add(cyl,'grip',0,y,0,.039,.024,.039)
  add(cyl,'glow',0,.46,0,.038,.014,.038)
 }else if(type==='knife'){
  add(cyl,'grip',0,0,0,.026,.17,.026);add(box,'steel',0,.1,0,.1,.025,.04)
  add(box,'steel',0,.23,0,.055,.24,.012);add(cone,'steel',0,.38,0,.028,.07,.007);tip=.33
 }else if(type==='bat'){
  add(cyl,'grip',0,0,0,.025,.24,.025);add(cyl,'alloy',0,.2,0,.034,.18,.034);add(cyl,'alloy',0,.43,0,.055,.32,.055);add(ball,'alloy',0,.6,0,.054,.045,.054);tip=.54
 }else if(type==='machete'){
  add(cyl,'wood',0,0,0,.028,.18,.028);add(box,'steel',0,.33,0,.085,.48,.014);add(box,'rust',-.034,.33,0,.016,.48,.018)
  add(box,'steel',.012,.6,0,.07,.09,.014,0,0,-.5);tip=.52
 }else if(type==='spear'){
  add(cyl,'wood',0,.34,0,.022,1,.022);add(cone,'steel',0,.93,0,.05,.22,.022)
  for(let i=0;i<5;i++)add(cyl,'red',0,.78+i*.016,0,.028,.01,.028);tip=.84
 }else if(type==='axe'){
  add(cyl,'wood',0,.24,0,.029,.76,.029);add(box,'red',.06,.56,0,.2,.15,.045);add(box,'steel',.19,.56,0,.07,.23,.016);add(cone,'red',-.09,.56,0,.035,.12,.035,0,0,Math.PI/2);tip=.56
 }else if(type==='katana'){
  add(cyl,'grip',0,0,0,.025,.25,.025);add(cyl,'alloy',0,.14,0,.06,.018,.06)
  add(box,'steel',0,.5,0,.042,.7,.012);add(cone,'steel',.004,.88,0,.022,.08,.007);add(box,'rust',-.015,.45,0,.008,.55,.014);tip=.72
 }
 if(mat){
  const y=tip
  if(mat==='nails')for(let i=0;i<9;i++){const a=i*2.4;add(cone,'steel',Math.sin(a)*.07,y-.06+i*.02,Math.cos(a)*.07,.012,.1,.012,Math.cos(a)*1.57,0,-Math.sin(a)*1.57)}
  if(mat==='saw'){add(cyl,'steel',.05,y,0,.13,.012,.13,Math.PI/2);for(let i=0;i<12;i++){const a=i*Math.PI/6;add(cone,'steel',.05+Math.sin(a)*.145,y+Math.cos(a)*.145,0,.02,.05,.006,0,0,-a)}}
  if(mat==='rock')add(ball,'stone',0,y+.03,0,.14,.12,.13,.4,.3)
  if(mat==='spring')for(let i=0;i<6;i++)add(ring,'alloy',0,y+i*.032,0,.07,.07,.07,Math.PI/2+.18)
  if(mat==='battery'){add(box,'yellow',.07,y,0,.11,.17,.09);add(box,'zap',.07,y+.1,0,.03,.03,.03);add(ring,'zap',0,y+.05,0,.085,.085,.085,1.2)}
  if(mat==='fuel'){add(box,'red',.08,y,0,.13,.19,.09);add(cyl,'yellow',.08,y+.12,0,.025,.05,.025)}
  if(mat==='uvlamp'){add(cyl,'grip',0,y,0,.06,.07,.06);add(ball,'uv',0,y+.09,0,.07,.09,.07)}
  if(mat==='claw')for(let i=-1;i<2;i++)add(cone,'bone',.08,y+i*.075,0,.028,.19,.028,0,0,-1.25)
 }
 return g
}

export function weaponStats(w){
 const a=WEAPONS[w.type],m=w.mat?MATS[w.mat]:{}
 return {name:(w.mat?MATS[w.mat].name+'・':'')+a.name,dmg:a.dmg+(m.dmg||0),reach:a.reach+(w.mat?.15:0),cool:a.cool,cost:a.cost,
  knock:a.knock+(m.knock||0),cut:a.cut||m.cut,zap:m.zap,boom:m.boom,stun:m.stun||.65}
}

export function gear(scene,player,hooks){
 let weapons,mats,scrap,bandages,index,opened=false,tab='weapons',drops=[],toastTime=0
 const toastEl=document.createElement('div');toastEl.id='toast'
 const bag=document.createElement('div');bag.id='bag';bag.hidden=true
 document.body.append(toastEl,bag)

 function toast(msg){toastEl.textContent=msg;toastEl.classList.add('show');toastTime=2.2}
 function reset(){
  weapons=[{type:'pipe',mat:null,dur:Infinity}];index=0
  mats={saw:1,fuel:1,nails:1};scrap=60;bandages=1
  for(const d of drops)scene.remove(d.group)
  drops=[];close()
 }
 const current=()=>weapons[index]
 function cycle(){
  if(weapons.length<2)return toast('ほかの武器はまだない')
  index=(index+1)%weapons.length;hooks.changed();toast(weaponStats(current()).name)
 }
 // Each hit wears the weapon; a fused part that runs out falls off first.
 function wear(){
  const w=current(),name=weaponStats(w).name
  if(w.mat){
   w.matDur--
   if(w.matDur<=0){toast(MATS[w.mat].name+' が壊れた');w.mat=null;hooks.changed()}
  }else if(--w.dur<=0){
   weapons.splice(index,1);index=Math.max(0,weapons.length-1);toast(name+' が壊れた！');hooks.changed()
  }
 }
 function fuse(k){
  const w=current()
  if(!mats[k])return
  if(w.mat)return toast('もう合成してある')
  mats[k]--;w.mat=k;w.matDur=MATS[k].dur||1;hooks.changed();hooks.sound(420,900,.35,.14)
  toast('合成！ '+weaponStats(w).name)
 }

 function drop(item,x,y,z){
  if(drops.length>=30){scene.remove(drops[0].group);drops.shift()}
  const group=new T.Group()
  let body
  if(item.kind==='weapon'){body=model(item.type,item.mat,floor);body.rotation.z=1.15;body.scale.setScalar(1.25)}
  else{body=new T.Group();const m=model(null,item.type,floor);m.scale.setScalar(1.6);body.add(m)}
  const halo=new T.Mesh(new T.RingGeometry(.3,.4,24),new T.MeshBasicMaterial({color:item.kind==='weapon'?new T.Color(3,2.2,.4):new T.Color(.4,2.2,3),transparent:true,opacity:.75,side:T.DoubleSide,depthWrite:false}))
  halo.rotation.x=-Math.PI/2;halo.position.y=.04
  body.position.y+=.55
  group.add(body,halo);group.position.set(x,y,z);scene.add(group)
  drops.push({item,group,body,base:body.position.y,age:0,warned:false})
 }
 function loot(foe){
  const table=LOOT[foe.type||'walker'],pick=list=>list[Math.random()*list.length|0]
  scrap+=2+(Math.random()*4|0)
  const at=()=>[foe.p.x+Math.random()*1.4-.7,foe.p.y,foe.p.z+Math.random()*1.4-.7]
  if(Math.random()<table.chance){
   const type=pick(table.weapons)
   drop({kind:'weapon',type,mat:null,dur:WEAPONS[type].dur===Infinity?26:WEAPONS[type].dur},...at())
  }
  if(Math.random()<.65)drop({kind:'mat',type:pick(table.mats)},...at())
  if(Math.random()<.14){bandages++;toast('包帯を手に入れた')}
 }
 function take(d){
  const {item}=d
  if(item.kind==='mat'){mats[item.type]=(mats[item.type]||0)+1;toast(MATS[item.type].name+' を拾った')}
  else{
   if(weapons.length>=SLOTS){if(!d.warned){toast('武器がいっぱい（持ち物で捨てる）');d.warned=true}return false}
   weapons.push({type:item.type,mat:item.mat,dur:item.dur,matDur:item.matDur})
   toast(WEAPONS[item.type].name+' を拾った')
  }
  hooks.sound(520,1040,.16,.1)
  return true
 }
 function tick(dt){
  if(toastTime>0&&(toastTime-=dt)<=0)toastEl.classList.remove('show')
  for(let i=drops.length-1;i>=0;i--){
   const d=drops[i];d.age+=dt
   d.body.position.y=d.base+Math.sin(d.age*3)*.08;d.body.rotation.y=d.age*1.6
   const far=Math.hypot(d.group.position.x-player.p.x,d.group.position.z-player.p.z)
   d.group.visible=far<45
   if(d.age>.55&&far<1.6&&Math.abs(d.group.position.y-player.p.y)<2&&take(d)||d.age>150){scene.remove(d.group);drops.splice(i,1)}
  }
 }

 const button=(act,text,off)=>`<button type="button" data-act="${act}"${off?' disabled':''}>${text}</button>`
 function card(title,sub,buttons,on){return `<div class="card${on?' on':''}"><div><b>${title}</b><small>${sub}</small></div><div>${buttons}</div></div>`}
 function draw(){
  const scroll=bag.querySelector('.list')?.scrollTop||0
  let html=''
  if(tab==='weapons'){
   html=weapons.map((w,i)=>{
    const s=weaponStats(w)
    return card(s.name,`威力 ${s.dmg}　耐久 ${w.dur===Infinity?'∞':w.dur}${w.mat?'　合成 '+w.matDur:''}`,
     i===index?'<i>装備中</i>':button('equip:'+i,'装備')+button('toss:'+i,'捨てる'),i===index)
   }).join('')+card('包帯 × '+bandages,'体力を45回復',button('heal','使う',!bandages))
  }else if(tab==='mats'){
   const w=current()
   html=`<p>装備中の <b>${weaponStats(w).name}</b> にくっつける</p>`+(Object.keys(MATS).filter(k=>mats[k]).map(k=>
    card(MATS[k].name+' × '+mats[k],MATS[k].text,button('fuse:'+k,'合成',!!w.mat))).join('')||'<p>素材がない。敵を倒すと落とす。</p>')
  }else html=hooks.build.menu(card,button,scrap)
  bag.innerHTML=`<header2><b>持ち物</b><span>ネジ ${scrap}</span>${button('close','✕')}</header2>
<div class="tabs">${[['weapons','武器'],['mats','素材・合成'],['build','組立・設計図']].map(([k,n])=>`<button type="button" data-act="tab:${k}" class="${tab===k?'on':''}">${n}</button>`).join('')}</div><div class="list">${html}</div>`
  bag.querySelector('.list').scrollTop=scroll
 }
 bag.addEventListener('click',e=>{
  const b=e.target.closest('button[data-act]')
  if(!b||b.disabled)return
  const [act,arg]=b.dataset.act.split(':')
  if(act==='close')return close()
  if(act==='tab')tab=arg
  if(act==='equip'){index=+arg;hooks.changed()}
  if(act==='toss'){
   const [w]=weapons.splice(+arg,1)
   if(+arg<index)index--
   const f=new T.Vector3(-Math.sin(player.yaw),0,-Math.cos(player.yaw)).multiplyScalar(2.4).add(player.p)
   drop({kind:'weapon',...w},f.x,player.p.y,f.z)
  }
  if(act==='heal'&&bandages&&hooks.heal(45)){bandages--;toast('体力を回復した')}
  if(act==='fuse')fuse(arg)
  if(act==='part'||act==='make'||act==='forget'){if(hooks.build.act(act,arg))return close()}
  draw()
 })
 function open(next){
  if(next)tab=next
  opened=true;bag.hidden=false;document.body.classList.add('bagged');hooks.opened();draw()
 }
 function close(){if(!opened&&bag.hidden)return;opened=false;bag.hidden=true;document.body.classList.remove('bagged');hooks.closed?.()}
 reset()
 return {reset,current,cycle,wear,loot,tick,toast,open,close,drop,fuse,
  stats:()=>weaponStats(current()),
  spend(n){if(scrap<n){toast('ネジが足りない（敵を倒すと増える）');return false}scrap-=n;return true},
  gain(n){scrap+=n},
  get isOpen(){return opened},
  get state(){return {weapons,mats,scrap,bandages,index,drops}},
  show(v){for(const d of drops)if(!v)d.group.visible=false}
 }
}
