// Weapons, fusing, materials, floor pickups and the bag screen.
import * as T from 'three'

export const WEAPONS={
 pipe:{name:'鉄パイプ',dmg:1,reach:2.45,cool:.51,cost:.12,knock:3.3,dur:Infinity},
 knife:{name:'ナイフ',dmg:1,reach:2.15,cool:.3,cost:.06,knock:2,dur:30},
 bat:{name:'金属バット',dmg:1.6,reach:2.6,cool:.52,cost:.12,knock:7,dur:28},
 machete:{name:'マチェット',dmg:2.2,reach:2.55,cool:.44,cost:.11,knock:3,dur:24,cut:true},
 spear:{name:'手製の槍',dmg:1.6,reach:3.7,cool:.55,cost:.11,knock:4,dur:22},
 axe:{name:'消防斧',dmg:3.4,reach:2.65,cool:.78,cost:.19,knock:6,dur:20,cut:true},
 katana:{name:'刀',dmg:3,reach:2.95,cool:.34,cost:.09,knock:3,dur:18,cut:true},
 pan:{name:'フライパン',dmg:1.4,reach:2.3,cool:.4,cost:.08,knock:9,dur:40},
 shovel:{name:'スコップ',dmg:2,reach:3,cool:.6,cost:.13,knock:7,dur:30},
 trident:{name:'三つ又の槍',dmg:2.5,reach:3.9,cool:.6,cost:.12,knock:4,dur:20},
 sledge:{name:'大ハンマー',kind:'sweep',dmg:4.5,reach:3,cool:1,cost:.22,knock:13,dur:18},
 scythe:{name:'大鎌',kind:'sweep',dmg:2.4,reach:3.4,cool:.68,cost:.15,knock:4,dur:22,cut:true},
 chainsaw:{name:'チェーンソー',kind:'saw',dmg:.75,reach:2.5,cool:.1,cost:0,knock:1,dur:180,cut:true,auto:true},
 bow:{name:'弓矢',kind:'bow',dmg:2.6,reach:45,cool:.65,cost:.05,knock:4,dur:30},
 nailgun:{name:'釘打ち銃',kind:'gun',dmg:1.1,reach:30,cool:.16,cost:0,knock:1.5,dur:80,auto:true},
 shotgun:{name:'散弾銃',kind:'gun',dmg:4,reach:14,cool:.9,cost:0,knock:12,dur:14,cone:.27},
 flamer:{name:'火炎放射器',kind:'spray',dmg:.5,reach:7,cool:.1,cost:0,knock:.4,dur:160,auto:true},
 molotov:{name:'火炎瓶',kind:'throw',dmg:2,reach:20,cool:.8,cost:.05,knock:2,dur:4},
 bomb:{name:'手作り爆弾',kind:'throw',dmg:7,reach:20,cool:.9,cost:.05,knock:9,dur:3}
}
// Three grades for everything you make or find.
export const GRADES={
 poor:{label:'貧相',prefix:'ボロい',price:.5,dmg:.6,dur:.5,knock:.7,reach:-.1},
 std:{label:'普通',prefix:'',price:1,dmg:1,dur:1,knock:1,reach:0},
 rich:{label:'豪華',prefix:'黄金の',price:2.5,dmg:1.7,dur:2.5,knock:1.4,reach:.25}
}
const sturdy=(type,grade)=>Math.max(1,Math.round(WEAPONS[type].dur*GRADES[grade].dur))
const cost=(type,grade)=>Math.round(PRICES[type]*GRADES[grade].price)
// How often each grade falls: [貧相, 普通] (the rest is 豪華).
const ODDS={walker:[.65,.32],runner:[.4,.52],bloater:[.1,.6],ripper:[.1,.55]}
// Scrap needed to make each one in the bag.
export const PRICES={knife:6,pan:7,bat:8,molotov:8,shovel:10,machete:12,spear:12,bomb:12,axe:18,bow:18,trident:20,sledge:22,katana:24,scythe:24,nailgun:24,chainsaw:30,shotgun:32,flamer:36}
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
 walker:{weapons:['pipe','bat','knife','pan','shovel'],mats:['nails','rock','fuel'],chance:.55},
 runner:{weapons:['knife','machete','spear','bow','nailgun'],mats:['spring','battery','nails'],chance:.6},
 bloater:{weapons:['axe','sledge','chainsaw','bomb','shotgun'],mats:['fuel','claw','uvlamp'],chance:1},
 ripper:{weapons:['katana','trident','scythe','flamer','molotov'],mats:['claw','saw','battery'],chance:.9}
}
const SLOTS=20
const HELP={melee:'殴る・斬る',sweep:'まとめて薙ぎ払う',saw:'押しっぱなしで切り刻む',bow:'遠くを射る',gun:'遠くを撃つ',spray:'押しっぱなしで焼き払う',throw:'投げて爆発・炎上'}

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
 bone:dim(M(0xd8cfae)),green:dim(M(0x2f6b3a,{roughness:.2,metalness:.3})),
 gold:dim(M(0xffc23d,{metalness:.55,roughness:.26,emissive:0x5c3a00,emissiveIntensity:.55})),ivory:dim(M(0xf2ead6,{roughness:.35})),
 royal:dim(M(0x6b1430,{roughness:.55})),gem:dim(M(0x6fffd2,{emissive:0x10d8a0,emissiveIntensity:2.2})),
 rot:dim(M(0x57544a,{roughness:1})),dull:dim(M(0x5d4634,{metalness:.25,roughness:.95})),rag:dim(M(0xa3906a,{roughness:1}))
}
const REMAKE={
 poor:{steel:'dull',alloy:'dull',wood:'rot',red:'dull',yellow:'rot',stone:'rot',grip:'rot',green:'rot'},
 rich:{steel:'gold',alloy:'gold',rust:'gold',wood:'ivory',red:'royal',yellow:'gold',stone:'gold',grip:'royal',bone:'gold'}
}
const floor={}
for(const k in held)floor[k]=held[k].clone(),floor[k].onBeforeCompile=()=>{}

const box=new T.BoxGeometry(),cyl=new T.CylinderGeometry(1,1,1,10),cone=new T.ConeGeometry(1,1,8),ball=new T.IcosahedronGeometry(1,0),ring=new T.TorusGeometry(1,.22,6,16)
// A weapon pointing up +Y with the hand at the origin. `look` picks held or floor materials.
export function model(type,mat,look=held,grade='std'){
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
 }else if(type==='pan'){
  add(cyl,'grip',0,.06,0,.024,.3,.024);add(cyl,'grip',0,.42,0,.17,.03,.17,Math.PI/2);add(ring,'steel',0,.42,.02,.165,.165,.12);tip=.5
 }else if(type==='shovel'){
  add(cyl,'wood',0,.3,0,.024,.8,.024);add(box,'grip',0,-.11,0,.12,.04,.04);add(box,'steel',0,.82,0,.18,.24,.025);add(cone,'steel',0,.99,0,.09,.11,.012);tip=.86
 }else if(type==='trident'){
  add(cyl,'alloy',0,.32,0,.022,1,.022);add(box,'rust',0,.83,0,.26,.035,.035)
  for(const x of [-.11,0,.11]){add(cyl,'alloy',x,.93,0,.014,.18,.014);add(cone,'steel',x,1.07,0,.028,.11,.02)}tip=.98
 }else if(type==='sledge'){
  add(cyl,'wood',0,.28,0,.03,.84,.03);add(box,'stone',0,.72,0,.34,.18,.18);add(box,'rust',0,.72,0,.1,.19,.19);tip=.72
 }else if(type==='scythe'){
  add(cyl,'wood',0,.34,0,.024,1.02,.024)
  for(let i=0;i<5;i++)add(box,'steel',.08+i*.1,.86-i*i*.012,0,.13,.085-i*.013,.012,0,0,-i*.14)
  add(cyl,'grip',.05,.2,0,.018,.12,.018,0,0,Math.PI/2);tip=.86
 }else if(type==='chainsaw'){
  add(box,'red',0,.08,0,.16,.22,.13);add(box,'grip',0,-.08,-.03,.05,.14,.05);add(ring,'grip',0,.14,.08,.08,.08,.08,0,Math.PI/2)
  add(box,'steel',0,.46,0,.12,.58,.022);add(cyl,'steel',0,.75,0,.06,.022,.06,Math.PI/2)
  for(let i=0;i<9;i++)for(const x of [-.075,.075])add(cone,'grip',x,.21+i*.064,0,.018,.04,.012,0,0,x<0?1.9:-1.9)
  tip=.7
 }else if(type==='bow'){
  for(let i=-4;i<=4;i++)add(box,'wood',0,i*.085,i*i*.009,.032,.1,.032,i*.11)
  add(box,'bone',0,0,.146,.006,.7,.006);add(cyl,'grip',0,0,0,.028,.14,.028)
  add(cyl,'wood',0,0,-.12,.009,.56,.009,Math.PI/2);add(cone,'steel',0,0,-.43,.022,.08,.022,-Math.PI/2);tip=0
 }else if(type==='nailgun'){
  add(box,'yellow',0,.1,0,.1,.3,.13);add(box,'grip',0,-.01,-.12,.065,.08,.16);add(box,'grip',0,.17,-.1,.05,.07,.13);add(cyl,'steel',0,.31,0,.028,.14,.028);add(box,'alloy',0,.07,.075,.04,.2,.02);tip=.36
 }else if(type==='shotgun'){
  for(const x of [-.028,.028])add(cyl,'steel',x,.36,0,.026,.66,.026)
  add(box,'alloy',0,.02,-.01,.09,.2,.09);add(box,'wood',0,-.18,-.07,.07,.24,.09,.4);add(box,'wood',0,.3,-.045,.085,.2,.055);tip=.66
 }else if(type==='flamer'){
  add(cyl,'red',0,.02,-.05,.09,.32,.09);add(cyl,'alloy',0,.33,0,.035,.34,.035);add(cyl,'grip',0,.52,0,.05,.08,.05)
  add(box,'grip',0,.12,-.16,.05,.06,.14);add(ball,'glow',0,.58,.05,.018,.03,.018);tip=.55
 }else if(type==='molotov'){
  add(cyl,'green',0,.06,0,.065,.22,.065);add(cyl,'green',0,.22,0,.026,.1,.026);add(box,'red',0,.29,0,.05,.07,.05,.3,.2);add(cone,'glow',0,.37,0,.035,.11,.035);tip=0
 }else if(type==='bomb'){
  add(ball,'grip',0,.08,0,.12,.12,.12);add(cyl,'alloy',0,.21,0,.04,.04,.04);add(cyl,'bone',.02,.26,0,.008,.09,.008,0,0,-.5);add(ball,'glow',.045,.31,0,.022,.022,.022);tip=0
 }else if(type==='katana'){
  add(cyl,'grip',0,0,0,.025,.25,.025);add(cyl,'alloy',0,.14,0,.06,.018,.06)
  add(box,'steel',0,.5,0,.042,.7,.012);add(cone,'steel',.004,.88,0,.022,.08,.007);add(box,'rust',-.015,.45,0,.008,.55,.014);tip=.72
 }
 if(type&&grade!=='std'){
  for(const mesh of g.children){
   const key=Object.keys(look).find(k=>look[k]===mesh.material),next=REMAKE[grade][key]
   if(next)mesh.material=look[next]
  }
  const low=type==='bow'?-.02:type==='molotov'||type==='bomb'?.03:-.1
  if(grade==='poor')for(let i=0;i<3;i++)add(cyl,'rag',0,low+.1+i*.07,0,.037,.022,.037,.25*(i-1),0,.3*(1-i))
  else{
   add(ball,'gem',0,low-.04,0,.045,.055,.045);add(ring,'gold',0,low+.01,0,.045,.045,.045,Math.PI/2)
   add(ring,'gold',0,low+.2,0,.052,.052,.052,Math.PI/2);add(ball,'gem',0,low+.2,.055,.022,.03,.022)
  }
 }
 if(mat){
  const y=tip,first=g.children.length
  if(mat==='nails')for(let i=0;i<9;i++){const a=i*2.4;add(cone,'steel',Math.sin(a)*.07,y-.06+i*.02,Math.cos(a)*.07,.012,.1,.012,Math.cos(a)*1.57,0,-Math.sin(a)*1.57)}
  if(mat==='saw'){add(cyl,'steel',.05,y,0,.13,.012,.13,Math.PI/2);for(let i=0;i<12;i++){const a=i*Math.PI/6;add(cone,'steel',.05+Math.sin(a)*.145,y+Math.cos(a)*.145,0,.02,.05,.006,0,0,-a)}}
  if(mat==='rock')add(ball,'stone',0,y+.03,0,.14,.12,.13,.4,.3)
  if(mat==='spring')for(let i=0;i<6;i++)add(ring,'alloy',0,y+i*.032,0,.07,.07,.07,Math.PI/2+.18)
  if(mat==='battery'){add(box,'yellow',.07,y,0,.11,.17,.09);add(box,'zap',.07,y+.1,0,.03,.03,.03);add(ring,'zap',0,y+.05,0,.085,.085,.085,1.2)}
  if(mat==='fuel'){add(box,'red',.08,y,0,.13,.19,.09);add(cyl,'yellow',.08,y+.12,0,.025,.05,.025)}
  if(mat==='uvlamp'){add(cyl,'grip',0,y,0,.06,.07,.06);add(ball,'uv',0,y+.09,0,.07,.09,.07)}
  if(mat==='claw')for(let i=-1;i<2;i++)add(cone,'bone',.08,y+i*.075,0,.028,.19,.028,0,0,-1.25)
  // On a bow the extra sits on the arrow head.
  if(type==='bow')g.children.slice(first).forEach(m=>m.position.z-=.43)
 }
 return g
}

export function weaponStats(w){
 const a=WEAPONS[w.type],m=w.mat?MATS[w.mat]:{},rank=w.grade||'std',g=GRADES[rank]
 return {grade:rank,power:g.dmg,name:(w.mat?MATS[w.mat].name+'・':'')+g.prefix+a.name,kind:a.kind||'melee',auto:!!a.auto,cone:a.cone||0,dmg:+(a.dmg*g.dmg+(m.dmg||0)).toFixed(2),reach:a.reach+g.reach+(w.mat?.15:0),cool:a.cool,cost:a.cost,
  knock:a.knock*g.knock+(m.knock||0),cut:a.cut||m.cut,zap:m.zap,boom:m.boom,stun:m.stun||.65}
}

export function gear(scene,player,hooks){
 let weapons,mats,scrap,bandages,index,grade='std',opened=false,tab='weapons',drops=[],toastTime=0
 const toastEl=document.createElement('div');toastEl.id='toast'
 const bag=document.createElement('div');bag.id='bag';bag.hidden=true
 document.body.append(toastEl,bag)

 function toast(msg){toastEl.textContent=msg;toastEl.classList.add('show');toastTime=2.2}
 function reset(){
  weapons=[{type:'pipe',grade:'std',mat:null,dur:Infinity}];index=0
  mats={saw:1,fuel:1,nails:1};scrap=120;bandages=1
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
  if(WEAPONS[w.type].kind==='throw')return toast('投げる物には合成できない')
  mats[k]--;w.mat=k;w.matDur=MATS[k].dur||1;hooks.changed();hooks.sound(420,900,.35,.14)
  toast('合成！ '+weaponStats(w).name)
 }

 function craft(type,rank=grade){
  if(!PRICES[type]||!GRADES[rank])return
  const price=cost(type,rank)
  if(weapons.length>=SLOTS)return toast('武器がいっぱい（どれか捨てる）')
  if(scrap<price)return toast('ネジが足りない')
  scrap-=price;weapons.push({type,grade:rank,mat:null,dur:sturdy(type,rank)});index=weapons.length-1
  hooks.changed();hooks.sound(300,900,.3,.14);toast(weaponStats(current()).name+' を作った')
 }
 function drop(item,x,y,z){
  if(drops.length>=30){scene.remove(drops[0].group);drops.shift()}
  const group=new T.Group()
  let body
  if(item.kind==='weapon'){body=model(item.type,item.mat,floor,item.grade);body.rotation.z=1.15;body.scale.setScalar(1.25)}
  else{body=new T.Group();const m=model(null,item.type,floor);m.scale.setScalar(1.6);body.add(m)}
  const halo=new T.Mesh(new T.RingGeometry(.3,.4,24),new T.MeshBasicMaterial({color:item.kind!=='weapon'?new T.Color(.4,2.2,3):item.grade==='rich'?new T.Color(4,1,4):item.grade==='poor'?new T.Color(.8,.8,.75):new T.Color(3,2.2,.4),transparent:true,opacity:.75,side:T.DoubleSide,depthWrite:false}))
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
   const roll=Math.random(),odds=ODDS[foe.type||'walker'],rank=roll<odds[0]?'poor':roll<odds[0]+odds[1]?'std':'rich'
   drop({kind:'weapon',type,grade:rank,mat:null,dur:type==='pipe'?Math.round(26*GRADES[rank].dur):sturdy(type,rank)},...at())
  }
  if(Math.random()<.65)drop({kind:'mat',type:pick(table.mats)},...at())
  if(Math.random()<.14){bandages++;toast('包帯を手に入れた')}
 }
 function take(d){
  const {item}=d
  if(item.kind==='mat'){mats[item.type]=(mats[item.type]||0)+1;toast(MATS[item.type].name+' を拾った')}
  else{
   if(weapons.length>=SLOTS){if(!d.warned){toast('武器がいっぱい（持ち物で捨てる）');d.warned=true}return false}
   weapons.push({type:item.type,grade:item.grade,mat:item.mat,dur:item.dur,matDur:item.matDur})
   toast(weaponStats({...item,mat:null}).name+' を拾った')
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
 const ranks=(act,on)=>`<div class="ranks">${Object.entries(GRADES).map(([k,g])=>`<button type="button" data-act="${act}:${k}" class="${k}${on===k?' on':''}">${g.label}</button>`).join('')}</div>`
 function draw(){
  const scroll=bag.querySelector('.list')?.scrollTop||0
  let html=''
  if(tab==='weapons'){
   html=weapons.map((w,i)=>{
    const s=weaponStats(w)
    return card(s.name,`${GRADES[s.grade].label}　威力 ${s.dmg}　耐久 ${w.dur===Infinity?'∞':w.dur}${w.mat?'　合成 '+w.matDur:''}`,
     i===index?'<i>装備中</i>':button('equip:'+i,'装備')+button('toss:'+i,'捨てる'),i===index)
   }).join('')+card('包帯 × '+bandages,'体力を45%回復',button('heal','使う',!bandages))+'<h3>武器を作る（ネジを使う）</h3>'+ranks('grade',grade)+
   Object.keys(PRICES).map(k=>{
    const s=weaponStats({type:k,grade,mat:null}),price=cost(k,grade)
    return card(s.name,`${HELP[s.kind]}　威力 ${s.dmg}　耐久 ${sturdy(k,grade)}　ネジ ${price}`,button('craft:'+k,'作る',scrap<price||weapons.length>=SLOTS))
   }).join('')
  }else if(tab==='mats'){
   const w=current()
   html=`<p>装備中の <b>${weaponStats(w).name}</b> にくっつける</p>`+(Object.keys(MATS).filter(k=>mats[k]).map(k=>
    card(MATS[k].name+' × '+mats[k],MATS[k].text,button('fuse:'+k,'合成',!!w.mat))).join('')||'<p>素材がない。敵を倒すと落とす。</p>')
  }else if(tab==='towns')html=hooks.towns.menu(card,button)
  else html=hooks.build.menu(card,button,scrap,ranks)
  bag.innerHTML=`<header2><b>持ち物</b><span>ネジ ${scrap}</span>${button('close','✕')}</header2>
<div class="tabs">${[['weapons','武器'],['mats','素材・合成'],['build','組立・設計図'],['towns','集落']].map(([k,n])=>`<button type="button" data-act="tab:${k}" class="${tab===k?'on':''}">${n}</button>`).join('')}</div><div class="list">${html}</div>`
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
  if(act==='craft')craft(arg)
  if(act==='grade')grade=arg
  if(act==='hgrade')hooks.build.act(act,arg)
  if(act==='go'){if(hooks.towns.go(arg))return close()}
  if(act==='part'||act==='make'||act==='forget'){if(hooks.build.act(act,arg))return close()}
  draw()
 })
 function open(next){
  if(next)tab=next
  opened=true;bag.hidden=false;document.body.classList.add('bagged');hooks.opened();draw()
 }
 function close(){if(!opened&&bag.hidden)return;opened=false;bag.hidden=true;document.body.classList.remove('bagged');hooks.closed?.()}
 reset()
 return {reset,current,cycle,wear,loot,tick,toast,open,close,drop,fuse,craft,
  stats:()=>weaponStats(current()),
  spend(n){if(scrap<n){toast('ネジが足りない（敵を倒すと増える）');return false}scrap-=n;return true},
  gain(n){scrap+=n},
  bandage(){bandages++},
  material(){const list=Object.keys(MATS),k=list[Math.random()*list.length|0];mats[k]=(mats[k]||0)+1;return MATS[k].name},
  repairable(){const w=current();return w.dur!==Infinity&&w.dur<sturdy(w.type,w.grade||'std')},
  repair(){const w=current();w.dur=sturdy(w.type,w.grade||'std')},
  get isOpen(){return opened},
  get state(){return {weapons,mats,scrap,bandages,index,drops}},
  show(v){for(const d of drops)if(!v)d.group.visible=false}
 }
}
