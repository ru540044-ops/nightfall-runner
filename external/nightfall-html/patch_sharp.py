"""くっきりさ・画質ボタン・夜の窓・月と星の差し込み。patch.py から呼ぶ。見た目だけで、当たり判定・敵・感染の暗さの判定は変えない。"""

# 夜の窓（壁のシェーダーの中。nd = 窓の中心からの距離、nf = マスの中の位置、nh / nh2 = 窓ごとの乱数）。
# 縁は、遠くでちらつかないよう 1 画素ぶんぼかす（fwidth）。桟（さん）は、遠くて細くなりすぎたら平均の明るさに寄せる
WINDOW_GLSL = """
 vec2 nfw=clamp(fwidth(nw/ncs)*.7,.0004,.12);
 vec2 npn=1.-smoothstep(vec2(.19,.23)-nfw,vec2(.19,.23)+nfw,nd); float nin=npn.x*npn.y;
 vec2 nfm=1.-smoothstep(vec2(.215,.258)-nfw,vec2(.215,.258)+nfw,nd); float nfr=nfm.x*nfm.y*(1.-nin);
 float nsill=(1.-smoothstep(.235-nfw.x,.235+nfw.x,nd.x))*(1.-smoothstep(.012,.012+nfw.y,abs(nf.y-.252)));
 vec2 nbr=smoothstep(vec2(.007,.008)-nfw*.5,vec2(.007,.008)+nfw*.5,vec2(nd.x,abs(nf.y-(nh2>.6?.61:.52))));
 float nbar=mix(nbr.x*nbr.y,.93,smoothstep(.012,.05,nfw.x)); float ngl=nin*nbar;
 float ncv=fract(nh2*5.7), ncd=ncv<.45?smoothstep(.75-ncv*.7-nfw.y,.75-ncv*.7+nfw.y,nf.y):ncv<.7?smoothstep(.10-nfw.x,.10+nfw.x,nd.x):0.;
 float nroom=.72+.5*smoothstep(.30,.72,nf.y);
 diffuseColor.rgb*=1.-(.72*ngl+.30*nfr+.42*nin*(1.-nbar))*nrWinG; diffuseColor.rgb*=1.+.35*nsill*nrWinG;
 diffuseColor.rgb+=vec3(.020,.034,.050)*ngl*nrWinG*(.25+nf.y+nh*.35);
 nrWl=step(.62,nh)*ngl*mix(nroom*(.7+.6*nh2),.34,ncd); nrWc=mix(vec3(1.,.62,.25),vec3(1.,.86,.62),step(.5,nh2)); nrWc=mix(nrWc,vec3(.6,.8,1.),step(.9,nh2)); }"""

# 月と星。元の夜空の絵に重ねる。r = 見ている向き、h = 高さの角度、b = 夜空の絵の色（明るい雲の所では星を弱くする）
SKY_GLSL = """
 float nrN=1.-smoothstep(.02,.42,day);
 if(nrN>.001&&r.y>-.02){
  float clr=nrN*(1.-.75*smoothstep(.3,2.6,b.r));
  vec2 sp=r.xz/(r.y+.55)*150.; float sw=max(fwidth(sp.x),fwidth(sp.y)); vec2 si=floor(sp);
  float s1=fract(sin(dot(si,vec2(127.1,311.7)))*43758.5453), s2=fract(s1*91.7), s3=fract(s1*517.3);
  float sr=max(.10+.10*s3,sw*.62), sd=length(fract(sp)-vec2(.3+.4*s2,.3+.4*s3));
  c+=clr*smoothstep(.05,.42,h)*step(.952,s1)*(1.-smoothstep(sr*.25,sr,sd))*min(1.,.16/sr)*mix(vec3(.50,.66,1.),vec3(1.,.84,.66),step(.78,s2))*(.75+2.1*s3*s3);
  vec3 mo=normalize(vec3(-.42,.40,-.9)); float md=length(r-mo), mw=max(fwidth(md),.0006), disc=1.-smoothstep(.034-mw,.034+mw,md);
  c+=clr*vec3(.46,.62,.92)*(.16*exp(-md*7.)+.34*exp(-max(0.,md-.034)*46.))*(1.-disc);
  if(disc>0.){
   vec3 mx=normalize(cross(vec3(0.,1.,0.),mo)); vec2 mu=vec2(dot(r-mo,mx),dot(r-mo,cross(mo,mx)))/.034;
   float sea=smoothstep(.46,.60,texture2D(afternoon,mu*.09+vec2(.31,.24)).g), limb=sqrt(max(0.,1.-dot(mu,mu)));
   c=mix(c,vec3(.80,.88,1.)*(.55+.60*limb)*(1.-.34*sea),disc*nrN);
  }
 }"""


def sharp_script(wrap):
    return (',NRDISP=' + wrap('display-mode.js', ['createDisplay']) + '.createDisplay({tune:NRT,storage:(()=>{try{return localStorage}catch{return null}})(),doc:document,isTouch:()=>an,'
            'onChange:()=>{window.__nrQ&&window.__nrQ.reset();NRSCALER.reset();try{xn.userData.day=-1;na(ls())}catch{}}})')


def patch_sharp(html, sub_once):
    # 描く細かさ: 画質（自動 / 高画質 / 軽量）× 動的解像度。ブルームの細かさは今までと同じ（CSS の大きさから決まる）
    html = sub_once(html, 'hn.setPixelRatio(Ps*Math.min(devicePixelRatio,an?1.15:1.5,(an?1120:1920)/Math.max(innerWidth,innerHeight)))',
                    'NRDISP.render(),hn.setPixelRatio(Ps*NRDISP.ratio(innerWidth,innerHeight,devicePixelRatio,hn.capabilities.maxTextureSize))', 'display ratio')
    # 夜空: 地平線の色を少し明るく（真っ黒なビルの影絵にしない）、月と星を足す
    html = sub_once(html, 'vec3 dark=b*vec3(.011,.025,.062);', 'vec3 dark=b*vec3(.014,.031,.070)+vec3(.003,.007,.016);', 'night sky')
    html = sub_once(html, ' c+=vec3(1.,.53,.19)*day*(.021/(d+.012)', SKY_GLSL + '\n c+=vec3(1.,.53,.19)*day*(.021/(d+.012)', 'moon and stars')
    return sub_once(html, '</style></head>', '''#nrVideoRow{display:flex;justify-content:center;margin-top:10px;pointer-events:auto}#nrVideoRow:empty{display:none}
#menu #nrVideo{min-height:44px;padding:8px 14px;font-size:14px;color:#fff;background:var(--ink);border:1px solid #b5daec60;pointer-events:auto;white-space:nowrap}
</style></head>''', 'video css')
