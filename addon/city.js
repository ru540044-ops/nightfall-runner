// A lived-in, overgrown city at sunset: rooftop shacks, rope bridges, vines, wrecked cars, cables,
// paint on the walls and smoke on the skyline. Each streamed block of the game is dressed as it
// appears, with the game's own parts and materials, so it is freed along with its buildings.
function makeCity(G){
 const kit=G.kit,STREET=G.STREET,CW=24,CD=26
 const {put,box,stone,plain,concrete,rust,glow,beacon,B,M,pipe,solid}=kit
 const dressed=new WeakSet()
 function seeded(i,j,salt){
  let s=(Math.imul(i+700,73856093)^Math.imul(j+700,19349663)^Math.imul(salt+11,83492791))>>>0
  const next=()=>{s=(s+0x6D2B79F5)>>>0;let t=Math.imul(s^s>>>15,1|s);t^=t+Math.imul(t^t>>>7,61|t);return((t^t>>>14)>>>0)/4294967296}
  next();return next
 }
 const pick=(r,list)=>list[r()*list.length|0]
 const clear=(x0,x1,y0,y1,z0,z1)=>!G.blocks.some(b=>b.X>x0&&b.x<x1&&b.Y>y0&&b.y<y1&&b.Z>z0&&b.z<z1)
 const laddered=(x0,x1,z0,z1,y)=>G.ladders.some(l=>Math.abs(l.top-y)<1&&l.x>x0-1.6&&l.x<x1+1.6&&l.z>z0-1.6&&l.z<z1+1.6)
 const inTown=(x,z,pad=6)=>G.sites.some(s=>x>s.x0-pad&&x<s.x1+pad&&z>s.z0-pad&&z<s.z1+pad)

 const LEAF=[0x3d5a22,0x4f6f26,0x2f4a1e,0x6a7a2a,0x55652a],AUTUMN=[0xb8651c,0xc98a22,0x8f4a1a,0xa9741f]
 const CLOTH=[0xc9a12f,0x2f6aa8,0x9c4a32,0x5c6e4a,0xb8ab92,0x7a3f52]
 const PANEL=[0x8a5a3a,0x5d6e78,0x9a8250,0x6f7d5a,0x7c4a3c,0x4f5a66,0xa29474]
 const WOOD=0x6b5138,DARK=0x2b2e30

 // Leaves are two triangles and ropes eight, so that there can be a great many of both.
 const blade=new G.Plane(2,2),foliage=new G.Std({side:G.DoubleSide,roughness:.92}),thin=new G.Cyl(1,1,1,4,1,true)
 const leaf=(r,x,y,z,size,colors=LEAF)=>put(blade,foliage,pick(r,colors),x,y,z,size*1.1,size*.75,size,[r()*3,r()*3,r()*3])
 const spin=new G.Object3D(),up=new G.V(0,1,0),along=new G.V()
 function wire(color,radius,a,b){
  along.set(b[0]-a[0],b[1]-a[1],b[2]-a[2])
  const length=along.length()
  spin.quaternion.setFromUnitVectors(up,along.divideScalar(length))
  put(thin,plain,color,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,radius,length,radius,spin.quaternion)
 }
 // Ivy along the roof edge and hanging down the walls.
 function ivy(r,c,heavy){
  const {x,z,w,d,y}=c
  for(let n=heavy?9:5;n>0;n--){
   const alongX=r()<.5,side=r()<.5?-1:1,u=(r()-.5)*((alongX?w:d)-1.5),long=1.5+r()*r()*11,wide=.3+r()*1.1
   for(let k=0;k<long*9;k++){
    const t=r(),off=u+(r()-.5)*wide*2*(1-t*.6),out=(alongX?d:w)/2+.2+r()*.12,h=y-t*long+.12
    if(h<STREET+.3)continue
    leaf(r,alongX?x+off:x+side*out,h,alongX?z+side*out:z+off,.14+r()*.22)
   }
  }
  for(let n=0;n<(heavy?90:45);n++){
   const alongX=r()<.5,side=r()<.5?-1:1,u=(r()-.5)*(alongX?w:d),out=(alongX?d:w)/2+(r()-.35)*.3
   leaf(r,alongX?x+u:x+side*out,y+.03+r()*.16,alongX?z+side*out:z+u,.12+r()*.2)
  }
 }
 function lamp(x,y,z,h=1.5){
  M(DARK,x,y+h/2,z,.09,h,.09)
  put(box,glow,0xddd7be,x,y+h+.35,z,.1,.7,.1)
  M(DARK,x,y+h+.74,z,.2,.07,.2)
 }
 // A striped awning, sagging a little between its posts.
 function awning(r,x,y,z,w,d,color,tilt){
  for(let k=0;k<5;k++){
   const t=(k+.5)/5-.5
   B(k%2?color:new G.Color(color).multiplyScalar(.82),x+t*w,y-Math.cos(t*Math.PI)*.12+t*tilt,z,w/5+.02,.05,d)
   B(color,x+t*w,y-.2-Math.cos(t*Math.PI)*.12+t*tilt-r()*.08,z+d/2,w/5-.06,.34+r()*.1,.04)
  }
 }
 // Two-storey shacks in the free corners of a roof. Crates lead up to their decks.
 function shack(r,c,firm,count=1){
  const {x,z,w,d,y}=c,S=4.6
  const corners=[[-1,-1],[1,-1],[1,1],[-1,1]],first=r()*4|0
  for(let n=0;n<4;n++){
   const [sx,sz]=corners[(first+n)%4],cx=x+sx*(w/2-.5-S/2),cz=z+sz*(d/2-.5-S/2)
   const x0=cx-S/2,x1=cx+S/2,z0=cz-S/2,z1=cz+S/2
   if(!clear(x0,x1,y+.1,y+5,z0,z1)||laddered(x0,x1,z0,z1,y))continue
   const wall=(wx,wy,wz,ww,wh,wd)=>{if(firm)solid(wx,wy,wz,ww,wh,wd)}
   for(const [px,pz] of [[x0,z0],[x1,z0],[x0,z1],[x1,z1]])M(WOOD,px,y+1.35,pz,.18,2.7,.18)
   // Patched walls on the two outer sides.
   for(let k=0;k<5;k++){
    const u=-S/2+(k+.5)*S/5
    M(pick(r,PANEL),cx+u,y+1.05+r()*.12,cz+sz*S/2,S/5-.03,1.9+r()*.45,.09)
    M(pick(r,PANEL),cx+sx*S/2,y+1.05+r()*.12,cz+u,.09,1.9+r()*.45,S/5-.03)
   }
   wall(cx,y+1.1,cz+sz*S/2,S,2.2,.14);wall(cx+sx*S/2,y+1.1,cz,.14,2.2,S)
   // Deck, with boards you can see between.
   for(let k=0;k<10;k++)M(k%3?0x7a6048:0x5e4a36,x0+(k+.5)*S/10,y+2.72,cz,S/10-.04,.14,S+.3)
   wall(cx,y+2.66,cz,S,.26,S)
   for(let k=0;k<7;k++){
    const u=-S/2+k*S/6
    M(WOOD,cx+u,y+3.25,cz+sz*S/2,.09,.95,.09);M(WOOD,cx+sx*S/2,y+3.25,cz+u,.09,.95,.09)
    if(k<6&&r()<.55)M(pick(r,PANEL),cx+u+S/12,y+3.15,cz+sz*S/2,S/6-.08,.6,.06)
   }
   M(WOOD,cx,y+3.7,cz+sz*S/2,S,.08,.1);M(WOOD,cx+sx*S/2,y+3.7,cz,.1,.08,S)
   for(const px of [x0+.3,x1-.3])M(WOOD,px,y+3.9,cz+sz*(S/2-.3),.1,2.2,.1)
   awning(r,cx,y+4.95,cz+sz*.6,S*.9,S*.62,pick(r,CLOTH),sx*.3)
   awning(r,cx-sx*.3,y+2.5,cz-sz*(S/2+.55),S*.8,1.3,pick(r,CLOTH),-sx*.25)
   lamp(cx-sx*(S/2-.25),y+2.8,cz+sz*(S/2-.3),.6)
   put(box,beacon,0xddd7be,cx,y+2.45,cz,.16,.2,.16)
   // Things that show someone lives here.
   for(let k=0;k<7;k++){
    const px=cx+(r()-.5)*(S-1),pz=cz+(r()-.5)*(S-1),s=.3+r()*.4
    if(r()<.6)M(pick(r,PANEL),px,y+s/2,pz,s,s,s,[0,r(),0]);else pipe(pick(r,[0x7d3b2c,0x3d5a68,0x6d6a31]),.24,[px,y,pz],[px,y+.75,pz],rust)
   }
   M(0x8a8478,cx+sx*.9,y+.5,cz-sz*.2,1.7,.1,.9)
   // Crates to climb, on the open side.
   const stairX=cx-sx*(S/2+.6),room=clear(stairX-.6,stairX+.6,y+.1,y+2,cz-1.4,cz+1.4)&&Math.abs(stairX-x)<w/2-.5
   if(room)for(const [k,h] of [[0,.9],[1,1.8]]){
    const pz=cz+sz*(-.75+k*1.25)
    for(let n=0;n<h/.9;n++)M(n%2?0x8a6a44:0x75582f,stairX,y+.45+n*.9,pz,1.1,.86,1.1)
    wall(stairX,y+h/2,pz,1.1,h,1.1)
   }
   if(!--count)return
  }
 }
 // Odds and ends away from the shack: planters, a tree now and then, laundry, a roof lamp.
 function clutter(r,c){
  const {x,z,w,d,y}=c
  if(r()<.22){
   const tx=x+(r()-.5)*(w-5),tz=z+(r()-.5)*(d-5),h=1.6+r()
   if(clear(tx-1,tx+1,y+.1,y+3,tz-1,tz+1)){
    pipe(0x4a3424,.13,[tx,y,tz],[tx+(r()-.5)*.4,y+h,tz+(r()-.5)*.4],rust)
    M(0x5a4a3a,tx,y+.2,tz,1.2,.4,1.2)
    const colors=r()<.6?AUTUMN:LEAF
    for(let k=0;k<150;k++){
     const a=r()*6.3,q=Math.sqrt(r())*1.5,up=(r()-.5)*1.5
     leaf(r,tx+Math.cos(a)*q,y+h+.3+up,tz+Math.sin(a)*q,.2+r()*.18,colors)
    }
   }
  }
  for(let n=0;n<3;n++){
   const px=x+(r()<.5?-1:1)*(w/2-.55),pz=z+(r()-.5)*(d-3)
   M(0x6a4c34,px,y+.18,pz,.5,.36,1.6)
   for(let k=0;k<14;k++)leaf(r,px+(r()-.5)*.4,y+.45+r()*.3,pz+(r()-.5)*1.5,.14+r()*.14)
  }
  if(r()<.55){
   const lz=z+(r()-.5)*(d-4),a=x-w/2+.5,b=x+w/2-.5
   M(DARK,a,y+1.5,lz,.09,3,.09);M(DARK,b,y+1.5,lz,.09,3,.09)
   wire(0x1a1a1a,.015,[a,y+2.95,lz],[b,y+2.95,lz])
   for(let u=a+.7;u<b-.6;u+=.85+r()*.7){const h=.45+r()*.5;B(pick(r,CLOTH),u,y+2.92-h/2,lz,.55,h,.03)}
  }
  for(let n=r()<.5?1:2;n>0;n--)lamp(x+(r()<.5?-1:1)*(w/2-.4),y,z+(r()-.5)*(d-2))
  for(let n=0;n<14;n++)B(pick(r,[0xb9b2a2,0x8a8172,0x6f7a80]),x+(r()-.5)*(w-1),y+.015,z+(r()-.5)*(d-1),.1+r()*.35,.012,.08+r()*.3,[0,r()*3,0])
 }
 // Rope bridges between roofs. Where the heights differ they climb in low steps, which can be walked up.
 function bridge(r,a,b,alongX){
  const span=alongX?[Math.max(a.z-a.d/2,b.z-b.d/2),Math.min(a.z+a.d/2,b.z+b.d/2)]:[Math.max(a.x-a.w/2,b.x-b.w/2),Math.min(a.x+a.w/2,b.x+b.w/2)]
  if(span[1]-span[0]<9)return
  const lo=alongX?a.x+a.w/2:a.z+a.d/2,hi=alongX?b.x-b.w/2:b.z-b.d/2,len=hi-lo,rise=b.y-a.y
  if(len<1||Math.abs(rise)>3.6)return
  const at=(u,v)=>alongX?[u,v]:[v,u],size=(u,v)=>alongX?[u,v]:[v,u]
  const c=(span[0]+span[1])/2
  const free=(v,y0,y1,u0,u1)=>{const [ax,az]=at(u0,v-1.2),[bx,bz]=at(u1,v+1.2);return clear(Math.min(ax,bx),Math.max(ax,bx),y0,y1,Math.min(az,bz),Math.max(az,bz))}
  // The game has its own bridge here sometimes; otherwise lay one if the way is open.
  const own=Math.abs(rise)<.1&&!free(c,a.y-.5,a.y+.1,lo+len/2-.2,lo+len/2+.2)
  const n=Math.max(1,Math.ceil(Math.abs(rise)/.34),Math.ceil(len/1.2))
  // Counted from the lower roof, so the last step is level with the higher one.
  const top=k=>Math.min(a.y,b.y)+Math.abs(rise)*((rise<0?n-1-k:k)+1)/n
  const height=u=>top(Math.max(0,Math.min(n-1,Math.floor((u-lo)/len*n))))
  if(!own){
   if(r()<.2||!free(c,Math.min(a.y,b.y)-.4,Math.max(a.y,b.y)+2,lo+.3,hi-.3))return
   // Never across the top of a ladder.
   if(G.ladders.some(l=>{const u=alongX?l.x:l.z,v=alongX?l.z:l.x;return u>lo-.6&&u<hi+.6&&Math.abs(v-c)<2}))return
   for(let k=0;k<n;k++){
    const [sx,sz]=at(lo+(k+.5)*len/n,c),[sw,sd]=size(len/n+.12,2.2)
    solid(sx,top(k)-.16,sz,sw,.32,sd)
    // Low steps are walked up like stairs.
    G.blocks[G.blocks.length-1].step=true
   }
   for(let u=lo+.2;u<hi;u+=.42){const [px,pz]=at(u,c+(r()-.5)*.08),[pw,pd]=size(.36,2.25);M(r()<.3?0x6a533c:0x8c7256,px,height(u)-.05,pz,pw,.1,pd)}
  }
  for(const s of [-1.3,1.3]){
   let last
   for(let k=0;k<=5;k++){
    const u=lo+len*k/5,[px,pz]=at(u,c+s),foot=a.y+rise*k/5,top=foot+1.1-Math.sin(k/5*Math.PI)*.22
    M(WOOD,px,foot+.45,pz,.12,1.4,.12)
    if(last){wire(0xb89a68,.04,last,[px,top,pz]);wire(0x2b2e30,.055,[last[0],last[1]-1.25,last[2]],[px,top-1.25,pz])}
    last=[px,top,pz]
   }
  }
  if(r()<.4){const [px,pz]=at(lo,c+1.3);lamp(px,a.y,pz,1.7)}
 }
 // Cables sagging across the gap, some hung with scraps of cloth.
 function cables(r,a,b){
  if(r()>.6)return
  const p=[a.x+(r()-.5)*4,a.y+2.6+r(),a.z+(r()-.5)*8],q=[b.x+(r()-.5)*4,b.y+2.2+r(),b.z+(r()-.5)*8]
  M(DARK,p[0],(a.y+p[1])/2,p[2],.12,p[1]-a.y,.12);M(DARK,q[0],(b.y+q[1])/2,q[2],.12,q[1]-b.y,.12)
  const sag=.6+r()*1.4,at=t=>[p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t-sag*4*t*(1-t),p[2]+(q[2]-p[2])*t]
  const flags=r()<.35
  for(let k=0;k<10;k++){
   wire(0x141414,.022,at(k/10),at((k+1)/10))
   if(flags&&k>1&&k<9){const f=at(k/10);B(pick(r,CLOTH),f[0],f[1]-.22,f[2],.3,.42,.03,[0,r(),0])}
  }
 }
 // An abandoned car, at whatever angle it was left.
 function wreck(r,x,z,yaw){
  const cos=Math.cos(yaw),sin=Math.sin(yaw),truck=r()<.2
  const col=pick(r,[0x6e3a28,0x3f5566,0x8d8980,0x5f5a38,0x34363a,0x7a6a58,0xa29c8c])
  const at=(a,h,b)=>[x+a*cos+b*sin,STREET+h,z-a*sin+b*cos]
  const part=(m,c,a,h,b,w,t,l)=>put(box,m,c,...at(a,h,b),w,t,l,[0,yaw,0])
  part(rust,col,0,.66,0,1.9,.62,4.1);part(rust,col,0,.5,-2.1,1.8,.3,.2);part(rust,DARK,0,.5,2.1,1.8,.3,.2)
  if(truck){part(rust,pick(r,PANEL),0,1.8,.75,2.1,1.7,2.6);part(rust,col,0,1.45,-1.25,1.85,1,1.3);part(plain,0x141a20,0,1.6,-1.93,1.65,.5,.06)}
  else{
   part(plain,0x161d24,0,1.2,.2,1.66,.46,2);part(rust,col,0,1.47,.25,1.68,.1,1.7)
   for(const a of [-.82,.82])for(const b of [-.75,.2,1.15])part(rust,col,a,1.2,b,.08,.5,.1)
  }
  for(const a of [-1,1])for(const b of [-1.35,1.35]){
   pipe(0x0f1011,.37,at(a*.78,.37,b),at(a*1.04,.37,b),plain);pipe(0x55585a,.16,at(a*1.02,.37,b),at(a*1.06,.37,b),plain)
  }
  for(const a of [-.62,.62])part(plain,0xc8c4b0,a,.72,-2.07,.32,.16,.05)
  if(r()<.5)for(let k=0;k<30;k++)leaf(r,...at((r()-.5)*2,.9+r()*.2,1+r()*1.2),.16+r()*.16)
  const along=Math.abs(cos)>.7,[w,l]=along?[1.9,4.1]:[4.1,1.9]
  solid(x,STREET+.75,z,w,truck?1.5:1.1,l)
 }
 // Cars must not sit on the launch pad, a wind tower or the foot of a ladder.
 const open=(x,z)=>Math.hypot(x-36,z-39)>8&&!G.land.towers.some(t=>Math.hypot(x-t.x,z-t.z)<9)&&!G.ladders.some(l=>Math.abs(x-l.x)<2.6&&Math.abs(z-l.z)<3.4)
 // The road beside a cell: wrecks, barricades, rubble, weeds, rubbish.
 function road(r,i,j){
  const x=i*CW+12,z=j*CD-13
  if(inTown(x,z+13)||Math.abs(x)<30&&z>-240&&z<48)return
  // Shelters stand in some streets.
  if(G.cell(i,j)?.kind==='street'||G.cell(i,j-1)?.kind==='street')return
  for(let n=r()<.4?3:2;n>0;n--){
   const cz=z+4+r()*18,cx=x+(r()<.5?-1:1)*(1.4+r()*2.4)
   const yaw=(r()<.22?Math.PI/2:0)+(r()-.5)*.7+(r()<.5?Math.PI:0)
   if(open(cx,cz)&&clear(cx-2.2,cx+2.2,STREET+.2,STREET+2,cz-2.4,cz+2.4))wreck(r,cx,cz,yaw)
  }
  for(let n=0;n<46;n++){
   const px=x+(r()-.5)*9,pz=z+r()*26
   if(r()<.45)B(pick(r,[0xb9b2a2,0x8a8172,0x6b5a48,0x5d6468]),px,STREET+.03,pz,.12+r()*.5,.02,.1+r()*.4,[0,r()*3,0])
   else if(r()<.6)put(stone,concrete,0x807a70,px,STREET+.07,pz,.1+r()*.22,.08+r()*.12,.1+r()*.22,[r(),r(),r()])
   else for(let k=0;k<4;k++)put(blade,foliage,pick(r,LEAF),px+(r()-.5)*.3,STREET+.14,pz+(r()-.5)*.3,.025,.16+r()*.14,.02,[r()-.5,r()*3,r()-.5])
  }
  if(r()<.3){
   const bz=z+3+r()*20,bx=x+(r()<.5?-3:3)
   for(let k=0;k<5;k++)M(pick(r,PANEL),bx+k*.55-1.1,STREET+.55+r()*.2,bz+(r()-.5)*.3,.5,1.1,.12,[0,(r()-.5)*.5,(r()-.5)*.3])
  }
  if(r()<.25)lamp(x+(r()<.5?-4.4:4.4),STREET,z+5+r()*16,2.4)
 }
 // Stall awnings, violet lights and creepers on the walls that face the street.
 function frontage(r,c){
  const {x,z,w,d,y}=c
  for(const side of [-1,1]){
   const wx=x+side*w/2
   for(let n=r()<.5?1:2;n>0;n--){
    const az=z+(r()-.5)*(d-6),color=pick(r,CLOTH),h=STREET+2.9+r()*.5
    for(let k=0;k<6;k++)put(box,plain,k%2?color:0xbdb29a,wx+side*.75,h,az+(k-2.5)*.55,1.5,.05,.56,[0,0,-side*.28])
    M(DARK,wx+side*1.4,STREET+1.3,az-1.6,.07,2.6,.07);M(DARK,wx+side*1.4,STREET+1.3,az+1.6,.07,2.6,.07)
    for(let k=0;k<3;k++){const q=.45+r()*.35;M(pick(r,PANEL),wx+side*(.55+r()*.3),STREET+q/2,az+(k-1)*.9,q,q,q,[0,r(),0])}
    if(r()<.6){M(DARK,wx+side*.16,h+.7,az,.14,.1,.5);put(box,glow,0xddd7be,wx+side*.24,h+.7,az,.08,.09,.9)}
   }
   for(let n=0;n<3;n++){
    const vz=z+(r()-.5)*(d-2),tall=2+r()*r()*9
    for(let k=0;k<tall*11;k++){const t=r();if(STREET+t*tall<y)leaf(r,wx+side*(.2+r()*.1),STREET+t*tall,vz+(r()-.5)*1.7*(1-t*.7),.16+r()*.22)}
   }
  }
  if(r()<.5){
   const fz=z+(r()-.5)*(d-4),h=Math.min(y-1,STREET+6+r()*2),a=x+w/2,b=x+CW-w/2
   if(h>STREET+4)for(let k=0;k<14;k++){
    const t=k/14,u=(k+1)/14,sag=v=>h-v*(1-v)*2.4
    wire(0x141414,.02,[a+(b-a)*t,sag(t),fz],[a+(b-a)*u,sag(u),fz])
    if(k>0)B(pick(r,CLOTH),a+(b-a)*t,sag(t)-.24,fz,.34,.44,.03)
   }
  }
 }
 // Paint on a boarded-up wall.
 const slogans=[['生きのびろ','#e9e4d2'],['夜までに帰れ','#f0d34a'],['灯りを守れ','#b98cff'],['ここは安全だ','#8fe08a'],['走れ','#ff6a50']]
 let signs
 function paintings(){
  return signs||=slogans.map(([text,color])=>{
   const cv=document.createElement('canvas');cv.width=768;cv.height=256
   const g=cv.getContext('2d')
   g.font=`900 ${text.length>4?112:150}px sans-serif`;g.textAlign='center';g.textBaseline='middle'
   g.shadowColor=color;g.shadowBlur=14;g.fillStyle=color;g.fillText(text,384,116)
   g.shadowBlur=0
   for(let k=0;k<26;k++){const px=90+Math.random()*590;g.globalAlpha=.25+Math.random()*.5;g.fillRect(px,140+Math.random()*30,3+Math.random()*3,20+Math.random()*80)}
   const map=new G.CanvasTexture(cv);map.colorSpace=G.SRGB
   return {geometry:new G.Plane(7.2,2.4),material:new G.Std({map,transparent:true,roughness:.95,depthWrite:false,emissive:0xffffff,emissiveMap:map,emissiveIntensity:.18})}
  })
 }
 function graffiti(r,c,meshes){
  const {x,z,w,d,y}=c
  if(y<-12||r()>.3)return
  const alongX=r()<.5,side=r()<.5?-1:1,out=(alongX?d:w)/2+.26,h=Math.max(STREET+2.4,y-3.4-r()*3)
  M(0x6d6458,alongX?x:x+side*(out-.08),h,alongX?z+side*(out-.08):z,alongX?7.4:.1,2.5,alongX?.1:7.4)
  const s=pick(r,paintings()),mesh=new G.Mesh(s.geometry,s.material)
  mesh.position.set(alongX?x:x+side*out,h,alongX?z+side*out:z)
  mesh.rotation.y=alongX?(side>0?0:Math.PI):side*Math.PI/2
  // Freed with the chunk like the game's own meshes; the shared paint stays.
  mesh.dispose=()=>{};mesh.userData.center=new G.V2(x,z)
  G.scene.add(mesh);meshes.push(mesh)
 }
 function settle(made){
  // Small things cast no shadow, to keep the phone quick.
  for(const m of made.meshes)if(m.geometry===blade||m.geometry===thin||m.geometry===stone){m.castShadow=false;m.userData.shadow=false}
  return made
 }
 function dressChunk(chunk){
  const signsMade=[]
  const made=settle(kit.capture(chunk.center,()=>{
   const ci=Math.floor(chunk.center.x/(2*CW)),cj=Math.floor(chunk.center.y/(2*CD))
   for(let i=ci*2;i<ci*2+2;i++)for(let j=cj*2;j<cj*2+2;j++)road(seeded(i,j,3),i,j)
   for(const c of chunk.cells){
    if(c.park||inTown(c.x,c.z))continue
    const r=seeded(c.i,c.j,4)
    if(!c.kind){if(c.w>12)shack(r,c,true,r()<.45?1:r()<.7?2:3);clutter(r,c)}
    ivy(r,c,r()<.35)
    frontage(r,c)
    graffiti(r,c,signsMade)
    for(const [di,dj] of [[1,0],[0,1]]){
     const n=chunk.cells.find(o=>o.i===c.i+di&&o.j===c.j+dj)||G.cell(c.i+di,c.j+dj)
     if(!n||n.park)continue
     bridge(r,c,n,!!di)
     cables(r,c,n)
    }
   }
  }))
  chunk.meshes.push(...made.meshes,...signsMade);chunk.blocks.push(...made.blocks)
 }
 // The buildings along the first route are not streamed: dress them once, leaving the path open.
 function dressRoute(){
  const streamed=new Set()
  for(const chunk of G.chunks.values())for(const b of chunk.blocks)streamed.add(b)
  const roofs=G.blocks.filter(b=>!streamed.has(b)&&b.X-b.x>8&&b.Z-b.z>8&&b.X-b.x<40&&b.Z-b.z<40&&b.Y>STREET+5&&b.Y<20&&b.y<=STREET+1)
  const centre=new G.V2(0,-90),signsMade=[]
  const made=settle(kit.capture(centre,()=>{
   roofs.forEach((b,n)=>{
    const c={x:(b.x+b.X)/2,z:(b.z+b.Z)/2,w:b.X-b.x,d:b.Z-b.z,y:b.Y},r=seeded(n,n*7,5)
    if(inTown(c.x,c.z))return
    ivy(r,c,true)
    if(Math.abs(c.x)>10&&c.w>9&&c.d>9)shack(r,c,false,2)
    graffiti(r,c,signsMade)
    lamp(c.x+(c.x<0?-1:1)*(c.w/2-.4),c.y,c.z)
    const other=roofs.find(o=>o!==b&&Math.abs((o.x+o.X)/2-c.x)<34&&(o.z+o.Z)/2<c.z-6&&(o.z+o.Z)/2>c.z-40)
    if(other)cables(r,c,{x:(other.x+other.X)/2,z:(other.z+other.Z)/2,y:other.Y})
   })
   const r=seeded(1,2,6)
   for(let pz=30;pz>-225;pz-=17)for(const px of [-18,18])if(r()<.55&&clear(px-2.4,px+2.4,STREET+.2,STREET+2,pz-2.4,pz+2.4)&&open(px,pz))wreck(r,px+(r()-.5)*3,pz,(r()-.5)*.9)
  }))
  for(const m of [...made.meshes,...signsMade])m.userData.always=true
 }

 // ---- smoke on the skyline ----
 const PUFFS=14,PLUMES=4
 const soft=document.createElement('canvas');soft.width=soft.height=64
 const paint=soft.getContext('2d'),fade=paint.createRadialGradient(32,32,2,32,32,32)
 fade.addColorStop(0,'rgba(255,255,255,.85)');fade.addColorStop(1,'rgba(255,255,255,0)')
 paint.fillStyle=fade;paint.fillRect(0,0,64,64)
 const smoke=new G.Instanced(new G.Plane(1,1),new G.Basic({map:new G.CanvasTexture(soft),color:0x2a2320,transparent:true,opacity:.5,depthWrite:false}),PUFFS*PLUMES)
 smoke.frustumCulled=false
 G.scene.add(smoke)
 const puff=new G.Object3D()
 let time=0
 function rise(dt){
  time+=dt
  const p=G.player.p,a=Math.floor(p.x/210),b=Math.floor(p.z/210)
  for(let n=0;n<PLUMES;n++){
   const x=(a+(n&1))*210+40+(n*37)%80,z=(b+(n>>1))*210+60-(n*53)%90
   for(let k=0;k<PUFFS;k++){
    const t=(k/PUFFS+time*.018+n*.31)%1,size=3+t*17
    puff.position.set(x+t*t*26+Math.sin(k*9+time*.3)*1.5,STREET+14+t*62,z+Math.cos(k*7)*2)
    puff.quaternion.copy(G.camera.quaternion)
    puff.scale.setScalar(size*Math.min(1,t*8)*(1-Math.max(0,t-.75)*4))
    puff.updateMatrix();smoke.setMatrixAt(n*PUFFS+k,puff.matrix)
   }
  }
  smoke.instanceMatrix.needsUpdate=true
 }

 let routeDone=false
 function update(dt){
  if(!routeDone){routeDone=true;dressRoute()}
  // One block a frame, so that moving around does not stutter.
  for(const chunk of G.chunks.values())if(!dressed.has(chunk)){dressed.add(chunk);dressChunk(chunk);break}
  rise(dt)
 }
 return {update,smoke,pending:()=>[...G.chunks.values()].filter(c=>!dressed.has(c)).length}
}
