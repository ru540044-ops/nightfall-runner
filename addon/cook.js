// The cookbook: ingredients, cooked meals carried around, what they do, and the screen for it.
function makeKitchen(G,{changed,touched}){
 const player=G.player
 let bag={},stock={},made=new Set(),open=false,tab='can',filter='all',nearPot=false
 const eaten={}
 const level=kind=>eaten[kind]?.t>0?eaten[kind].level:0
 const amount=kind=>level(kind)?AMOUNT[kind][level(kind)-1]/100:0
 const byName=new Map(DISHES.map(d=>[d.name,d]))
 const has=d=>Object.entries(d.need).every(([k,n])=>(bag[k]||0)>=n)
 const carried=()=>Object.values(stock).reduce((a,n)=>a+n,0)

 // Extra strength, less harm, more screws and experience.
 const wrapGetter=(target,key,change)=>{
  const get=Object.getOwnPropertyDescriptor(target,key).get
  Object.defineProperty(target,key,{configurable:true,enumerable:true,get:()=>change(get.call(target))})
 }
 wrapGetter(G.land,'might',v=>v*(1+amount('power')))
 wrapGetter(G.spree,'guard',v=>v*(1-amount('guard')))
 const earn=G.level.earn,gain=G.gear.gain
 G.level.earn=(n,...rest)=>earn.call(G.level,Math.round(n*(1+amount('luck'))),...rest)
 G.gear.gain=(n,...rest)=>gain.call(G.gear,n>0?Math.round(n*(1+amount('luck'))):n,...rest)

 function get(name,n=1,quiet=false){
  const it=ITEMS.get(name)
  bag[name]=(bag[name]||0)+n
  if(!quiet)G.toast(`${name}（${TIERS[it.grade-1]}）を手に入れた　${bag[name]}`)
  changed()
 }
 function eat(dish){
  for(const [kind,lv] of Object.entries(dish.effects)){
   if(kind==='heal'){G.hp=Math.min(G.maxHp,G.hp+HEAL[lv-1]);continue}
   const now=eaten[kind]
   // A weaker meal never replaces a stronger one that is still working.
   if(now?.t>0&&now.level>lv)continue
   eaten[kind]={level:lv,t:lasts(kind,lv)}
  }
  G.announce(dish.name,Object.entries(dish.effects).map(([k,v])=>describe(k,v)).join('・'));G.sound(520,1040,.5,.2)
 }
 function cook(dish,now){
  if(!nearPot){G.toast('料理は鍋の近くで');return false}
  if(!has(dish)){G.toast('材料が足りない');return false}
  if(!now&&carried()>=30){G.toast('料理は30個まで持てる');return false}
  for(const [k,n] of Object.entries(dish.need))bag[k]-=n
  const first=!made.has(dish.name)
  made.add(dish.name)
  if(now)eat(dish)
  else{stock[dish.name]=(stock[dish.name]||0)+1;G.toast(`${dish.name} を作った`);G.sound(420,840,.25,.18)}
  if(first){
   G.toast(`図鑑 ${made.size}/${DISHES.length}　新しい料理！`)
   if(made.size%10===0){G.chest();G.gain(made.size*10);G.announce(`料理図鑑 ${made.size}種類！`,`豪華な宝箱・ネジ+${made.size*10}`);G.sound(392,1568,1,.22)}
  }
  changed();return true
 }
 function eatStored(dish){
  if(!stock[dish.name])return
  if(!--stock[dish.name])delete stock[dish.name]
  eat(dish);changed()
 }

 // ---- the screen ----
 const book=document.createElement('div')
 book.id='cookbook';book.hidden=true
 book.innerHTML='<div class="top"><strong>料理帳</strong><span></span><button type="button" data-do="close">✕</button></div><div class="tabs"></div><div class="chips"></div><div class="list"></div>'
 document.body.append(book)
 const [count,tabs,chips,list]=['.top span','.tabs','.chips','.list'].map(q=>book.querySelector(q))
 const hex=kind=>'#'+KINDS[kind].color.toString(16).padStart(6,'0')
 const badge=tier=>`<em style="color:${TIER_COLOR[tier-1]}">${TIERS[tier-1]}</em>`
 const button=(what,name,label,off)=>`<button type="button" data-do="${what}" data-name="${name}"${off?' disabled':''}>${label}</button>`
 function row(d,buttons){
  const need=Object.entries(d.need).map(([k,n])=>`<i class="${(bag[k]||0)>=n?'ok':''}">${k} ${bag[k]||0}/${n}</i>`).join('')
  const does=Object.entries(d.effects).map(([k,v])=>`<i style="color:${hex(k)}">${describe(k,v)}</i>`).join('')
  return `<article><h4>${made.has(d.name)?'✔ ':''}${d.name}${badge(d.tier)}</h4><p class="does">${does}</p><p>${need}</p><div>${buttons}</div></article>`
 }
 function draw(){
  count.textContent=`図鑑 ${made.size}/${DISHES.length}　${nearPot?'鍋あり':'鍋なし'}`
  const ready=DISHES.filter(has)
  tabs.innerHTML=[['can',`作れる ${ready.length}`],['have',`持ってる ${carried()}`],['all','図鑑'],['items','素材']].map(([id,label])=>`<button type="button" data-do="tab" data-name="${id}" class="${tab===id?'on':''}">${label}</button>`).join('')
  chips.hidden=tab==='can'||tab==='have'
  chips.innerHTML=[['all','全部'],...Object.entries(KINDS).map(([k,v])=>[k,v.name])].map(([id,label])=>`<button type="button" data-do="filter" data-name="${id}" class="${filter===id?'on':''}">${label}</button>`).join('')
  let html=''
  if(tab==='can')html=ready.sort((a,b)=>b.tier-a.tier).map(d=>row(d,button('eatnew',d.name,'作って食べる',!nearPot)+button('keep',d.name,'作って持つ',!nearPot))).join('')
   ||'<p class="none">作れる料理がまだない。光っとる素材を拾おう。</p>'
  if(tab==='have')html=Object.keys(stock).map(name=>byName.get(name)).filter(Boolean).sort((a,b)=>b.tier-a.tier).map(d=>row(d,button('eat',d.name,`食べる（${stock[d.name]}個）`))).join('')
   ||'<p class="none">料理を持っていない。鍋の近くで「作って持つ」。</p>'
  if(tab==='all')html=DISHES.filter(d=>filter==='all'||d.effects[filter]).sort((a,b)=>a.tier-b.tier).map(d=>row(d,has(d)?button('keep',d.name,'作って持つ',!nearPot):'')).join('')
  if(tab==='items')html=[...ITEMS.values()].filter(it=>filter==='all'||it.kind===filter).sort((a,b)=>a.grade-b.grade).map(it=>
   `<article class="item${bag[it.name]?' own':''}"><h4><s style="background:${hex(it.kind)}"></s>${it.name}${badge(it.grade)}<u>${bag[it.name]||0}</u></h4><p>${KINDS[it.kind].name}　${G.where(it)}</p></article>`).join('')
  list.innerHTML=html
 }
 function show(first){
  if(open)return
  open=true;book.hidden=false;tab=first||(carried()?'have':'can');G.clearTouch();document.exitPointerLock?.();draw();list.scrollTop=0
 }
 function close(){open=false;book.hidden=true}
 book.addEventListener('click',e=>{
  const b=e.target.closest('button[data-do]')
  if(!b||b.disabled)return
  const {do:what,name}=b.dataset
  if(what==='close')return close()
  if(what==='tab'){tab=name;list.scrollTop=0}
  else if(what==='filter'){filter=name;list.scrollTop=0}
  else if(what==='keep')cook(byName.get(name),false)
  // Eating closes the book so the effect can be seen.
  else if(what==='eatnew'){if(cook(byName.get(name),true))return close()}
  else if(what==='eat'){eatStored(byName.get(name));return close()}
  touched();draw()
 })
 book.addEventListener('keydown',e=>e.stopPropagation())

 let wasGround=true
 function tick(dt,launched){
  for(const kind in eaten)eaten[kind].t=Math.max(0,eaten[kind].t-dt)
  player.haste=G.haste*(1+amount('speed'))
  if(level('stamina')){player.energy=1;player.tired=false}
  if(level('immune'))G.refillImmune()
  if(level('regen')&&G.hp>0&&G.hp<G.maxHp)G.hp=Math.min(G.maxHp,G.hp+AMOUNT.regen[level('regen')-1]*dt)
  if(level('jump')&&!launched&&wasGround&&!player.ground&&player.v.y>4)player.v.y*=1+amount('jump')
  if(level('glide')&&player.gliding){
   player.v.y=Math.max(player.v.y,-2.3*(1-amount('glide')))
   player.energy=Math.min(1,player.energy+dt*.2*amount('glide'))
  }
  wasGround=player.ground
 }
 const status=()=>Object.keys(eaten).filter(k=>eaten[k].t>0).map(k=>`<span style="border-color:${hex(k)}">${KINDS[k].name} ${Math.ceil(eaten[k].t)}秒</span>`).join('')
 return {
  tick,status,get,eat,cook,eatStored,show,close,amount,level,carried,
  get open(){return open},get bag(){return bag},get stock(){return stock},get made(){return made},
  set nearPot(v){nearPot=v},
  calm(){for(const k in eaten)delete eaten[k]},
  empty(){bag={};stock={}},
  data:()=>({bag,stock,made:[...made]}),
  load(d){
   // Saves from the first version of cooking used other names.
   const old={herb:'薬草',shroom:'きのこ',pepper:'辛い実',wind:'風の草',sky:'空の実'}
   bag={};for(const [k,n] of Object.entries(d.bag||{})){const name=old[k]||k;if(ITEMS.has(name))bag[name]=n}
   stock=d.stock||{};made=new Set(d.made||[])
  }
 }
}
