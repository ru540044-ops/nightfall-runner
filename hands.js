import * as T from 'three'
export function gloves(camera){
 const leather=new T.MeshStandardMaterial({color:0x292521,roughness:.63})
 const webbing=new T.MeshStandardMaterial({color:0x383631})
 const sleeve=new T.MeshStandardMaterial({color:0x202e35})
 const trim=new T.MeshStandardMaterial({color:0xb47a1e})
 const pairs=[]
 const shape=new T.SphereGeometry(1,14,10)
 for(const s of [-1,1]){
  const hand=new T.Group()
  camera.add(hand)
  function pad(m,x,y,z,w,h,d,rx=0,ry=0){
   const mesh=new T.Mesh(shape,m)
   mesh.receiveShadow=true;mesh.position.set(s*x,y,z);mesh.scale.set(w,h,d)
   mesh.rotation.set(rx,s*ry,0);hand.add(mesh)
  }
  pad(sleeve,.053,-.069,.17,.066,.069,.185,.4,.29)
  for(let i=0;i<5;i++)pad(i===2?trim:leather,.009+i*.006,-.025-i*.006,.027+i*.014,.061,.057,.02,.4,.29)
  pad(leather,0,0,-.039,.057,.033,.082)
  pad(webbing,0,.021,-.045,.05,.015,.052)
  for(let j=0;j<3;j++)pad(leather,0,.035,-.026-j*.012,.038,.004,.004)
  for(let i=0;i<4;i++){
   const x=(i-1.5)*.025,l=[.048,.053,.048,.038][i]
   pad(leather,x,.022,-.081,.014,.013,.023)
   pad(webbing,x*1.18,0,-.075-l,.013,.014,l,.04,-x*5)
   pad(leather,x*1.38,-.007,-.073-l*1.73,.012,.013,.024,-.46,-x*5)
  }
  pad(leather,-.055,-.014,-.058,.02,.019,.052,-.28,.72)
  pad(webbing,-.084,-.024,-.098,.015,.015,.027,-.14,.38)
  pairs.push({hand,s})
 }
 let reach=0
 return (target,dt,phase)=>{
  reach=T.MathUtils.damp(reach,target,11,dt)
  for(const {hand,s} of pairs){
   hand.visible=reach>.012
   hand.position.set(s*(.32+.022*Math.sin(phase)),.355*reach-.61+.042*s*Math.cos(phase),-.32-.16*reach)
   hand.rotation.set(.31+.19*reach,s*.29,s*.29)
  }
 }
}
