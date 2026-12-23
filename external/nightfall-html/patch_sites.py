"""外側の街の集落（site-list.js）の差し込み。patch.py から呼ぶ。もとの 5 つの集落の形・住人は変えない。"""


def patch_sites(html, sub_once):
    s = lambda a, b, label: sub_once(html, a, b, 'sites ' + label)
    # 飾り（船・塔・客車など）の当たり判定。見た目は city の部品で描く
    html = s('t.store&&NRS.buildStore(h,o,e,t.store,a,l);return{boxes:i,',
             't.store&&NRS.buildStore(h,o,e,t.store,a,l);for(const k of t.keep||[])h(a+k.x,k.h/2,l+k.z,k.w,k.h,k.d,"nr-solid",!0);'
             'for(const k of window.__nrAid?window.__nrAid.boxes(n.id):[])h(a+k[0],k[1]+k[4]/2,l+k[2],k[3],k[4],k[5],k[6],!!k[7]);'
             'for(const k of t.posts||[])o.push({role:k[0],x:a+k[1],z:l+k[2],yaw:k[3]});return{boxes:i,', 'keep')
    html = s('l(o.length%5===0?"child":"resident",r(),!1)', 'l(o.length%(n.kids||5)===0?"child":"resident",r(),!1)', 'kids')
    html = s('by={camp:"たき火', 'by={...NRL.ABOUT,camp:"たき火', 'about')
    # 人が住む街: 住人は 5 人に 2 人が広場、2 人が大通りぞい、1 人が敷地のどこか。建物の中（壁）には入らない。まん中のたき火と、壁ぎわの木箱は無くせる
    html = s('const u=c<30?Math.min(14,(n.x1-n.x0)/2-2)', 'const nS=n.opt&&n.opt.spread,nk=nS&&c<30?o.length%5:9,nr=!nS&&c<30,u=nk<2?21:nk===2?8:nr?Math.min(14,(n.x1-n.x0)/2-2)', 'spread x')
    html = s('f=c<30?Math.min(14,(n.z1-n.z0)/2-2)', 'f=nk<2?21:nk===3?8:nr?Math.min(14,(n.z1-n.z0)/2-2)', 'spread z')
    html = s('l=y=>(d,C,B=.34)=>y.solids.some(', 'l=y=>(d,C,B=.34)=>(y.nrNo||(y.nrNo=NRCITY.noGo(y.site)))(d,C,B)||!!window.__nrAid&&window.__nrAid.inside(y.site,d,C,B)||y.solids.some(', 'no go')
    html = s('for(let B=0;B<8;B++){const S=B*Math.PI/4;h(a+Math.sin(S)*.95,', 'const nrF=n.opt&&n.opt.noFire;for(let B=nrF?8:0;B<8;B++){const S=B*Math.PI/4;h(a+Math.sin(S)*.95,', 'fire ring')
    html = s('h(a,.2,l,1.3,.18,.22,"wood"),h(a,.3,l,.22,.18,1.3,"wood"),s.push([a,.55,l,1]);for(const[B,S]of[[-2.6,0],[2.6,0],[0,-2.6]])', 'nrF||(h(a,.2,l,1.3,.18,.22,"wood"),h(a,.3,l,.22,.18,1.3,"wood"),s.push([a,.55,l,1]));for(const[B,S]of nrF?[]:[[-2.6,0],[2.6,0],[0,-2.6]])', 'fire')
    html = s('for(let B=0;B<n.pop/4;B++){const S=a+(e()-.5)*(d*2-6)', 'for(let B=0;B<(n.opt&&n.opt.tidy?0:n.pop/4);B++){const S=a+(e()-.5)*(d*2-6)', 'tidy')
    # 服と台詞が街ごとに変わる。貧しい街はまとめ役に寄付、豪華な街は商人が高級店
    html = s('Ey[C.role][Id(C.seed,2)])}', '(window.__nrAid&&window.__nrAid.greet(C)||Ey[C.role][Id(C.seed,2)]))}', 'greet')
    html = s('if(C==="chat")return u(c(My));', 'if(C==="chat")return u(window.__nrAid&&window.__nrAid.smallTalk(i)||c(My));', 'small talk')
    html = s('const C=[],B=i.role;return ', 'const C=[],B=i.role;B==="leader"&&window.__nrAid&&window.__nrAid.has(i.site.id)&&C.push(["aid","町に寄付する"]);B==="merchant"&&window.__nrLux&&window.__nrLux.has(i.site.id)&&C.push(["lux","高級品を見る"]);return ', 'town menu')
    html = s('if(o++,C==="bye")return p();', 'if(o++,C==="bye")return p();for(const[k,q]of[["aid",window.__nrAid],["lux",window.__nrLux]])if(q&&(C===k||C.startsWith(k+":"))){const R=q.step(C,i.site.id);return u(R.text,R.buttons)}', 'town talk')
    # 給水塔の屋根の形は 1 つを使い回す（前は区画を読み直すたびに 1 個ずつ残っていた）
    html = s('d(new uo(2.47,1.42,20),r,7431769,', 'd(rt.g||(rt.g=new uo(2.47,1.42,20)),r,7431769,', 'tank roof')
    # 組み立てた集落は、260 m 離れたら片付ける（住人は覚えておくので、戻ると同じ人がいる。新しくできた壁の中になる人は、近くの空いた所へ寄せる）。寄付で変わる時は、会話中で毎コマの処理が止まっているので、その場で組み直す
    html = s('const{people:E,spot:b}=xy(y.site,d,l(y));', 'const{people:E,spot:b}=y.people?y:xy(y.site,d,l(y));window.__nrAid&&window.__nrAid.staff(y.site,E);if(y.people){const nb=l(y);for(const q of E)if(!q.still&&nb(q.x,q.z))for(let k=1;k<60;k++){const nx=q.x+Math.sin(k*2.4)*k*.3,nz=q.z+Math.cos(k*2.4)*k*.3;if(!nb(nx,nz)){q.x=nx;q.z=nz;q.target=null;break}}}', 'people keep')
    html = s('if(S<130&&c(C),!C.info||(', 'if(S<130&&c(C),S>260&&C.group&&nrOff(C),!C.info||(', 'far')
    return s('function I(y){A+=y,f=null;const{p:d}=t;for(const C of a){',
             'function nrOff(y){m(y,!1),n.remove(y.group),y.group.traverse(q=>{q.isInstancedMesh&&q.dispose();const g=q.material;g&&g.map&&(g.isMeshBasicMaterial||g.isSpriteMaterial)&&(g.map.dispose(),g.dispose(),q.isMesh&&q.geometry.dispose())}),y.group=y.info=y.solids=y.flames=y.body=null}window.__nrTownReset=id=>{for(const C of a)C.site.id===id&&C.group&&(nrOff(C),c(C),C.group.visible=!0,m(C,!0))};'
             'function I(y){A+=y,f=null;const{p:d}=t;for(const C of a){', 'dispose')


def patch_site_quests(html, sub_once):
    """まとめ役の「町の頼みごと」。patch.py のメインクエストの差し込みの後に呼ぶ"""
    s = lambda a, b, label: sub_once(html, a, b, 'site quests ' + label)
    html = s('B==="leader"&&C.push(["story","メインクエスト"]),', 'B==="leader"&&(window.__nrSiteQ&&window.__nrSiteQ.has(i.site.id)&&C.push(["sq","町の頼みごと"]),C.push(["story","メインクエスト"])),', 'menu')
    html = s('if(C==="story"||C.startsWith("st:")){', 'if(C==="sq"||C.startsWith("sq:")){const R=window.__nrSiteQ.step(C,i.site.id);return u(R.text,R.buttons)}if(C==="story"||C.startsWith("st:")){', 'talk')
    html = s('function Xy(n,t){window.__nrStory&&window.__nrStory.kill(n),', 'function Xy(n,t){window.__nrStory&&window.__nrStory.kill(n),window.__nrSiteQ&&window.__nrSiteQ.kill(n),', 'kill')
    html = s("window.__nrGuide=NRGUIDE.createGuide(", "window.__nrAid=NRL.createAid({G,kitchen,yen:()=>window.__nrHome&&window.__nrHome.yen,coin:()=>window.__nrMoney,reset:id=>window.__nrTownReset&&window.__nrTownReset(id)});window.__nrLux=NRL.createLux({G,X:window.__nrX,kitchen,yen:()=>window.__nrHome&&window.__nrHome.yen,coin:()=>window.__nrMoney,foods:()=>window.__nrFoodList||[],rope:()=>window.__nrRope});window.__nrSiteQ=NRL.createSiteQuests({G,kitchen,yen:()=>window.__nrHome&&window.__nrHome.yen,coin:()=>window.__nrMoney,places:[...NRCITY.PLACES,...NRCITY.world.places(NRCITY.world.JP).map(p=>({...p,id:'jp:'+p.id}))],siteName:id=>(G.sites.find(x=>x.id===id)||{}).name||id});window.__nrGuide=NRGUIDE.createGuide(", 'create')
    html = s('NRHUD.createHud({story:window.__nrStory})', 'NRHUD.createHud({story:{text:()=>window.__nrSiteQ.hud(window.__nrStory.text())}})', 'hud')
    return s('G.land.marks=()=>[...marks(),', 'G.land.marks=()=>[...marks(),...(window.__nrSiteQ?window.__nrSiteQ.marks(G.sites):[]),', 'marks')
