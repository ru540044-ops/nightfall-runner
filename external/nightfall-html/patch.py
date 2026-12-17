#!/usr/bin/env python3
"""添付の単一 HTML（NIGHTFALL-RUNNER）に 集落拡大 + スーパー(食材購入) を足すパッチ。

使い方: python3 -I patch.py <元のHTML> <出力HTML>
元ファイルは変更しない。各置換は「ちょうど1か所だけ一致」を検査し、外れたら中止する。
追加コードは addons/*.js（ES module）の `export` を外し、IIFE で包んで埋め込む。
"""
import json, re, sys, pathlib

HERE = pathlib.Path(__file__).resolve().parent
ADD = HERE / 'addons'


def wrap(name, exports, extra=''):
    """ES module のソースを、名前空間付きの IIFE に変換して返す"""
    src = (ADD / name).read_text(encoding='utf-8')
    src = re.sub(r'^export\s+', '', src, flags=re.M)
    src = re.sub(r"^import .*$", '', src, flags=re.M)
    return '(()=>{' + src + extra + 'return{' + ','.join(exports) + '}})()'


def wrap_many(names, exports):
    """複数の ES module を 1 つの IIFE にまとめる（互いの export をそのまま参照できる）"""
    src = ''
    for n in names:
        t = (ADD / n).read_text(encoding='utf-8')
        t = re.sub(r'^export\s+', '', t, flags=re.M)
        src += re.sub(r"^import .*$", '', t, flags=re.M) + '\n'
    return '(()=>{' + src + 'return{' + ','.join(exports) + '}})()'


def js_val(v):
    if v is True: return '!0'
    if v is False: return '!1'
    return json.dumps(v, ensure_ascii=False)


def weapon_row(w):
    dur = '1/0' if w['dur'] == 0 else js_val(w['dur'])
    row = [js_val(w['name']), str(w['tier']), js_val(w['kind'])] + [js_val(w[k]) for k in ('dmg', 'reach', 'cool', 'cost', 'knock')] + [dur, js_val(w['price'])]
    if w.get('opts'):
        row.append('{' + ','.join(f'{k}:{js_val(v)}' for k, v in w['opts'].items()) + '}')
    return w['key'] + ':[' + ','.join(row) + ']'


def apply_extra_weapons(html, extra):
    """武器表に行を足し、階級「管理者」・見た目・攻撃・パッシブ効果を元ゲームに繋ぐ"""
    rows = ','.join(weapon_row(w) for w in extra)
    html = sub_once(html, '{auto:!0}]},gi={},xl={};', '{auto:!0}],' + rows + '},gi={},xl={};', 'weapons table')
    html = sub_once(html, '{name:"最強",color:"#ff4d6d"}],Pv={pipe:', '{name:"最強",color:"#ff4d6d"},{name:"管理者",color:"#ff2fd0"}],Pv={pipe:', 'tier names')
    html = sub_once(html, 'function Lv(n,t,{box:e,cyl:i,cone:s,ball:o,ring:r}){const a=Math.PI/2;',
                    'function Lv(n,t,{box:e,cyl:i,cone:s,ball:o,ring:r}){{const w=NRWX(n,t,{box:e,cyl:i,cone:s,ball:o,ring:r});if(w!==void 0)return w}const a=Math.PI/2;', 'weapon model')
    html = sub_once(html, 'H.kind==="melee"||H.kind==="sweep"?s(210,49,.21,.085):H.kind==="throw"||H.kind==="rocket"?',
                    'H.arms?(window.__nrArms&&window.__nrArms.use(o.weapon().type)&&o.wear()):H.kind==="melee"||H.kind==="sweep"?s(210,49,.21,.085):H.kind==="throw"||H.kind==="rocket"?', 'weapon use')
    html = sub_once(html, 'fx:t.fx,pierce:!!t.pierce,', 'fx:t.fx,arms:t.arms,pierce:!!t.pierce,', 'weapon stats')
    html = sub_once(html, 'st.y<-12&&(t.fallDamage=32,', 'st.y<-12&&(t.fallDamage=window.__nrArms&&window.__nrArms.noFall()?0:32,', 'fall')
    html = sub_once(html, 'h?NRT.run:NRT.walk)*(this.haste||1)', 'h?NRT.run:NRT.walk)*(this.haste||1)*(window.__nrArms?window.__nrArms.speedMul():1)', 'boots speed')
    html = sub_once(html, 's.y=this.wall?6:NRT.jump', 's.y=this.wall?6:NRT.jump*(window.__nrArms?window.__nrArms.jumpMul():1)', 'boots jump')
    return html


def sub_once(text, old, new, label):
    n = text.count(old)
    if n != 1:
        sys.exit(f'[patch] アンカー「{label}」が {n} か所一致（1 か所のはず）。元の HTML が想定と違います。')
    return text.replace(old, new)


def slice_replace(text, start, end, new, label):
    """start 〜 end（end は含まない）を new に置換。start/end は各 1 か所のみ"""
    if text.count(start) != 1 or text.count(end) != 1:
        sys.exit(f'[patch] 範囲「{label}」の始点/終点が一意でない')
    a = text.index(start); b = text.index(end, a)
    return text[:a] + new + text[b:]


def main(src, dst):
    html = pathlib.Path(src).read_text(encoding='utf-8')

    tuning = wrap('tuning.js', ['DEFAULTS', 'SPEC', 'createTuning', 'dayAt', 'hourLabel', 'toJson', 'toJs', 'applyJson', 'resetTuning'])
    html = sub_once(html, '// Two thumbs at once must not pinch-zoom the page: iOS ignores the viewport tag for that.',
                    'globalThis.NRTUNE=' + tuning + ';globalThis.NRT=NRTUNE.createTuning();try{NRT.mute=localStorage.getItem("nr-mute")==="1"}catch{}\n'
                    '// Two thumbs at once must not pinch-zoom the page: iOS ignores the viewport tag for that.', 'head NRT')
    layout = wrap('layout.js', ['SITES', 'siteBox', 'generateLayout', 'layouts', 'STORE', 'storePositions'])
    store = wrap('store3d.js', ['buildStore', 'buildSign'])
    shop = wrap('shop-logic.js', ['PRICE', 'assortment', 'freshState', 'bucketOf', 'remaining', 'canBuy', 'recordSale', 'BUCKET_MS', 'BAG_CAP', 'MAX_GRADE', 'STOCK_MAX', 'sellable']) 
    shop_ui = wrap('shop-ui.js', ['createShop'])
    rank = wrap('rank-drops.js', ['setRank', 'rank', 'chance', 'MAT', 'BANDAGE', 'pick', 'gate'])
    diff = wrap('difficulty.js', ['apply', 'count'])
    travel = wrap('travel.js', ['check', 'cost'])
    trash = wrap('auto-trash.js', ['createTrash'])
    story_data = (ADD / 'story-data.js').read_text(encoding='utf-8')
    story_data = re.sub(r'^export\s+', '', story_data, flags=re.M)
    story = wrap('story.js', ['createStory'])
    story = story.replace('(()=>{', '(()=>{' + story_data, 1)
    guide = wrap('guide.js', ['createGuide'])
    hud = wrap('story-hud.js', ['createHud'])
    devm = wrap_many(['dev-ui.js', 'fps-monitor.js', 'dev-panel.js'], ['createDevPanel', 'createFps'])
    scale = wrap('dyn-scale.js', ['createScaler'])
    audm = wrap_many(['dyn-audio-mix.js', 'dyn-audio.js', 'audio-bridge.js'], ['createAudio', 'createBridge'])
    mapm = wrap_many(['map-schema.js', 'map-custom.js'], ['createCustomMap', 'SAMPLE'])
    extra = json.loads((ADD / 'weapons-extra.json').read_text(encoding='utf-8'))
    arms = wrap_many(['arms-logic.js', 'arms-fx.js', 'arms-heavy.js', 'admin-arms.js'], ['createArms', 'ARMS', 'passives'])
    wmodel = wrap('weapons-model.js', ['createModelFor'])
    lynel = wrap_many(['level-scale.js', 'lynel-data.js', 'lynel-brain.js', 'lynel-model.js', 'lynel-arrows.js', 'lynel-spawn.js', 'lynel-main.js'], ['createLynel', 'define', 'createScaler', 'hpMul', 'dmgMul', 'LYNEL'])
    adm = wrap_many(['admin-bridge-core.js', 'admin-bridge-stats.js', 'admin-bridge-hitbox.js', 'admin-bridge.js'], ['createAdminBridge', 'validate', 'originAllowed'])
    deep = wrap_many(['deep-sync.js', 'deep-gate.js'], ['createDeepSync', 'createGates', 'gatePlan', 'packRoots', 'unpackRoots', 'pickFollowers', 'ring', 'nearGate'])
    onl = wrap_many(['dev-ui.js', 'online-core.js', 'online-gift.js', 'online-ban.js', 'online-ui.js', 'online-main.js'], ['startOnline', 'createOnlineClient'])

    # 1) 集落一覧 ro: 新しい範囲・人口（x0..z1 の計算は元の .map をそのまま使う）
    html = slice_replace(
        html, 'const ro=[{id:"camp"', '.map(n=>{const t=n.i0*24-12',
        'const NRL=' + layout + ',NRRD=' + rank + ',NRDF=' + diff + ',NRTR=' + travel + ',NRTRASH=' + trash +
         ',NRLYN=' + lynel + ',NRARMS=' + arms + ',NRWD=' + json.dumps(extra, ensure_ascii=False) + ',NRWX=(' + wmodel + ').createModelFor(NRWD),NRDEVM=' + devm + ',NRSC=' + scale + ',NRAUM=' + audm + ',NRMAPM=' + mapm + ',NRONL=' + onl + ',NRADM=' + adm + ',NRDEEP=' + deep +
        ',NRSCALER=NRSC.createScaler({get:()=>Ps,set:v=>{Ps=v;xu()},isTouch:()=>an,tune:NRT})' +
        ',NRX=window.__nrX={renderer:()=>hn,ps:()=>Ps,ls:()=>ls(),safe:()=>Pn,ctx:()=>qs,'
        'agents(){try{return vn.agents}catch{return null}},ne(){try{return Ne}catch{return null}},scene(){try{return $e}catch{return null}},'
        'player(){return Ut},lv(){return Le.lv},active(){return we},kit(){return{Group:he,Mesh:ie,Box:Cn,Basic:We,Std:Pe,Cyl:Hn,Cone:uo,Sphere:_n}},'
        'deepOn(){return Gt.active},deepEnter(){Gt.enter()},deepExit(){wu()},deepApi(){return Gt},'
        'harm(n,s){J0(n,s.isVector3?s:new W(s.x,s.y,s.z))},safeAt(t){t=t.isVector3?t:new W(t.x,t.y,t.z);return!!(pn.safe(t)||oe.safe(t)||es.safe(t))},'
        'hurt(a,d){return dn.hurt(a,d,new W(0,0,1),{knock:0,stun:0})},'
        'solid(x,y,z){return pe.some(h=>!h.soft&&x>h.x-.3&&x<h.X+.3&&z>h.z-.3&&z<h.Z+.3&&h.Y>y+.5&&h.y<y+1.6)},sites(){return ro},'
        'tiers(t){return Object.keys(gi).filter(k=>gi[k].tier===t&&k!=="pipe")},dur(t,g){return Fo(t,g)},wname(t){return gi[t]?.name||t},tierName(n){return Cs[n-1]?.name||""},'
        'post(){const t=NRT,r=hn;$e.fog.density*=t.fogMul;r.toneMappingExposure*=t.exposure;Sl.intensity*=t.hemi;'
        'if(t.uvRange!==1||NRX.uv){zs.distance=23*t.uvRange;NRX.uv=t.uvRange!==1}}}' +
        ',NRXY=/nrdebug/.test(location.search)&&(window.__nrXy=n=>Xy(n,1)),NRST=' + story + ',NRGUIDE=' + guide + ',NRHUD=' + hud + ',NRS=' + store + ',NRSHOPL=' + shop + ',NRSHOP=globalThis.NRSHOP=' + shop_ui +
        ',ro=NRL.SITES.map(s=>({id:s.id,name:s.name,kind:s.kind,pop:s.pop,i0:s.i0,i1:s.i1,j0:s.j0,j1:s.j1}))',
        'ro')
    # 2) 配置表 V0（camp は元のまま、他は生成）
    html = slice_replace(html, 'const V0={camp:', ',Td="ケンジ', 'const V0=NRL.layouts()', 'V0')
    # 3) 集落の組み立て: 食料品店を追加
    html = sub_once(html, 'return{boxes:i,flames:s,stations:o,guards:r,gates:I}}function xy(',
                    't.store&&NRS.buildStore(h,o,e,t.store,a,l);return{boxes:i,flames:s,stations:o,guards:r,gates:I}}function xy(', 'gy return')
    # 4) 役割テーブル・会話
    html = sub_once(html, 'Hh={leader:"リーダー",', 'Hh={grocer:"食料品店",leader:"リーダー",', 'Hh')
    html = sub_once(html, 'my={merchant:12092975,', 'my={grocer:5999408,merchant:12092975,', 'my')
    html = sub_once(html, '["leader","merchant","doctor","smith","cook"].includes(Y.role)',
                    '["leader","merchant","doctor","smith","cook","grocer"].includes(Y.role)', 'role tag')
    html = sub_once(html, 'Ey={leader:[', 'Ey={grocer:["いらっしゃい。新鮮な食材が入ってるよ。","食べ物ならここだ。ネジと交換しよう。"],leader:[', 'Ey')
    html = sub_once(html, 'return B==="merchant"&&C.push(["bandage"', 'return B==="grocer"&&C.push(["groceries","食材を買う"]),B==="merchant"&&C.push(["bandage"', 'menu')
    html = sub_once(html, 'if(C==="bandage")return u(',
                    'if(C==="groceries"||C.startsWith("sg:")){const R=window.__nrShop&&window.__nrShop.step(C,i.site.id);return R?u(R.text,R.buttons):u("今日は品切れだよ。")}if(C==="bandage")return u(', 'handler')
    html = sub_once(html, '七十人が暮らして', '二百人が暮らして', '説明文')
    # 5) 料理アドオンの kitchen を店から使えるようにし、新しい仕組みを初期化する
    init = ('window.__nrShop=NRSHOP.createShop({G,kitchen,ITEMS,TIERS,KINDS,L:NRSHOPL});window.__nrKitchen=kitchen;'
            'NRRD.setRank(()=>G.level.lv);'
            'window.__nrTrash=NRTRASH.createTrash({TIERS,COLORS:TIER_COLOR});'
            'window.__nrStory=NRST.createStory({G,kitchen,siteName:id=>(G.sites.find(x=>x.id===id)||{}).name||id});'
            'window.__nrGuide=NRGUIDE.createGuide({G,stores:NRL.storePositions()});'
            'const nrHud=NRHUD.createHud({story:window.__nrStory});'
            'G.onUpdate(dt=>{nrHud.tick();window.__nrGuide.tick(dt,player.p.x,player.p.z)});'
            'window.__nrCustom=NRMAPM.createCustomMap({G,tune:NRT});window.loadCustomMap=j=>window.__nrCustom.load(j);'
            'window.__nrAudio=NRAUM.createAudio({tune:NRT});window.__nrAudioInit=c=>window.__nrAudio.init(c);'
            'NRAUM.createBridge({G,X:window.__nrX,audio:window.__nrAudio});'
            'window.__nrDev=NRDEVM.createDevPanel({tune:NRT,TU:NRTUNE,G,X:window.__nrX,audio:window.__nrAudio,scaler:NRSCALER,fps:NRDEVM.createFps(),custom:window.__nrCustom,schemaSample:NRMAPM.SAMPLE});'
            'window.__nrOnline=null;NRONL.startOnline({G,win:window,doc:document,storage:localStorage,fetchFn:(u,o)=>fetch(u,o),version:"html-1"}).then(o=>{window.__nrOnline=o}).catch(()=>{});'
            'window.__nrArms=NRARMS.createArms({X:window.__nrX,G});G.onUpdate(dt=>window.__nrArms.tick(dt));'
            'window.__nrLynel=NRLYN.createLynel({X:window.__nrX,G,storage:localStorage});G.onUpdate(dt=>window.__nrLynel.tick(dt));'
            'window.__nrAdmin=NRADM.createAdminBridge({G,X:window.__nrX,tune:NRT,TU:NRTUNE,audio:window.__nrAudio,win:window,lynel:()=>window.__nrLynel});G.onUpdate(dt=>window.__nrAdmin.tick(dt));'
            'window.__nrDeepBoot=()=>{const X=window.__nrX,deep=X.deepApi();window.__nrSync=NRDEEP.createDeepSync({G,X,deep,storage:localStorage});window.__nrGate=NRDEEP.createGates({G,X,sync:window.__nrSync,plan:NRDEEP.gatePlan(G.sites)})};'
            'G.onUpdate(dt=>{if(!window.__nrSync)window.__nrDeepBoot();window.__nrSync.tick(dt);window.__nrGate.tick(dt)});'
            '/nrdebug/.test(location.search)&&(window.__nrG=G)')
    html = sub_once(html, 'const kitchen=makeKitchen(G,{changed:()=>save(),touched:()=>{}})',
                    'const kitchen=makeKitchen(G,{changed:()=>save(),touched:()=>{}});' + init, 'kitchen')

    html = sub_once(html, 'const s=Gt.active?0:ls();', 'const s=ls();', 'deep infection follows day/night')
    html = sub_once(html, 'const e=Math.max(0,Math.min(.1,t/1e3));Tl=n,',
                    'const e=Math.max(0,Math.min(.1,t/1e3))*(window.__nrTime?window.__nrTime.k:1);Tl=n,', 'time scale')

    # 6) ランク制ドロップ・ドロップ率の引き下げ
    html = sub_once(html, 'if(M>1||Math.random()<G.chance){', 'if(M>1||Math.random()<NRRD.chance($,G.chance)){', 'drop chance')
    html = sub_once(html, 'Ur(Tc(Ja(G.tiers)).filter(', 'Ur(Tc(NRRD.pick(G.tiers,NRRD.rank())).filter(', 'weapon tier')
    html = sub_once(html, 'Ur(Qa(Ja(G.tiers)))', 'Ur(Qa(NRRD.pick(G.tiers,NRRD.rank())))', 'mat tier')
    html = sub_once(html, 'Math.random()<.65&&b({kind:"mat"', 'Math.random()<NRRD.MAT&&b({kind:"mat"', 'mat rate')
    html = sub_once(html, 'Math.random()<.14&&(r++', 'Math.random()<NRRD.BANDAGE&&(r++', 'bandage rate')
    html = sub_once(html, 'const G=Ja(Q==="boss"?{4:.15,5:.35,6:.34,7:.16}:{2:.26,3:.34,4:.22,5:.11,6:.05,7:.02}),M=Math.random()',
                    'const G=NRRD.gate(Ja(Q==="boss"?{4:.15,5:.35,6:.34,7:.16}:{2:.26,3:.34,4:.22,5:.11,6:.05,7:.02}),NRRD.rank()),M=Math.random()', 'chest prize')

    # 7) 自動ゴミ箱: 拾う瞬間に判定して捨てる + 持ち物画面のタブ
    html = sub_once(html, 'function _(Q){const{item:$}=Q;if($.kind==="mat")',
                    'function _(Q){const{item:$}=Q;{const NT=window.__nrTrash,tr=$.kind==="mat"?_e[$.type].tier:gi[$.type].tier;if(NT&&NT.trash($.kind==="mat"?"mat":"weapon",tr))return m(`【${Cs[tr-1].name}】${$.kind==="mat"?_e[$.type].name:Si({...$,mat:null}).name} を自動で捨てた`),!0}if($.kind==="mat")', 'pickup')
    html = sub_once(html, 'else f==="towns"?$=e.towns.menu(st,j):', 'else f==="trash"?$=window.__nrTrash.menu():f==="towns"?$=e.towns.menu(st,j):', 'trash tab body')
    html = sub_once(html, '["towns","集落"],["rides","乗り物"]]', '["towns","集落"],["rides","乗り物"],["trash","ゴミ箱"]]', 'trash tab')
    html = sub_once(html, 'G==="grade"&&(l=M),', 'G==="grade"&&(l=M),G==="trash"&&window.__nrTrash.toggle(M),', 'trash toggle')

    # 8) ゾンビを強く・多く
    html = sub_once(html, '},D0=n=>Object.entries(n)', '},NRDF0=NRDF.apply(Ne),NRLYN0=NRLYN.define(Ne),D0=n=>Object.entries(n)', 'difficulty')
    html = sub_once(html, 'for(let Rt=0;Rt<Bt;Rt++){const Wt=new W(', 'for(let Rt=0;Rt<NRDF.count(Bt);Rt++){const Wt=new W(', 'density')
    html = sub_once(html, 'c=[-1.9,.8,2.2,-.6,-2.3,1.6,.12,-1.2,1.1,2.6,-2.6]', 'c=[-1.9,.8,2.2,-.6,-2.3,1.6,.12,-1.2,1.1,2.6,-2.6,1.9,-.9,.4,-1.7]', 'spread')

    # 8b) 襲撃ボスの体力にもレベル倍率をかける
    html = sub_once(html, 'Bt.full=40+St*30,', 'Bt.full=Math.round((40+St*30)*(window.__nrLynel?window.__nrLynel.scaler.hpMul():1)),', 'raid boss hp')

    # 9) メインクエスト: 撃破の通知・リーダーの会話
    html = sub_once(html, 'function Xy(n,t){$t.loot(n)', 'function Xy(n,t){window.__nrStory&&window.__nrStory.kill(n),window.__nrLynel&&window.__nrLynel.onKill(n),$t.loot(n)', 'kill hook')
    html = sub_once(html, '["leader","guard","farmer"].includes(B)&&C.push(r?.giver===i.id',
                    'B==="leader"&&C.push(["story","メインクエスト"]),["leader","guard","farmer"].includes(B)&&C.push(r?.giver===i.id', 'story menu')
    html = sub_once(html, 'if(C==="groceries"||C.startsWith("sg:")){',
                    'if(C==="story"||C.startsWith("st:")){const R=window.__nrStory&&window.__nrStory.step(C,i.site.id);return R?u(R.text,R.buttons):u("今は話すことがない。")}if(C==="groceries"||C.startsWith("sg:")){', 'story handler')

    # 10) 村への移動: 行ったことのある所だけ・ネジ消費・夜と追跡中は不可・クールダウン
    html = sub_once(html, """ if(G.chased){G.toast('追われている間は移動できない');return false}
 past.length=0
 return go(id)
}""", """ const dst=G.sites.find(x=>x.id===id),LAST='nr-travel'
 if(dst&&Math.hypot(dst.x-player.p.x,dst.z-player.p.z)<25){G.toast('もうここにいる');return false}
 let last=0;try{last=+localStorage.getItem(LAST)||0}catch{}
 const r=NRTR.check({dist:dst?Math.hypot(dst.x-player.p.x,dst.z-player.p.z):0,balance:G.gear.data().scrap,night:document.querySelector('#phase')?.textContent==='NIGHT',chased:G.chased,last,now:Date.now()})
 if(!r.ok){G.toast(r.msg);return false}
 if(!G.gear.spend(r.cost))return false
 past.length=0
 const ok=go(id)
 if(ok===false)G.gear.gain(r.cost);else{try{localStorage.setItem(LAST,String(Date.now()))}catch{}}
 return ok
}""", 'travel go')
    html = sub_once(html, "`${text}　${compass(s.x,s.z)}の方角`", "`${text}　${compass(s.x,s.z)}の方角${known?'　移動 ネジ '+NRTR.cost(Math.hypot(s.x-player.p.x,s.z-player.p.z)):''}`", 'travel cost')
    html = sub_once(html, '人が暮らす場所（歩いて見つけると「行く」が使える）</h3>', '人が暮らす場所（行ったことのある所へ ネジで移動。夜と追跡中は不可・5分に1回）</h3>', 'travel heading')

    # 11) スーパーのミニマップ印
    html = sub_once(html, 'G.land.marks=()=>[...marks(),', 'G.land.marks=()=>[...marks(),...(window.__nrGuide?window.__nrGuide.marks():[]),', 'guide marks')
    html = sub_once(html, 'G.land.marks=()=>[...marks(),...(window.__nrGuide?window.__nrGuide.marks():[]),', 'G.land.marks=()=>[...marks(),...(window.__nrGuide?window.__nrGuide.marks():[]),...(window.__nrGate?window.__nrGate.marks():[]),', 'gate marks')


    # 12) DEV: 移動・Natural Movement の定数を NRT に（既定値は元と同じ）
    for old, new, label in [
        ('h?9.8:5.8)*(this.haste||1)', 'h?NRT.run:NRT.walk)*(this.haste||1)', 'run/walk'),
        ('s.y=this.wall?6:7.7', 's.y=this.wall?6:NRT.jump', 'jump'),
        ('s.y-=t*(this.wall?5:21)', 's.y-=t*(this.wall?5:NRT.gravity)', 'gravity'),
        ('this.tumble?4:this.slide?.83:this.ground?14:3.4', 'this.tumble?4:this.slide?.83:this.ground?NRT.accelGround:NRT.accelAir', 'accel'),
        ('?-.073/(this.vigor||1):.141', '?-NRT.stamina/(this.vigor||1):NRT.regen', 'stamina'),
        ('Hi((i-5)*2.1,0,14)', 'Hi((i-5)*NRT.fovGain,0,NRT.fovMax)', 'fov'),
        ('Math.sin(this.stride)*.047*s', 'Math.sin(this.stride)*NRT.bob*s', 'bob'),
        ('Hi(-s.y*.024,0,.4)', 'Hi(-s.y*NRT.land,0,.4)', 'landing dip'),
        ('Math.min(1,p.t+=t/.43)', 'Math.min(1,p.t+=t/NRT.climbTime)', 'mantle time'),
        ('m.Y-i.y<1.65&&s.y<3', 'm.Y-i.y<NRT.mantleReach&&s.y<3', 'mantle reach'),
        ('this.slide=.78,s.multiplyScalar(1.15)', 'this.slide=NRT.slideTime,s.multiplyScalar(1.15)', 'slide'),
        ('this.grace=this.ground?.2:Math.max(0,this.grace-t)', 'this.grace=this.ground?NRT.coyote:Math.max(0,this.grace-t)', 'coyote'),
    ]:
        html = sub_once(html, old, new, 'NRT ' + label)
    # 13) 時刻の上書き（昼夜値と HUD の時計）
    html = sub_once(html, 'function ls(){if(Ki>=0)return Qy[Ki];', 'function ls(){if(NRT.hour>=0)return NRTUNE.dayAt(NRT.hour);if(Ki>=0)return Qy[Ki];', 'ls hour')
    html = sub_once(html, 'const c=Math.floor(940+390*(1-n));', 'const c=NRT.hour>=0?Math.floor(NRT.hour*60):Math.floor(940+390*(1-n));', 'clock')
    # 14) 無敵モード（体力・免疫タイマーが尽きても死なない）
    html = sub_once(html, 'if((Oe<=0||ri<=0)&&lo(!0),tp()', 'if(window.__nrArms&&window.__nrArms.god()&&(Oe=Le.maxHp,ri<=0&&(ri=ao)),NRT.god&&(Oe<=0&&(Oe=Le.maxHp),ri<=0&&(ri=ao)),(Oe<=0||ri<=0)&&lo(!0),tp()', 'god')
    html = apply_extra_weapons(html, extra)
    # 15) 光・霧・露出・Hemisphere・UV 距離の倍率（na() の直後）と動的解像度
    html = sub_once(html, 'na(ls()),qo(n,we&&!Gt.active),we&&requestAnimationFrame(_0)', 'na(ls()),NRX.post(),qo(n,we&&!Gt.active),we&&requestAnimationFrame(_0)', 'post hook')
    html = sub_once(html, 'an&&Ps>.68&&(zr=t>43?zr+1:Math.max(0,zr-2),zr>=10&&(Ps=Math.max(.68,Ps-.16),xu(),zr=0));', 'NRSCALER.step(t);', 'dyn scale')
    # 16) AudioContext の初期化（START 押下＝初回ユーザー操作の中）と、カスタム UV ゾーンの安全判定
    html = sub_once(html, 'n&&(qs??=new n,qs.resume())', 'n&&(qs??=new n,qs.resume(),window.__nrAudioInit&&window.__nrAudioInit(qs))', 'audio init')
    html = sub_once(html, '||es.safe(t)||pn.safe(t)', '||es.safe(t)||pn.safe(t)||(window.__nrCustom&&window.__nrCustom.safe(t))', 'custom uv safe')

    pathlib.Path(dst).write_text(html, encoding='utf-8')
    print(f'[patch] OK -> {dst} ({len(html)/1e6:.2f} MB)')


if __name__ == '__main__':
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    main(sys.argv[1], sys.argv[2])
