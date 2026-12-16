import * as T from 'three'
import {V,box,rod,cone,rock,orb,matte,ice,gold,mesh,link,group} from './deep-forms'

export function diver(scene){
 const body=group(scene),chest=group(body,0,.89,0)
 const navy=matte(0x20313e),leather=matte(0x4b3023),cloth=matte(0xc2c3b2),trim=matte(0xd6903c),orange=matte(0xfc4926)
 for(const m of [cloth,orange,navy,trim])m.emissive.copy(m.color).multiplyScalar(.19)
 mesh(chest,orb,navy,0,.25,0,.259,.38,.17)
 mesh(chest,orb,cloth,0,.48,0,.324,.18,.21)
 mesh(chest,rock,cloth,0,.731,0,.216,.248,.224)
 mesh(chest,orb,navy,0,.71,-.118,.19,.172,.142)
 mesh(chest,orb,orange,0,.552,0,.255,.086,.23)
 mesh(chest,box,leather,0,.285,.156,.33,.43,.185)
 for(const s of [-1,1])mesh(chest,box,trim,s*.123,.285,.258,.034,.44,.035)
 mesh(chest,rod,navy,0,.305,.26,.118,.05,.118,Math.PI/2)
 mesh(chest,rod,ice,0,.305,.29,.066,.05,.066,Math.PI/2)
 for(let i of [-1,1]){
  mesh(chest,box,leather,i*.22,.12,.12,.115,.128,.212)
  mesh(chest,box,trim,i*.22,.143,.226,.057,.029,.02)
  mesh(chest,rod,trim,i*.165,.75,.092,.076,.083,.076,0,0,Math.PI/2)
 }
 const scarf=[],joints=[]
 let prev=group(chest,-.15,.57,.18)
 for(let k=0;k<7;k++){
  const g=group(prev,0,0,k?.136:0)
  mesh(g,box,orange,0,0,.067,.122-k*.007,.026,.14)
  if(k===5)mesh(g,box,gold,0,0,.071,.104,.029,.021)
  scarf.push(g);prev=g
 }
 for(const s of [-1,1]){
  const arm=group(chest,s*.28,.433,0),elbow=group(arm,0,-.323,0)
  const hip=group(body,s*.127,.95,0),knee=group(hip,0,-.435,0)
  mesh(arm,orb,cloth,0,-.15,0,.1,.219,.106)
  mesh(elbow,orb,navy,0,-.17,0,.088,.211,.091)
  mesh(elbow,rod,trim,0,-.236,0,.09,.044,.09)
  mesh(elbow,orb,leather,0,-.346,0,.084,.102,.1)
  mesh(hip,orb,navy,0,-.18,0,.131,.282,.128)
  mesh(hip,rod,leather,0,-.26,0,.137,.061,.137)
  mesh(knee,orb,navy,0,-.2,0,.097,.27,.102)
  mesh(knee,orb,leather,0,-.422,-.056,.107,.105,.184)
  mesh(knee,rod,trim,0,-.231,0,.099,.048,.099)
  joints.push({s,arm,elbow,hip,knee})
 }
 const glider=group(body,0,2.41,0)
 const teal=matte(0x128f94)
 teal.emissive.set(0x075057)
 for(const s of [-1,1]){
  for(let k=0;k<7;k++){
   const wing=group(glider,0,-.027*(k-3)**2,.46-k*.173)
   const l=2.32-.094*(k-4)**2
   mesh(wing,box,k===0||k===6?trim:teal,s*l*.5,.17,0,l,.07,.205,0,.05*s,s*.18)
   mesh(wing,orb,k%2===0?gold:ice,s*l,.17+l*.09,-.05*l,.07,.055,.1)
  }
  for(let j=1;j<=3;j++){
   link(glider,new V(.08*s,.09,0),new V(s*(1.4+j*.18),.38,.35-j*.23),.017,trim)
  }
  link(glider,new V(s*.45,-.54,0),new V(s*1.56,.23,0),.033,trim)
 }
 link(glider,new V(-.65,-.55,0),new V(.65,-.55,0),.04,navy)
 return {body,pose(p,t,strike){
  const flying=!p.ground&&!p.climbing,open=p.glide
  const walk=p.ground?Math.min(1,Math.hypot(p.v.x,p.v.z)/5):0
  const swing=Math.sin(p.stride)
  body.position.copy(p.p);body.rotation.y=p.yaw
  chest.rotation.x=p.slide?-.68:flying&&!open?-.86:-.12
  chest.rotation.z=strike?.25:walk*swing*.045
  chest.position.y=p.slide?.49:.89+Math.abs(swing)*.049*walk
  glider.visible=open;glider.rotation.z=.055*Math.sin(t*3)
  for(const [i,g] of scarf.entries()){
   g.rotation.x=i===0?(flying?-.35:.94-walk*.76):.05*Math.sin(8*t-i)
   g.rotation.y=i===0?-.44:.137*Math.cos(7*t-i)
  }
  for(const {s,arm,elbow,hip,knee} of joints){
   const phase=s*swing
   hip.rotation.x=p.slide?1.22:p.climbing?.72+.69*phase:flying?-.42+s*.2:phase*walk*.79
   knee.rotation.x=flying?-.65:-.12-Math.max(0,-phase)*walk*.88
   arm.rotation.z=s*(open?2.95:flying?1.34:.18)
   arm.rotation.x=p.climbing?2.36+phase*.65:strike&&s===1?1.9:open?.16:phase*walk*-.61
   elbow.rotation.x=open?.14:flying?.32:.45+walk*.58
  }
 }}
}
