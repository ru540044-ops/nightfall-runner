import * as T from 'three'
export const V=T.Vector3,TAU=Math.PI*2,up=new V(0,1,0)
export const box=new T.BoxGeometry(),gem=new T.IcosahedronGeometry(1,0),rock=new T.DodecahedronGeometry(1,0),orb=new T.SphereGeometry(1,12,9),rod=new T.CylinderGeometry(1,1,1,9),cone=new T.CylinderGeometry(.12,1,1,8)
export const glow=color=>new T.MeshBasicMaterial({color:new T.Color(color).multiplyScalar(3)})
export const matte=color=>new T.MeshPhongMaterial({color,specular:0x10151a,shininess:14})
export const gold=glow(0xffb846),ice=glow(0x77efff),red=glow(0xff143a)
export const cyan=glow(0x1c8a97)
let seed=46732
export function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
export function group(parent,x=0,y=0,z=0){
 const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g
}
export function mesh(parent,geometry,m,x,y,z,w,h,d,rx=0,ry=0,rz=0){
 const a=new T.Mesh(geometry,m)
 a.position.set(x,y,z);a.scale.set(w,h,d);a.rotation.set(rx,ry,rz);parent.add(a);return a
}
export function link(parent,a,b,r,m,g=rod){
 const dir=b.clone().sub(a),p=a.clone().lerp(b,.5)
 const obj=mesh(parent,g,m,...p,r,dir.length(),r)
 obj.quaternion.setFromUnitVectors(up,dir.normalize());return obj
}
export function strand(parent,m,r,points){
 const geometry=new T.TubeGeometry(new T.CatmullRomCurve3(points),points.length*4,r,6,false)
 const tube=new T.Mesh(geometry,m);parent.add(tube);return tube
}
export function surface(color){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=512
 const c=canvas.getContext('2d')
 c.fillStyle='#888';c.fillRect(0,0,512,512)
 for(let size=4;size<=512;size*=2){
  const layer=document.createElement('canvas');layer.width=layer.height=size
  const l=layer.getContext('2d'),data=l.createImageData(size,size)
  for(let i=0;i<data.data.length;i+=4){
   data.data.fill(rand()*255,i,i+3);data.data[i+3]=255
  }
  l.putImageData(data,0,0);c.globalAlpha=size===512?.165:.24;c.drawImage(layer,0,0,512,512)
 }
 for(let i=0;i<50;i++){
  c.beginPath();let x=rand()*512,y=rand()*512
  c.moveTo(x,y)
  for(let k=0;k<18;k++)c.lineTo(x+=rand()*12-4,y+=rand()*12-6)
  c.strokeStyle='#1a1919';c.lineWidth=1+rand()*2;c.stroke()
 }
 const t=new T.CanvasTexture(canvas);t.wrapS=t.wrapT=T.RepeatWrapping
 return new T.MeshPhongMaterial({color,map:t,bumpMap:t,bumpScale:.16,specular:0x233039,shininess:12,side:T.DoubleSide})
}
// Batch only rigid props. Preserve rig joints and independently animated objects.
export function batch(src,parent){
 src.updateWorldMatrix(true,true)
 const groups=new Map()
 src.traverse(o=>{
  if(!o.isMesh)return
  // Split by sector so that far sectors are culled.
  const e=o.matrixWorld.elements
  const key=o.material.uuid+o.geometry.uuid+Math.floor(e[12]/64)+','+Math.floor(e[14]/64)
  if(!groups.has(key))groups.set(key,[])
  groups.get(key).push(o)
 })
 for(const list of groups.values()){
  const {geometry,material}=list[0],m=new T.InstancedMesh(geometry,material,list.length)
  list.forEach((o,i)=>m.setMatrixAt(i,o.matrixWorld))
  parent.add(m)
 }
 src.clear()
}
