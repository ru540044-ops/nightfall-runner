// 街の小さい部品（塀・板・枠・箱・管・放置車）と、集落の家・塀・テントの表面。元のゲームは、街の部品を「無地の材質 2 つ × 色違い」で、
// 集落を「1 部品に絵 1 枚（塀だと横に引き伸ばされる）」で描いている。これらの材質に、実寸（m）の木目・汚れ・傷・縁のすれを足す。元の絵は street-noise の 1 枚を全部で使い回す。
// 木かどうかは、色（黄土〜こげ茶）と板の薄さで決める。?nogfx では強さ 0（元の見た目）。
const VERT = `uniform float nrSa; varying vec4 nrSu; varying vec4 nrSe; varying float nrSt;
`;
const VBODY = `#include <begin_vertex>
#ifdef USE_INSTANCING
 vec3 sS=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz)), sP=position*sS, sN=abs(normal), sW=instanceMatrix[3].xyz+sP; vec2 sa, sb;
 if(sN.x>.6){sa=sP.zy;sb=sS.zy;}else if(sN.y>.6){sa=sP.xz;sb=sS.xz;}else{sa=sP.xy;sb=sS.xy;}
 if(sb.y>sb.x){sa=sa.yx;sb=sb.yx;}
 #ifdef USE_MAP
  if(nrSa>0.)vMapUv=(sN.x>.6?sW.zy:sN.y>.6?sW.xz:sW.xy)*NR_TILE;
 #endif
 nrSu=vec4(sa+dot(instanceMatrix[3].xyz,vec3(.37,.71,.53))*vec2(1.,.31),sb); nrSe=vec4(sa,sN.x>.6?sW.z:sW.x,sN.y>.6?0.:sW.y+40.); nrSt=min(sS.x,min(sS.y,sS.z));
#else
 nrSu=vec4(0.); nrSe=vec4(0.); nrSt=9.;
#endif`;
const FRAG = `uniform sampler2D nrSm; uniform float nrSa; varying vec4 nrSu; varying vec4 nrSe; varying float nrSt; float nrSr=0.;
`;
// 注意: USE_INSTANCING は頂点側にしか定義されないので、ここでは #ifdef に使わない（まとめ描き以外は nrSu.z = 0 で外れる）。
// gw = 木目、gb = 大きなしみ、gf = ざらつき、gd = 雨だれ（縦の面だけ）。どれも 0〜1。掛け算の平均はほぼ 1（夜の明るさを変えない）
const FBODY = `#include <color_fragment>
 if(nrSa>0.&&nrSu.z>0.){
  vec3 sc=diffuseColor.rgb; float hi=max(sc.r,.001), sat=1.-sc.b/hi, gr=sc.g/hi;
  float wood=step(sc.b,sc.g)*step(sc.g,sc.r)*smoothstep(.30,.42,sat)*(1.-smoothstep(.80,.9,sat))*smoothstep(.42,.54,gr)*(1.-smoothstep(.45,.75,nrSt)); if(NR_WOOD>=0.)wood=NR_WOOD;
  float gw=texture2D(nrSm,nrSu.xy*vec2(.33,.9)).r; vec3 t2=texture2D(nrSm,nrSu.xy*.21).rgb; float gb=t2.g, gf=t2.b, gd=nrSe.w>0.?texture2D(nrSm,vec2(nrSe.z*.43,nrSe.w*.035)).g:0.;
  vec3 w=mix(vec3(1.06,.96,.85),vec3(.94,.99,1.05),gb)*mix(.66,1.28,gw)*(.9+.2*gf);
  float grime=smoothstep(.5,.95,gb*.78+gf*.22), drip=smoothstep(.58,.95,gd)*step(.6,nrSu.w), scr=smoothstep(.94,.98,gw)*step(.55,gf);
  vec3 m=vec3(1.)*mix(1.10,.66,grime)*(.93+.14*gf); m=mix(m,m*vec3(1.03,.88,.74),grime*.6); m*=mix(vec3(1.),vec3(.76,.71,.64),drip*.8); m+=scr*.12;
  vec2 ed=nrSu.zw*.5-abs(nrSe.xy); float e=min(ed.x,ed.y), wear=(1.-smoothstep(.0,.03,e))*smoothstep(.45,.75,gf)*step(.14,nrSu.w);
  m+=wear*.22; w+=wear*.14;
  diffuseColor.rgb*=mix(vec3(1.),mix(m,w,wood),min(nrSa,1.)); nrSr=mix(grime*.3-scr*.2,.2,wood)*min(nrSa,1.);
 }`;

const TILE = 2.4;   // 集落の絵 1 枚の大きさ（m）
/** 材質 m に足す。amount = { value }（強さ。0 で元の見た目）、photo = { value: 絵 } */
export function detail(m, amount, photo, wood = -1) {   // wood: 1 = 木、0 = 木ではない、-1 = 色と薄さで決める
  const before = m.onBeforeCompile, key = 'nrStreet' + (m.metalness > 0.3 ? 'M' : '') + wood; m.customProgramCacheKey = () => key;
  m.onBeforeCompile = (s, r) => {
    if (before) before.call(m, s, r); s.uniforms.nrSa = amount; s.uniforms.nrSm = photo;
    s.vertexShader = `#define NR_TILE ${(1 / TILE).toFixed(4)}\n` + VERT + s.vertexShader.replace('#include <begin_vertex>', VBODY);
    s.fragmentShader = `#define NR_WOOD ${wood.toFixed(1)}\n` + FRAG + s.fragmentShader.replace('#include <color_fragment>', FBODY).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor=clamp(roughnessFactor+nrSr,.12,1.);');
  };
  return m;
}

/** 集落の部品表（名前 → 材質）。無地と絵つきの両方に足す。ガラス・水・光る物は触らない */
const WOOD = { wood: 1, parquet: 1 }, KIT = ['wood', 'plaster', 'tile', 'dark', 'white', 'cloth', 'rot', 'tin', 'sack', 'grime', 'tarp', 'marble', 'parquet', 'blue', 'royal', 'ivory', 'stone', 'kawara', 'soil'];
export function kit(set, amount, photo) {
  for (const k of KIT) { const m = set[k]; if (!m) continue; if (m.map) { m.map.wrapS = m.map.wrapT = 1000; m.map.anisotropy = 4; } detail(m, amount, photo, WOOD[k] || 0); }   // 1000 = 繰り返し
  return set;
}
