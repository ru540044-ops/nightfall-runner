import * as T from 'three'
import {blocks} from './city'

const {smoothstep}=T.MathUtils
// Draw the player's glove and a fictional, illuminated scrapyard club in camera space.
function prop(camera){
 const arm=new T.Group(),club=new T.Group()
 arm.add(club);camera.add(arm)
 const dark=new T.MeshStandardMaterial({color:0x262324,roughness:.66})
 const fabric=new T.MeshStandardMaterial({color:0x384451,roughness:.88})
 const alloy=new T.MeshStandardMaterial({color:0x928376,metalness:.68,roughness:.37})
 const worn=new T.MeshStandardMaterial({color:0x824321,metalness:.47,roughness:.62})
 const amber=new T.MeshStandardMaterial({color:0xfeba36,emissive:0xff8611,emissiveIntensity:1.38})
 // The camera light is mounted ahead of the glove. Only world lighting
 // and reflections should illuminate the first-person model.
 for(const material of [dark,fabric,alloy,worn,amber]){
  material.onBeforeCompile=shader=>{
   shader.fragmentShader=shader.fragmentShader.replace('#include <lights_fragment_begin>',
    T.ShaderChunk.lights_fragment_begin.replace('getSpotLightInfo( spotLight, geometryPosition, directLight );','getSpotLightInfo( spotLight, geometryPosition, directLight ); directLight.color *= 0.025;'))
  }
 }
 const oval=new T.SphereGeometry(1,12,9)
 function add(parent,g,m,x,y,z){
  const mesh=new T.Mesh(g,m)
  mesh.position.set(x,y,z)
  parent.add(mesh);return mesh
 }
 function band(y,r,h,m){
  return add(club,new T.CylinderGeometry(r,r,h,16),m,0,y,0)
 }
 const sleeve=add(arm,oval,fabric,.067,-.085,.165)
 sleeve.scale.set(.074,.075,.254);sleeve.rotation.set(.48,.34,0)
 add(arm,oval,dark,0,0,0).scale.set(.072,.08,.058)
 for(let i=0;i<4;i++){
  const finger=add(arm,oval,i===0?fabric:dark,-.022,i*.033-.046,-.032)
  finger.scale.set(.055,.019,.034)
 }
 add(arm,oval,fabric,-.046,.034,.008).scale.set(.034,.035,.055)
 band(.245,.028,.72,worn)
 for(let i=0;i<11;i++)band(-.114+i*.021,.031,.019,dark)
 band(.379,.03,.348,alloy)
 for(const y of [-.123,.118,.19,.485,.58,.62])band(y,.038,.024,dark)
 for(const y of [.139,.464,.6])band(y,.037,.014,amber)
 band(.533,.041,.075,worn)
 for(let j=0;j<6;j++){
  const a=j*Math.PI/3
  add(club,oval,alloy,Math.sin(a)*.041,.53,Math.cos(a)*.041).scale.setScalar(.007)
 }
 return function pose(t,show,phase){
  arm.visible=show
  if(!show)return
  const wind=smoothstep(t,0,.105),strike=smoothstep(t,.105,.24),back=smoothstep(t,.265,.51)
  const arc=strike-back,guard=wind-back
  arm.position.set(.34+.09*guard-.32*arc,-.32+.12*guard-.076*arc+.009*Math.sin(phase),-.44-.16*arc)
  club.rotation.set(-.63-.29*arc,0,-.37-.7*guard+2.73*arc)
 }
}

function spray(scene){
 const pool=[],q=new T.Object3D(),axis=new T.Vector3(0,1,0)
 for(const spark of [false,true]){
  const n=spark?15:32
  const material=spark?new T.MeshBasicMaterial({color:new T.Color(6,2,.23)}):new T.MeshStandardMaterial({color:0x76090b,emissive:0x400304,roughness:.72})
  const mesh=new T.InstancedMesh(new T.IcosahedronGeometry(1,1),material,n)
  mesh.count=0;mesh.frustumCulled=false;scene.add(mesh)
  pool.push({spark,mesh,parts:Array.from({length:n},()=>({p:new T.Vector3(),v:new T.Vector3(),life:0}))})
 }
 function burst(origin){
  for(const {spark,parts} of pool)for(const a of parts){
   a.p.copy(origin)
   a.v.set(Math.random()*2-1,Math.random()*1.5-.42,Math.random()*.72-.18).multiplyScalar(spark?5:3)
   a.life=.2+Math.random()*.31
   a.r=spark?.006:.005+Math.random()*.015
   a.p.addScaledVector(a.v,.045+Math.random()*.059)
  }
 }
 function tick(dt){
  for(const {mesh,spark,parts} of pool){
   mesh.count=0
   for(const a of parts){
    a.life-=dt
    if(a.life<=0)continue
    a.v.y-=dt*11;a.p.addScaledVector(a.v,dt)
    q.position.copy(a.p)
    q.quaternion.setFromUnitVectors(axis,a.v.clone().normalize())
    q.scale.set(a.r,a.r*(spark?7:1.85),a.r).multiplyScalar(Math.min(1,a.life*8))
    q.updateMatrix()
    mesh.setMatrixAt(mesh.count++,q.matrix)
   }
   mesh.instanceMatrix.needsUpdate=true
  }
 }
 return {tick,burst}
}

function clearPath(a,b){
 const ray=new T.Ray(a,b.clone().sub(a).normalize()),box=new T.Box3(),point=new T.Vector3()
 for(const o of blocks){
  if(o.Y<=Math.min(a.y,b.y)||o.z>Math.max(a.z,b.z)||o.Z<Math.min(a.z,b.z))continue
  box.min.set(o.x,o.y,o.z);box.max.set(o.X,o.Y,o.Z)
  if(ray.intersectBox(box,point)&&point.distanceTo(a)<a.distanceTo(b))return false
 }
 return true
}

export function combat(scene,camera,crowd,player,sound){
 const pose=prop(camera),fx=spray(scene)
 let t=1,freeze=0,flash=0,queue=0,readied=0
 function request(){queue=.18}
 function tick(dt,safe){
  const held=Math.min(freeze,dt)
  freeze-=held;dt-=held
  flash=Math.max(0,flash-dt);readied=Math.max(0,readied-dt)
  const blocked=player.climb||player.ride||player.tumble||safe
  if(queue>0&&!blocked&&t>=.51&&player.energy>=.135){
   player.energy-=.135;t=queue=0;readied=2.3
   sound(210,49,.21,.085)
  }
  queue=Math.max(0,queue-dt)
  const before=t;t+=dt
  if(!blocked&&before<.184&&t>=.184){
   const front=new T.Vector3(-Math.sin(player.yaw),0,-Math.cos(player.yaw))
   const source=player.p.clone();source.y+=player.height*.8
   let best,score=Infinity
   for(const foe of crowd.agents){
    if(foe.dead||Math.abs(foe.p.y-player.p.y)>1.45)continue
    const diff=foe.p.clone().sub(player.p),d=diff.length()
    if(d>2.45)continue
    const facing=diff.normalize().dot(front)
    if(facing<.43||d-facing>score)continue
    const center=foe.p.clone();center.y+=1.28
    if(!clearPath(source,center))continue
    best=foe;score=d-facing
   }
   if(best){
    best.stun=.65;best.hp--
    best.dead=best.hp<=0
    best.kick.copy(front).multiplyScalar(3.3)
    freeze=.068;flash=.18;t=.184
    const center=best.p.clone().addScaledVector(front,-.18)
    center.y+=1.38
    fx.burst(center)
    sound(146,28,.16,.38);sound(880,290,.095,.065)
   }
  }
  fx.tick(dt)
  document.querySelector('#dot').classList.toggle('hit',flash>.065)
  return dt
 }
 function draw(){
  const free=!player.deep&&!player.ride&&!player.climb&&!player.tumble
  pose(t,free&&(readied>0||crowd.agents.some(a=>!a.dead&&a.p.distanceTo(player.p)<4.7)),player.stride)
  camera.rotation.z+=flash*.26
  camera.rotation.x-=flash*.16
 }
 function reset(){document.querySelector('#dot').classList.remove('hit');queue=freeze=flash=readied=0;t=1;fx.tick(1);pose(1,false,0)}
 return {tick,request,draw,reset,get frozen(){return freeze>0},get swinging(){return t<.5}}
}
