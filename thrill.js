// What keeps you playing: kill chains, hit numbers, a pick of three on each level,
// running missions, treasure chests and raids led by a boss.
import * as T from 'three'
import {TIERS} from './arsenal'
import {TYPES} from './breeds'

export const PERKS={
 power:{name:'怪力',icon:'⚔',text:'攻撃力 +20%'},
 vital:{name:'頑丈な体',icon:'✚',text:'最大体力 +30'},
 swift:{name:'韋駄天',icon:'➤',text:'足の速さ +8%',max:5},
 greed:{name:'ネジ拾い',icon:'⚙',text:'倒して得るネジ +50%'},
 combo:{name:'止まらない',icon:'∞',text:'コンボが切れるまで +1.5秒',max:4},
 crit:{name:'急所狙い',icon:'✦',text:'会心の確率 +10%',max:5},
 leech:{name:'吸血',icon:'♥',text:'倒すたび体力 +3'},
 boom:{name:'誘爆',icon:'✹',text:'倒した敵が爆発する確率 +12%',max:4},
 guard:{name:'鉄の皮',icon:'⛨',text:'受けるダメージ -12%',max:4},
 wind:{name:'底なし体力',icon:'≋',text:'スタミナの減り -20%',max:3}
}
const MILESTONES={10:'いいぞ！',25:'ノッてきた！',50:'止まらない！',100:'伝説だ！'}
const pick=list=>list[Math.random()*list.length|0]
// Missions grow with every one you finish.
function mission(rank,taken){
 const big=1+rank*.18
 const list=[
  {kind:'kill',name:'ゾンビを倒す',need:Math.round(10*big)},
  {kind:'combo',name:'コンボをつなげる',need:Math.min(60,6+rank*2)},
  {kind:'crit',name:'会心の一撃を出す',need:Math.round(4*big)},
  {kind:'car',name:'乗り物ではね飛ばす',need:Math.round(6*big)},
  ...['runner','bloater','ripper','crawler','screamer','exploder','armored','spitter','leaper','shadow'].map(t=>({kind:'type',type:t,name:TYPES[t].name+'を倒す',need:Math.min(12,2+(rank/3|0))}))
 ].filter(m=>!taken.some(o=>o.kind===m.kind&&(m.kind!=='type'||o.type===m.type))&&!(m.kind==='type'&&taken.some(o=>o.kind==='type'))&&!(m.kind==='car'&&rank<3))
 return {...pick(list),got:0}
}

export function thrill(camera,hooks){
 let taken={},missions=[],rank=0,best=0,chests=[],count=0,raids=0
 let chain=0,left=0,span=5,shake=0,raid=null,open=null,pending=0,queue=[],clock=0,asks=[]
 const have=k=>taken[k]||0

 const root=document.createElement('div');root.id='thrill'
 root.innerHTML=`<div id="combo" hidden><b></b><small></small><i></i></div><div id="missions"></div>
<button type="button" id="chest" hidden></button><div id="boss" hidden><span></span><div><i></i></div></div>
<div id="shout"></div><div id="floats"></div><div id="reward" hidden></div>`
 document.body.append(root)
 const [combo,list,chestButton,bar,shout,floats,overlay]=root.children
 const numbers=Array.from({length:16},()=>{const el=document.createElement('b');floats.append(el);return el})
 let next=0
 const spot=new T.Vector3()
 function float(at,text,style){
  spot.copy(at).project(camera)
  if(spot.z>1||Math.abs(spot.x)>1||Math.abs(spot.y)>1)return
  const el=numbers[next++%numbers.length]
  el.textContent=text;el.className=''
  el.style.left=(spot.x+1)*50+(Math.random()*6-3)+'%';el.style.top=(1-spot.y)*50+(Math.random()*4-2)+'%'
  void el.offsetWidth;el.className='go '+style
 }
 function announce(text,sub=''){
  shout.innerHTML=`<b>${text}</b><small>${sub}</small>`
  shout.className='';void shout.offsetWidth;shout.className='go'
 }
 function drawMissions(){
  list.innerHTML=missions.map(m=>`<div><span>${m.name}</span><em>${m.got}/${m.need}</em><i style="width:${m.got/m.need*100}%"></i></div>`).join('')
 }
 function drawChests(){chestButton.hidden=!chests.length;chestButton.innerHTML=`<span>宝箱</span><b>×${chests.length}</b>`}
 function chest(level){chests.push(level);drawChests();hooks.sound(700,1400,.3,.16)}
 const refill=()=>{while(missions.length<3)missions.push(mission(rank,missions));drawMissions()}

 function advance(kind,n=1,type){
  let changed=false
  for(const m of [...missions]){
   if(m.kind!==kind||m.type&&m.type!==type)continue
   const got=Math.min(m.need,kind==='combo'?Math.max(m.got,n):m.got+n)
   if(got===m.got)continue
   m.got=got;changed=true
   if(got>=m.need){
    missions.splice(missions.indexOf(m),1);rank++
    const screws=15+rank*4;hooks.gain(screws);chest(rank%5===0?'boss':'normal')
    announce('ミッション達成！',`${m.name}　ネジ +${screws}＋宝箱`);hooks.sound(520,1560,.5,.18)
   }
  }
  if(changed)refill()
 }

 // ---- damage ----
 // How hard a blow of the runner's own lands; some are critical.
 function strike(){
  const crit=Math.random()<.08+have('crit')*.1
  return {power:(1+have('power')*.2)*(crit?2.5:1),crit}
 }
 function hit(foe,damage,crit,quiet){
  const at=foe.p.clone();at.y+=1.7*(TYPES[foe.type]?.size||1)
  float(at,(crit?'会心 ':'')+Math.round(damage*10),crit?'crit':quiet?'quiet':'')
  if(crit){advance('crit');shake=Math.max(shake,.12);hooks.sound(1500,700,.09,.1)}
 }
 function kill(foe,{car=false}={}){
  chain++;left=span=4.5+have('combo')*1.5;best=Math.max(best,chain);count++
  const mult=1+Math.min(8,chain/5|0)*.5
  const screws=Math.round(Math.min(12,chain/4|0)*(1+have('greed')*.5)+have('greed')*2)
  if(screws)hooks.gain(screws)
  const exp=Math.round((TYPES[foe.type]?.exp||12)*(mult-1))
  if(exp)hooks.exp(exp)
  if(have('leech'))hooks.heal(have('leech')*3)
  if(Math.random()<have('boom')*.12)queue.push(foe.p.clone())
  const at=foe.p.clone();at.y+=1
  if(screws)float(at,'ネジ +'+screws,'gain')
  shake=Math.max(shake,foe.boss?.5:.08)
  hooks.sound(330+Math.min(24,chain)*35,660+Math.min(24,chain)*50,.09,.07)
  combo.hidden=chain<2
  combo.firstElementChild.textContent=chain+' COMBO'
  combo.children[1].textContent=mult>1?'経験値 ×'+mult:''
  combo.classList.remove('pop');void combo.offsetWidth;combo.classList.add('pop')
  combo.classList.toggle('hot',chain>=10);combo.classList.toggle('fire',chain>=25)
  if(MILESTONES[chain]){announce(MILESTONES[chain],chain+'コンボ　宝箱ゲット');chest(chain>=50?'boss':'normal')}
  advance('kill');advance('combo',chain);if(car)advance('car');advance('type',1,foe.type)
  if(foe.boss&&raid?.boss===foe)won()
  else if(Math.random()<.03)chest('normal')
  if(!raid&&count>=30)count=30
 }

 // ---- raids ----
 function begin(){
  const boss=hooks.raid(Math.min(26,12+raids*3),raids)
  if(!boss)return false
  raid={boss,time:100};count=0
  announce('襲撃だ！',`${TYPES[boss.type].name}を倒せ`);hooks.sound(180,60,1.2,.3)
  bar.hidden=false;bar.firstElementChild.textContent='ボス　'+TYPES[boss.type].name
  return true
 }
 function won(){
  raids++;end()
  const screws=40+raids*25;hooks.gain(screws);chest('boss');chest('boss')
  announce('撃退した！',`ネジ +${screws}　豪華な宝箱×2`);hooks.sound(392,1568,.9,.2);shake=.6
 }
 function end(){raid=null;bar.hidden=true;hooks.calm()}

 // ---- overlays: the level-up pick and the chest ----
 function choices(){
  const open=Object.keys(PERKS).filter(k=>have(k)<(PERKS[k].max||99))
  const out=[]
  while(out.length<3&&open.length)out.push(open.splice(Math.random()*open.length|0,1)[0])
  return out
 }
 function offer(){
  open='perk';hooks.pause()
  overlay.hidden=false;overlay.className='wait'
  overlay.innerHTML='<h2>レベルアップ！</h2><p>強化を1つ選ぶ</p><div class="picks">'+choices().map(k=>{
   const p=PERKS[k];return `<button type="button" data-perk="${k}"><em>${p.icon}</em><b>${p.name}${have(k)?' '+(have(k)+1):''}</b><small>${p.text}</small></button>`
  }).join('')+'</div>'
  // A thumb already mashing the screen must not choose by accident.
  setTimeout(()=>overlay.classList.remove('wait'),600)
 }
 function reveal(){
  if(!chests.length||open)return
  const level=chests.shift();drawChests()
  open='chest';hooks.pause()
  const prize=hooks.prize(level)
  overlay.hidden=false;overlay.className='wait spin'
  overlay.innerHTML=`<h2>${level==='boss'?'豪華な宝箱':'宝箱'}</h2><div class="prize"><em></em><b>？？？</b></div><button type="button" data-ok hidden>受け取る</button>`
  const box=overlay.querySelector('.prize'),[tag,name]=box.children,ok=overlay.querySelector('[data-ok]')
  // The tiers flick past, slowing, then stop on the prize.
  let n=0
  const flick=()=>{
   if(open!=='chest')return
   const done=n>=14,t=TIERS[done?prize.tier-1:n%7]
   box.style.setProperty('--c',t.color);tag.textContent=t.name
   hooks.sound(done?600:300+n*30,done?1400:320+n*30,done?.5:.04,done?.2:.05)
   if(done){name.textContent=prize.name;ok.hidden=false;overlay.className=prize.tier>=6?'wait won':'wait';setTimeout(()=>overlay.classList.remove('wait'),300);return}
   n++;setTimeout(flick,45+n*n*.9)
  }
  flick()
 }
 // A question of the world's own: a few big buttons, one answer.
 function question(){
  const {title,sub,choices}=asks[0]
  open='ask';hooks.pause()
  overlay.hidden=false;overlay.className='wait'
  overlay.innerHTML=`<h2>${title}</h2><p>${sub}</p><div class="picks">`+choices.map((c,i)=>`<button type="button" data-ask="${i}"><em>${c.icon}</em><b>${c.name}</b><small>${c.text}</small></button>`).join('')+'</div>'
  setTimeout(()=>overlay.classList.remove('wait'),600)
 }
 function close(){open=null;overlay.hidden=true;hooks.resume();if(asks.length)question();else if(pending>0)offer()}
 overlay.addEventListener('click',e=>{
  if(overlay.classList.contains('wait'))return
  const perk=e.target.closest('[data-perk]'),answer=e.target.closest('[data-ask]')
  if(answer){const {done}=asks.shift();hooks.sound(440,1320,.35,.18);done(+answer.dataset.ask);close();return}
  if(perk){const k=perk.dataset.perk;taken[k]=have(k)+1;pending--;hooks.perked(k);hooks.sound(440,1320,.35,.18);announce(PERKS[k].name,PERKS[k].text);close()}
  else if(e.target.closest('[data-ok]'))close()
 })
 chestButton.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();reveal()})

 function tick(dt){
  clock+=dt
  if(left>0){
   left-=dt
   combo.lastElementChild.style.transform=`scaleX(${Math.max(0,left/span)})`
   if(left<=0){chain=0;combo.hidden=true}
  }
  for(const at of queue.splice(0,3))hooks.blast(at)
  if(!open&&hooks.calmEnough()){if(asks.length)question();else if(pending>0)offer()}
  if(raid){
   const {boss}=raid
   bar.lastElementChild.firstChild.style.width=Math.max(0,boss.hp/boss.full*100)+'%'
   raid.time-=dt
   if(boss.dead){if(raid)won()}
   else if(raid.time<=0||!boss.hunt){announce('ボスは去った');end()}
  }else if(count>=30&&clock>2){clock=0;begin()}
 }
 // Nudge the view after it has been placed.
 function quake(dt){
  if(shake<=.005)return
  camera.position.x+=(Math.random()-.5)*shake*.3;camera.position.y+=(Math.random()-.5)*shake*.3
  shake*=Math.exp(-dt*9)
 }

 function reset(fresh){
  chain=left=0;combo.hidden=true;queue=[];if(raid)end()
  if(open){open=null;overlay.hidden=true}
  if(fresh){chests=[];missions=[];rank=0;count=0;raids=0}
  drawChests();refill()
 }
 function load(d,level){
  if(d){taken=d.taken||{};rank=d.rank||0;best=d.best||0;chests=d.chests||[];count=d.count||0;raids=d.raids||0;missions=(d.missions||[]).filter(m=>m&&m.need)}
  // Levels already earned before this came in still give a few picks.
  const picked=Object.values(taken).reduce((a,b)=>a+b,0)
  pending=Math.max(0,Math.min(3,level-1-picked))
  drawChests();refill()
 }
 refill()
 return {
  strike,hit,kill,tick,quake,reset,load,chest,reveal,begin,announce,
  ask(title,sub,choices,done){asks.push({title,sub,choices,done})},
  jolt(v){shake=Math.max(shake,v)},
  levelled(){pending++},
  data:()=>({taken,missions,rank,best,chests,count,raids}),
  have,get choosing(){return !!open},get asking(){return !!open||asks.length>0},get combo(){return chain},get raid(){return raid},get missions(){return missions},get chests(){return chests.length},get pending(){return pending},
  get haste(){return 1+have('swift')*.08},get guard(){return 1-have('guard')*.12},get hearts(){return have('vital')*30},get wind(){return 1+have('wind')*.25},
  show(v){root.classList.toggle('away',!v)}
 }
}
