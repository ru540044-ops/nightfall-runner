"""街を 2 km 四方 → 4 km 四方に広げる差し込み（高速道路・新しい場所 15・集落の周り・道ばたの見どころ・外側の UV 拠点・地図）。patch.py から呼ぶ。
もとの街（|i|≤41・|j|≤38 のマス）の建物・集落・拠点の番号は変えない。拠点は後ろに足す（保存は番号なので、今までの記録がそのまま使える）。"""
from pathlib import Path
from patch_world import MODULES as WORLD

SHAPES = ['jp-layers.js', 'jp-mesh.js', 'jp-roof.js', 'jp-solid.js', 'jp-props.js', 'jp-machines.js', 'jp-vend.js', 'jp-trees.js', 'jp-shapes.js', 'jp-surface.js', 'jp-leaves.js']   # 日本の細かい形と写真の質感
MODULES = ['ruin-list.js', 'ruin-green.js', 'ruin-style.js', 'site-list2.js', 'site-list3.js', 'site-list.js', 'city-bounds.js', 'city-parts.js', 'city-road.js', 'city-airport.js', 'city-port.js', 'city-factory.js', 'city-hospital.js', 'city-forest.js',
           'city-kit.js', 'city-spots.js', 'city-amuse2.js', 'city-amuse.js', 'city-mall.js', 'city-school.js', 'city-stadium.js', 'city-prison.js', 'city-base.js', 'city-station.js', 'city-power.js', 'city-lab.js', 'city-grave.js',
           'site-style2.js', 'city-room.js', 'site-rich.js', 'site-rich2.js', 'site-poor.js', 'site-poor2.js', 'site-style.js', 'city-shops.js', 'city-depart.js', 'city-outlet.js', 'city-arcade.js', 'city-aqua.js', 'city-hotel.js', 'city-cinema.js', 'city-zoo.js', 'city-onsen.js', *SHAPES, 'city-build.js', 'city-signs.js', 'city-far.js', 'city-loot.js', 'city-lift.js'] + WORLD + ['city-main.js']
BOOT = 'if(!window.__nrCity.on&&window.__nrHome){window.__nrCity.on=!0;window.__nrCity.boot({G,X:window.__nrX,storage:localStorage,yen:()=>window.__nrHome&&window.__nrHome.yen})}window.__nrCity.tick(dt);'


def city_script(wrap_many):
    photos = (Path(__file__).resolve().parent / 'assets' / 'japan' / 'surfaces.json').read_text(encoding='utf-8').strip()
    props = (Path(__file__).resolve().parent / 'assets' / 'japan' / 'props.json').read_text(encoding='utf-8').strip()
    return ',NRCITY=window.__nrCity=' + wrap_many(MODULES, ['createCity']) + '.createCity({kit:()=>({...NRX.kit(),InstAttr:Cf}),doc:document,win:window,light:()=>NRDISP.mode()==="light",photos:' + photos + ',props:' + props + '})'


def patch_city(html, sub_once):
    s = lambda a, b, label: sub_once(html, a, b, 'city ' + label)
    # 範囲
    html = s('Ue={x0:-996,x1:996,z0:-1001,z1:1001}', 'Ue=NRCITY.BOUNDS', 'bounds')
    html = s('zl=41,kl=38,', 'zl=NRCITY.NEW.i,kl=NRCITY.NEW.j,', 'cells')
    html = s('R0=(n,t)=>uv(n,t)||(', 'R0=(n,t)=>NRCITY.open(n,t)||uv(n,t)||(', 'open cells')
    # UV 拠点: もとの分は今までと同じ順番で決め、外側の分と、新しい場所の分を後ろに足す
    html = s('if(Math.abs(i)>zl||Math.abs(s)>kl||R0(i,s)||Math.abs(i)<2&&s>-10&&s<3)continue;', 'if(Math.abs(i)>41||Math.abs(s)>38||R0(i,s)||Math.abs(i)<2&&s>-10&&s<3)continue;', 'old pads')
    html = s('o<.55?"roof":o<.85?"street":"tall")}const Ec=new Map;',
             'o<.55?"roof":o<.85?"street":"tall")}NRCITY.base=jr.size+3;for(const[n,t,e]of NRCITY.outerPads(rr,(i,j)=>jr.has(i+","+j)))jr.set(n+","+t,e);const Ec=new Map;', 'new pads')
    html = s(':{x:s.x,y:s.y,z:s.z})}let Sn;', ':{x:s.x,y:s.y,z:s.z})}for(const p of NRCITY.PLACES)pu.push({x:p.pad[0],y:Jt,z:p.pad[1]});let Sn;', 'place pads')
    # 区画の組み立て
    html = s('t*2*Vn-13,t*2*Vn+39);for(let o=n*2;', 't*2*Vn-13,t*2*Vn+39);NRCITY.chunk(Sn,n,t,{ladder:gl,ladders:e.ladders,uv:Wf});for(let o=n*2;', 'chunk')
    html = s('ml(o*Rn+12,r*Vn,4)||mv(o,r,rr(o,r,2));', 'ml(o*Rn+12,r*Vn,4)||NRCITY.noStreet(o,r)||mv(o,r,rr(o,r,2));', 'street')
    html = s('new Pi(new Cn,new Pe({roughness:.9}),600)', 'new Pi(new Cn,new Pe({roughness:.9}),1100)', 'backdrop')
    html = s('for(let f=0;f<600;f++){const A=c(),p=f%4', 'for(let f=0;f<1100;f++){const A=c(),p=f%4', 'backdrop n')
    # 遠くの目印（観覧車など）。地上を描くたびに、明るさと霧を渡す
    html = s('const t=55+55*n;for(const u of El.children)', 'const t=55+55*n;NRCITY.far(n,$e.fog,El,ne.position);for(const u of El.children)', 'far')
    # うろつく群れ: 新しい場所の壁や建物の中には出さない
    html = s('!(ml(h,(u+f)/2,16)||', '!(ml(h,(u+f)/2,16)||NRCITY.blocked(pe,h,u,f)||', 'roam')
    # 表示: 今いる場所の名前・クリアの条件（もとの街の拠点を全部）
    html = s('textContent=Au(Ut.p.x,Ut.p.z).name+', 'textContent=(NRCITY.nameAt(Ut.p.x,Ut.p.z)||Au(Ut.p.x,Ut.p.z).name)+', 'name')
    html = s('!_r&&Ln.size===ts.length&&(', '!_r&&NRCITY.secured(Ln)&&(', 'win')
    # 地図: 下絵は 1 画素 2 m（iPhone の上限に収める）。大きく拡大した時は、見えているマスだけ描き直してくっきりさせる
    html = s('l.translate(-D,-w);for(const T of eo.values())', 'l.translate(-D,-w);NRCITY.drawMap(l);for(const T of eo.values())', 'radar')
    html = s('function L(){p=document.createElement("canvas"),p.width=d,p.height=C;const D=p.getContext("2d");D.translate(-B,-S),D.fillStyle="#1d2a36",D.fillRect(B,S,d,C);for(let w=-41;w<=41;w++)for(let O=-38;O<=38;O++){const X=no(w,O);',
             'let nrC;function L(){p=document.createElement("canvas"),p.width=d/2,p.height=C/2;const D=p.getContext("2d");D.scale(.5,.5),D.translate(-B,-S),D.fillStyle="#1d2a36",D.fillRect(B,S,d,C),NRCITY.drawMap(D,!0);nrC=(D,x,y,e,f)=>{for(let w=x;w<=y;w++)for(let O=e;O<=f;O++){const X=no(w,O);', 'map cells')
    html = s('D.arc(0,24,9,0,7),D.fill()}let E=0', 'D.arc(0,24,9,0,7),D.fill()};nrC(D,-zl,zl,-kl,kl)}let E=0', 'map cells end')
    html = s('c.drawImage(p,gt(B),mt(S),d*N,C*N),N>.42&&N<2.2){',
             '(N>.8?(c.save(),c.translate(gt(0),mt(0)),c.scale(N,N),c.fillStyle="#1d2a36",c.fillRect(B,S,d,C),NRCITY.drawMap(c,!0),nrC(c,Math.max(-zl,Math.floor((E-_/2/N)/Rn)),Math.min(zl,Math.ceil((E+_/2/N)/Rn)),Math.max(-kl,Math.floor((b-Y/2/N)/Vn)),Math.min(kl,Math.ceil((b+Y/2/N)/Vn))),c.restore()):c.drawImage(p,gt(B),mt(S),d*N,C*N)),N>.42&&N<2.2){', 'map sharp')
    html = s('const O=Math.max(3,Math.min(10,N*7));', 'const O=Math.max(N<.3?1.7:3,Math.min(10,N*7));', 'map pads')
    html = s('</style></head>', 'body.mapping #nrPgBtn,body.mapping #nrdev-btn{display:none!important}\n</style></head>', 'map buttons')
    html = s('for(let T=-5;T<=5;T++)for(let U=-5;U<=5;U++){const J=T*240-12', 'for(let T=-9;T<=9;T++)for(let U=-8;U<=8;U++){const J=T*240-12', 'map names')
    html = s('if(J<Ue.x0||J>Ue.x1||nt<Ue.z0||nt>Ue.z1||', 'if(J<Ue.x0||J>Ue.x1||nt<Ue.z0||nt>Ue.z1||NRCITY.placeAt(J,nt,40)||', 'map names in place')
    html = s('${T.name}　${T.pop}人`,gt(T.x)', '${T.name}${N<.25?"":`　${T.pop}人`}`,gt(T.x)', 'map town names')
    # 引いた地図では、名前が重なる分を出さない（文字の大きさ 9.9 = 入る所が無ければ省く印）。拡大すれば全部出る
    html = s('[nt,ot]=U.find(J)||U[0];return st.push(', '[nt,ot]=U.find(J)||(R===9.9?[-999,-999]:U[0]);return st.push(', 'map label skip')
    html = s('(T.z1-T.z0)*N/2+3),U?"#ff9b6b":"#ffe27a");rt.push', '(T.z1-T.z0)*N/2+3),U?"#ff9b6b":"#ffe27a",N<.25&&!U?9.9:void 0);rt.push', 'map town label')
    return s('N>.5&&Tt("大穴",', 'NRCITY.PLACES.forEach(T=>Tt(T.name,gt(T.x),mt(T.z),4,"#c9e7ff",N<.4?9.9:void 0));N>.5&&Tt("大穴",', 'map places')
