// Corner radar, and a full city map on tap (or the M key) that can be dragged and pinched.
import {loaded,cell,districtAt,districts,BOUNDS} from './world'

const NAMES={'OLD TOWN':'旧市街',DOWNTOWN:'ビル街',DOCKS:'港',GARDENS:'公園地区',HILLSIDE:'丘の住宅地'}
// Roofs of the original route, which are not part of the seeded blocks.
const ROUTE=[[-5,11],[-21,-8],[-40,-25],[-92,-55],[-140,-120],[-158,-143],[-190,-172],[-218,-193]]

export function cityMap(player,spots,visited,isOpen,sites=[],hooks={}){
 const small=document.createElement('canvas'),view=document.createElement('div')
 small.id='radar';view.id='citymap';view.hidden=true
 small.width=small.height=240
 view.innerHTML=`<canvas></canvas>
 <div class="top"><b>地図</b><span>二本指で拡大・縮小　指で移動</span><button type="button" data-map="close">✕</button></div>
 <div class="zoom"><button type="button" data-map="in">＋</button><button type="button" data-map="out">－</button><button type="button" data-map="me">現在地</button><button type="button" data-map="all">全体</button></div>
 <div class="legend"><div><span><i style="background:#ffd23d"></i>集落</span><span><i class="round" style="background:#b16bff"></i>UV拠点</span><span><i class="round" style="background:#35d6a0"></i>到達した拠点</span><span><i style="background:#4db8ff"></i>自分の家</span><span><i style="background:#fff"></i>▲風車</span><span><i style="background:#35ff9a"></i>抗体</span><span><i style="background:#ff4d2e"></i>物資</span></div>
 <div>${districts.map(d=>`<span><i style="background:${d.map}"></i>${NAMES[d.name]||d.name}</span>`).join('')}</div></div>
 <div class="info" hidden></div>`
 document.body.append(small,view)
 const g=small.getContext('2d'),full=view.firstElementChild,c=full.getContext('2d'),info=view.querySelector('.info')
 let last=0,drawn=0,city,dirty=true

 function arrow(c,x,y,a,s){
  c.save();c.translate(x,y);c.rotate(a)
  c.beginPath();c.moveTo(0,-s);c.lineTo(s*.7,s*.8);c.lineTo(0,s*.4);c.lineTo(-s*.7,s*.8);c.closePath()
  c.fillStyle='#d6ff3f';c.fill();c.strokeStyle='#07121b';c.lineWidth=2;c.stroke();c.restore()
 }
 // North-up is ahead of the start (negative Z). The radar turns with the view.
 function radar(){
  const {x,z}=player.p,k=1.15,yaw=player.yaw
  g.clearRect(0,0,240,240)
  g.save();g.beginPath();g.arc(120,120,118,0,7);g.clip()
  g.fillStyle='#0b1520cc';g.fillRect(0,0,240,240)
  g.translate(120,120);g.rotate(yaw);g.scale(k,k);g.translate(-x,-z)
  for(const chunk of loaded.values())for(const c of chunk.cells){
   g.fillStyle=c.park?'#35502c':c.district.map
   g.fillRect(c.x-c.w/2,c.z-c.d/2,c.w,c.d)
  }
  g.fillStyle=districts[0].map
  for(const [a,b] of ROUTE)g.fillRect(-7,a,14,b-a)
  g.fillStyle='#ffd23d'
  for(const s of sites)g.fillRect(s.x0,s.z0,s.x1-s.x0,s.z1-s.z0)
  g.restore()
  // Shelters; the ones outside the radar stick to its rim.
  let near
  spots.forEach((h,i)=>{
   const dx=(h.x-x)*k,dz=(h.z-z)*k,d=Math.hypot(dx,dz),done=visited.has(i)
   if(d>110&&(done||near&&near.d<d))return
   const s=Math.min(1,110/d),cos=Math.cos(yaw),sin=Math.sin(yaw)
   const p={d,x:120+(dx*cos-dz*sin)*s,y:120+(dx*sin+dz*cos)*s,done}
   if(d>110)near=p;else dot(p)
  })
  if(near)dot(near)
  // Towers, cases and drops; a drop or the closest sleeping tower waits on the rim.
  const marks=(hooks.marks?.()||[]).map(m=>({...m,d:Math.hypot(m.x-x,m.z-z)*k}))
  const asleep=marks.filter(m=>m.kind==='tower'&&m.color==='#ffffff').sort((a,b)=>a.d-b.d)[0]
  for(const m of marks){
   if(m.d>110&&m!==asleep&&m.kind!=='drop')continue
   const dx=(m.x-x)*k,dz=(m.z-z)*k,s=Math.min(1,106/m.d),cos=Math.cos(yaw),sin=Math.sin(yaw)
   const px=120+(dx*cos-dz*sin)*s,py=120+(dx*sin+dz*cos)*s
   g.beginPath()
   if(m.kind==='tower'){g.moveTo(px,py-11);g.lineTo(px+9,py+7);g.lineTo(px-9,py+7);g.closePath()}
   else g.rect(px-6,py-5,12,10)
   g.fillStyle=m.color;g.fill();g.strokeStyle='#07121b';g.lineWidth=2;g.stroke()
  }
  arrow(g,120,120,0,11)
 }
 function dot(p){
  g.beginPath();g.arc(p.x,p.y,7,0,7);g.fillStyle=p.done?'#35d6a0':'#b16bff';g.fill()
  g.strokeStyle='#fff';g.lineWidth=2;g.stroke()
 }

 // The whole city at one pixel a metre: streets dark, every building its own shape.
 const EDGE=40,W=BOUNDS.x1-BOUNDS.x0+EDGE*2,H=BOUNDS.z1-BOUNDS.z0+EDGE*2,X0=BOUNDS.x0-EDGE,Z0=BOUNDS.z0-EDGE
 function paint(){
  city=document.createElement('canvas');city.width=W;city.height=H
  const b=city.getContext('2d');b.translate(-X0,-Z0)
  b.fillStyle='#1d2a36';b.fillRect(X0,Z0,W,H)
  for(let i=-41;i<=41;i++)for(let j=-38;j<=38;j++){
   const o=cell(i,j)
   if(!o)continue
   b.fillStyle=o.park?'#3f6b34':o.district.map
   b.fillRect(o.x-o.w/2,o.z-o.d/2,o.w,o.d)
   if(o.park){b.fillStyle='#6f9b4a';for(const [u,v] of [[-4,-5],[5,2],[-3,6]]){b.beginPath();b.arc(o.x+u,o.z+v,2.6,0,7);b.fill()}}
   else if(o.y>=6){b.fillStyle='#ffffff30';b.fillRect(o.x-o.w/2+3,o.z-o.d/2+3,o.w-6,o.d-6)}
  }
  b.fillStyle=districts[0].map
  for(const [a,z] of ROUTE)b.fillRect(-7,a,14,z-a)
  b.fillStyle='#05070b';b.beginPath();b.arc(0,24,9,0,7);b.fill()
 }

 // What is on screen: the point in the middle and pixels per metre.
 let cx=0,cz=0,k=1,w=390,h=700,dpr=1,labels=[],hits=[]
 const fit=()=>Math.min(w/W,(h-170)/H),CLOSE=6
 function clamp(){
  k=Math.max(fit(),Math.min(CLOSE,k))
  cx=Math.max(BOUNDS.x0,Math.min(BOUNDS.x1,cx));cz=Math.max(BOUNDS.z0,Math.min(BOUNDS.z1,cz))
 }
 const X=x=>w/2+(x-cx)*k,Y=z=>h/2+(z-cz)*k
 // A name tag that moves out of the way of the ones already placed.
 function tag(text,x,y,gap,color,size=12){
  c.font=`700 ${size}px sans-serif`
  const tw=c.measureText(text).width+12,th=size+8
  const tries=[[x-tw/2,y+gap],[x-tw/2,y-gap-th],[x+gap,y-th/2],[x-gap-tw,y-th/2],[x-tw/2,y+gap+th+3],[x-tw/2,y-gap-th*2-3]]
  const free=([a,b])=>!labels.some(o=>a<o.x+o.w&&a+tw>o.x&&b<o.y+o.h&&b+th>o.y)
  const [a,b]=tries.find(free)||tries[0]
  labels.push({x:a,y:b,w:tw,h:th})
  c.fillStyle='#07121be0';c.beginPath();c.roundRect?c.roundRect(a,b,tw,th,6):c.rect(a,b,tw,th);c.fill()
  c.fillStyle=color;c.textAlign='center';c.textBaseline='middle';c.fillText(text,a+tw/2,b+th/2+1)
  return {x:a,y:b,w:tw,h:th}
 }
 function circle(x,y,r,fill){c.beginPath();c.arc(x,y,r,0,7);c.fillStyle=fill;c.fill();c.lineWidth=1.5;c.strokeStyle='#fff';c.stroke()}
 function draw(){
  dirty=false;drawn=performance.now()
  dpr=Math.min(2,devicePixelRatio||1);w=innerWidth;h=innerHeight
  if(full.width!==Math.round(w*dpr)||full.height!==Math.round(h*dpr)){full.width=Math.round(w*dpr);full.height=Math.round(h*dpr)}
  if(!city)paint()
  clamp();labels=[];hits=[]
  c.setTransform(dpr,0,0,dpr,0,0)
  c.fillStyle='#050b12';c.fillRect(0,0,w,h)
  c.imageSmoothingEnabled=k<1.5
  c.drawImage(city,X(X0),Y(Z0),W*k,H*k)
  // District names while there is room for them.
  if(k>.42&&k<2.2){
   c.font='800 16px sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillStyle='#ffffff8c'
   for(let a=-5;a<=5;a++)for(let b=-5;b<=5;b++){
    const x=a*240-12,z=b*260-100
    if(x<BOUNDS.x0||x>BOUNDS.x1||z<BOUNDS.z0||z>BOUNDS.z1||X(x)<-60||X(x)>w+60||Y(z)<-20||Y(z)>h+20)continue
    const name=districtAt(x,z).name;c.fillText(NAMES[name]||name,X(x),Y(z))
   }
  }
  // Keep names clear of the arrow.
  const px=X(player.p.x),py=Y(player.p.z)
  labels.push({x:px-16,y:py-16,w:32,h:32})
  for(const s of sites){
   const x=X(s.x0),y=Y(s.z0),sw=Math.max(14,(s.x1-s.x0)*k),sh=Math.max(14,(s.z1-s.z0)*k),mx=X(s.x),my=Y(s.z)
   c.fillStyle='#ffd23dd8';c.fillRect(mx-sw/2,my-sh/2,sw,sh);c.lineWidth=2;c.strokeStyle='#5a3d00';c.strokeRect(mx-sw/2,my-sh/2,sw,sh)
   hits.push({s,x:mx-Math.max(sw,44)/2,y:my-Math.max(sh,44)/2,w:Math.max(sw,44),h:Math.max(sh,44)})
  }
  // Wind towers, antibody cases and supply drops.
  for(const m of hooks.marks?.()||[]){
   const x=X(m.x),y=Y(m.z),s=m.kind==='tower'?9:5
   if(x<-12||x>w+12||y<-12||y>h+12)continue
   if(m.kind==='tower'){c.beginPath();c.moveTo(x,y-s);c.lineTo(x+s,y+s*.8);c.lineTo(x-s,y+s*.8);c.closePath();c.fillStyle=m.color;c.fill();c.lineWidth=2;c.strokeStyle='#07121b';c.stroke()}
   else circle(x,y,s,m.color)
  }
  // Shelters.
  const r=Math.max(3,Math.min(10,k*7))
  spots.forEach((s,i)=>{
   const x=X(s.x),y=Y(s.z)
   if(x<-12||x>w+12||y<-12||y>h+12)return
   circle(x,y,r,visited.has(i)?'#35d6a0':'#9b4dff')
   if(r>5){c.fillStyle='#fff';c.fillRect(x-r*.55,y-r*.16,r*1.1,r*.32);c.fillRect(x-r*.16,y-r*.55,r*.32,r*1.1)}
  })
  // The player's own houses, one mark for each cluster.
  const homes=[]
  for(const p of hooks.homes?.()||[]){const x=p.i*3,z=p.k*3;if(!homes.some(o=>Math.hypot(o.x-x,o.z-z)<30))homes.push({x,z})}
  for(const o of homes){
   const x=X(o.x),y=Y(o.z)
   c.fillStyle='#4db8ff';c.strokeStyle='#fff';c.lineWidth=2;c.beginPath();c.moveTo(x,y-10);c.lineTo(x+10,y-1);c.lineTo(x+7,y-1);c.lineTo(x+7,y+8);c.lineTo(x-7,y+8);c.lineTo(x-7,y-1);c.lineTo(x-10,y-1);c.closePath();c.fill();c.stroke()
   tag('自分の家',x,y,11,'#9bd8ff',11)
  }
  const errand=hooks.errand?.()
  for(const s of sites){
   const mine=errand&&errand.place===s.name
   const box=tag(`${mine?'！依頼　':''}${s.name}　${s.pop}人`,X(s.x),Y(s.z),Math.max(9,(s.z1-s.z0)*k/2+3),mine?'#ff9b6b':'#ffe27a')
   hits.push({s,...box})
  }
  if(k>.5)tag('大穴',X(0),Y(24),Math.max(6,9*k),'#c7b3ff',11)
  // Where the runner is.
  c.beginPath();c.arc(px,py,17,0,7);c.fillStyle='#d6ff3f30';c.fill();c.lineWidth=2;c.strokeStyle='#d6ff3f';c.stroke()
  arrow(c,px,py,-player.yaw,13)
  tag('現在地',px,py,19,'#d6ff3f')
  // North and a length to judge distance by.
  c.fillStyle='#07121bd0';c.fillRect(10,62,38,40);c.fillStyle='#fff';c.font='700 12px sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText('北',29,73);c.fillText('▲',29,90)
  const metres=[20,50,100,200,500,1000].find(m=>m*k>=55)||1000,len=metres*k
  c.fillStyle='#07121bd0';c.fillRect(54,62,len+16,30);c.fillStyle='#fff';c.fillRect(62,81,len,3);c.fillRect(62,77,2,11);c.fillRect(60+len,77,2,11);c.fillText(metres+'m',62+len/2,70)
 }

 function card(s){
  info.hidden=!s
  if(!s)return
  info.innerHTML=`<div><b>${s.name}</b><small>${s.kind}　人口 ${s.pop}人　ここから ${Math.round(Math.hypot(s.x-player.p.x,s.z-player.p.z))}m</small></div><button type="button" data-map="go:${s.id}">行く</button><button type="button" data-map="shut">閉じる</button>`
 }
 function zoom(factor,x=w/2,y=h/2){
  const before=k;k=Math.max(fit(),Math.min(CLOSE,k*factor))
  // Keep the point under the fingers where it is.
  cx+=(x-w/2)*(1/before-1/k);cz+=(y-h/2)*(1/before-1/k)
  dirty=true
 }
 const mine=()=>{cx=player.p.x;cz=player.p.z;k=1.1;dirty=true}
 function open(){
  if(!isOpen()||!view.hidden)return
  view.hidden=false;w=innerWidth;h=innerHeight;document.body.classList.add('mapping');fingers.clear();card();mine();hooks.opened?.();draw()
 }
 function close(){
  if(view.hidden)return
  view.hidden=true;document.body.classList.remove('mapping');fingers.clear();hooks.closed?.()
 }
 const toggle=()=>view.hidden?open():close()

 const fingers=new Map()
 let travel=0,pinched=false
 const spread=()=>{const [a,b]=[...fingers.values()];return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.hypot(a.x-b.x,a.y-b.y)}}
 full.addEventListener('pointerdown',e=>{
  e.preventDefault();e.stopPropagation()
  if(!fingers.size){travel=0;pinched=false}
  fingers.set(e.pointerId,{x:e.clientX,y:e.clientY})
  try{full.setPointerCapture(e.pointerId)}catch{}
 })
 full.addEventListener('pointermove',e=>{
  const f=fingers.get(e.pointerId)
  if(!f)return
  e.preventDefault()
  const before=fingers.size>1?spread():{...f}
  travel+=Math.hypot(e.clientX-f.x,e.clientY-f.y)
  f.x=e.clientX;f.y=e.clientY
  const after=fingers.size>1?spread():f
  if(fingers.size>1){pinched=true;if(before.d>10&&after.d>10)zoom(after.d/before.d,after.x,after.y)}
  cx-=(after.x-before.x)/k;cz-=(after.y-before.y)/k;dirty=true
  draw()
 })
 function up(e){
  if(!fingers.delete(e.pointerId))return
  // A short touch that did not move picks a settlement.
  if(e.type==='pointerup'&&!fingers.size&&!pinched&&travel<10){
   const hit=hits.find(o=>e.clientX>=o.x&&e.clientX<=o.x+o.w&&e.clientY>=o.y&&e.clientY<=o.y+o.h)
   card(hit?.s)
  }
 }
 full.addEventListener('pointerup',up);full.addEventListener('pointercancel',up)
 full.addEventListener('wheel',e=>{e.preventDefault();zoom(Math.exp(-e.deltaY*.0015),e.clientX,e.clientY);draw()},{passive:false})
 view.addEventListener('pointerdown',e=>e.stopPropagation())
 view.addEventListener('click',e=>{
  const b=e.target.closest('button[data-map]')
  if(!b)return
  const [act,arg]=b.dataset.map.split(':')
  if(act==='close')return close()
  if(act==='go'){if(hooks.go?.(arg))close();return}
  if(act==='shut')return card()
  if(act==='in')zoom(1.6)
  if(act==='out')zoom(1/1.6)
  if(act==='me')mine()
  if(act==='all'){cx=0;cz=0;k=fit()}
  draw()
 })
 // Safari would otherwise zoom the whole page.
 for(const name of ['gesturestart','gesturechange'])document.addEventListener(name,e=>{if(!view.hidden)e.preventDefault()},{passive:false})
 small.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();toggle()})
 addEventListener('keydown',e=>{if(e.code==='KeyM'&&!e.repeat)toggle();if(e.code==='Escape'&&!view.hidden)close()})

 const tick=(now,show)=>{
  small.hidden=!show
  if(!show){close();return}
  if(!view.hidden){if(dirty||now-drawn>600)draw();return}
  if(now-last<100)return
  last=now;radar()
 }
 Object.defineProperty(tick,'isOpen',{get:()=>!view.hidden})
 return Object.assign(tick,{open,close,view:()=>({x:cx,z:cz,k,fit:fit()})})
}
