// Weapons, fusing, materials, floor pickups and the bag screen.
import * as T from 'three'
import {TYPES} from './breeds'
import {WEAPONS,PRICES,TIERS,ofTier,shape} from './arsenal'
import {MATS,FUSE_PRICE,matsOfTier,describe,fitting} from './fusions'

export {WEAPONS,PRICES,TIERS,MATS}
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
// What each kind of enemy drops: chances per strength tier, for weapons and for things to fuse.
const LOOT={
 walker:{tiers:{1:.4,2:.35,3:.2,4:.05},chance:.55},
 runner:{tiers:{2:.25,3:.35,4:.3,5:.1},chance:.6},
 bloater:{tiers:{4:.3,5:.34,6:.3,7:.06},chance:1},
 ripper:{tiers:{4:.25,5:.39,6:.3,7:.06},chance:.9}
}
const pick=list=>list[Math.random()*list.length|0]
function roll(tiers){
 let t=Math.random(),n=0
 for(const [k,p] of Object.entries(tiers)){n=+k;if((t-=p)<0)break}
 return n
}
const SLOTS=20
const HELP={melee:'殴る・斬る',sweep:'まとめて薙ぎ払う',saw:'押しっぱなしで切り刻む',bow:'遠くを射る',gun:'遠くを撃つ',spray:'押しっぱなしで焼き払う',throw:'投げる',rocket:'撃って大爆発'}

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
 ice:dim(M(0xbfefff,{roughness:.15,emissive:0x2f8ed0,emissiveIntensity:1.1})),venom:dim(M(0x8cff5a,{emissive:0x2aa014,emissiveIntensity:1.5})),black:dim(M(0x1b1822,{roughness:.22,metalness:.6})),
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
 }else if(type)tip=shape(type,add,{box,cyl,cone,ball,ring})
 if(type&&grade!=='std'){
  for(const mesh of g.children){
   const key=Object.keys(look).find(k=>look[k]===mesh.material),next=REMAKE[grade][key]
   if(next)mesh.material=look[next]
  }
  const low=['bow','sling','crossbow'].includes(type)?-.02:['molotov','bomb','pebble'].includes(type)?.03:-.1
  if(grade==='poor')for(let i=0;i<3;i++)add(cyl,'rag',0,low+.1+i*.07,0,.037,.022,.037,.25*(i-1),0,.3*(1-i))
  else{
   add(ball,'gem',0,low-.04,0,.045,.055,.045);add(ring,'gold',0,low+.01,0,.045,.045,.045,Math.PI/2)
   add(ring,'gold',0,low+.2,0,.052,.052,.052,Math.PI/2);add(ball,'gem',0,low+.2,.055,.022,.03,.022)
  }
 }
 if(mat){
  const first=g.children.length
  fitting(MATS[mat],add,tip,{box,cyl,cone,ball,ring})
  // On a bow the extra sits on the arrow head.
  if(['bow','sling','crossbow'].includes(type))g.children.slice(first).forEach(m=>m.position.z-=.43)
 }
 return g
}

export function weaponStats(w){
 const a=WEAPONS[w.type],m=w.mat?MATS[w.mat]:{},rank=w.grade||'std',g=GRADES[rank]
 return {grade:rank,tier:a.tier,power:g.dmg,ice:m.ice||0,dot:m.dot||null,splash:m.splash||0,drain:m.drain||0,gold:m.gold||0,fx:a.fx,pierce:!!a.pierce,kick:!!a.kick,name:(w.mat?MATS[w.mat].name+'・':'')+g.prefix+a.name,kind:a.kind||'melee',auto:!!a.auto,cone:a.cone||0,dmg:+(a.dmg*g.dmg+(m.dmg||0)).toFixed(2),reach:a.reach+g.reach+(w.mat?.15+(m.reach||0):0),cool:a.cool*(m.fast||1),cost:a.cost*(m.fast||1),
  knock:a.knock*g.knock+(m.knock||0),cut:a.cut||m.cut,zap:Math.max(a.zap?1.5:0,m.zap||0),boom:m.boom||0,stun:Math.max(a.stun||0,m.stun||0,m.ice||0)||.65}
}

export function gear(scene,player,hooks){
 let weapons,mats,scrap,bandages,index,grade='std',tier=1,matTier=1,opened=false,tab='weapons',drops=[],toastTime=0
 const toastEl=document.createElement('div');toastEl.id='toast'
 const bag=document.createElement('div');bag.id='bag';bag.hidden=true
 document.body.append(toastEl,bag)

 function toast(msg){toastEl.textContent=msg;toastEl.classList.add('show');toastTime=2.2}
 function reset(){
  weapons=[{type:'pipe',grade:'std',mat:null,dur:Infinity}];index=0
  mats={};scrap=0;bandages=0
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
 const fusable=w=>!['throw','rocket'].includes(WEAPONS[w.type].kind)
 function makeMat(k){
  const m=MATS[k]
  if(!m)return false
  const price=FUSE_PRICE[m.tier-1]
  if(scrap<price){toast('ネジが足りない');return false}
  scrap-=price;mats[k]=(mats[k]||0)+1;matTier=m.tier;hooks.sound(300,900,.3,.14);toast(m.name+' を作った')
  return true
 }
 function fuse(k){
  const w=current()
  if(!mats[k])return
  if(!fusable(w))return toast('投げる物・ロケットには合成できない')
  // Swapping throws the old piece away.
  mats[k]--;w.mat=k;w.matDur=MATS[k].dur;hooks.changed();hooks.sound(420,900,.35,.14)
  toast('合成！ '+weaponStats(w).name)
 }

 function craft(type,rank=grade){
  if(!PRICES[type]||!GRADES[rank])return
  const price=cost(type,rank)
  if(weapons.length>=SLOTS)return toast('武器がいっぱい（どれか捨てる）')
  if(scrap<price)return toast('ネジが足りない')
  scrap-=price;tier=WEAPONS[type].tier;weapons.push({type,grade:rank,mat:null,dur:sturdy(type,rank)});index=weapons.length-1
  hooks.changed();hooks.sound(300,900,.3,.14);toast(weaponStats(current()).name+' を作った')
 }
 function drop(item,x,y,z){
  if(drops.length>=30){scene.remove(drops[0].group);drops.shift()}
  const group=new T.Group()
  let body
  if(item.kind==='weapon'){body=model(item.type,item.mat,floor,item.grade);body.rotation.z=1.15;body.scale.setScalar(1.25)}
  else{body=new T.Group();const m=model(null,item.type,floor);m.scale.setScalar(1.6);body.add(m)}
  // The ring shows how strong a weapon is; the strongest glow widest.
  const strength=(item.kind==='weapon'?WEAPONS:MATS)[item.type].tier
  const halo=new T.Mesh(new T.RingGeometry(.3,strength>5?.5:.4,24),new T.MeshBasicMaterial({color:new T.Color(TIERS[strength-1].color).multiplyScalar(strength>4?3:1.6),transparent:true,opacity:.75,side:T.DoubleSide,depthWrite:false}))
  halo.rotation.x=-Math.PI/2;halo.position.y=.04
  body.position.y+=.55
  group.add(body,halo);group.position.set(x,y,z);scene.add(group)
  drops.push({item,group,body,base:body.position.y,age:0,warned:false})
 }
 function loot(foe){
  const like=TYPES[foe.type]?.loot||'walker',table=LOOT[like]
  // The big ones are worth the trouble.
  const rounds=foe.type==='king'?6:foe.type==='giant'?3:1
  scrap+=2+(Math.random()*4|0)+(rounds>1?rounds*18:0)
  if(rounds>1)toast(`${TYPES[foe.type].name}を倒した！　ネジ +${rounds*18}`)
  const at=()=>[foe.p.x+Math.random()*1.4-.7,foe.p.y,foe.p.z+Math.random()*1.4-.7]
  for(let round=0;round<rounds;round++)if(rounds>1||Math.random()<table.chance){
   const type=pick(ofTier(roll(table.tiers)).filter(k=>k!=='pipe'))
   const luck=Math.random(),odds=ODDS[like],rank=luck<odds[0]?'poor':luck<odds[0]+odds[1]?'std':'rich'
   drop({kind:'weapon',type,grade:rank,mat:null,dur:sturdy(type,rank)},...at())
  }
  if(Math.random()<.65)drop({kind:'mat',type:pick(matsOfTier(roll(table.tiers)))},...at())
  if(Math.random()<.14){bandages++;toast('包帯を手に入れた')}
 }
 function take(d){
  const {item}=d
  if(item.kind==='mat'){mats[item.type]=(mats[item.type]||0)+1;toast(`【${TIERS[MATS[item.type].tier-1].name}】${MATS[item.type].name} を拾った`)}
  else{
   if(weapons.length>=SLOTS){if(!d.warned){toast('武器がいっぱい（持ち物で捨てる）');d.warned=true}return false}
   weapons.push({type:item.type,grade:item.grade,mat:item.mat,dur:item.dur,matDur:item.matDur})
   toast(`【${TIERS[WEAPONS[item.type].tier-1].name}】${weaponStats({...item,mat:null}).name} を拾った`)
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
 const badge=n=>`<em class="tier" style="--c:${TIERS[n-1].color}">${TIERS[n-1].name}</em>`
 const rate=s=>`威力 ${s.dmg}${s.auto?'・連射':''}`
 function draw(){
  const scroll=bag.querySelector('.list')?.scrollTop||0
  let html=''
  if(tab==='weapons'){
   html=weapons.map((w,i)=>{
    const s=weaponStats(w)
    return card(s.name,`${badge(s.tier)}${s.grade==='std'?'':GRADES[s.grade].label+'　'}${rate(s)}　耐久 ${w.dur===Infinity?'∞':w.dur}${w.mat?'　合成 '+w.matDur:''}`,
     i===index?'<i>装備中</i>':button('equip:'+i,'装備')+button('toss:'+i,'捨てる'),i===index)
   }).join('')+card('包帯 × '+bandages,'体力を45%回復',button('heal','使う',!bandages))+`<h3>武器を作る（全${Object.keys(WEAPONS).length}種類・ネジを使う）</h3><div class="strength">${TIERS.map((x,i)=>`<button type="button" data-act="tier:${i+1}" class="${tier===i+1?'on':''}" style="--c:${x.color}">${x.name}</button>`).join('')}</div>`+ranks('grade',grade)+
   ofTier(tier).filter(k=>PRICES[k]).map(k=>{
    const s=weaponStats({type:k,grade,mat:null}),price=cost(k,grade)
    return card(s.name,`${badge(s.tier)}${HELP[s.kind]}　${rate(s)}　耐久 ${sturdy(k,grade)}　ネジ ${price}`,button('craft:'+k,'作る',scrap<price||weapons.length>=SLOTS))
   }).join('')
  }else if(tab==='mats'){
   const w=current(),ok=fusable(w),go=w.mat?'付け替え':'合成'
   const sub=m=>badge(m.tier)+describe(m)
   const owned=Object.keys(MATS).filter(k=>mats[k]).sort((a,b)=>MATS[b].tier-MATS[a].tier)
   html=`<p>装備中の <b>${weaponStats(w).name}</b> にくっつける${ok?'':'<br>投げる物・ロケットにはつけられない'}</p>`+
   (w.mat?card('合成中：'+MATS[w.mat].name,`${badge(MATS[w.mat].tier)}残り ${w.matDur} 回`,button('unfuse','外して捨てる'),true):'')+
   `<h3>持っている素材</h3>`+(owned.map(k=>card(MATS[k].name+' × '+mats[k],sub(MATS[k]),button('fuse:'+k,go,!ok))).join('')||'<p>素材がない。敵を倒すと落とす。下で作ることもできる。</p>')+
   `<h3>素材を作る（全${Object.keys(MATS).length}種類・ネジを使う）</h3><div class="strength">${TIERS.map((x,i)=>`<button type="button" data-act="mtier:${i+1}" class="${matTier===i+1?'on':''}" style="--c:${x.color}">${x.name}</button>`).join('')}</div>`+
   matsOfTier(matTier).map(k=>{
    const m=MATS[k],poor=scrap<FUSE_PRICE[m.tier-1]
    return card(m.name,`${sub(m)}　ネジ ${FUSE_PRICE[m.tier-1]}`,button('forge:'+k,'作る',poor)+button('wear:'+k,'作ってつける',poor||!ok))
   }).join('')
  }else if(tab==='towns')html=hooks.towns.menu(card,button)
  else if(tab==='rides')html=hooks.rides.menu(card,button,scrap,ranks)
  else html=hooks.build.menu(card,button,scrap,ranks)
  bag.innerHTML=`<header2><b>持ち物</b><span>ネジ ${scrap}</span>${button('close','✕')}</header2>
<div class="tabs">${[['weapons','武器'],['mats','素材・合成'],['build','組立・設計図'],['towns','集落'],['rides','乗り物']].map(([k,n])=>`<button type="button" data-act="tab:${k}" class="${tab===k?'on':''}">${n}</button>`).join('')}</div><div class="list">${html}</div>`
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
  if(act==='unfuse'){current().mat=null;hooks.changed()}
  if(act==='forge')makeMat(arg)
  if(act==='wear'&&makeMat(arg))fuse(arg)
  if(act==='mtier')matTier=+arg
  if(act==='craft')craft(arg)
  if(act==='grade')grade=arg
  if(act==='tier')tier=+arg
  if(act==='hgrade')hooks.build.act(act,arg)
  if(act==='go'){if(hooks.towns.go(arg))return close()}
  if(act==='rgrade'||act==='rbuy'||act==='rcall'){if(hooks.rides.act(act,arg))return close()}
  if(act==='part'||act==='make'||act==='forget'){if(hooks.build.act(act,arg))return close()}
  draw()
 })
 function open(next){
  if(next)tab=next
  opened=true;bag.hidden=false;document.body.classList.add('bagged');hooks.opened();draw()
 }
 function close(){if(!opened&&bag.hidden)return;opened=false;bag.hidden=true;document.body.classList.remove('bagged');hooks.closed?.()}
 reset()
 // What comes out of a chest.
 function prize(level){
  const odds=level==='boss'?{4:.15,5:.35,6:.34,7:.16}:{2:.26,3:.34,4:.22,5:.11,6:.05,7:.02}
  const n=roll(odds),luck=Math.random()
  if(luck<.5&&weapons.length<SLOTS){
   const type=pick(ofTier(n).filter(k=>k!=='pipe')),rank=Math.random()<(level==='boss'?.5:.2)?'rich':'std'
   weapons.push({type,grade:rank,mat:null,dur:sturdy(type,rank)});hooks.changed()
   return {tier:n,name:weaponStats(weapons.at(-1)).name}
  }
  if(luck<.8){const k=pick(matsOfTier(n));mats[k]=(mats[k]||0)+1;return {tier:n,name:'素材 '+MATS[k].name}}
  const screws=[10,18,30,50,80,130,250][n-1];scrap+=screws
  return {tier:n,name:'ネジ '+screws+'個'}
 }
 function data(){return {weapons:weapons.map(w=>({...w,dur:w.dur===Infinity?-1:w.dur})),mats,scrap,bandages,index}}
 function load(d){
  const list=(d?.weapons||[]).filter(w=>WEAPONS[w.type]).map(w=>({...w,dur:w.dur<0?Infinity:w.dur,mat:MATS[w.mat]?w.mat:null}))
  if(!list.length)return
  weapons=list;index=Math.min(d.index||0,list.length-1);scrap=d.scrap||0;bandages=d.bandages||0
  mats=Object.fromEntries(Object.entries(d.mats||{}).filter(([k])=>MATS[k]))
  hooks.changed()
 }
 return {prize,data,load,reset,current,cycle,wear,loot,tick,toast,open,close,drop,fuse,craft,makeMat,
  stats:()=>weaponStats(current()),
  spend(n){if(scrap<n){toast('ネジが足りない（敵を倒すと増える）');return false}scrap-=n;return true},
  gain(n){scrap+=n},
  bandage(){bandages++},
  material(){const k=pick(matsOfTier(roll({1:.2,2:.28,3:.24,4:.16,5:.08,6:.03,7:.01})));mats[k]=(mats[k]||0)+1;return MATS[k].name},
  repairable(){const w=current();return w.dur!==Infinity&&w.dur<sturdy(w.type,w.grade||'std')},
  repair(){const w=current();w.dur=sturdy(w.type,w.grade||'std')},
  get isOpen(){return opened},
  get state(){return {weapons,mats,scrap,bandages,index,drops}},
  show(v){for(const d of drops)if(!v)d.group.visible=false}
 }
}
