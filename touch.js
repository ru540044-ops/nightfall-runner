export const touch= navigator.maxTouchPoints>0||matchMedia('(pointer:coarse)').matches
const paths={
 KeyG:['Flare','M12 2l2 6 6 4-6 3-2 7-3-7-6-3 6-4z'],
 Strike:['Strike','M5 18l4-4m-3-2 6 6M8 13 17 4l4-1-1 4-9 9M4 17l3 3-2 2-3-3z'],
 Space:['Jump / Mantle','M12 21V4M5 11l7-7 7 7M4 20h3m10 0h3'],
 ShiftLeft:['Sprint','M4 5l7 7-7 7M13 5l7 7-7 7'],
 KeyC:['Slide','M2 21h20M3 17h8l4-5 5 4M11 17l-4-7-4 1M7 10l6 1M7 5a2 2 0 1 0-4 0 2 2 0 1 0 4 0'],
 KeyE:['Zipline','M2 3l20 6M11 6l-2 5m-3-1 7 2M9 11v4l4 4 6-2M5 16l4-1'],
 KeyJ:['Grapple','M4 20 15 9M15 9V4m0 5h5M15 4a6 6 0 0 1 5 5M4 20l1-5m-1 5 5-1'],
 KeyF:['Light / UV','M7 4h10v4l-2 4v9H9v-9L7 8zM7 8h10M12 14v2'],
 Pause:['Pause','M8 5v14M16 5v14']
}
export function controls(player,keys,actions){
 if(!touch)return ()=>{}
 document.body.classList.add('touch')
 const panel=document.createElement('nav')
 panel.innerHTML='<div id="pad"><div></div></div>'+Object.entries(paths).map(([code,[label,path]])=>
  `<button type="button" id="${code}" aria-label="${label}"><svg viewBox="0 0 24 24"><path d="${path}"/></svg></button>`).join('')
 document.body.append(panel)
 const pad=panel.firstElementChild,knob=pad.firstElementChild
 let stick,look,prevX,prevY
 const fingers=new Map()
 let startPress=0
 function center(){
  keys.horizontal=keys.forward=0;knob.style.transform=''
 }
 function move(e){
  if(stick===e.pointerId){
   const r=pad.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2
   const radius=r.width*.34,den=Math.hypot(x,y)<radius*.1?Infinity:Math.max(radius,Math.hypot(x,y))
   keys.horizontal=x/den;keys.forward=-y/den
   knob.style.transform='translate('+radius*x/den+'px,'+radius*y/den+'px)'
  }else if(look===e.pointerId){
   const scale=3.65/Math.min(750,Math.max(390,innerWidth))
   player.yaw-=(e.clientX-prevX)*scale
   player.pitch=Math.max(-1.39,Math.min(1.39,player.pitch-(e.clientY-prevY)*scale))
   prevX=e.clientX;prevY=e.clientY
  }
 }
 function up(e){
  const id=e.pointerId,code=fingers.get(id)
  if(stick===id){stick=null;center()}
  if(look===id)look=null
  fingers.delete(id)
  if(code==='KeyG'&&e.type==='pointerup')actions.flare(performance.now()-startPress>380)
  if(code&&code!=='ShiftLeft'&&code!=='KeyF'&&![...fingers.values()].includes(code)){
   keys[code]=false;document.getElementById(code).classList.remove('pressed')
  }
 }
 document.addEventListener('pointerdown',e=>{
  if(!actions.active()||e.pointerType==='mouse'||e.target.closest('#tools,#gripbar,#piecebar,#housebar,#bag,#talk,#talkbtn,#citymap,#drive,#thrill,#act'))return
  const node=e.target.closest('nav button,#pad')||e.target
  e.preventDefault()
  node.setPointerCapture(e.pointerId)
  if(node===pad){
   if(stick==null){stick=e.pointerId;move(e)}
  }else if(panel.contains(node)){
   const code=node.id
   if(code==='KeyG')startPress=performance.now()
   if(code==='Pause'){actions.pause();return}
   if(code==='KeyF'){actions.flash();return}
   if(code==='KeyJ'){actions.hook();return}
   keys[code]=code==='ShiftLeft'?!keys[code]:true
   node.classList.toggle('pressed',keys[code])
   fingers.set(e.pointerId,code)
   if(code==='Strike')actions.strike()
   if(code==='Space')player.jump=.25
   if(code==="KeyE")player.zipBuffer=.28
   if(code==="KeyC")player.slideBuffer=.25
  }else if(look==null){
   look=e.pointerId;prevX=e.clientX;prevY=e.clientY
  }
 })
 document.addEventListener('pointermove',move)
 for(const type of ['pointerup','pointercancel','lostpointercapture'])document.addEventListener(type,up)
 document.addEventListener('contextmenu',e=>e.preventDefault())
 return ()=>{
  stick=look=null;center();fingers.clear()
  panel.querySelectorAll('.pressed').forEach(b=>b.classList.remove('pressed'))
 }
}
