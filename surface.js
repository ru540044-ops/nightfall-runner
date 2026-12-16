import * as T from 'three'
let seed=889
export function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
function canvas(size){
 const c=document.createElement('canvas'); c.width=c.height=size
 return c.getContext('2d')
}
function texture(ctx,color=false){
 const t=new T.CanvasTexture(ctx.canvas)
 t.wrapS=t.wrapT=T.RepeatWrapping
 if(color)t.colorSpace=T.SRGBColorSpace
 t.anisotropy=2
 return t
}
export function surface(type){
 const n=512, c=canvas(n),rust=type==='rust',road=type==='road'||type==='street',route=type==='road'
 c.fillStyle='#aaa';c.fillRect(0,0,n,n)
 for(let k=4;k<=n;k*=2){
  const a=canvas(k),d=a.createImageData(k,k)
  for(let i=0;i<k*k;i++){
   d.data.fill(rand()*255,i*4,i*4+3);d.data[i*4+3]=255
  }
  a.putImageData(d,0,0)
  c.globalAlpha=k===n?(road?.39:.3):.29
  c.drawImage(a.canvas,0,0,n,n)
 }
 c.globalAlpha=.75
 function crack(x,y,angle,len,w){
  c.beginPath();c.moveTo(x,y)
  const branches=[]
  for(let j=0;j<len;j++){
   angle+=(rand()-.5)*1.35
   x+=Math.cos(angle)*4;y+=Math.sin(angle)*4;c.lineTo(x,y)
   if(w>1&&rand()<.09)branches.push([x,y,angle+1,16,.7])
  }
  c.lineWidth=w;c.strokeStyle='#242421';c.stroke()
  branches.forEach(a=>crack(...a))
 }
 if(!rust)for(let j=0;j<8;j++)crack(rand()*n,rand()*n,rand()*6,40,1.4)
 for(let j=0;j<4200;j++){
  c.fillStyle=rand()<.5?'#333':'#eee'
  c.fillRect(rand()*n,rand()*n,rand()*2,rand()*2)
 }
 const col=canvas(n),rough=canvas(n),d=c.getImageData(0,0,n,n)
 for(let i=0;i<d.data.length;i+=4){
  let v=d.data[i],ox=rust?T.MathUtils.clamp((125-v)/18,0,1):0
  d.data[i]=v*1.55+6; d.data[i+1]=v*(1.55-ox*.85)+5;d.data[i+2]=v*(1.52-ox*1.1)+4
 }
 col.putImageData(d,0,0)
 for(let i=0;i<d.data.length;i+=4)d.data.fill(255-d.data[i]*.48,i,i+3)
 rough.putImageData(d,0,0)
 const m=new T.MeshStandardMaterial({map:texture(col,true),roughnessMap:texture(rough),bumpMap:texture(c),bumpScale:road?.016:.024,metalness:rust?.5:0})
 if(route)m.userData.feet=Array.from({length:8},()=>new T.Vector2(800,800))
 m.customProgramCacheKey=()=>type
 m.onBeforeCompile=s=>{
 s.vertexShader='varying vec2 coords;\n'+s.vertexShader.replace('#include <uv_vertex>',`
 #include <uv_vertex>
 vec3 p=(instanceMatrix*vec4(position,1.)).xyz;
 vec3 a=abs(normalize(mat3(instanceMatrix)*normal));
 coords=(a.y>.65?p.xz:(a.x>.65?p.zy:p.xy))*.28;
 vMapUv=coords; vBumpMapUv=coords; vRoughnessMapUv=coords;`)
  if(route)s.uniforms.feet={value:m.userData.feet}
  if(road)s.fragmentShader=(route?'uniform vec2 feet[8]; ':'')+'varying vec2 coords;\n'+s.fragmentShader.replace('#include <map_fragment>',`
  #include <map_fragment>
  float stain=texture2D(map,coords*.163).g;
  float wet=smoothstep(.28,.63,stain);
  diffuseColor.rgb*=mix(.48,1.0,wet);
  vec2 joints=abs(fract(coords*.67)-.5);
  diffuseColor.rgb*=.64+.36*smoothstep(.001,.006,min(joints.x,joints.y));
  `+(route?`
  vec2 world=coords/.28;
  float nearest=8.;
  for(int i=0;i<8;i++){
    vec2 gap=(world-feet[i])*vec2(1.,.78);
    nearest=min(nearest,dot(gap,gap));
  }
  diffuseColor.rgb*=.21+.79*smoothstep(0.,.52,nearest);
  world.x-=22.*sign(world.x)*step(14.,abs(world.x));
  float dz=min(min(abs(world.y-1.),abs(world.y+15.)),min(abs(world.y+34.),abs(world.y+71.)));
  float base=length(max(vec2(abs(world.x+4.6),dz)-vec2(1.26,.85),0.));
  bool piped=world.y> -40.|| (world.y< -99.&&world.y> -116.) || world.y< -143.;
  float pipeDist=piped?abs(world.x-3.64)-.58:10.;
  float contact=min(min(base,pipeDist),6.7-abs(world.x));
  diffuseColor.rgb*=mix(.36,1.,smoothstep(-.16,.47,contact));
  `:'')).replace('#include <roughnessmap_fragment>',`
  #include <roughnessmap_fragment>
  roughnessFactor=mix(.24,roughnessFactor,wet);
  `)
 }
 return m
}
export function sky(){
 const m=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,
 uniforms:{day:{value:1},sun:{value:new T.Vector3()}},
 vertexShader:`varying vec3 dir;
 void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`uniform float day;uniform vec3 sun;varying vec3 dir;
 float hash(vec2 p){return fract(sin(dot(mod(p,300.),vec2(43.1,71.7)))*13542.9);}
 float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
 void main(){
 vec3 r=normalize(dir);float h=max(r.y,0.),d=length(r-sun),dusk=sin(day*3.14159);
 float rim=exp(-d*3.5);
 vec3 horizon=mix(vec3(.037,.082,.157),vec3(.65,.72,.81),day)
   +vec3(1.,.32,.11)*dusk+vec3(.9,.43,.11)*day*rim;
 vec3 zen=mix(vec3(.001,.005,.018),vec3(.018,.17,.38),day*day);
 vec3 c=mix(horizon,zen,1.-exp(-h*5.1));
 vec2 p=r.xz/(h+.065)*vec2(1.05,1.53);float n=0.,amp=.49;
 for(int i=0;i<6;i++){n+=amp*noise(p);p=mat2(1.69,1.2,-1.2,1.69)*p+11.;amp*=.51;}
 float coverage=smoothstep(.395,.65,n)*smoothstep(.015,.16,h);
 vec3 vapor=mix(vec3(.035,.054,.105),vec3(.60,.69,.80),day)*(.56+n*.6)
    +vec3(1.7,.76,.3)*rim*day+vec3(.45,.08,.03)*dusk;
 c=mix(c,vapor,coverage);
 float disc=1.-smoothstep(.021,.026,d);
 c+=vec3(1.,.61,.23)*day*(.075/(d+.025)+1.7*exp(-d*12.)+22.*disc);
 gl_FragColor=vec4(c,1.);}`})
 const dome=new T.Mesh(new T.SphereGeometry(370,48,32),m);dome.renderOrder=5;return dome
}
