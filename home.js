// Build your own house: snap pieces to a 3 m grid. They stay put, block the infected and are saved.
import * as T from 'three'
import {blocks} from './city'
import {GRADES} from './gear'
import {DECOR,b,v} from './decor'
import {BUILDINGS} from './estates'

const CELL=3,H=3.2,MAX=1500,CAP=9000
// [x,y,z, w,h,d, material, kind] around the cell centre, facing -Z. kind: 1 solid, 2 step, 0 looks only.
export const PIECES={
 floor:{name:'床',slot:'f',boxes:[b(0,.1,0,3,.2,3,'wood',2)]},
 wall:{name:'壁',slot:'w',boxes:[b(0,1.6,-1.5,3,3.2,.2,'plaster'),b(0,.12,-1.5,3.02,.24,.24,'dark',0)]},
 door:{name:'ドア',slot:'w',boxes:[b(-1.1,1.6,-1.5,.8,3.2,.2,'plaster'),b(1.1,1.6,-1.5,.8,3.2,.2,'plaster'),b(0,2.8,-1.5,1.4,.8,.2,'plaster'),
  b(-.72,1.2,-1.5,.09,2.4,.26,'dark',0),b(.72,1.2,-1.5,.09,2.4,.26,'dark',0),b(0,2.44,-1.5,1.52,.09,.26,'dark',0)]},
 window:{name:'窓',slot:'w',boxes:[b(0,.55,-1.5,3,1.1,.2,'plaster'),b(0,2.8,-1.5,3,.8,.2,'plaster'),b(-1.2,1.75,-1.5,.6,1.3,.2,'plaster'),b(1.2,1.75,-1.5,.6,1.3,.2,'plaster'),
  b(0,1.75,-1.5,1.8,1.3,.04,'glass'),b(0,1.75,-1.5,.07,1.3,.24,'dark',0),b(0,1.1,-1.5,1.9,.08,.34,'wood',0)]},
 ceiling:{name:'天井',slot:'c',boxes:[b(0,3.1,0,3,.2,3,'wood',2)]},
 gable:{name:'屋根',slot:'c',boxes:[b(0,3.1,0,3.3,.2,3.3,'wood',2),...[0,1,2,3,4].map(i=>b(0,3.34+i*.27,0,3.3,.28,3.2-i*.66,'tile',2))]},
 stairs:{name:'階段',slot:'o',boxes:[0,1,2,3,4,5,6,7].map(i=>b(0,(i+1)*.2,.844-i*.3125,2.7,(i+1)*.4,.3125,'wood',2))},
 fence:{name:'柵',slot:'w',boxes:[b(0,.6,-1.5,3,1.2,.14,null),b(0,1.1,-1.5,3,.12,.14,'wood',0),b(0,.6,-1.5,3,.1,.1,'wood',0),
  ...[-1.4,-.7,0,.7,1.4].map(x=>b(x,.6,-1.5,.12,1.2,.12,'wood',0))]},
 pillar:{name:'柱',slot:'o',boxes:[b(0,1.6,0,.4,3.2,.4,'wood')]},
 bed:{name:'ベッド',slot:'o',boxes:[b(0,.35,0,1.2,.3,2.2,'wood'),b(0,.57,.1,1.1,.16,1.9,'cloth',0),b(0,.68,-.75,.8,.16,.42,'white',0),b(0,.75,-1.06,1.2,.7,.12,'wood',0)]},
 table:{name:'机',slot:'o',boxes:[b(0,.82,0,1.5,.1,.9,'wood'),...[-.65,.65].flatMap(x=>[-.36,.36].map(z=>b(x,.39,z,.1,.78,.1,'dark',0))),b(.3,.95,.1,.18,.16,.18,'white',0)]},
 lamp:{name:'UV灯',slot:'o',boxes:[b(0,.08,0,.6,.16,.6,'dark',0),b(0,.9,0,.1,1.6,.1,'dark'),b(0,1.85,0,.34,.42,.34,'uv',0),b(0,2.1,0,.46,.08,.46,'dark',0)]},
 ...DECOR
}
// Which page of the building bar a part is on.
export const PAGES=[['wall','壁・床'],['roof','屋根'],['deco','飾り']]
const PAGE_OF={floor:'wall',wall:'wall',door:'wall',window:'wall',stairs:'wall',fence:'wall',pillar:'wall',ceiling:'roof',gable:'roof',bed:'deco',table:'deco',lamp:'deco'}
for(const [k,v] of Object.entries(PIECES))if(v.page===undefined)v.page=PAGE_OF[k]

// The shabby and the grand versions. Walls, floors and stairs stay where they are; only the look changes.
const SWAP={
 poor:{plaster:'rot',wood:'rot',tile:'tin',cloth:'sack',white:'grime',glass:null},
 rich:{plaster:'marble',wood:'parquet',tile:'blue',dark:'gold',white:'ivory',cloth:'royal'}
}
const hidden=list=>list.filter(o=>o[7]).map(o=>[...o.slice(0,6),null,o[7]])
const planks=(z,top)=>[3.1,2.75,3.2,2.55,3,3.2,2.7].map((h,i)=>v(-1.29+i*.43,Math.min(h,top)/2,z+(i%3-1)*.035,.36,Math.min(h,top),.09,'rot'))
const POOR={
 floor:[...hidden(PIECES.floor.boxes),...[0,1,2,3,4,5].map(i=>v((i%2)*.06-.03,.1+(i%3)*.008,-1.25+i*.5,2.9-(i%3)*.14,.2,.43,'rot'))],
 wall:[...hidden(PIECES.wall.boxes),...planks(-1.5,3.2),v(0,.8,-1.42,3,.16,.07,'dark'),v(0,2.35,-1.42,3,.14,.07,'dark'),v(.55,1.45,-1.57,.95,.8,.05,'tin')],
 gable:[b(0,3.1,0,3,.2,3,'rot',2),v(-.7,3.24,.05,1.75,.07,3.3,'tin'),v(.82,3.28,-.1,1.6,.07,3.15,'tarp'),v(.5,3.42,.6,.32,.2,.28,'grime'),v(-.95,3.4,-.8,.36,.22,.3,'dark'),v(1.1,3.38,.9,.24,.14,.3,'grime')],
 pillar:[b(0,1.6,0,.26,3.2,.26,'rot'),v(.16,1.1,0,.09,2.1,.09,'rot'),v(0,2.3,0,.34,.14,.34,'sack')],
 fence:[...hidden(PIECES.fence.boxes),...[-1.35,-.8,-.15,.45,1,1.38].map((x,i)=>v(x,[.55,.66,.42,.6,.5,.65][i],-1.5,.11,[1.1,1.32,.84,1.2,1,1.3][i],.1,'rot')),v(-.1,.82,-1.5,2.7,.09,.06,'dark')],
 bed:[b(0,.22,0,1.15,.16,2,'sack'),v(0,.34,-.72,.66,.12,.36,'grime'),v(.12,.32,.45,.9,.05,.8,'tarp')],
 table:[b(0,.36,0,.95,.72,.8,'rot'),v(0,.18,0,.99,.07,.84,'dark'),v(0,.55,0,.99,.07,.84,'dark'),v(.18,.82,.05,.16,.2,.16,'tin')],
 lamp:[v(0,.3,0,.55,.6,.55,'tin'),v(0,1.05,0,.09,1.5,.09,'rot'),v(.02,1.9,0,.2,.3,.2,'uv'),v(0,2.09,0,.34,.06,.34,'tin')]
}
const cornice=v(0,3.04,-1.5,3.02,.16,.34,'gold')
const pilasters=[-1.43,1.43].flatMap(x=>[v(x,1.6,-1.5,.14,3.2,.36,'gold'),v(x,2.55,-1.74,.14,.26,.14,'crystal'),v(x,2.55,-1.26,.14,.26,.14,'crystal')])
const RICH={
 floor:[v(0,.205,0,2.2,.02,2.2,'gold'),v(0,.215,0,2.04,.024,2.04,'royal')],
 wall:[cornice,...pilasters,v(0,1.05,-1.5,3.01,.06,.25,'gold'),v(0,2,-1.5,.9,1.1,.25,'gold'),v(0,2,-1.5,.74,.94,.28,'royal')],
 door:[cornice,...[-.98,.98].flatMap(x=>[v(x,1.35,-1.72,.22,2.7,.22,'ivory'),v(x,.14,-1.72,.32,.28,.32,'gold'),v(x,2.74,-1.72,.32,.16,.32,'gold')]),v(0,2.9,-1.72,2.4,.18,.34,'gold')],
 window:[cornice,v(0,2.44,-1.5,1.96,.09,.3,'gold'),v(-.92,1.75,-1.5,.09,1.34,.3,'gold'),v(.92,1.75,-1.5,.09,1.34,.3,'gold'),v(0,1.75,-1.5,1.84,.05,.25,'gold')],
 ceiling:[v(0,2.86,0,.06,.32,.06,'gold'),v(0,2.68,0,.7,.06,.7,'gold'),...[[-.33,-.33],[.33,-.33],[-.33,.33],[.33,.33],[0,0]].map(([x,z])=>v(x,2.77,z,.1,.14,.1,'crystal'))],
 gable:[...[-1.66,1.66].flatMap(a=>[v(a,3.2,0,.14,.16,3.44,'gold'),v(0,3.2,a,3.44,.16,.14,'gold')]),v(0,4.74,0,3.34,.1,.22,'gold'),v(0,4.98,0,.12,.42,.12,'gold'),v(0,5.24,0,.24,.24,.24,'crystal')],
 pillar:[b(0,1.6,0,.42,3.2,.42,'ivory'),v(0,.14,0,.66,.28,.66,'gold'),v(0,3.04,0,.66,.24,.66,'gold')],
 stairs:[0,1,2,3,4,5,6,7].map(i=>v(0,(i+1)*.4+.012,.844-i*.3125,1.5,.024,.3125,'royal')),
 fence:[...hidden(PIECES.fence.boxes),v(0,1.17,-1.5,3,.1,.18,'gold'),v(0,.14,-1.5,3,.08,.14,'gold'),...[-1.4,-.93,-.47,0,.47,.93,1.4].map(x=>v(x,.64,-1.5,.11,.96,.11,'ivory'))],
 bed:[b(0,.34,0,1.8,.34,2.35,'gold'),v(0,.6,.04,1.66,.2,2.18,'ivory'),v(0,.72,.34,1.7,.08,1.5,'royal'),v(-.4,.78,-.78,.62,.16,.4,'ivory'),v(.4,.78,-.78,.62,.16,.4,'ivory'),v(0,1.05,-1.16,1.9,1.2,.14,'gold'),
  ...[-.88,.88].flatMap(x=>[-1.12,1.12].map(z=>v(x,1.2,z,.1,2.2,.1,'gold'))),v(0,2.34,0,1.96,.1,2.44,'royal')],
 table:[b(0,.82,0,1.8,.12,1.05,'parquet'),v(0,.89,0,1.3,.02,.5,'royal'),...[-.76,.76].flatMap(x=>[-.4,.4].map(z=>v(x,.39,z,.13,.78,.13,'gold'))),
  ...[-.45,.45].flatMap(x=>[v(x,1.03,0,.06,.3,.06,'gold'),v(x,1.23,0,.07,.11,.07,'crystal')]),v(0,.99,0,.26,.18,.26,'gold')],
 lamp:[v(0,.1,0,.8,.2,.8,'gold'),b(0,.95,0,.14,1.7,.14,'gold'),v(0,1.7,0,1,.07,.07,'gold'),v(0,1.7,0,.07,.07,1,'gold'),...[[-.46,0],[.46,0],[0,-.46],[0,.46]].map(([x,z])=>v(x,1.86,z,.14,.24,.14,'crystal')),v(0,2.08,0,.34,.44,.34,'uv'),v(0,2.36,0,.46,.08,.46,'gold')]
}
// These are replaced outright; the rest are recoloured and, when grand, decorated on top.
const WHOLE={poor:['floor','wall','gable','pillar','fence','bed','table','lamp'],rich:['pillar','fence','bed','table','lamp']}
function shapes(t,g){
 const base=PIECES[t].boxes
 if(g==='std'||!SWAP[g])return base
 if(DECOR[t])return DECOR[t][g]
 const own=(g==='poor'?POOR:RICH)[t]
 if(own&&WHOLE[g].includes(t))return own
 const painted=base.map(o=>{const s=[...o];if(s[6] in SWAP[g])s[6]=SWAP[g][s[6]];return s})
 if(g==='poor'&&(t==='door'||t==='window'))painted.push(v(-.3,t==='door'?2.75:1.9,-1.37,2,.13,.06,'dark'),v(.2,t==='door'?3:1.6,-1.36,2.2,.12,.06,'rot'))
 return own?[...painted,...own]:painted
}

// One-tap houses: [piece, cell x, cell z, storey, quarter turns]
// Outer walls of a w by d house. The door faces the runner (the high-z side).
function shell(w,d,storey,{door=-1,back='wall'}={}){
 const out=[]
 for(let x=0;x<w;x++)for(let z=0;z<d;z++){
  if(!storey)out.push(['floor',x,z,0,0])
  if(x===0)out.push(['window',x,z,storey,1])
  if(x===w-1)out.push([w<3||z===1?'wall':'window',x,z,storey,3])
  if(z===0)out.push([x===1&&w===3?'window':back,x,z,storey,0])
  if(z===d-1)out.push([x===door?'door':'window',x,z,storey,2])
 }
 return out
}
const all=(t,w,d,storey,skip)=>Array.from({length:w*d},(_,n)=>[t,n%w,n/w|0,storey,0]).filter(([,x,z])=>x+','+z!==skip)
const MANSION=[
 ...shell(3,3,0,{door:1}),...all('ceiling',3,3,0,'2,0'),['stairs',2,0,0,0],['table',0,0,0,0],['lamp',0,1,0,0],['table',2,2,0,0],['lamp',0,2,0,0],
 // Porch with a balcony over it
 ...[0,1,2].flatMap(x=>[['floor',x,3,0,0],['ceiling',x,3,0,0],['fence',x,3,1,2]]),['pillar',0,3,0,0],['pillar',2,3,0,0],['fence',0,3,1,1],['fence',2,3,1,3],
 ...shell(3,3,1,{door:1}),...all('gable',3,3,1),['bed',0,0,1,0],['bed',0,1,1,0],['lamp',1,0,1,0],['table',0,2,1,0],['lamp',2,2,1,0]
]
// The houses in the settlements.
const VILLAGE=[
 {name:'ボロ小屋',grade:'poor',pieces:[['floor',0,0,0,0],['floor',0,1,0,0],['wall',0,0,0,0],['window',0,0,0,1],['wall',0,0,0,3],['wall',0,1,0,1],['window',0,1,0,3],['door',0,1,0,2],['gable',0,0,0,0],['gable',0,1,0,0],['bed',0,0,0,0],['lamp',0,1,0,0]]},
 {name:'一軒家',grade:'std',pieces:[...shell(2,2,0,{door:0}),...all('gable',2,2,0),['bed',0,0,0,0],['lamp',1,0,0,0],['table',1,1,0,0]]},
 {name:'豪邸',grade:'rich',pieces:MANSION},
 {name:'2階建て',pieces:[...shell(2,2,0,{door:0}),['ceiling',0,0,0,0],['ceiling',1,0,0,0],['ceiling',0,1,0,0],['stairs',1,1,0,2],...shell(2,2,1),...[0,1].flatMap(x=>[0,1].map(z=>['gable',x,z,1,0])),['bed',0,0,1,0],['table',0,1,1,0],['lamp',1,0,1,0],['lamp',0,0,0,0]]},
 {name:'見張り台',pieces:[['pillar',0,0,0,0],['ceiling',0,0,0,0],['pillar',0,0,1,0],['ceiling',0,0,1,0],['stairs',0,1,0,0],['ceiling',0,-1,0,0],['stairs',0,-1,1,2],['fence',0,0,2,1],['fence',0,0,2,2],['fence',0,0,2,3],['lamp',0,0,2,0]]}
]

function texture(kind){
 const c=document.createElement('canvas');c.width=c.height=128
 const g=c.getContext('2d');let seed=kind.length*311+7
 const r=()=>((seed=seed*16807%2147483647)/2147483647)
 g.fillStyle={wood:'#9a764a',plaster:'#cfc6ae',tile:'#8d3f31',stone:'#8d8b84',kawara:'#4a535e',rot:'#66614f',tin:'#7b5a45',marble:'#efebe2',parquet:'#8a3f22',blue:'#1f3f78'}[kind];g.fillRect(0,0,128,128)
 for(let i=0;i<900;i++){g.fillStyle=r()<.5?'#00000018':'#ffffff18';g.fillRect(r()*128,r()*128,1+r()*3,1+r()*3)}
 g.strokeStyle='#2a1a1066';g.lineWidth=2
 if(kind==='stone')for(let y=0;y<128;y+=32)for(let x=(y/32%2)*-22;x<128;x+=44){g.fillStyle=['#00000022','#ffffff18','#00000008'][r()*3|0];g.fillRect(x+2,y+2,40,28);g.strokeStyle='#2c2a2499';g.lineWidth=3;g.strokeRect(x+1,y+1,42,30)}
 if(kind==='kawara')for(let x=0;x<128;x+=16){g.fillStyle='#00000055';g.fillRect(x,0,5,128);g.fillStyle='#ffffff2a';g.fillRect(x+8,0,4,128);for(let y=0;y<128;y+=32){g.fillStyle='#00000040';g.fillRect(x,y,16,3)}}
 if(kind==='tin'){for(let x=0;x<128;x+=11){g.fillStyle='#00000033';g.fillRect(x,0,4,128);g.fillStyle='#ffffff22';g.fillRect(x+5,0,2,128)}for(let i=0;i<40;i++){g.fillStyle=r()<.6?'#8a3d1366':'#2b1a1055';g.beginPath();g.arc(r()*128,r()*128,2+r()*9,0,7);g.fill()}}
 if(kind==='rot')for(let i=0;i<26;i++){g.fillStyle=r()<.5?'#1d241555':'#00000044';g.fillRect(r()*128,r()*128,2+r()*5,8+r()*40)}
 if(kind==='marble'){g.strokeStyle='#8a8f9a66';for(let i=0;i<9;i++){let x=r()*128,y=r()*128;g.lineWidth=.6+r()*1.4;g.beginPath();g.moveTo(x,y);for(let j=0;j<6;j++){x+=r()*30-12;y+=r()*26-10;g.lineTo(x,y)}g.stroke()}g.strokeStyle='#2a1a1066';g.lineWidth=2}
 if(kind==='parquet')for(let x=0;x<128;x+=32)for(let y=0;y<128;y+=32){g.strokeStyle='#2a0d0588';for(let i=4;i<32;i+=8){g.beginPath();if((x+y)%64){g.moveTo(x+i,y);g.lineTo(x+i,y+32)}else{g.moveTo(x,y+i);g.lineTo(x+32,y+i)}g.stroke()}}
 if(kind==='wood'||kind==='rot')for(let y=0;y<128;y+=21){g.beginPath();g.moveTo(0,y);g.lineTo(128,y);g.stroke();const x=r()*128;g.beginPath();g.moveTo(x,y);g.lineTo(x,y+21);g.stroke()}
 if(kind==='tile'||kind==='blue')for(let y=0;y<128;y+=26)for(let x=y%52?0:13;x<128;x+=26){g.beginPath();g.arc(x+13,y+13,13,0,Math.PI);g.stroke()}
 if(kind==='plaster'){g.strokeStyle='#6b5a4444';for(let i=0;i<6;i++){let x=r()*128,y=r()*128;g.beginPath();g.moveTo(x,y);for(let j=0;j<5;j++){x+=r()*16-8;y+=r()*14;g.lineTo(x,y)}g.stroke()}}
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;return map
}
const turned=([x,y,z,w,h,d,m,k],q)=>{for(let i=0;i<q;i++)[x,z,w,d]=[z,-x,d,w];return [x,y,z,w,h,d,m,k]}
const AHEAD=[[0,-1],[-1,0],[0,1],[1,0]]
const boxesOf=(t,i,k,base,q,g)=>shapes(t,g).map(src=>{
 const [x,y,z,w,h,d,m,kind]=turned(src,q),cx=i*CELL+x,cy=base+y,cz=k*CELL+z
 return {x:cx-w/2,X:cx+w/2,y:cy-h/2,Y:cy+h/2,z:cz-d/2,Z:cz+d/2,m,kind}
})
// A preset turned by q quarters, as [piece, cell x, cell z, storey, turns] around the world point x,z.
function layout(h,q,x,z){
 const span=n=>{const all=h.pieces.map(p=>p[n]);return [Math.min(...all),Math.max(...all)]}
 const [x0,x1]=span(1),[z0,z1]=span(2)
 const list=h.pieces.map(([t,px,pz,s,r,g])=>{
  let dx=px-(x0+x1)/2,dz=pz-(z0+z1)/2
  for(let n=0;n<q;n++)[dx,dz]=[dz,-dx]
  return {t,dx,dz,s,r:(r+q)%4,g}
 })
 const ox=list[0].dx-Math.floor(list[0].dx),oz=list[0].dz-Math.floor(list[0].dz)
 const ci=Math.round(x/CELL),ck=Math.round(z/CELL)
 return list.map(o=>[o.t,ci+Math.round(o.dx-ox),ck+Math.round(o.dz-oz),o.s,o.r,o.g])
}
// All the boxes of a preset house, for scenery that is not the player's own.
export const stamp=(index,x,z,base,q,grade)=>layout(VILLAGE[index],q,x,z).flatMap(([t,i,k,s,r])=>boxesOf(t,i,k,base+s*H,r,grade||VILLAGE[index].grade||'std'))

let shared
export function materials(){
 if(shared)return shared
 const M=(color,extra)=>new T.MeshStandardMaterial({color,roughness:.82,...extra})
 return shared={wood:M(0xffffff,{map:texture('wood')}),plaster:M(0xffffff,{map:texture('plaster')}),tile:M(0xffffff,{map:texture('tile')}),
  dark:M(0x3a2c22),white:M(0xe8e2d2),cloth:M(0x8a2f35),glass:M(0x8fc4d8,{roughness:.12,metalness:.4,transparent:true,opacity:.34,depthWrite:false}),
  uv:M(0xd2a8ff,{emissive:0x8a32ff,emissiveIntensity:2.6}),
  rot:M(0xffffff,{map:texture('rot'),roughness:1}),tin:M(0xffffff,{map:texture('tin'),roughness:.7,metalness:.3}),sack:M(0x8d7d55,{roughness:1}),grime:M(0x9a9482,{roughness:1}),tarp:M(0x2f6a78,{roughness:.9}),
  marble:M(0xffffff,{map:texture('marble'),roughness:.24}),parquet:M(0xffffff,{map:texture('parquet'),roughness:.3}),blue:M(0xffffff,{map:texture('blue'),roughness:.3,metalness:.2}),
  gold:M(0xe8a92a,{metalness:.5,roughness:.42,emissive:0x5c3a00,emissiveIntensity:.35}),royal:M(0x7a1230,{roughness:.6}),ivory:M(0xf4eedc,{roughness:.3}),
  crystal:M(0xfff1c4,{emissive:0xffb347,emissiveIntensity:1.7}),stone:M(0xffffff,{map:texture('stone'),roughness:.95}),kawara:M(0xffffff,{map:texture('kawara'),roughness:.55,metalness:.15}),
  water:M(0x3fa6c8,{roughness:.08,metalness:.3,transparent:true,opacity:.72,depthWrite:false}),orange:M(0xe8801c),gem:M(0x6fffd2,{emissive:0x10d8a0,emissiveIntensity:2}),
  beam:new T.MeshBasicMaterial({color:new T.Color(.9,.45,2.2),transparent:true,opacity:.22,depthWrite:false,blending:T.AdditiveBlending}),soil:M(0x4a3524,{roughness:1}),leaf:M(0x5f8a2e,{roughness:1}),flame:M(0xffb13b,{emissive:0xff5a10,emissiveIntensity:3})}
}

export function house(scene,player,hooks){
 const root=new T.Group();scene.add(root)
 const looks=materials()
 const cube=new T.BoxGeometry(),meshes={}
 for(const [name,material] of Object.entries(looks)){
  const mesh=meshes[name]=new T.InstancedMesh(cube,material,CAP)
  mesh.count=0;mesh.frustumCulled=false;mesh.castShadow=!['glass','water','beam'].includes(name);mesh.receiveShadow=name!=='beam';root.add(mesh)
 }
 let pieces=[],queue=[],on=false,type='floor',grade='std',spin=0,storey=0,plan=null
 const slotOf=(t,i,k,base,q)=>{
  const s=PIECES[t].slot,y=Math.round(base*5)
  // A wall between two cells is one slot, whichever side it is placed from.
  if(s==='w')return `w:${i*2+AHEAD[q][0]}:${k*2+AHEAD[q][1]}:${y}`
  return `${s}:${i}:${k}:${y}`
 }
 const dummy=new T.Object3D()
 function redraw(){
  for(const m of Object.values(meshes))m.count=0
  for(const piece of pieces)for(const o of piece.boxes){
   const mesh=meshes[o.m]
   if(!mesh||mesh.count>=CAP)continue
   dummy.position.set((o.x+o.X)/2,(o.y+o.Y)/2,(o.z+o.Z)/2);dummy.scale.set(o.X-o.x,o.Y-o.y,o.Z-o.z);dummy.updateMatrix()
   mesh.setMatrixAt(mesh.count++,dummy.matrix)
  }
  for(const m of Object.values(meshes))m.instanceMatrix.needsUpdate=true
 }
 function add(t,i,k,base,q,g='std'){
  const slot=slotOf(t,i,k,base,q)
  if(pieces.length>=MAX||pieces.some(p=>p.slot===slot))return false
  const piece={t,i,k,base,q,g,slot,boxes:boxesOf(t,i,k,base,q,g)}
  piece.solids=piece.boxes.filter(o=>o.kind).map(o=>({x:o.x,X:o.X,y:o.y,Y:o.Y,z:o.z,Z:o.Z,step:true,home:true}))
  blocks.push(...piece.solids);pieces.push(piece)
  return true
 }
 function drop(piece){
  for(const s of piece.solids){const n=blocks.indexOf(s);if(n>=0)blocks.splice(n,1)}
  pieces.splice(pieces.indexOf(piece),1)
 }
 function store(){try{localStorage.setItem('nr-home',JSON.stringify(pieces.map(p=>[p.t,p.i,p.k,p.base,p.q,p.g])))}catch{}}
 try{
  for(const [t,i,k,base,q,g] of JSON.parse(localStorage.getItem('nr-home'))||[])if(PIECES[t]&&[i,k,base,q].every(Number.isFinite))add(t,i,k,base,q&3,GRADES[g]?g:'std')
  redraw()
 }catch{}

 const quarter=()=>Math.round(player.yaw/(Math.PI/2)+8)%4
 // Keep to the floors of whatever is already built nearby.
 function level(x,z){
  let best=player.p.y,near=1.2
  for(const p of pieces){
   if(Math.abs(p.i*CELL-x)>7||Math.abs(p.k*CELL-z)>7)continue
   const base=p.base+Math.round((player.p.y-p.base)/H)*H,d=Math.abs(base-player.p.y)
   if(d<near){near=d;best=base}
  }
  return Math.round(best*20)/20
 }
 const hitsRunner=list=>list.some(o=>o.kind&&o.Y>player.p.y+.46&&o.y<player.p.y+1.7&&player.p.x>o.x-.27&&player.p.x<o.X+.27&&player.p.z>o.z-.27&&player.p.z<o.Z+.27)
 // Where the chosen piece would go, from where the runner is looking.
 function aim(){
  const look=quarter(),q=(look+spin)%4
  const reach=player.pitch<-.15?T.MathUtils.clamp(1.68/Math.tan(-player.pitch),1.6,9):4.5
  let x=player.p.x-Math.sin(player.yaw)*reach,z=player.p.z-Math.cos(player.yaw)*reach
  if(PIECES[type].slot==='w'){x-=AHEAD[q][0]*CELL/2;z-=AHEAD[q][1]*CELL/2}
  const i=Math.round(x/CELL),k=Math.round(z/CELL),base=level(i*CELL,k*CELL)+storey*H
  const list=boxesOf(type,i,k,base,q,grade),slot=slotOf(type,i,k,base,q)
  return {i,k,base,q,list,ok:!pieces.some(p=>p.slot===slot)&&!hitsRunner(list)&&pieces.length<MAX}
 }

 const ghost=new T.Group();scene.add(ghost)
 const ghostMat=new T.MeshBasicMaterial({color:0x66ff99,transparent:true,opacity:.32,depthWrite:false})
 const mark=new T.LineSegments(new T.EdgesGeometry(cube),new T.LineBasicMaterial({color:new T.Color(3,.5,.3),depthTest:false,transparent:true}))
 mark.visible=false;scene.add(mark)
 const ray=new T.Ray(),hit=new T.Vector3(),box=new T.Box3()
 let target=null
 function looked(camera){
  camera.getWorldPosition(ray.origin);camera.getWorldDirection(ray.direction)
  let best=null,near=11
  for(const p of pieces)for(const o of p.boxes){
   if(o.m==='beam')continue
   box.min.set(o.x,o.y,o.z);box.max.set(o.X,o.Y,o.Z)
   if(!ray.intersectBox(box,hit))continue
   const d=hit.distanceTo(ray.origin)
   if(d<near){near=d;best=p}
  }
  return best
 }
 function place(){
  plan=aim()
  if(!plan.ok)return hooks.toast('ここには置けない')
  add(type,plan.i,plan.k,plan.base,plan.q,grade);redraw();store();hooks.sound(260,110,.14,.16)
 }
 function destroy(){
  if(!target)return hooks.toast('壊したい所に照準を合わせて')
  drop(target);target=null;redraw();store();hooks.sound(120,40,.25,.22)
 }
 // How well a spot suits a building: null when something is in the way, else the share of it with ground beneath.
 function fits(cells,base,top){
  let held=0
  for(const [i,k] of cells){
   const x=i*CELL,z=k*CELL
   if(blocks.some(o=>!o.home&&o.Y>base+2.5&&o.y<base+2&&o.x<x+1.4&&o.X>x-1.4&&o.z<z+1.4&&o.Z>z-1.4))return null
   if(pieces.some(p=>p.i===i&&p.k===k&&p.base>base-1&&p.base<base+top))return null
   if(blocks.some(o=>!o.home&&o.Y>base-1.2&&o.Y<base+.4&&x>o.x&&x<o.X&&z>o.z&&z<o.Z))held++
  }
  return held/cells.length
 }
 function preset(index){
  const h=BUILDINGS[index],look=grade,plan=h.grades[look],q=quarter(),spot=player.p
  // Turn the plan to face the runner and set it just ahead, or a little aside if that is where it fits.
  const deep=plan.pieces.map(p=>p[2]),far=(Math.max(...deep)-Math.min(...deep)+1)*CELL/2+4.5
  const top=(Math.max(...plan.pieces.map(p=>p[3]))+1)*H
  let best=null
  for(const extra of [0,3,6,9])for(const side of [0,-6,6,-12,12]){
   const x=spot.x+AHEAD[q][0]*(far+extra)-AHEAD[q][1]*side,z=spot.z+AHEAD[q][1]*(far+extra)+AHEAD[q][0]*side,base=level(Math.round(x/CELL)*CELL,Math.round(z/CELL)*CELL)
   const list=layout(plan,q,x,z),cells=[...new Map(list.map(([,i,k])=>[i+','+k,[i,k]])).values()]
   const held=fits(cells,base,top)
   if(held===null)continue
   const score=held-(extra+Math.abs(side))*.012
   if(!best||score>best.score)best={list,base,score}
  }
  if(!best){hooks.toast('ここは狭い。広い屋上や道で建てて');return false}
  if(pieces.length+best.list.length>MAX){hooks.toast('部品がいっぱい。いらない家を壊して');return false}
  queue=best.list.map(([t,i,k,s,r,g])=>[t,i,k,best.base+s*H,r,g||look])
  // Raise it from the ground up.
  queue.sort((a,c)=>a[3]-c[3])
  hooks.toast(GRADES[look].label+'：'+plan.name+' を建てる');return true
 }
 let wait=0
 function tick(dt,camera){
  if(queue.length&&(wait-=dt)<=0){
   wait=.04
   let built=false
   for(let n=Math.max(1,Math.ceil(queue.length/40));n>0&&queue.length;n--){
    const [t,i,k,base,q,g]=queue.shift(),list=boxesOf(t,i,k,base,q,g)
    if(!hitsRunner(list)&&add(t,i,k,base,q,g))built=true
   }
   if(built){redraw();hooks.sound(200+Math.random()*200,90,.1,.1)}
   if(!queue.length)store()
  }
  ghost.visible=on
  mark.visible=false
  if(!on)return
  plan=aim()
  while(ghost.children.length<plan.list.length)ghost.add(new T.Mesh(cube,ghostMat))
  ghost.children.forEach((m,n)=>{
   const o=plan.list[n];m.visible=!!o
   if(o){m.position.set((o.x+o.X)/2,(o.y+o.Y)/2,(o.z+o.Z)/2);m.scale.set(o.X-o.x+.03,o.Y-o.y+.03,o.Z-o.z+.03)}
  })
  ghostMat.color.set(plan.ok?0x66ff99:0xff5540)
  target=looked(camera)
  if(target){
   const min=new T.Vector3(1e9,1e9,1e9),max=min.clone().negate()
   for(const o of target.boxes){min.x=Math.min(min.x,o.x);min.y=Math.min(min.y,o.y);min.z=Math.min(min.z,o.z);max.x=Math.max(max.x,o.X);max.y=Math.max(max.y,o.Y);max.z=Math.max(max.z,o.Z)}
   mark.position.copy(min).add(max).multiplyScalar(.5);mark.scale.copy(max).sub(min);mark.visible=true
  }
 }
 // A lamp keeps the dark away, like a shelter.
 const LIGHT={lamp:4.5,torch:4,beacon:9}
 const safe=p=>pieces.some(o=>LIGHT[o.t]&&Math.abs(p.y-o.base)<2&&Math.hypot(p.x-o.i*CELL,p.z-o.k*CELL)<LIGHT[o.t])
 // Push an infected body back out of the walls.
 function block(p){
  for(const piece of pieces){
   if(Math.abs(piece.i*CELL-p.x)>3||Math.abs(piece.k*CELL-p.z)>3)continue
   for(const o of piece.solids){
    const r=.36
    if(o.Y<p.y+.46||o.y>p.y+1.7||p.x<=o.x-r||p.x>=o.X+r||p.z<=o.z-r||p.z>=o.Z+r)continue
    const out=[[o.x-r-p.x,'x'],[o.X+r-p.x,'x'],[o.z-r-p.z,'z'],[o.Z+r-p.z,'z']].sort((a,b)=>Math.abs(a[0])-Math.abs(b[0]))[0]
    p[out[1]]+=out[0]
   }
  }
 }
 function walled(a,c){
  const from=a.clone(),to=c.clone();from.y+=1.2;to.y+=1.2
  const d=from.distanceTo(to);ray.origin.copy(from);ray.direction.copy(to).sub(from).normalize()
  return pieces.some(piece=>Math.abs(piece.i*CELL-a.x)<6&&Math.abs(piece.k*CELL-a.z)<6&&piece.solids.some(o=>{
   box.min.set(o.x,o.y,o.z);box.max.set(o.X,o.Y,o.Z)
   return ray.intersectBox(box,hit)&&hit.distanceTo(from)<d
  }))
 }
 return {tick,place,destroy,preset,safe,block,walled,
  toggle(v=!on){on=v;if(!v){spin=storey=0;ghost.visible=mark.visible=false;target=null}return on},
  pick(t){type=t;spin=0},
  rank(g){grade=GRADES[g]?g:Object.keys(GRADES)[(Object.keys(GRADES).indexOf(grade)+1)%3];hooks.toast('ランク：'+GRADES[grade].label)},turn(){spin=(spin+1)%4;hooks.sound(500,700,.07,.07)},
  lift(n){storey=T.MathUtils.clamp(storey+n,-2,4);hooks.toast(storey?(storey>0?'+':'')+storey+' 階の高さ':'今の高さ')},
  clear(){queue=[];while(pieces.length)drop(pieces[0]);redraw();store();hooks.toast('家を全部こわした')},
  show(v){root.visible=v;if(!v){ghost.visible=mark.visible=false}},
  get on(){return on},get type(){return type},get grade(){return grade},get count(){return pieces.length},get building(){return queue.length>0},get plan(){return plan},get pieces(){return pieces}
 }
}
