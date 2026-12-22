"""外側の街の集落（site-list.js）の差し込み。patch.py から呼ぶ。もとの 5 つの集落の形・住人は変えない。"""


def patch_sites(html, sub_once):
    s = lambda a, b, label: sub_once(html, a, b, 'sites ' + label)
    # 飾り（船・塔・客車など）の当たり判定。見た目は city の部品で描く
    html = s('t.store&&NRS.buildStore(h,o,e,t.store,a,l);return{boxes:i,',
             't.store&&NRS.buildStore(h,o,e,t.store,a,l);for(const k of t.keep||[])h(a+k.x,k.h/2,l+k.z,k.w,k.h,k.d,"nr-solid",!0);return{boxes:i,', 'keep')
    html = s('l(o.length%5===0?"child":"resident",r(),!1)', 'l(o.length%(n.kids||5)===0?"child":"resident",r(),!1)', 'kids')
    html = s('by={camp:"たき火', 'by={...NRL.ABOUT,camp:"たき火', 'about')
    # 給水塔の屋根の形は 1 つを使い回す（前は区画を読み直すたびに 1 個ずつ残っていた）
    html = s('d(new uo(2.47,1.42,20),r,7431769,', 'd(rt.g||(rt.g=new uo(2.47,1.42,20)),r,7431769,', 'tank roof')
    # 組み立てた集落は、260 m 離れたら片付ける（住人は覚えておくので、戻ると同じ人がいる）
    html = s('const{people:E,spot:b}=xy(y.site,d,l(y));', 'const{people:E,spot:b}=y.people?y:xy(y.site,d,l(y));', 'people keep')
    html = s('if(S<130&&c(C),!C.info||(', 'if(S<130&&c(C),S>260&&C.group&&nrOff(C),!C.info||(', 'far')
    return s('function I(y){A+=y,f=null;const{p:d}=t;for(const C of a){',
             'function nrOff(y){m(y,!1),n.remove(y.group),y.group.traverse(q=>{q.isInstancedMesh&&q.dispose();const g=q.material;g&&g.map&&(g.isMeshBasicMaterial||g.isSpriteMaterial)&&(g.map.dispose(),g.dispose(),q.isMesh&&q.geometry.dispose())}),y.group=y.info=y.solids=y.flames=y.body=null}'
             'function I(y){A+=y,f=null;const{p:d}=t;for(const C of a){', 'dispose')


def patch_site_quests(html, sub_once):
    """まとめ役の「町の頼みごと」。patch.py のメインクエストの差し込みの後に呼ぶ"""
    s = lambda a, b, label: sub_once(html, a, b, 'site quests ' + label)
    html = s('B==="leader"&&C.push(["story","メインクエスト"]),', 'B==="leader"&&(window.__nrSiteQ&&window.__nrSiteQ.has(i.site.id)&&C.push(["sq","町の頼みごと"]),C.push(["story","メインクエスト"])),', 'menu')
    html = s('if(C==="story"||C.startsWith("st:")){', 'if(C==="sq"||C.startsWith("sq:")){const R=window.__nrSiteQ.step(C,i.site.id);return u(R.text,R.buttons)}if(C==="story"||C.startsWith("st:")){', 'talk')
    html = s('function Xy(n,t){window.__nrStory&&window.__nrStory.kill(n),', 'function Xy(n,t){window.__nrStory&&window.__nrStory.kill(n),window.__nrSiteQ&&window.__nrSiteQ.kill(n),', 'kill')
    html = s("window.__nrGuide=NRGUIDE.createGuide(", "window.__nrSiteQ=NRL.createSiteQuests({G,kitchen,yen:()=>window.__nrHome&&window.__nrHome.yen,coin:()=>window.__nrMoney,places:NRCITY.PLACES,siteName:id=>(G.sites.find(x=>x.id===id)||{}).name||id});window.__nrGuide=NRGUIDE.createGuide(", 'create')
    html = s('NRHUD.createHud({story:window.__nrStory})', 'NRHUD.createHud({story:{text:()=>window.__nrSiteQ.hud(window.__nrStory.text())}})', 'hud')
    return s('G.land.marks=()=>[...marks(),', 'G.land.marks=()=>[...marks(),...(window.__nrSiteQ?window.__nrSiteQ.marks(G.sites):[]),', 'marks')
