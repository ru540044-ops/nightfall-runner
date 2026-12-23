"""外国のマップ（日本）の差し込み。patch.py から、patch_city の後に呼ぶ。部品は addons/world-*.js・jp-*.js（今の街と同じ束 NRCITY に入る）。
いる国は x の位置だけで決まる。今の街のマス・拠点の番号・セーブは変えない（日本の拠点は番号の最後に足す）。"""
MODULES = ['world-list.js', 'jp-plan.js', 'jp-bits.js', 'jp-house.js', 'jp-town.js', 'jp-park.js', 'jp-road.js', 'jp-castle.js', 'jp-halls.js', 'site-jp.js', 'jp-station.js', 'jp-old.js', 'jp-port.js', 'jp-marks.js', 'jp-build.js', 'jp-art.js', 'jp-vend-art.js', 'jp-signs.js', 'jp-far.js', 'jp-map.js', 'world-main.js']
UI = ['world-ui.js']   # スマホの画面の部品（phone-ui.js）より後に置く
BOOT = ('if(!window.__nrFly&&window.__nrHome){window.__nrFly=NRHOME.createFlights({G,X:window.__nrX,world:NRCITY.world,home:window.__nrHome,doc:document,'
        'jet:()=>!!(window.__nrRides&&window.__nrRides.owned("jet"))})}window.__nrFly&&window.__nrFly.tick(dt);')


def patch_world(html, sub_once):
    s = lambda a, b, label: sub_once(html, a, b, 'world ' + label)
    W = 'NRCITY.world.'
    # 地図の外へ出ない: その物がいる国の範囲で止める（プレイヤー・乗り物・押して動く物）
    html = s('i.x=Hi(i.x,Ue.x0,Ue.x1),i.z=Hi(i.z,Ue.z0,Ue.z1),', f'i.x=Hi(i.x,{W}box(i.x).x0,{W}box(i.x).x1),i.z=Hi(i.z,{W}box(i.x).z0,{W}box(i.x).z1),', 'player box')
    for v in ('T', 'w'):
        html = s(f'{v}.p.x=ye.clamp({v}.p.x,Ue.x0,Ue.x1),{v}.p.z=ye.clamp({v}.p.z,Ue.z0,Ue.z1)', f'{v}.p.x=ye.clamp({v}.p.x,{W}box({v}.p.x).x0,{W}box({v}.p.x).x1),{v}.p.z=ye.clamp({v}.p.z,{W}box({v}.p.x).z0,{W}box({v}.p.x).z1)', v + ' box')
    # 区画の読み込み
    html = s('Math.abs(o*2+.5)>zl+.5||Math.abs(r*2+.5)>kl+.5||', f'!{W}chunkIn(o,r,zl,kl)||', 'chunk range')
    html = s('gv(n*2*Rn-12,n*2*Rn+36,t*2*Vn-13,t*2*Vn+39);NRCITY.chunk(Sn,', f'{W}own(n,t)||gv(n*2*Rn-12,n*2*Rn+36,t*2*Vn-13,t*2*Vn+39);({W}own(n,t)?NRCITY.world:NRCITY).chunk(Sn,', 'chunk')
    html = s('return Object.assign(e,s,{center:i})}function Sc(', f'{W}dress(s,i,Sn.scene);return Object.assign(e,s,{{center:i}})}}function Sc(', 'fine shapes')
    html = s('[-12,12,36,a+20]])e.push({x:f,X:A,y:Jt-4,Y:Jt,z:p,Z:g});', f'[-12,12,36,a+20]])e.push({{x:f,X:A,y:Jt-4,Y:Jt,z:p,Z:g}});e.push(...{W}ground());', 'ground')
    html = s('pu.push({x:p.pad[0],y:Jt,z:p.pad[1]});let Sn;', f'pu.push({{x:p.pad[0],y:Jt,z:p.pad[1]}});pu.push(...{W}pads());let Sn;', 'pads')
    html = s('||Math.abs(h)>Ue.x1||Math.abs((u+f)/2)>Ue.z1||', f'||{W}out(h,(u+f)/2)||', 'roam range')
    html = s('NRCITY.far(n,$e.fog,El,ne.position);', f'{W}far(n,$e.fog,El,ne.position,NRCITY.far);', 'far')
    # 大きい地図: いる国の範囲に合わせて作り直す
    html = s('const y=40,d=Ue.x1-Ue.x0+y*2,C=Ue.z1-Ue.z0+y*2,B=Ue.x0-y,S=Ue.z0-y;let nrC;',
             f'const y=40;let nrU=null,d,C,B,S;const nrS=()=>{{const u={W}box(n.p.x);if(u===nrU)return;nrU=u,d=u.x1-u.x0+y*2,C=u.z1-u.z0+y*2,B=u.x0-y,S=u.z0-y,p=null}};nrS();let nrC;', 'map box')
    html = s('E=Math.max(Ue.x0,Math.min(Ue.x1,E)),b=Math.max(Ue.z0,Math.min(Ue.z1,b))', 'E=Math.max(nrU.x0,Math.min(nrU.x1,E)),b=Math.max(nrU.z0,Math.min(nrU.z1,b))', 'map clamp')
    html = s('!i()||!a.hidden||(a.hidden=!1,_=innerWidth,', '!i()||!a.hidden||(nrS(),a.hidden=!1,_=innerWidth,', 'map open')
    # 地図には、いる国の物だけを描く（横長の画面では、もう 1 つの国まで画面に入ってしまう）
    html = s('nrS();let nrC;', 'nrS();const nrI=T=>T.x>nrU.x0-60&&T.x<nrU.x1+60;let nrC;', 'map same world')
    html = s('for(const T of s){gt(T.x0),mt(T.z0);', 'for(const T of s){if(!nrI(T))continue;', 'map sites')
    html = s('for(const T of s){const U=k&&k.place===T.name,', 'for(const T of s){if(!nrI(T))continue;const U=k&&k.place===T.name,', 'map site names')
    html = s('nt=T.kind==="tower"?9:5;U<-12||', 'nt=T.kind==="tower"?9:5;!nrI(T)||U<-12||', 'map marks')
    html = s('const J=gt(T.x),nt=mt(T.z);J<-12||', 'const J=gt(T.x),nt=mt(T.z);!nrI(T)||J<-12||', 'map pads')
    html = s('for(const T of X){const U=gt(T.x),J=mt(T.z);c.fillStyle="#4db8ff"', 'for(const T of X){if(!nrI(T))continue;const U=gt(T.x),J=mt(T.z);c.fillStyle="#4db8ff"', 'map homes')
    html = s('N>.5&&Tt("大穴"', 'N>.5&&nrU.x0<0&&Tt("大穴"', 'map hole')
    html = s('if(J<Ue.x0||J>Ue.x1||', 'if(nrU.x0>0||J<Ue.x0||J>Ue.x1||', 'map districts')
    html = s('const R=(o.marks?.()||[]).map(', f'const R=(o.marks?.()||[]).filter(T=>{W}at(T.x)==={W}at(D)).map(', 'radar marks')
    # 倒れた後: 倒れた国の拠点で起きる
    html = s('function lo(n=!1){if(', 'function lo(n=!1){const nrD=n?{x:Ut.p.x,z:Ut.p.z}:null;if(', 'death place')
    html = s('Ln.size,hl>=0){const t=ts[hl];Ut.p.set(t.x,t.y,t.z)}', f'Ln.size,1){{const t={W}revive(ts,hl,nrD);t&&Ut.p.set(t.x,t.y,t.z)}}', 'revive')
    # 別の国の町は、うわさ話・行き先の一覧に出さない
    html = s('l(ro.filter(L=>L.id!==i.site.id&&!L.off))', f'l(ro.filter(L=>L.id!==i.site.id&&!L.off&&{W}at(L.x)==={W}at(i.site.x)))', 'gossip')
    html = s('</h3>"+ro.filter(i=>!i.off).map(', f'</h3>"+ro.filter(i=>!i.off&&{W}at(i.x)==={W}at(e.x)).map(', 'town list')
    return s('NRCITY.PLACES.forEach(T=>Tt(T.name,', f'{W}places(nrU).forEach(T=>Tt(T.name,', 'map places')
