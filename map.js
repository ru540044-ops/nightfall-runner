// Corner radar, and a full city map on tap (or the M key).
import {loaded,districtAt,districts,BOUNDS} from './world'

export function cityMap(player,spots,visited,isOpen,sites=[]){
 const small=document.createElement('canvas'),full=document.createElement('canvas')
 small.id='radar';full.id='citymap';full.hidden=true
 small.width=small.height=240
 document.body.append(small,full)
 const g=small.getContext('2d')
 let last=0,base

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
  // Original route roofs.
  g.fillStyle=districts[0].map
  for(const [a,b] of [[-5,11],[-21,-8],[-40,-25],[-92,-55],[-140,-120],[-158,-143],[-190,-172],[-218,-193]])g.fillRect(-7,a,14,b-a)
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
  arrow(g,120,120,0,11)
 }
 function dot(p){
  g.beginPath();g.arc(p.x,p.y,7,0,7);g.fillStyle=p.done?'#35d6a0':'#b16bff';g.fill()
  g.strokeStyle='#fff';g.lineWidth=2;g.stroke()
 }

 function whole(){
  const dpr=Math.min(2,devicePixelRatio),w=innerWidth*dpr,h=innerHeight*dpr
  full.width=w;full.height=h
  const c=full.getContext('2d'),side=Math.min(w,h)*.86,k=side/(BOUNDS.x1-BOUNDS.x0),ox=(w-side)/2,oy=(h-side)/2
  c.fillStyle='#050b12ee';c.fillRect(0,0,w,h)
  if(!base){
   base=document.createElement('canvas');base.width=base.height=500
   const b=base.getContext('2d')
   for(let i=0;i<125;i++)for(let j=0;j<125;j++){
    const d=districtAt(BOUNDS.x0+i*16,BOUNDS.z0+j*16)
    b.fillStyle=d.map;b.fillRect(i*4,j*4,4,4)
   }
   b.strokeStyle='#07121b55';b.lineWidth=1
   for(let n=0;n<500;n+=6){b.beginPath();b.moveTo(n,0);b.lineTo(n,500);b.moveTo(0,n);b.lineTo(500,n);b.stroke()}
  }
  c.drawImage(base,ox,oy,side,side)
  const X=x=>ox+(x-BOUNDS.x0)*k,Y=z=>oy+(z-BOUNDS.z0)*k
  spots.forEach((s,i)=>{
   c.beginPath();c.arc(X(s.x),Y(s.z),3.2*dpr,0,7);c.fillStyle=visited.has(i)?'#35d6a0':'#c58cff';c.fill()
   c.strokeStyle='#fff';c.lineWidth=dpr;c.stroke()
  })
  c.font=`700 ${10*dpr}px sans-serif`;c.textAlign='center'
  for(const s of sites){
   const size=(5+s.pop/12)*dpr
   c.fillStyle='#ffd23d';c.fillRect(X(s.x)-size/2,Y(s.z)-size/2,size,size);c.strokeStyle='#07121b';c.lineWidth=dpr;c.strokeRect(X(s.x)-size/2,Y(s.z)-size/2,size,size)
   c.lineWidth=3*dpr;const ly=s.id==='fort'?Y(s.z)+size/2+11*dpr:Y(s.z)-size/2-3*dpr
   c.strokeText(`${s.name} ${s.pop}人`,X(s.x),ly);c.fillStyle='#fff3b8';c.fillText(`${s.name} ${s.pop}人`,X(s.x),ly)
  }
  arrow(c,X(player.p.x),Y(player.p.z),-player.yaw,8*dpr)
  c.font=`600 ${11*dpr}px Rajdhani,sans-serif`;c.textAlign='left';c.fillStyle='#dbeaff'
  // The legend sits beside the map, or above it on an upright screen.
  const lx=h>w?ox:8*dpr,ly=h>w?oy-20*dpr*districts.length-8*dpr:oy
  districts.forEach((d,n)=>{
   const y=ly+20*dpr*n+14*dpr
   c.fillStyle=d.map;c.fillRect(lx,y-9*dpr,10*dpr,10*dpr);c.fillStyle='#dbeaff';c.fillText(d.name,lx+14*dpr,y)
  })
  c.textAlign='center';c.fillText(`UV ${visited.size} / ${spots.length}   •   TAP TO CLOSE`,w/2,oy+side+Math.min(16*dpr,oy-2))
 }
 const toggle=()=>{
  if(!full.hidden){full.hidden=true;return}
  if(isOpen()){whole();full.hidden=false}
 }
 for(const e of [small,full])e.addEventListener('pointerdown',ev=>{ev.preventDefault();ev.stopPropagation();toggle()})
 addEventListener('keydown',e=>{if(e.code==='KeyM'&&!e.repeat)toggle()})
 return (now,show)=>{
  small.hidden=!show
  if(!show){full.hidden=true;return}
  if(now-last<100)return
  last=now;radar()
 }
}
