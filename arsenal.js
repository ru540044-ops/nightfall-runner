// All fifty weapons in seven strength tiers, and the shapes of the ones added here.
export const TIERS=[
 {name:'弱い',color:'#9aa6b2'},{name:'ちょい弱い',color:'#e8eef4'},{name:'ちょい普通',color:'#86dc62'},{name:'普通',color:'#54b8ff'},
 {name:'ちょい強い',color:'#c07bff'},{name:'強い',color:'#ffae2e'},{name:'最強',color:'#ff4d6d'}
]
// [name, tier, kind, damage, reach, seconds between hits, stamina, knockback, uses, scrap, extra]
const LIST={
 pipe:['鉄パイプ',1,'melee',1,2.45,.51,.12,3.3,Infinity,0],
 knife:['ナイフ',1,'melee',.8,2.15,.3,.06,2,30,4],
 stick:['木の枝',1,'melee',.6,2.4,.36,.05,2,14,2],
 umbrella:['こうもり傘',1,'melee',.8,2.75,.5,.08,4,18,3],
 ladle:['おたま',1,'melee',.5,2.2,.3,.05,4,22,3],
 broom:['ほうき',1,'sweep',.6,3,.55,.09,5,20,4],
 pebble:['石ころ',1,'throw',1,20,.55,.04,3,15,3,{fx:'hit'}],

 pan:['フライパン',2,'melee',1.4,2.3,.4,.08,9,40,8],
 bat:['金属バット',2,'melee',1.6,2.6,.52,.12,7,28,9],
 woodbat:['木のバット',2,'melee',1.4,2.6,.5,.11,6,22,7],
 wrench:['大型レンチ',2,'melee',1.6,2.4,.55,.11,5,34,8],
 hammer:['金づち',2,'melee',1.3,2.2,.38,.08,4,32,7],
 sickle:['草刈り鎌',2,'melee',1.2,2.3,.34,.07,2,26,8,{cut:true}],
 sling:['パチンコ',2,'bow',1.4,25,.5,.03,3,40,10],

 spear:['手製の槍',3,'melee',2,3.7,.55,.11,4,24,14],
 shovel:['スコップ',3,'melee',2.3,3,.6,.13,7,30,13],
 crowbar:['バール',3,'melee',2.1,2.6,.5,.11,5,40,14],
 hatchet:['手斧',3,'melee',1.9,2.35,.45,.1,3,28,13,{cut:true}],
 nailbat:['釘バット',3,'melee',2.2,2.6,.52,.12,6,26,15],
 sign:['道路標識',3,'sweep',2,3.3,.66,.14,9,30,16],
 pistol:['拳銃',3,'gun',1.8,28,.4,0,3,36,18,{kick:true}],

 machete:['マチェット',4,'melee',2.2,2.55,.44,.11,3,28,20,{cut:true}],
 trident:['三つ又の槍',4,'melee',3,3.9,.6,.12,4,26,24],
 scythe:['大鎌',4,'sweep',3,3.4,.68,.15,4,26,28,{cut:true}],
 nailgun:['釘打ち銃',4,'gun',.8,30,.16,0,1.5,90,26,{auto:true}],
 molotov:['火炎瓶',4,'throw',2,20,.8,.05,2,4,12,{fx:'fire'}],
 bow:['弓矢',4,'bow',3.2,45,.65,.05,4,34,22],
 cleaver:['中華包丁',4,'melee',2.3,2.25,.4,.09,3,34,20,{cut:true}],
 pick:['つるはし',4,'melee',3.2,2.8,.66,.15,6,32,22],

 katana:['刀',5,'melee',3,2.95,.34,.08,3,28,36,{cut:true}],
 axe:['消防斧',5,'melee',4.8,2.65,.72,.17,6,28,32,{cut:true}],
 halberd:['ハルバード',5,'sweep',3.8,3.6,.66,.15,7,30,40,{cut:true}],
 nunchaku:['ヌンチャク',5,'melee',1.8,2.5,.22,.045,4,70,32],
 stunbaton:['電撃警棒',5,'melee',3,2.5,.4,.08,3,36,40,{zap:true}],
 crossbow:['クロスボウ',5,'bow',5,45,.7,.04,6,34,38],
 smg:['短機関銃',5,'gun',.95,26,.12,0,1.5,150,40,{auto:true}],

 sledge:['大ハンマー',6,'sweep',7,3,.9,.2,13,30,48],
 shotgun:['散弾銃',6,'gun',6.5,14,.8,0,12,24,55,{cone:.27,kick:true}],
 chainsaw:['チェーンソー',6,'saw',1.1,2.6,.1,0,1,220,55,{cut:true,auto:true}],
 flamer:['火炎放射器',6,'spray',.9,7,.1,0,.4,200,60,{auto:true}],
 bomb:['手作り爆弾',6,'throw',10,20,.9,.05,9,3,30,{fx:'blast'}],
 rifle:['自動小銃',6,'gun',1.6,45,.14,0,2,180,60,{auto:true}],
 claymore:['大剣',6,'sweep',7,3.3,.7,.17,9,36,58,{cut:true}],

 uvblade:['UVブレード',7,'melee',9,3.2,.3,.05,5,80,160,{cut:true,stun:2}],
 thor:['雷神の槌',7,'sweep',14,3.4,.75,.14,18,60,180,{zap:true,stun:1.6}],
 dragonslayer:['竜斬りの大剣',7,'sweep',18,4.2,.85,.18,14,60,170,{cut:true}],
 minigun:['ガトリング砲',7,'gun',2.2,45,.06,0,2.5,500,190,{auto:true,kick:true}],
 rocket:['ロケット砲',7,'rocket',22,60,1,.05,12,10,170,{fx:'blast'}],
 railgun:['レールガン',7,'gun',25,70,1,0,14,24,200,{pierce:true,kick:true}],
 dragon:['火竜放射器',7,'spray',2.5,11,.1,0,1,300,200,{auto:true}]
}
export const WEAPONS={},PRICES={}
for(const [type,[name,tier,kind,dmg,reach,cool,cost,knock,dur,price,extra]] of Object.entries(LIST)){
 WEAPONS[type]={name,tier,kind,dmg,reach,cool,cost,knock,dur,...extra}
 if(price)PRICES[type]=price
}
export const ofTier=n=>Object.keys(WEAPONS).filter(k=>WEAPONS[k].tier===n)

// Builds one of the newer weapons pointing up +Y; returns where a fused part sits.
export function shape(type,add,{box,cyl,cone,ball,ring}){
 const Q=Math.PI/2
 if(type==='stick'){
  add(cyl,'wood',0,.22,0,.022,.62,.022,0,0,.05);add(cyl,'wood',.05,.4,0,.012,.18,.012,0,0,-.8);add(cyl,'wood',-.045,.27,0,.01,.13,.01,0,0,.9);add(ball,'green',.11,.47,0,.03,.015,.025);return .52
 }
 if(type==='umbrella'){
  add(ring,'wood',.04,-.12,0,.04,.04,.04);add(cyl,'alloy',0,.27,0,.012,.8,.012);add(cone,'royal',0,.4,0,.065,.46,.065);add(cyl,'grip',0,.24,0,.04,.02,.04);return .6
 }
 if(type==='ladle'){
  add(cyl,'grip',0,0,0,.022,.18,.022);add(cyl,'steel',0,.25,0,.011,.34,.011);add(ball,'steel',0,.46,.03,.085,.07,.07);return .44
 }
 if(type==='broom'){
  add(cyl,'wood',0,.3,0,.018,.9,.018);add(box,'red',0,.76,0,.17,.06,.06)
  for(let i=-4;i<=4;i++)add(cyl,'yellow',i*.024,.9,0,.01,.24,.01,0,0,-i*.06);return .8
 }
 if(type==='pebble'){add(ball,'stone',0,.04,0,.085,.07,.08,.4,.5);add(ball,'stone',.05,.09,.02,.04,.035,.04);return 0}
 if(type==='woodbat'){
  add(cyl,'rag',0,0,0,.028,.22,.028);add(cyl,'wood',0,.2,0,.031,.2,.031);add(cyl,'wood',0,.43,0,.052,.3,.052);add(ball,'wood',0,-.12,0,.04,.024,.04);return .52
 }
 if(type==='wrench'){
  add(box,'red',0,.14,0,.05,.44,.026);add(box,'steel',0,.42,0,.13,.14,.04);add(box,'steel',-.05,.53,0,.04,.11,.04);add(box,'steel',.055,.5,0,.035,.07,.04);add(cyl,'alloy',0,.4,0,.024,.06,.024,Q);return .46
 }
 if(type==='hammer'){
  add(cyl,'wood',0,.14,0,.023,.46,.023);add(box,'steel',.015,.39,0,.17,.07,.06);add(box,'rust',-.09,.415,0,.07,.025,.05,0,0,.5);return .39
 }
 if(type==='sickle'){
  add(cyl,'wood',0,.08,0,.025,.34,.025)
  for(let i=0;i<6;i++){const a=i*.34;add(box,'steel',.19*(1-Math.cos(a)),.27+.17*Math.sin(a),0,.03,.075,.012,0,0,-a)}
  return .4
 }
 if(type==='sling'){
  add(cyl,'wood',0,-.02,0,.028,.2,.028);for(const s of [-1,1]){add(cyl,'wood',s*.06,.14,0,.022,.17,.022,0,0,-s*.65);add(cyl,'red',s*.06,.19,.06,.007,.15,.007,Q-.2,0,0)}
  add(box,'grip',0,.17,.13,.09,.035,.02);return 0
 }
 if(type==='crowbar'){
  add(cyl,'red',0,.25,0,.022,.74,.022);add(cyl,'grip',0,0,0,.027,.2,.027);add(cyl,'red',.035,.64,0,.022,.1,.022,0,0,-.9);add(cyl,'red',.09,.645,0,.02,.07,.02,0,0,-1.9);add(cone,'steel',-.012,-.15,0,.022,.08,.01,Math.PI);return .6
 }
 if(type==='hatchet'){
  add(cyl,'wood',0,.1,0,.025,.42,.025);add(box,'alloy',.04,.31,0,.14,.11,.035);add(box,'steel',.13,.31,0,.05,.17,.014);return .31
 }
 if(type==='nailbat'){
  add(cyl,'grip',0,0,0,.026,.24,.026);add(cyl,'wood',0,.2,0,.032,.2,.032);add(cyl,'wood',0,.43,0,.052,.32,.052)
  for(let i=0;i<10;i++){const a=i*2.4;add(cone,'steel',Math.sin(a)*.074,.33+i*.026,Math.cos(a)*.074,.01,.065,.01,Math.cos(a)*Q,0,-Math.sin(a)*Q)}
  return .54
 }
 if(type==='sign'){
  add(cyl,'alloy',0,.36,0,.024,1.06,.024);add(cyl,'red',0,.94,0,.2,.025,.2,Q);add(box,'ivory',0,.94,.016,.26,.055,.008);add(box,'ivory',0,.94,-.016,.26,.055,.008);add(ball,'stone',0,-.17,0,.065,.05,.065);return .94
 }
 if(type==='pistol'){
  add(box,'grip',0,.17,0,.052,.3,.075);add(box,'alloy',0,.18,.035,.056,.31,.035);add(box,'grip',0,.04,-.085,.048,.07,.13,.25);add(ring,'alloy',0,.11,-.06,.025,.025,.025,0,Q);add(cyl,'steel',0,.34,.02,.016,.05,.016);return .34
 }
 if(type==='cleaver'){
  add(cyl,'wood',0,0,0,.027,.18,.027);add(box,'alloy',0,.1,0,.045,.03,.03);add(box,'steel',.055,.27,0,.19,.3,.014);add(box,'grip',.02,.39,0,.025,.025,.02);return .35
 }
 if(type==='pick'){
  add(cyl,'wood',0,.26,0,.029,.8,.029);add(box,'rust',0,.66,0,.14,.08,.065);for(const s of [-1,1]){add(box,'steel',s*.14,.65,0,.17,.05,.038,0,0,-s*.22);add(cone,'steel',s*.27,.615,0,.025,.12,.02,0,0,-s*(Q+.33))}
  return .66
 }
 if(type==='halberd'){
  add(cyl,'wood',0,.36,0,.023,1.1,.023);add(box,'steel',.11,.86,0,.16,.2,.016);add(box,'steel',.19,.86,0,.04,.27,.012);add(cone,'steel',-.09,.86,0,.035,.14,.014,0,0,Q);add(cone,'steel',0,1.07,0,.04,.24,.018);add(cyl,'red',0,.74,0,.035,.05,.035);return .9
 }
 if(type==='nunchaku'){
  add(cyl,'wood',0,.07,0,.028,.3,.028);for(const y of [-.06,.2])add(cyl,'gold',0,y,0,.031,.025,.031)
  for(let i=0;i<4;i++)add(ring,'steel',i*.028,.25+i*.028,0,.022,.022,.022,0,i%2?Q:0)
  add(cyl,'wood',.2,.42,0,.028,.3,.028,0,0,-.85);return .46
 }
 if(type==='stunbaton'){
  add(cyl,'grip',0,.02,0,.031,.22,.031);add(cyl,'alloy',0,.3,0,.024,.36,.024);for(let i=0;i<4;i++)add(ring,'zap',0,.26+i*.075,0,.04,.04,.04,Q);add(ball,'zap',0,.55,0,.035,.045,.035);return .5
 }
 if(type==='crossbow'){
  add(box,'wood',0,-.02,.04,.06,.09,.34);add(box,'grip',0,-.11,.1,.045,.14,.05,.3)
  for(const s of [-1,1]){add(box,'alloy',s*.11,.02,-.13,.2,.035,.035,0,s*.35,0);add(box,'bone',s*.1,.02,-.03,.21,.006,.006,0,-s*.55,0)}
  add(cyl,'steel',0,.045,-.14,.009,.34,.009,Q);add(cone,'steel',0,.045,-.34,.022,.07,.022,-Q);return 0
 }
 if(type==='smg'){
  add(box,'grip',0,.15,0,.075,.34,.1);add(cyl,'alloy',0,.38,.01,.022,.14,.022);add(box,'alloy',0,.14,-.14,.04,.07,.19,.15);add(box,'grip',0,-.01,-.09,.05,.07,.12,.3);add(box,'alloy',0,-.08,.01,.03,.14,.03);add(box,'yellow',.04,.15,.02,.004,.2,.03);return .46
 }
 if(type==='rifle'){
  add(box,'grip',0,.16,0,.07,.42,.09);add(box,'wood',0,.46,0,.075,.2,.075);add(cyl,'steel',0,.67,.005,.017,.26,.017);add(box,'alloy',0,.2,-.13,.04,.08,.18,.3);add(box,'wood',0,-.15,-.035,.055,.24,.085,.25);add(box,'alloy',0,.2,.085,.035,.14,.05);add(box,'grip',0,.02,-.09,.045,.06,.11,.35);return .76
 }
 if(type==='claymore'){
  add(cyl,'grip',0,0,0,.028,.3,.028);add(ball,'alloy',0,-.18,0,.045,.045,.045);add(box,'alloy',0,.18,0,.3,.04,.05);add(box,'steel',0,.58,0,.11,.76,.018);add(cone,'steel',0,1.03,0,.055,.14,.009);add(box,'rust',0,.55,0,.018,.64,.024);return .92
 }
 if(type==='uvblade'){
  add(cyl,'grip',0,0,0,.03,.26,.03);add(box,'gold',0,.15,0,.17,.035,.06);add(box,'uv',0,.58,0,.055,.8,.018);add(box,'ivory',0,.58,0,.018,.8,.022);add(cone,'uv',0,1.05,0,.028,.14,.01);add(ball,'gem',0,.15,.04,.028,.028,.028);return .95
 }
 if(type==='thor'){
  add(cyl,'grip',0,.18,0,.032,.58,.032);add(ring,'gold',0,-.14,0,.04,.04,.04);add(box,'alloy',0,.6,0,.36,.24,.22);for(const s of [-1,1]){add(box,'gold',s*.19,.6,0,.035,.26,.24);add(ball,'zap',s*.21,.6,0,.03,.07,.07)}
  add(box,'zap',0,.6,.113,.03,.15,.006,0,0,.5);add(box,'zap',0,.6,-.113,.03,.15,.006,0,0,-.5);return .72
 }
 if(type==='dragonslayer'){
  add(cyl,'royal',0,0,0,.032,.34,.032);add(ball,'gem',0,-.2,0,.045,.05,.045);add(box,'gold',0,.2,0,.36,.06,.07);for(const s of [-1,1])add(cone,'gold',s*.2,.27,0,.035,.13,.025,0,0,-s*.5)
  add(box,'steel',0,.66,0,.18,.86,.028);add(cone,'steel',0,1.18,0,.09,.2,.014);add(box,'red',0,.62,0,.028,.72,.034);for(let i=0;i<4;i++)add(ball,'glow',0,.36+i*.19,.02,.016,.028,.01);return 1.05
 }
 if(type==='minigun'){
  add(box,'alloy',0,.06,0,.16,.3,.16);add(box,'grip',0,-.04,-.14,.05,.09,.14,.3);add(box,'yellow',-.12,.04,0,.09,.2,.13)
  for(let i=0;i<6;i++){const a=i*Math.PI/3;add(cyl,'steel',Math.sin(a)*.052,.46,Math.cos(a)*.052,.016,.56,.016)}
  for(const y of [.3,.68])add(ring,'grip',0,y,0,.07,.07,.07,Q);return .7
 }
 if(type==='rocket'){
  add(cyl,'green',0,.24,.02,.085,.82,.085);add(cyl,'grip',0,.67,.02,.1,.06,.1);add(cyl,'grip',0,-.18,.02,.105,.07,.105);add(cone,'red',0,.8,.02,.075,.2,.075);add(box,'grip',0,.1,-.11,.05,.08,.15,.3);add(box,'alloy',.1,.3,.02,.04,.14,.05);return .8
 }
 if(type==='railgun'){
  add(box,'alloy',0,.05,0,.11,.3,.14);add(box,'grip',0,-.02,-.12,.05,.08,.15,.3);for(const s of [-1,1])add(box,'steel',s*.045,.48,0,.025,.58,.05)
  for(let i=0;i<5;i++)add(box,'zap',0,.27+i*.11,0,.05,.028,.028);add(ball,'uv',0,.8,0,.04,.05,.04);return .72
 }
 if(type==='dragon'){
  add(cyl,'royal',0,.02,-.07,.11,.34,.11);add(cyl,'gold',0,.34,0,.05,.4,.05);add(cone,'gold',0,.6,0,.09,.16,.09,Math.PI);add(box,'grip',0,.1,-.2,.05,.06,.14)
  for(const s of [-1,1]){add(cone,'bone',s*.07,.66,.01,.022,.13,.022,0,0,-s*.5);add(ball,'gem',s*.045,.52,.045,.018,.022,.018)}
  add(ball,'glow',0,.69,.02,.035,.055,.035);return .66
 }
 return .58
}
