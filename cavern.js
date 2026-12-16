import * as T from 'three'
import {V,up,box,rod,cone,gem,rock,orb,matte,glow,cyan,red,ice,gold,mesh,link,group,rand,strand,surface,batch,TAU} from './deep-forms'
const {sin,cos,hypot}=Math
export const portals=[[0,4],[-26,-29],[26,-26],[-58,-52],[60,-55],[-60,52],[58,44]]
export const pools=[[6,13,4.9,6.9],[-10,-9,6,4],[16,-14,7,5],[0,-34,9,4],[-31,9,6,5],
 [40,52,8,6],[-55,-8,9,7],[46,-34,10,6],[-28,-60,9,5],[14,-62,7,6]]
export const cliffs=[[-16,6,6,5], [14,2,5,6],[-25,-14,7,5],[29,-8,7,4],[2,-20,6,5],[-9,29,5,6],[23,25,9,8],
 [48,30,9,6],[-52,-32,10,7],[40,-58,8,5],[-60,25,9,8],[55,-10,7,5],[-35,58,10,6],[20,62,8,5],[-8,-52,6,7]]
export function floor(x,z){
 let h=.64*sin(x*.22+z*.08)+.33*cos(z*.36)+.17*cos(x*.63+z*.35)+.12*sin(x*.9-z*.7)
 for(const [i,j,r,k] of cliffs)h+=k*(1-T.MathUtils.smoothstep(hypot(x-i,z-j),r-1,r+.7))
 return h+Math.max(0,Math.max(Math.abs(x),Math.abs(z))-76)*1.95
}
export function depth(x,z){return Math.min(...pools.map(([a,b,r,d])=>hypot((x-a)/r,(z-b)/d)))}
function crust(w,d,n,h){
 const geo=new T.PlaneGeometry(w,d,n,n)
 geo.rotateX(-Math.PI/2)
 const p=geo.attributes.position
 for(let i=0;i<p.count;i++)p.setY(i,h(p.getX(i),p.getZ(i)))
 geo.computeVertexNormals()
 return geo
}
export function world(scene){
 const base=group(scene),outer=group(scene),staticProps=new T.Group()
 const stone=surface(0x647f89),basalt=surface(0x445c6a),soil=surface(0x92a59c),timber=matte(0x543c32)
 soil.map.repeat.set(37,37)
 const ground=new T.Mesh(crust(184,184,256,floor),soil);base.add(ground)
 const roof=new T.Mesh(crust(184,184,96,(x,z)=>24+sin(x*.35)*cos(z*.26)*3),basalt)
 basalt.map.repeat.set(16,16)
 const faces=roof.geometry.index.array,vertices=roof.geometry.attributes.position
 const ids=[]
 for(let i=0;i<faces.length;i+=3){
  let k=faces[i]
  if(hypot(vertices.getX(k),vertices.getZ(k)-26)>10)ids.push(faces[i],faces[i+1],faces[i+2])
 }
 roof.geometry.setIndex(ids);base.add(roof)
 const hazard=new T.ShaderMaterial({
  side:T.DoubleSide,uniforms:{time:{value:0}},
  vertexShader:`varying vec3 pos;varying float dist;
  void main(){pos=position;vec4 view=modelViewMatrix*vec4(position,1.);dist=-view.z;gl_Position=projectionMatrix*view;}`,
  fragmentShader:`varying vec3 pos;varying float dist;uniform float time;
  void main(){vec2 p=pos.xz*2.;float t=time*.65;
   for(int i=0;i<4;i++)p+=.61*vec2(sin(p.y*1.4+t),cos(p.x*1.6-t));
   float eddy=sin(.94*p.y-.35*t)+cos(.71*p.x-.5*t);
   float wave=sin(p.x+p.y*1.25+t)+.42*sin(p.x*3.-t)+.28*sin(p.y*5.+eddy*6.);
   float dark=smoothstep(-.7,1.3,eddy);
   float crack=pow(max(0.,1.-abs(wave)),5.);
   vec3 c=vec3(.045,.002,.012)+vec3(3.3,.009,.055)*(crack+.052*wave*wave)*(.08+.92*dark);
   gl_FragColor=vec4(c*exp(-dist*dist*.0018),1.);
  }`
 })
 for(const [x,z,r,d] of pools){
  
  const verts=[],faces=[]
  for(let j=0;j<=32;j++)for(let i=0;i<72;i++){
   const a=TAU*i/72,f=j/32*(1+.035*sin(9*a)+.05*cos(a*5))
   const u=x+r*f*cos(a),v=z+d*f*sin(a)
   verts.push(u,floor(u,v)+.085,v)
   let id=j*72+i,next=j*72+(i+1)%72
   if(j)faces.push(id,next,id-72,next,next-72,id-72)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.setIndex(faces)
  base.add(new T.Mesh(g,hazard))
 }
 const sea=matte(0x214755),bone=matte(0xb49d79)
 const obstacles=[]
 function fungus(x,z,h){
  const y=floor(x,z),g=group(staticProps,x,y,z),r=h*.32
  mesh(g,cone,stone,0,h*.42,0,.16*h,h*1.1,.16*h,0,rand(),.08)
  mesh(g,rock,sea,0,h*.88,0,r,h*.135,r,0,rand(),.06)
  mesh(g,orb,stone,0,h*.93,0,r*.98,h*.14,r*.98)
  for(let k=0;k<12;k++){
   const a=k*TAU/12,b=.68*r
   link(g,new V(0,h*.76,0),new V(cos(a)*b,h*.836,sin(a)*b),h*.012,cyan)
   if(k%2===0)mesh(g,gem,cyan,cos(a)*b,h*.76,sin(a)*b,.045,.16,.045)
  }
  obstacles.push({x,z,y,r:h*.092,top:h+y})
 }
 for(const p of [[-6,11,8],[8,0,13],[-11,-7,15],[14,18,12],[-12,17,10],[24,-36,16]])fungus(...p)
 for(let i=0;i<38;i++){
  let x=rand()*78-39,z=rand()*78-39
  if(Math.abs(x)>10&&portals.every(([a,b])=>hypot(x-a,z-b)>6))fungus(x,z,5+rand()*13)
 }
 // Outer caverns.
 for(let i=0;i<84;i++){
  const x=rand()*148-74,z=rand()*148-74
  if(Math.max(Math.abs(x),Math.abs(z))>38&&portals.every(([a,b])=>hypot(x-a,z-b)>8))fungus(x,z,6+rand()*14)
 }
 for(let i=0;i<2600;i++){
  const x=rand()*155-77,z=rand()*155-77,r=.06+rand()**4*.46
  mesh(staticProps,rock,stone,x,floor(x,z),z,r,r*.75,r,rand(),rand())
 }
 for(let i=0;i<760;i++){
  const x=rand()*154-77,z=rand()*154-77,y=floor(x,z)
  for(let j=0;j<6;j++)mesh(staticProps,cone,sea,x+rand()*.55,y+.24,z+rand()*.55,.065,.21+rand()*.78,.06,rand()-.45,0,rand()-.46)
 }
 // Pitted shaft and the ledge
 const pit=new T.Group()
 for(let i=0;i<42;i++){
  const a=i*TAU/42,r=12+rand()*1.25
  const rim=Math.sin(a)>.919?43:47
  mesh(pit,rod,stone,cos(a)*r,rim,26+sin(a)*r,2.45,49+rand()*3,2.51)
  for(let j=0;j<5;j++){
   const s=2.1+rand()*1.6
   mesh(pit,rock,stone,cos(a)*(r-.9),24+rand()*(rim===43?38:47),26+sin(a)*(r-.9),s,s*2,s,rand(),a)
  }
  if(i%3===0){
   for(let h=28;h<70;h+=7){
    const x=8.9*cos(a),z=26+8.9*sin(a)
    mesh(pit,gem,red,x,h,z,.08,.45,.08,a,.1,a)
   }
  }
  if(i%3===0)strand(outer,red,.07,Array.from({length:11},(_,j)=>new V(9.4*cos(a+.09*sin(j)),25+j*4.6,26+9.4*sin(a+.09*sin(j)))))
 }
 mesh(pit,box,stone,0,69.7,36,5,.6,7)
 // Striped broken edge of the access walkway, visible while looking down.
 for(let j=-7;j<=7;j++){
  mesh(pit,box,j%2?bone:timber,j*.322,70.019,32.74,.302,.044,.45,0,.24)
 }
 for(const side of [-1,1]){
  mesh(pit,box,red,side*1.73,70.05,33.3,.082,.092,1.34)
  mesh(pit,box,timber,side*1.73,70.01,33.3,.24,.05,1.54)
 }
 for(const s of [-1,1]){
  mesh(pit,box,timber,s*2.3,70.1,35,.24,.28,4.9)
  for(let j=0;j<4;j++)mesh(pit,box,red,s*2.3,70.25,33+j*1.2,.25,.04,.44)
  for(let j=0;j<3;j++)mesh(pit,box,bone,s*.44,70.015,34+j,.98,.03,.22,0,-s*.45)
 }
 batch(pit,outer)
 // Excavation galleries
 for(let j=0;j<6;j++){
  const z=-5-j*3.3,x=-5.5,y=floor(x,z)
  for(const s of [-1,1]){
   mesh(staticProps,box,timber,x+s*2.6,y+1.9,z,.32,4.6,.34,0,0,s*.032)
   link(staticProps,new V(x+s*2.6,y+2.5,z),new V(x+s*1.35,y+4.2,z),.18,timber)
   link(staticProps,new V(x+s*.73,floor(x+s*.73,z)+.14,z),new V(x+s*.73,floor(x+s*.73,z-3.3)+.15,z-3.3),.076,bone)
  }
  mesh(staticProps,box,timber,x,y+4.2,z,6.4,.43,.56,0,.03,.05)
  for(let i=0;i<4;i++)mesh(staticProps,box,timber,x,floor(x,z-i*.82)+.1,z-i*.82,2.3,.14,.21)
 }
 for(const [x,z] of [[-5,0],[6,-6],[20,-23],[-30,-26],[50,-50],[-50,-48],[-52,46],[50,40],[0,-70],[66,4]]){
  const g=group(staticProps,x,floor(x,z),z)
  mesh(g,box,stone,0,.4,0,3,.92,3)
  mesh(g,cone,stone,0,2.1,0,1.45,3.2,1.45)
  mesh(g,rock,stone,0,4,0,1.35,1.45,1.4)
  mesh(g,rock,sea,0,4,.94,.91,1,.49)
  mesh(g,gem,gold,0,4.21,1.4,.16,.35,.13)
  for(const s of [-1,1]){
   mesh(g,rock,stone,s*.96,2.38,.42,.43,1.46,.6,.1,0,s*.26)
   mesh(g,cone,bone,s*.59,5,0,.28,1.83,.25,0,0,-s*.46)
  }
  obstacles.push({x,z,r:1.38,y:g.position.y,top:g.position.y+5})
 }
 // Clusters of soft pin-light fungi and tilted mineral spires.
 const luminous=glow(0x258aaa),amber=glow(0xda7628)
 for(const [x,z] of [[-3,16],[-2.7,22],[4.7,21],[5,5],[-4,7],[-7,-1],[2,-18],[-17,-22],[29,-29],[20,-18],[-30,-21],[2,24],
  [-46,-46],[-57,-44],[48,-46],[57,-46],[-50,46],[-60,42],[48,38],[56,34],[-44,0],[44,8],[0,56],[-14,-44],[30,-48],[34,38],[-34,34]]){
  for(let i=0;i<13;i++){
   const a=rand()*TAU,d=rand()*2.5,b=x+cos(a)*d,c=z+sin(a)*d
   const h=.16+rand()**2*.58,y=floor(b,c)
   if(depth(b,c)<1.03)continue
   mesh(staticProps,rod,sea,b,y+h*.5,c,.03,h,.03)
   mesh(staticProps,orb,luminous,b,y+h,c,h*.31,h*.098,h*.31,.03,a,.13)
   mesh(staticProps,rock,sea,b,y+h*1.07,c,h*.32,h*.15,h*.32,0,a,.16)
  }
 }
 for(const [x,z] of [[-3,12],[-6,5],[6,1],[12,8],[8,17],[18,-20],[-14,-24],[-54,-56],[55,-58],[-56,56],[62,48],[36,20],[-40,-18],[8,-48]]){
  for(let j=0;j<6;j++){
   const u=x+rand()*2,v=z+rand(),y=floor(u,v),h=.5+rand()*1.9
   const axis=new V(rand()-.5,1,rand()-.5).normalize()
   const crystal=mesh(staticProps,gem,sea,u,y+h*.28,v,.28,h*.75,.31)
   crystal.quaternion.setFromUnitVectors(up,axis)
   mesh(staticProps,gem,j%2?luminous:amber,u+axis.x*h*.73,y+h*(.28+axis.y*.73),v+axis.z*h*.73,.04,.11,.04)
  }
 }
 batch(staticProps,base)
 const bark=surface(0x936446)
 bark.map.repeat.set(6,2)
 const roots=portals.map(([x,z])=>{
  const y=floor(x,z),g=group(base,x,y,z),trunk=bark.clone()
  const veins=glow(0xdc792b)
  for(let k=0;k<10;k++){
   const a=TAU*k/10,pts=[]
   for(let j=0;j<=10;j++){
    let h=j*2.5,b=a+sin(j*.65)*.66+j*.23
    const r=1.93+Math.cos(j*.79+k*.83)*.76+h*h*.012+(j===0?1.8:0)
    pts.push(new V(r*Math.cos(b),h,r*Math.sin(b)))
   }
   strand(g,trunk,.14+rand()*.22,pts)
   const end=pts[0].clone()
   const toe=new V(5.8*cos(a+.32),0,5.8*sin(a+.32))
   toe.y=floor(x+toe.x,z+toe.z)-y-.12
   strand(g,trunk,.12,[pts[1],end.clone().lerp(pts[1],.42).add(new V(.45,-.38,.37)),end,toe])
   if(k%2===0){
    const vine=pts[3].clone()
    const tip=new V(5.5*cos(a),5.5+rand()*2,5.5*sin(a))
    strand(g,trunk,.145,[vine,tip.clone().multiplyScalar(.8).add(new V(0,3,0)),tip])
    for(let j=0;j<4;j++){
     const e=tip.clone().add(new V(.25*j,-rand()*3-1,.18*j))
     link(g,tip,e,.021,veins);mesh(g,gem,gold,...e,.059,.16,.059)
    }
   }
   strand(g,veins,.036,pts.map(p=>new V(p.x*1.19,p.y,p.z*1.19)))
  }
  mesh(g,orb,gold,0,2,0,.54,1.22,.54)
  const beam=mesh(g,rod,new T.MeshBasicMaterial({transparent:true,blending:T.AdditiveBlending,depthWrite:false,color:new T.Color(2,1.32,.36)}),0,12,0,.6,24,.6)
  const ring=mesh(g,new T.TorusGeometry(1,.009,6,72),glow(0x53abbd),0,.22,0,1,1,1,Math.PI/2)
  for(let j=0;j<12;j++){
   const a=j*TAU/12
   mesh(g,gem,veins,Math.sin(a)*.9,1.3,Math.cos(a)*.9,.27,.93,.22,.52*cos(a),0,-.52*sin(a))
  }
  // Filaments rise outside the wood so the beacon stays visible from every approach.
  const aurora=group(g)
  const shaft=new T.MeshBasicMaterial({color:new T.Color(.24,1.34,2.6),transparent:true,
   blending:T.AdditiveBlending,depthWrite:false})
  for(let j=0;j<7;j++){
   const a=j*TAU/7
   const pts=Array.from({length:19},(_,n)=>{
    const r=3.75-.86*sin(n*.29)+.2*cos(j)
    return new V(r*cos(a+.12*n),n*1.33,r*sin(a+.12*n))
   })
   strand(aurora,shaft,j%2?.014:.032,pts)
  }
  beam.visible=false
  return {x,y,z,group:g,beam,aurora,shaft,ring,veins,trunk,age:0,on:false}
 })
 return {base,outer,roots,obstacles,hazard,ground,roof}
}
