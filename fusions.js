// Fifty things to fuse onto the equipped weapon, in the same seven strength tiers as the weapons.
// [key, name, tier, shape, colour, effects]
// dmg: added damage. dur: hits before it drops off. knock: throws back. cut: limbs fly.
// reach: metres longer. fast: share of the usual time between hits. stun / ice: seconds held still.
// zap: damage jumping to others nearby. boom: size of the blast. dot: [damage a second, seconds, look].
// splash: share of the damage dealt to those around. drain: health back. gold: extra screws a kill.
const LIST=[
 ['pebbles','小石の袋',1,'lump','stone',{dmg:.2,dur:14}],
 ['tape','ガムテープ',1,'ring','alloy',{dmg:.1,dur:40}],
 ['bone','骨のかけら',1,'horn','bone',{dmg:.4,dur:8}],
 ['can','空き缶',1,'can','alloy',{dmg:.2,knock:3,dur:10}],
 ['glass','ガラス片',1,'claws','ice',{dmg:.5,cut:true,dur:4}],
 ['tire','古タイヤ',1,'ring','grip',{knock:7,dur:12}],
 ['branch','長い枝',1,'rod','wood',{reach:.4,dur:8}],

 ['nails','釘の束',2,'spikes','steel',{dmg:1,dur:8}],
 ['brick','レンガ',2,'block','red',{dmg:.9,knock:3,dur:14}],
 ['spring','バネ',2,'coil','alloy',{knock:16,dur:8}],
 ['wire','有刺鉄線',2,'wire','rust',{dmg:.6,dot:[.5,4,'blood'],dur:10}],
 ['extension','延長パイプ',2,'rod','steel',{dmg:.5,reach:.7,dur:14}],
 ['salt','塩の袋',2,'lump','ivory',{dmg:.5,stun:1.4,dur:10}],
 ['lighter','ライター',2,'flame','glow',{dmg:.3,dot:[.7,3,'spark'],dur:10}],

 ['rock','コンクリ塊',3,'lump','stone',{dmg:1.5,knock:4,dur:18}],
 ['saw','丸ノコ刃',3,'disc','steel',{dmg:2,cut:true,dur:10}],
 ['bell','鉄の鈴',3,'can','gold',{dmg:1.2,stun:2,dur:12}],
 ['oil','熱い油',3,'flame','yellow',{dmg:.8,dot:[1.4,3,'spark'],dur:10}],
 ['coolant','保冷剤',3,'block','ice',{dmg:1,ice:1.8,dur:10}],
 ['rake','熊手の爪',3,'claws','rust',{dmg:1.4,reach:.25,cut:true,dur:12}],
 ['lucky','招き猫',3,'idol','ivory',{dmg:1,gold:4,dur:16}],

 ['fuel','燃料缶',4,'can','red',{dmg:1,boom:1,dur:1}],
 ['claw','変異爪',4,'claws','bone',{dmg:3,cut:true,dur:12}],
 ['battery','バッテリー',4,'cell','yellow',{dmg:.8,zap:2,dur:12}],
 ['uvlamp','UVランプ',4,'orb','uv',{dmg:1.5,stun:2.6,dur:12}],
 ['leech','ヒルの瓶',4,'orb','red',{dmg:1.5,drain:3,dur:14}],
 ['venom','毒の小瓶',4,'orb','venom',{dmg:1,dot:[1.2,6,'venom'],dur:12}],
 ['piston','ピストン',4,'rod','rust',{dmg:2.2,knock:13,dur:16}],
 ['motor','小型モーター',4,'gear','yellow',{dmg:1.2,fast:.75,dur:18}],

 ['obsidian','黒曜石の刃',5,'blade','black',{dmg:3.8,cut:true,dur:10}],
 ['crystal','氷の結晶',5,'crystal','ice',{dmg:2.5,ice:2.6,dur:14}],
 ['dynamite','ダイナマイト',5,'sticks','red',{dmg:2,boom:1.5,dur:3}],
 ['tesla','高圧コイル',5,'coil','zap',{dmg:2,zap:4,dur:14}],
 ['anvil','金床',5,'block','black',{dmg:4,knock:9,dur:30}],
 ['fang','巨人の牙',5,'horn','bone',{dmg:3.5,reach:.5,cut:true,dur:16}],
 ['koban','大判小判',5,'disc','gold',{dmg:2.5,gold:12,dur:20}],

 ['carbide','超硬合金の刃',6,'blade','steel',{dmg:5.5,cut:true,dur:40}],
 ['jet','ジェット噴射',6,'flame','zap',{dmg:3.5,knock:22,fast:.8,dur:20}],
 ['napalm','ナパーム缶',6,'can','glow',{dmg:3,dot:[4,4,'spark'],dur:14}],
 ['quake','地鳴りの石',6,'crystal','yellow',{dmg:4,splash:.8,knock:6,dur:16}],
 ['vampire','吸血の牙',6,'claws','royal',{dmg:4,drain:8,cut:true,dur:16}],
 ['glacier','氷河の核',6,'orb','ice',{dmg:4,ice:4,splash:.4,dur:14}],
 ['c4','軍用爆薬',6,'sticks','green',{dmg:4,boom:2.4,dur:4}],

 ['meteor','隕石の欠片',7,'crystal','glow',{dmg:10,boom:1.6,knock:8,dur:16}],
 ['thunder','雷神の宝玉',7,'orb','zap',{dmg:8,zap:9,stun:1.6,dur:24}],
 ['phoenix','不死鳥の羽',7,'wing','glow',{dmg:8,dot:[6,4,'spark'],drain:6,dur:30}],
 ['kingheart','王の心臓',7,'lump','royal',{dmg:9,drain:12,splash:.5,dur:24}],
 ['scale','竜の鱗',7,'blade','gem',{dmg:11,cut:true,reach:.5,dur:80}],
 ['chrono','時の歯車',7,'gear','gold',{dmg:7,fast:.55,dur:40}],
 ['star','星のかけら',7,'star','ivory',{dmg:13,reach:1,splash:.7,dur:30}]
]
export const MATS=Object.fromEntries(LIST.map(([key,name,tier,shape,color,fx])=>[key,{name,tier,shape,color,...fx}]))
export const FUSE_PRICE=[6,12,22,36,60,100,180]
export const matsOfTier=n=>LIST.filter(m=>m[2]===n).map(m=>m[0])
export function describe(m){
 const t=[]
 if(m.dmg)t.push('威力 +'+m.dmg)
 if(m.cut)t.push('手足が飛ぶ')
 if(m.knock>=6)t.push(m.knock>=14?'ものすごく吹っ飛ばす':'吹っ飛ばす')
 if(m.reach)t.push('長くなる +'+m.reach+'m')
 if(m.fast)t.push('速く振る')
 if(m.stun)t.push('気絶')
 if(m.ice)t.push('凍らせる')
 if(m.dot)t.push({spark:'燃やす',venom:'毒',blood:'出血'}[m.dot[2]])
 if(m.zap)t.push('電撃が連鎖')
 if(m.boom)t.push(m.boom>1.3?'大爆発':'爆発')
 if(m.splash)t.push('衝撃波')
 if(m.drain)t.push('体力を吸う')
 if(m.gold)t.push('倒すとネジ +'+m.gold)
 return t.join('・')+`　耐久 ${m.dur}`
}
// The piece itself, stuck on the end of the weapon at height y.
export function fitting(m,add,y,{box,cyl,cone,ball,ring}){
 const c=m.color,around=(n,fn)=>{for(let i=0;i<n;i++){const a=i/n*Math.PI*2;fn(a,Math.sin(a),Math.cos(a),i)}}
 ;({
  spikes:()=>{for(let i=0;i<9;i++){const a=i*2.4;add(cone,c,Math.sin(a)*.07,y-.06+i*.02,Math.cos(a)*.07,.012,.1,.012,Math.cos(a)*1.57,0,-Math.sin(a)*1.57)}},
  disc:()=>{add(cyl,c,.05,y,0,.13,.012,.13,Math.PI/2);around(12,(a,s,k)=>add(cone,c,.05+s*.145,y+k*.145,0,.02,.05,.006,0,0,-a))},
  lump:()=>{add(ball,c,0,y+.03,0,.13,.115,.12,.4,.3);add(ball,c,.07,y-.02,.04,.06,.055,.06,1,.6)},
  block:()=>{add(box,c,.02,y+.02,0,.22,.14,.12,0,.2,.12);add(box,'grip',.02,y+.02,0,.04,.15,.13,0,.2,.12)},
  coil:()=>{for(let i=0;i<6;i++)add(ring,c,0,y+i*.032,0,.07,.07,.07,Math.PI/2+.18)},
  cell:()=>{add(box,c,.07,y,0,.11,.17,.09);add(box,'zap',.07,y+.1,0,.03,.03,.03);add(ring,'zap',0,y+.05,0,.085,.085,.085,1.2)},
  can:()=>{add(box,c,.08,y,0,.13,.19,.09);add(cyl,'yellow',.08,y+.12,0,.025,.05,.025)},
  orb:()=>{add(cyl,'grip',0,y,0,.06,.07,.06);add(ball,c,0,y+.09,0,.07,.09,.07);add(ring,'alloy',0,y+.09,0,.082,.082,.04,Math.PI/2)},
  claws:()=>{for(let i=-1;i<2;i++)add(cone,c,.08,y+i*.075,0,.028,.19,.028,0,0,-1.25)},
  blade:()=>{add(box,c,.07,y+.03,0,.11,.3,.012,0,0,-.12);add(cone,c,.09,y+.22,0,.05,.11,.008,0,0,-.2)},
  rod:()=>{add(cyl,c,0,y+.14,0,.025,.3,.025);add(cyl,'grip',0,y+.01,0,.042,.05,.042);add(ball,c,0,y+.3,0,.04,.04,.04)},
  horn:()=>{add(cone,c,.04,y+.1,0,.055,.24,.055,0,0,-.35);add(cone,c,-.04,y+.05,0,.032,.13,.032,0,0,.6);add(cyl,'rag',0,y-.01,0,.045,.04,.045)},
  crystal:()=>{add(cone,c,0,y+.12,0,.055,.26,.055);for(const s of [-1,1])add(cone,c,s*.08,y+.05,0,.04,.17,.04,0,0,-s*.8);add(ball,c,0,y,0,.07,.06,.07)},
  flame:()=>{add(ball,c,0,y+.02,0,.065,.06,.065);for(const [x,h] of [[-.05,.14],[0,.24],[.05,.17]])add(cone,c,x,y+.04+h/2,0,.035,h,.035,0,0,-x*5)},
  ring:()=>{add(ring,c,0,y,0,.11,.11,.14,Math.PI/2);add(ring,c,0,y-.06,0,.085,.085,.11,Math.PI/2+.3)},
  wire:()=>{for(let i=0;i<4;i++){add(ring,c,0,y-.09+i*.05,0,.055,.055,.03,Math.PI/2+(i%2?.4:-.4));add(cone,c,(i%2?.07:-.07),y-.09+i*.05,0,.012,.05,.012,0,0,i%2?-1.57:1.57)}},
  idol:()=>{add(ball,c,0,y+.04,0,.075,.085,.07);add(ball,c,0,y+.16,0,.062,.055,.055);for(const s of [-1,1])add(cone,'red',s*.035,y+.22,0,.022,.05,.014);add(cyl,'gold',0,y+.04,.075,.035,.01,.035,Math.PI/2);add(box,'red',0,y+.11,.01,.12,.02,.11)},
  gear:()=>{add(ring,c,0,y+.06,0,.1,.1,.12);add(cyl,'alloy',0,y+.06,0,.028,.06,.028,Math.PI/2);around(8,(a,s,k)=>add(box,c,s*.125,y+.06+k*.125,0,.045,.045,.025,0,0,-a))},
  sticks:()=>{for(const x of [-.045,.045,0])add(cyl,c,.07+x,y,x?0:.045,.026,.2,.026);add(box,'grip',.07,y,.012,.15,.035,.09);add(ball,'glow',.07,y+.14,.02,.018,.022,.018)},
  wing:()=>{for(let i=0;i<6;i++)add(box,i%2?'red':c,.07+i*.035,y+.09-i*.035,0,.035,.25-i*.022,.01,0,0,-.5-i*.2)},
  star:()=>{add(ball,c,0,y+.08,0,.055,.055,.055);around(5,(a,s,k)=>add(cone,'gold',s*.11,y+.08+k*.11,0,.03,.13,.014,0,0,-a))}
 })[m.shape]()
}
