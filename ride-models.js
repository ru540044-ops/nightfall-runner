// The eighteen vehicles: six kinds, each built differently for 貧相, 普通 and 豪華.
// Every model faces -Z and stands on y=0. Still parts are merged by material to stay light.
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

let M
function paints(){
 const m=(color,extra)=>new T.MeshStandardMaterial({color,roughness:.6,...extra})
 const light=(r,g,b)=>new T.MeshBasicMaterial({color:new T.Color(r,g,b)})
 return M??={
  rust:m(0x8a4a24,{metalness:.35,roughness:.9}),wood:m(0x8a623a,{roughness:.95}),oak:m(0x4a3018,{roughness:.9}),straw:m(0xb08a4a,{roughness:1}),
  steel:m(0x8d959c,{metalness:.7,roughness:.35}),iron:m(0x3b4046,{metalness:.6,roughness:.55}),black:m(0x131418,{roughness:.5}),rubber:m(0x151517,{roughness:.95}),
  chrome:m(0xdfe6ec,{metalness:.9,roughness:.15}),gold:m(0xffbe3a,{metalness:.65,roughness:.24,emissive:0x4a2e00}),ivory:m(0xf3ecd8,{roughness:.35}),
  royal:m(0x5a0f2e,{roughness:.4,metalness:.3}),navy:m(0x101a3c,{roughness:.22,metalness:.55}),red:m(0xb12a20,{roughness:.4,metalness:.25}),
  blue:m(0x2568b8,{roughness:.35,metalness:.35}),white:m(0xe9e6de,{roughness:.45}),green:m(0x3d6b4a,{roughness:.7}),leather:m(0x6e2318,{roughness:.75}),
  rag:m(0xa9946a,{roughness:1,side:T.DoubleSide}),rag2:m(0x7a5c48,{roughness:1}),rag3:m(0x6d7468,{roughness:1}),
  silk:m(0xd9452c,{roughness:.55}),silk2:m(0xf2d9a0,{roughness:.55}),
  glass:m(0x9fd8ff,{transparent:true,opacity:.35,roughness:.08,metalness:.4,depthWrite:false}),
  lamp:light(7,5.5,2.6),tail:light(4,.15,.1),jet:light(.6,3.4,7),
  flame:new T.MeshBasicMaterial({color:new T.Color(7,2.4,.3),transparent:true,opacity:.85,blending:T.AdditiveBlending,depthWrite:false}),
  skin:m(0xc99a74),coat:m(0x26333f)
 }
}
const G={box:new T.BoxGeometry(),cyl:new T.CylinderGeometry(.5,.5,1,14),cone:new T.ConeGeometry(.5,1,12),ball:new T.SphereGeometry(.5,16,11),ring:new T.TorusGeometry(.43,.07,8,22)}

// A bag of shapes that becomes one mesh per material.
function kit(){
 const sets=new Map(),matrix=new T.Matrix4(),q=new T.Quaternion(),p=new T.Vector3(),s=new T.Vector3(),e=new T.Euler(),z=new T.Vector3(0,0,1),dir=new T.Vector3()
 function add(shape,mat,x,y,zz,sx,sy,sz,rx=0,ry=0,rz=0){
  matrix.compose(p.set(x,y,zz),q.setFromEuler(e.set(rx,ry,rz)),s.set(sx,sy,sz))
  if(!sets.has(mat))sets.set(mat,[])
  sets.get(mat).push(G[shape].clone().applyMatrix4(matrix))
 }
 // A rod between two points: frames, ropes, struts.
 function rod(mat,a,b,thick){
  dir.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]);const long=dir.length()
  matrix.compose(p.set((a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2),q.setFromUnitVectors(z,dir.divideScalar(long)),s.set(thick,thick,long))
  if(!sets.has(mat))sets.set(mat,[])
  sets.get(mat).push(G.box.clone().applyMatrix4(matrix))
 }
 function done(shadow=true){
  const group=new T.Group()
  for(const [mat,list] of sets){
   const mesh=new T.Mesh(mergeGeometries(list),M[mat]);list.forEach(g=>g.dispose())
   mesh.castShadow=shadow&&!['glass','lamp','tail','jet','flame'].includes(mat)
   group.add(mesh)
  }
  return group
 }
 return {add,rod,done}
}

export function rideModel(type,grade){
 paints()
 const group=new T.Group(),body=new T.Group();group.add(body)
 const k=kit(),{add,rod}=k,spin=[],steer=[],flames=[]
 function turning(build,x,y,z,axis,rate,parent=body){
  const part=kit();build(part.add,part.rod)
  const g=part.done();g.position.set(x,y,z);parent.add(g);spin.push({g,axis,rate});return g
 }
 // A road wheel. Front ones turn with the handle.
 function wheel(x,y,z,r,w,{hub='steel',tyre='rubber',spokes=5,front=false,thin=false}={}){
  const pivot=new T.Group();pivot.position.set(x,y,z);body.add(pivot);if(front)steer.push(pivot)
  turning((a)=>{
   if(thin){a('ring',tyre,0,0,0,r*2.15,r*2.15,w*5,0,Math.PI/2);for(let i=0;i<spokes;i++)a('box',hub,0,0,0,.025,r*1.8,.025,i*Math.PI/spokes)}
   else{a('cyl',tyre,0,0,0,r*2,w,r*2,0,0,Math.PI/2);a('cyl',hub,0,0,0,r*1.15,w*1.08,r*1.15,0,0,Math.PI/2);for(let i=0;i<spokes;i++)a('box','iron',0,0,0,w*1.14,r*.95,.05,i*Math.PI/spokes)}
  },0,0,0,'x','road',pivot)
 }
 function flame(x,y,z,w,len,rx,mat='flame'){
  const f=new T.Mesh(G.cone,M[mat]);f.position.set(x,y,z);f.scale.set(w,len,w);f.rotation.x=rx;f.visible=false;body.add(f);flames.push({f,len})
 }
 const prop=(x,y,z,r,mat,blades=2,hub='iron')=>turning((a)=>{for(let i=0;i<blades;i++){const t=i*Math.PI*2/blades;a('box',mat,Math.sin(t)*r/2,Math.cos(t)*r/2,0,.12,r,.03,0,0,-t)}a('cone',hub,0,0,-.1,.18,.24,.18,-Math.PI/2)},x,y,z,'z','engine')
 const rotor=(x,y,z,r,mat,blades=2)=>turning((a)=>{for(let i=0;i<blades;i++){const t=i*Math.PI*2/blades;a('box',mat,Math.sin(t)*r/2,0,Math.cos(t)*r/2,.22,.03,r,0,t)}a('cyl','iron',0,0,0,.22,.14,.22)},x,y,z,'y','engine')

 const poor=grade==='poor',rich=grade==='rich'
 let driver=null
 if(type==='bike'){
  if(poor){
   wheel(0,.42,-.75,.42,.05,{thin:true,hub:'rust',spokes:4,front:true});wheel(0,.42,.7,.42,.05,{thin:true,hub:'rust',spokes:4})
   for(const [a,b] of [[[0,.42,.7],[0,.5,.05]],[[0,.5,.05],[0,1,-.5]],[[0,1,-.5],[0,.42,-.75]],[[0,.5,.05],[0,.98,.32]],[[0,.98,.32],[0,.42,.7]],[[0,.98,.32],[0,.92,-.48]]])rod('rust',a,b,.05)
   rod('rust',[0,.95,-.52],[0,1.22,-.55],.045);rod('rust',[-.3,1.22,-.52],[.3,1.22,-.52],.04)
   add('box','rag2',0,1.02,.34,.16,.07,.32);add('box','straw',0,1,-.86,.36,.24,.3);add('box','oak',0,.5,.05,.34,.04,.08)
   driver=[0,1,.3]
  }else if(!rich){
   wheel(0,.4,-.85,.4,.17,{front:true});wheel(0,.4,.75,.4,.22)
   add('box','iron',0,.55,.02,.34,.36,.75);add('box','steel',0,.45,-.05,.42,.24,.35)
   add('ball','blue',0,.92,-.2,.44,.36,.78);add('box','black',0,.9,.35,.3,.12,.7);add('box','blue',0,.86,.78,.28,.14,.42,-.18)
   for(const s of [-1,1]){rod('chrome',[s*.13,.4,-.85],[s*.13,1.14,-.5],.07);rod('chrome',[s*.16,.5,.1],[s*.2,.38,1.05],.09)}
   rod('iron',[-.36,1.16,-.45],[.36,1.16,-.45],.05);add('ball','steel',0,1.02,-.68,.24,.24,.22);add('ball','lamp',0,1.02,-.79,.17,.17,.06);add('box','tail',0,.88,1.01,.16,.07,.04)
   driver=[0,.92,.28]
  }else{
   wheel(0,.48,-1.35,.48,.2,{front:true,hub:'gold',spokes:9});wheel(0,.46,.9,.46,.46,{hub:'gold',spokes:9})
   add('box','black',0,.55,-.05,.46,.42,1.2);add('cyl','chrome',0,.55,-.2,.5,.62,.5,0,0,Math.PI/2);add('cyl','chrome',0,.62,.22,.42,.56,.42,0,0,Math.PI/2)
   add('ball','royal',0,1,-.3,.62,.46,1.15);add('ball','gold',0,1.19,-.3,.3,.14,.9);add('box','leather',0,.94,.45,.46,.16,.75);add('box','leather',0,1.2,.84,.38,.44,.12,-.15)
   add('ball','royal',0,.92,.98,.6,.42,.8);add('box','gold',0,1.13,1,.1,.06,.7)
   for(const s of [-1,1]){rod('gold',[s*.19,.48,-1.35],[s*.19,1.3,-.62],.1);for(const h of [.36,.56]){rod('chrome',[s*.3,h+.04,-.2],[s*.34,h,1.45],.12);flame(s*.34,h,1.68,.16,.6,Math.PI/2)}
    add('box','gold',s*.36,.62,1.05,.16,.36,.6);add('ball','tail',s*.36,.72,1.38,.1,.1,.06)
    rod('chrome',[s*.2,1.3,-.62],[s*.56,1.42,-.42],.055);add('ball','black',s*.58,1.42,-.4,.13,.09,.09)}
   add('ball','gold',0,1.2,-.9,.42,.36,.34);add('ball','lamp',0,1.2,-1.07,.24,.24,.08);add('box','glass',0,1.5,-.72,.5,.36,.03,-.35)
   rod('gold',[.3,1.1,1.25],[.3,2.1,1.35],.035);add('box','silk',.3,1.95,1.55,.02,.26,.4)
   driver=[0,.98,.42]
  }
 }else if(type==='car'){
  if(poor){
   for(const [x,z,r,f] of [[-.82,-1.05,.36,true],[.82,-1.05,.32,true],[-.82,1,.4,false],[.82,1,.36,false]])wheel(x,r,z,r,.22,{hub:'rust',spokes:3,front:f})
   add('box','rust',0,.55,0,1.5,.12,2.8);add('box','rust',0,.82,-1.02,1.36,.44,.82,.04);add('box','rag3',-.2,1.06,-1.05,.55,.03,.5,0,.3)
   add('box','rust',.72,.82,.1,.09,.46,1.3);add('box','wood',-.72,.72,.45,.09,.24,.7,0,0,.08)
   add('box','wood',0,.78,1.25,1.42,.36,.09,.06);add('box','oak',0,.66,-1.5,1.7,.16,.12,0,0,.05)
   add('box','rag2',-.36,.78,.2,.45,.12,.48);add('box','rag2',-.36,1.05,.46,.45,.5,.1,-.12)
   rod('rust',[-.68,1,-.62],[-.64,1.65,-.5],.06);rod('rust',[.68,1,-.62],[.7,1.5,-.44],.06);rod('rust',[-.64,1.65,-.5],[.3,1.6,-.48],.05)
   add('ball','steel',-.45,.85,-1.46,.18,.18,.1);add('cyl','black',.5,.62,1.45,.14,.4,.14,Math.PI/2+.2);add('ring','rubber',.2,1.02,1,.62,.62,.9,Math.PI/2)
   add('ring','black',-.36,1.08,-.45,.38,.38,.4,-.4)
   driver=[-.36,.82,.22]
  }else if(!rich){
   for(const x of [-.9,.9])for(const z of [-1.2,1.15])wheel(x,.36,z,.36,.26,{front:z<0})
   add('box','blue',0,.6,0,1.84,.42,3.7);add('box','blue',0,.86,-1.3,1.76,.18,1.05,.07);add('box','blue',0,.88,1.45,1.76,.2,.75)
   add('box','glass',0,1.25,.15,1.6,.5,1.75);add('box','blue',0,1.54,.18,1.66,.1,1.55)
   for(const x of [-.8,.8])for(const z of [-.66,.2,.98])rod('blue',[x,.82,z],[x*.98,1.52,z<0?z+.14:z],.09)
   for(const x of [-.6,.6]){add('ball','lamp',x,.66,-1.85,.3,.16,.1);add('box','tail',x,.66,1.86,.34,.14,.04);add('box','black',x*1.62,.92,-.62,.2,.12,.14)}
   add('box','black',0,.55,-1.87,.62,.18,.05);add('box','iron',0,.42,-1.86,1.86,.16,.16);add('box','iron',0,.42,1.86,1.86,.16,.16)
   add('box','black',-.42,.95,.3,.5,.2,.6);add('ring','black',-.42,1.1,-.48,.36,.36,.4,-.4)
   driver=[-.42,.86,.25]
  }else{
   for(const x of [-1,1])for(const z of [-2.15,1.4,2.35])wheel(x,.42,z,.42,.34,{front:z<-1,hub:'gold',spokes:10})
   add('box','navy',0,.66,0,2.06,.5,6);add('box','gold',0,.46,0,2.1,.07,6.02);add('box','gold',0,.92,0,2.1,.035,6.02)
   add('box','navy',0,.98,-2.1,1.7,.2,1.7,.06);add('ball','navy',0,.9,-2.95,1.9,.5,.5);add('box','gold',0,1.11,-2.1,.12,.04,1.7,.06)
   add('box','chrome',0,.78,-3.06,1.05,.52,.12);for(let i=-4;i<=4;i++)add('box','gold',i*.11,.78,-3.14,.035,.46,.04)
   add('cone','gold',0,1.25,-2.9,.12,.3,.12,-.5);add('box','gold',0,1.3,-2.84,.42,.05,.05)
   add('box','glass',0,1.34,.5,1.84,.52,3.1);add('box','navy',0,1.66,.55,1.92,.13,2.9);add('box','gold',0,1.74,.55,1.3,.05,2.3)
   for(const x of [-.93,.93])for(const z of [-.98,-.1,.9,1.95])rod('gold',[x,.92,z],[x*.98,1.62,z<-.5?z+.18:z],.085)
   for(const x of [-.72,.72]){add('ball','lamp',x,.82,-3.06,.34,.24,.14);add('ball','lamp',x*1.2,.62,-3.05,.18,.14,.1);add('box','tail',x,.78,3.02,.44,.16,.05);add('box','navy',x*1.2,1.02,2.65,.14,.32,.55)
    add('box','jet',x*1.45,.34,0,.05,.05,3.2);flame(x*.6,.5,3.3,.22,.7,Math.PI/2)
    rod('chrome',[x*1.06,.95,-2.6],[x*1.06,1.7,-2.6],.035);add('box',x<0?'silk':'royal',x*1.06,1.6,-2.4,.02,.22,.4)}
   add('box','navy',0,1.28,2.9,2.3,.08,.45);add('box','gold',0,1.34,2.9,2.32,.03,.1)
   add('box','leather',0,.98,1.5,1.5,.2,.8);add('box','leather',0,1.2,1.92,1.5,.5,.14);add('box','leather',-.45,1,-.45,.55,.2,.6);add('ring','gold',-.45,1.18,-1.02,.4,.4,.5,-.4)
   driver=[-.45,.96,-.42]
  }
 }else if(type==='truck'){
  if(poor){
   for(const x of [-1.05,1.05])for(const z of [-1.4,1.3])wheel(x,.48,z,.48,.2,{hub:'oak',tyre:'oak',spokes:4,front:z<0})
   add('box','wood',0,.85,.2,1.9,.18,3.8);for(const x of [-.92,.92])for(const y of [1.1,1.4])add('box','wood',x,y,.8,.08,.2,2.5,0,0,x*.02)
   add('box','oak',0,1.25,2.08,1.9,.6,.09);add('box','rust',0,1.35,-1.4,1.7,.8,.9);add('box','rag3',0,2.05,-1.2,1.8,.07,1.3,.08)
   for(const x of [-.8,.8]){rod('oak',[x,1.75,-1.8],[x,2.05,-1.8],.08);rod('oak',[x,1.75,-.7],[x,2,-.6],.08)}
   for(const [x,y,z,s] of [[-.4,1.25,.6,.6],[.35,1.2,1.3,.5],[.3,1.3,.1,.45]])add('box','straw',x,y,z,s,s,s,0,x)
   add('cyl','rust',-.4,1.35,1.55,.55,.75,.55);add('ball','steel',.55,1.35,-1.88,.2,.2,.1)
   driver=[-.4,1.35,-1.25]
  }else if(!rich){
   for(const x of [-1.1,1.1])for(const z of [-1.8,1,2.15])wheel(x,.55,z,.55,.34,{front:z<-1})
   add('box','iron',0,.9,.1,1.9,.24,5.6);add('box','red',0,1.55,-1.95,2.3,1.1,1.5);add('box','glass',0,2.35,-2,2.14,.55,1.3);add('box','red',0,2.7,-1.95,2.3,.16,1.5)
   for(const x of [-1.1,1.1])for(const z of [-2.65,-1.3])rod('red',[x,2.05,z],[x,2.65,z],.12)
   add('box','white',0,2.05,1.05,2.4,1.9,3.8);for(let i=0;i<7;i++)for(const x of [-1.22,1.22])add('box','steel',x,2.05,-.5+i*.5,.05,1.9,.07)
   for(const x of [-.75,.75]){add('ball','lamp',x,1.3,-2.72,.34,.22,.1);add('box','tail',x,.95,2.96,.3,.16,.05)}
   add('box','iron',0,.95,-2.8,2.36,.36,.26);add('cyl','chrome',1.02,2.2,-1.05,.18,1.8,.18)
   driver=[-.5,1.85,-1.9]
  }else{
   for(const x of [-1.4,1.4])for(const z of [-2.3,-.6,1.3,2.8])wheel(x,.68,z,.68,.46,{front:z<-1,hub:'gold',spokes:6})
   add('box','iron',0,1.15,.2,2.3,.5,6.6);add('box','navy',0,2,.55,2.7,1.3,4.6);add('box','gold',0,1.38,.55,2.76,.1,4.66);add('box','gold',0,2.64,.55,2.76,.1,4.66)
   for(const x of [-1.38,1.38]){for(let i=0;i<5;i++){add('box','steel',x,2,-1.2+i*.9,.08,.9,.5);add('box','lamp',x*1.02,2.25,-1.2+i*.9,.04,.12,.34);add('cone','chrome',x*1.1,1.62,-1.2+i*.9,.16,.45,.16,0,0,x<0?Math.PI/2:-Math.PI/2)}
    for(let i=0;i<8;i++)add('box','navy',x*.97,2.86,-1.6+i*.6,.16,.32,.3)}
   add('box','royal',0,1.95,-2.45,2.5,1.1,1.5);add('box','glass',0,2.65,-2.6,2.1,.35,1.1);add('box','gold',0,2.9,-2.5,2.56,.16,1.55)
   add('box','steel',0,1.05,-3.65,3,.9,.22,-.45);for(let i=-5;i<=5;i++)add('cone','chrome',i*.27,.95,-4,.16,.6,.16,-Math.PI/2)
   add('cyl','iron',0,3,.9,1.7,.45,1.7);add('ball','gold',0,3.2,.9,1.3,.8,1.3);add('cyl','iron',0,3.4,-.3,.28,2,.28,Math.PI/2);add('ring','gold',0,3.4,-1.28,.4,.4,.8)
   for(const x of [-1.05,1.05]){add('cyl','chrome',x,3.3,2.5,.3,1.7,.3);add('ring','gold',x,4.15,2.5,.42,.42,.8,Math.PI/2);flame(x,4.55,2.5,.34,.9,0)
    add('ball','lamp',x*.9,1.75,-3.24,.42,.3,.14);add('box','tail',x,1.4,3.52,.45,.2,.06)}
   rod('gold',[0,3.5,2.4],[0,5.4,2.4],.07);add('box','silk',0,5.1,2.95,.03,.62,1.05);add('ball','gold',0,5.45,2.4,.16,.16,.16)
   driver=[-.55,2.15,-2.5]
  }
 }else if(type==='balloon'){
  if(poor){
   for(const [x,z] of [[-.6,-.6],[.6,-.6],[-.6,.6],[.6,.6]]){add('box','wood',x,.55,z,.1,1,.1);rod('oak',[x,1.05,z],[x*.5,2.9,z*.5],.025)}
   add('box','wood',0,.08,0,1.35,.12,1.35);for(const s of [-1,1]){add('box','wood',s*.64,.45,0,.07,.55,1.3);add('box','wood',0,.45,s*.64,1.3,.55,.07)}
   add('ball','rag',0,4.6,0,3.3,3.7,3.3);add('cone','rag',0,2.95,0,1.9,1.1,1.9,Math.PI)
   for(const [a,h,m,w] of [[0,5,'rag2',1],[2.1,4.1,'rag3',1.15],[4,5.3,'silk2',.7],[5.2,4,'rag2',.8],[1.1,5.8,'rag3',.75]])add('box',m,Math.sin(a)*1.58,h,Math.cos(a)*1.58,w,w*.8,.09,(4.6-h)*.6,a)
   add('cyl','rust',0,2.2,0,.34,.22,.34);flame(0,2.55,0,.3,.6,0)
   driver=[0,.3,.15]
  }else if(!rich){
   for(const [x,z] of [[-.75,-.75],[.75,-.75],[-.75,.75],[.75,.75]]){rod('oak',[x,.1,z],[x,1.15,z],.1);rod('oak',[x,1.15,z],[x*1.3,3.6,z*1.3],.03);rod('steel',[x*.9,1.15,z*.9],[x*.4,2.5,z*.4],.05)}
   add('box','straw',0,.08,0,1.7,.14,1.7);for(const s of [-1,1]){add('box','straw',s*.8,.55,0,.12,.85,1.7);add('box','straw',0,.55,s*.8,1.7,.85,.12);add('box','oak',s*.8,1.02,0,.16,.1,1.76);add('box','oak',0,1.02,s*.8,1.76,.1,.16)}
   add('ball','silk',0,6,0,5,5.6,5);for(let i=0;i<6;i++)add('ball','silk2',0,6,0,5.04,5.64,.9,0,i*Math.PI/6)
   add('cone','silk',0,3.5,0,2.9,1.6,2.9,Math.PI);add('ring','blue',0,4.6,0,5,5,1.6,Math.PI/2)
   add('cyl','chrome',0,2.55,0,.45,.3,.45);flame(0,3.05,0,.42,.95,0)
   driver=[0,.3,.2]
  }else{
   // An airship: a gilded envelope over a ship-shaped gondola.
   add('ball','ivory',0,7.6,0,4.8,4.8,11.5);add('ball','royal',0,7.6,0,4.86,1.3,11.56)
   for(const z of [-3.2,0,3.2])add('ring','gold',0,7.6,z,z?4.95:5.7,z?4.95:5.7,1.2)
   add('cone','gold',0,7.6,-5.95,.7,1.3,.7,-Math.PI/2)
   for(const s of [-1,1]){add('box','royal',s*2.5,7.6,4.6,2,.14,1.8,0,s*.35);add('box','gold',s*3.4,7.6,4.95,.2,.18,1.5,0,s*.35)}
   add('box','royal',0,10.1,4.6,.14,2,1.8);add('box','royal',0,5.1,4.9,.14,1.5,1.3)
   add('box','oak',0,.55,0,2.4,.7,4.6);add('box','oak',0,.55,-2.6,1.7,.7,1.7,0,Math.PI/4);add('box','wood',0,.95,0,2.3,.1,4.5);add('box','gold',0,.92,0,2.56,.12,4.7)
   for(const x of [-1.18,1.18]){add('box','gold',x,1.85,0,.08,.08,4.5);for(let i=0;i<9;i++)add('cyl','gold',x,1.4,-2.1+i*.52,.08,.9,.08)
    for(let i=0;i<4;i++){add('box','lamp',x*1.03,.62,-1.5+i,.04,.22,.32)}
    for(const z of [-1.9,0,1.9])rod('gold',[x,1.9,z],[x*1.55,5.6,z*1.4],.05)
    for(const z of [-2.2,2.2]){add('ball','lamp',x,2.15,z,.26,.34,.26);add('box','gold',x,2.38,z,.2,.08,.2)}
    add('cyl','chrome',x*1.75,.75,1.4,.5,1.3,.5,Math.PI/2);prop(x*1.75,.75,2.2,.85,'gold',3,'gold')}
   add('box','royal',0,1.6,1.55,1.5,1.2,1.2);add('box','glass',0,1.75,.93,1.2,.55,.05);add('cone','gold',0,2.55,1.55,2,.75,2,0,Math.PI/4)
   add('ring','gold',0,1.75,-1.5,.75,.75,.8,-.35);rod('oak',[0,1,-1.55],[0,1.65,-1.5],.12)
   rod('gold',[0,.9,-3.2],[0,1.5,-4.3],.08);add('ball','gold',0,1.55,-4.4,.3,.3,.3)
   flame(0,4.4,0,.5,1.1,0)
   driver=[0,1,-.95]
  }
 }else if(type==='heli'){
  if(poor){
   for(const x of [-.7,.7]){rod('oak',[x,.08,-.9],[x,.08,.9],.12);rod('wood',[x,.1,-.4],[0,.75,-.2],.07);rod('wood',[x,.1,.5],[0,.75,.4],.07)}
   add('box','wood',0,.75,.2,.5,.1,2.2);add('box','rag2',0,.92,-.2,.5,.12,.5);add('box','rag2',0,1.2,.08,.5,.55,.1,-.1)
   rod('wood',[0,.8,.4],[0,2.35,.15],.11);rod('wood',[0,.75,1.2],[0,1.15,2.5],.09);add('box','rag',0,1.35,2.55,.06,.7,.6)
   add('cyl','rust',0,1.25,.65,.45,.55,.45,Math.PI/2);prop(0,1.25,1.05,.7,'wood',2,'rust')
   rotor(0,2.45,.15,2.4,'wood',2);rod('oak',[0,.8,-.6],[0,1.35,-.55],.06);add('ring','black',0,1.42,-.55,.34,.34,.4,-.5)
   driver=[0,.92,-.18]
  }else if(!rich){
   for(const x of [-.85,.85]){rod('iron',[x,.1,-1.2],[x,.1,1.1],.12);rod('iron',[x,.12,-.6],[x*.55,.65,-.5],.09);rod('iron',[x,.12,.6],[x*.55,.65,.5],.09)}
   add('ball','red',0,1.25,0,1.8,1.5,2.7);add('ball','glass',0,1.4,-.6,1.6,1.15,1.75);add('box','white',0,.95,0,1.82,.14,2)
   rod('red',[0,1.45,1],[0,1.65,3.9],.34);add('box','red',0,2.05,3.85,.1,.9,.5,.25);add('box','white',0,1.65,3.4,1.2,.07,.35)
   turning((a)=>{a('box','black',0,0,0,.05,1.1,.1);a('box','black',0,0,0,.05,.1,1.1)},.2,1.75,3.95,'x','engine')
   add('cyl','iron',0,2.15,0,.3,.4,.3);rotor(0,2.4,0,3.4,'iron',3);add('box','black',-.3,1,-.55,.45,.16,.5);add('ball','lamp',0,.72,-1.15,.2,.14,.14);add('box','tail',0,2.55,3.95,.1,.1,.1)
   driver=[-.3,.98,-.5]
  }else{
   for(const x of [-1.15,1.15]){rod('gold',[x,.1,-2],[x,.1,2],.16);rod('gold',[x,.12,-1],[x*.6,.75,-.9],.11);rod('gold',[x,.12,1],[x*.6,.75,.9],.11);add('ball','gold',x,.14,-2.05,.2,.2,.34)}
   add('ball','ivory',0,1.6,.1,2.5,2,5);add('ball','glass',0,1.75,-1.35,2.15,1.5,2.4);add('box','royal',0,1.3,.2,2.52,.34,3.4);add('box','gold',0,1.5,.2,2.55,.07,3.5);add('box','gold',0,1.08,.2,2.55,.07,3.5)
   for(const x of [-1.24,1.24])for(let i=0;i<4;i++){add('ball','glass',x*.98,1.95,-.45+i*.6,.1,.42,.42);add('ring','gold',x,1.95,-.45+i*.6,.44,.44,.5,0,Math.PI/2)}
   for(const z of [-.9,2.1]){add('cyl','gold',0,2.85+(z>0?.45:0),z,.42,.6+(z>0?.9:0),.42);rotor(0,3.2+(z>0?.95:0),z,3.6,'gold',4)}
   rod('ivory',[0,1.8,2],[0,2.2,5],.55);add('box','royal',0,2.85,4.95,.12,1.4,.8,.3);add('box','gold',0,3.55,5.15,.16,.1,.8);add('box','royal',0,2.2,4.5,2.4,.1,.6)
   for(const x of [-1.2,1.2]){add('box','royal',x*1.22,1.5,4.5,.1,.7,.7);add('cyl','chrome',x,.95,.9,.55,1.5,.55,Math.PI/2);flame(x,.95,2,.4,.8,Math.PI/2,'jet');add('ball','lamp',x*.5,1,-2.25,.28,.2,.16);add('box','tail',x*1.3,2.2,4.55,.1,.14,.14)}
   add('box','leather',-.45,1.15,-1.1,.55,.18,.6);add('ring','gold',-.45,1.4,-1.7,.38,.38,.5,-.4)
   driver=[-.45,1.12,-1.05]
  }
 }else if(type==='plane'){
  if(poor){
   for(const x of [-.75,.75])wheel(x,.32,-.55,.32,.04,{thin:true,hub:'oak',tyre:'rubber',spokes:4,front:false});wheel(0,.22,1.7,.22,.04,{thin:true,hub:'oak',spokes:3})
   for(const y of [.95,2.15]){for(let i=-3;i<=3;i++)add('box',i%3?'rag':'rag2',i*.9,y+Math.abs(i)*.015,-.45,.86,.06,1.05,0,0,i*.008);add('box','oak',0,y,-.98,6.2,.08,.07)}
   for(const x of [-2.5,-1.1,1.1,2.5]){rod('wood',[x,.98,-.9],[x,2.15,-.9],.06);rod('wood',[x,.98,0],[x,2.15,0],.06)}
   rod('oak',[-2.5,.98,-.9],[-1.1,2.15,-.9],.02);rod('oak',[2.5,.98,-.9],[1.1,2.15,-.9],.02)
   for(const x of [-.35,.35]){rod('wood',[x,.95,-1.3],[x*.4,1,1.9],.08);rod('wood',[x,.32,-.55],[x,.95,-.55],.07)}
   add('box','wood',0,.95,-.2,.7,.08,.9);add('box','rag2',0,1.25,.2,.5,.5,.08,-.15);add('box','rag',0,1.1,1.85,2,.05,.6);add('box','rag3',0,1.45,1.9,.05,.8,.55)
   add('box','rust',0,1.15,-1.25,.6,.42,.5);prop(0,1.2,-1.65,1,'wood',2,'rust')
   driver=[0,1.02,0]
  }else if(!rich){
   for(const x of [-.95,.95]){wheel(x,.3,-.6,.3,.2);rod('steel',[x,.32,-.6],[x*.35,.95,-.55],.1)}wheel(0,.2,2.6,.2,.12)
   add('ball','white',0,1.2,-.1,1.25,1.25,4);add('cone','white',0,1.3,2.2,.95,2.4,.95,Math.PI/2);add('cyl','red',0,1.2,-1.75,1.05,.7,1.05,Math.PI/2);add('box','red',0,1.16,.2,1.28,.14,2.8)
   add('box','white',0,1.75,-.45,8,.12,1.3);for(const x of [-3.7,3.7])add('box','red',x,1.75,-.45,.65,.14,1.32)
   for(const x of [-1.9,1.9])rod('steel',[x,1.7,-.45],[x*.3,.9,-.45],.07)
   add('box','white',0,1.45,2.85,2.8,.08,.75);add('box','red',0,2.05,2.95,.1,1.25,.75,.3)
   add('ball','glass',0,1.75,-.15,.85,.75,1.6);prop(0,1.2,-2.15,1.25,'iron',3,'chrome')
   add('ball','lamp',-4,1.75,-1.05,.12,.12,.12);add('ball','tail',4,1.75,-1.05,.12,.12,.12)
   driver=[0,1.15,.05]
  }else{
   for(const x of [-1.2,1.2]){wheel(x,.38,.6,.38,.26,{hub:'gold'});rod('chrome',[x,.4,.6],[x*.5,1.1,.5],.14)}wheel(0,.32,-3.3,.32,.2,{hub:'gold',front:true});rod('chrome',[0,.34,-3.3],[0,1.1,-3.2],.12)
   add('ball','ivory',0,1.6,-.4,1.8,1.6,8.4);add('cone','gold',0,1.55,-5.1,.6,1.9,.6,-Math.PI/2);add('box','gold',0,1.38,-.3,1.84,.1,5.6);add('box','royal',0,1.22,-.3,1.82,.2,5)
   for(const x of [-.88,.88])for(let i=0;i<6;i++)add('ball','lamp',x*.99,1.78,-1.6+i*.55,.08,.24,.24)
   add('ball','glass',0,2.15,-2.6,1.15,.85,2.1)
   for(const s of [-1,1]){add('box','ivory',s*2.6,1.35,.6,4.4,.14,1.7,0,-s*.42);add('box','gold',s*2.5,1.36,-.2,4.6,.17,.2,0,-s*.42);add('box','royal',s*4.6,1.75,1.55,.12,.85,.9,.35)
    add('box','ivory',s*1.6,1.8,3.3,2.2,.1,.85,0,-s*.45);add('box','gold',s*1.05,1.9,-3.4,1.3,.08,.5,0,-s*.3)
    add('cyl','chrome',s*1.3,2,1.9,.75,2,.75,Math.PI/2);add('ring','gold',s*1.3,2,.9,.82,.82,1.2);add('ball','jet',s*1.3,2,2.92,.56,.56,.14);flame(s*1.3,2,3.9,.6,2,Math.PI/2,'jet')
    add('ball','tail',s*4.75,1.4,1.75,.14,.14,.14);add('box','lamp',s*2.6,1.27,.1,1.6,.04,.1,0,-s*.42)}
   add('box','royal',0,3,3.35,.14,2.1,1.3,.45);add('box','gold',0,4.02,3.85,.18,.16,1,.0);add('box','ivory',0,4.05,3.75,2.4,.08,.6)
   add('box','leather',0,1.45,-2.35,.55,.2,.6)
   driver=[0,1.45,-2.35]
  }
 }
 body.add(...k.done().children)
 // The runner, seen from outside.
 const rider=kit()
 rider.add('box','coat',0,.42,0,.46,.62,.28,-.08);rider.add('ball','skin',0,.9,-.02,.28,.3,.28);rider.add('ball','black',0,.99,.01,.3,.2,.3)
 for(const s of [-1,1]){rider.rod('coat',[s*.25,.62,0],[s*.2,.38,-.45],.11);rider.rod('black',[s*.14,.14,-.02],[s*.19,.1,-.5],.15)}
 const man=rider.done();man.position.set(...driver);man.visible=false;body.add(man)
 return {group,body,spin,steer,flames,rider:man}
}
export function disposeRide(model){
 model.group.traverse(o=>{if(o.isMesh&&!Object.values(G).includes(o.geometry))o.geometry.dispose()})
}
