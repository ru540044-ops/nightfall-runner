#!/usr/bin/env python3
"""添付の単一 HTML（NIGHTFALL-RUNNER）に 集落拡大 + スーパー(食材購入) を足すパッチ。

使い方: python3 -I patch.py <元のHTML> <出力HTML>
元ファイルは変更しない。各置換は「ちょうど1か所だけ一致」を検査し、外れたら中止する。
追加コードは addons/*.js（ES module）の `export` を外し、IIFE で包んで埋め込む。
"""
import re, sys, pathlib

HERE = pathlib.Path(__file__).resolve().parent
ADD = HERE / 'addons'


def wrap(name, exports, extra=''):
    """ES module のソースを、名前空間付きの IIFE に変換して返す"""
    src = (ADD / name).read_text(encoding='utf-8')
    src = re.sub(r'^export\s+', '', src, flags=re.M)
    src = re.sub(r"^import .*$", '', src, flags=re.M)
    return '(()=>{' + src + extra + 'return{' + ','.join(exports) + '}})()'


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

    # 1) 集落一覧 ro: 新しい範囲・人口（x0..z1 の計算は元の .map をそのまま使う）
    html = slice_replace(
        html, 'const ro=[{id:"camp"', '.map(n=>{const t=n.i0*24-12',
        'const NRL=' + layout + ',NRRD=' + rank + ',NRDF=' + diff + ',NRTR=' + travel + ',NRTRASH=' + trash +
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
            '/nrdebug/.test(location.search)&&(window.__nrG=G)')
    html = sub_once(html, 'const kitchen=makeKitchen(G,{changed:()=>save(),touched:()=>{}})',
                    'const kitchen=makeKitchen(G,{changed:()=>save(),touched:()=>{}});' + init, 'kitchen')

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
    html = sub_once(html, '},D0=n=>Object.entries(n)', '},NRDF0=NRDF.apply(Ne),D0=n=>Object.entries(n)', 'difficulty')
    html = sub_once(html, 'for(let Rt=0;Rt<Bt;Rt++){const Wt=new W(', 'for(let Rt=0;Rt<NRDF.count(Bt);Rt++){const Wt=new W(', 'density')
    html = sub_once(html, 'c=[-1.9,.8,2.2,-.6,-2.3,1.6,.12,-1.2,1.1,2.6,-2.6]', 'c=[-1.9,.8,2.2,-.6,-2.3,1.6,.12,-1.2,1.1,2.6,-2.6,1.9,-.9,.4,-1.7]', 'spread')

    # 9) メインクエスト: 撃破の通知・リーダーの会話
    html = sub_once(html, 'function Xy(n,t){$t.loot(n)', 'function Xy(n,t){window.__nrStory&&window.__nrStory.kill(n),$t.loot(n)', 'kill hook')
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

    pathlib.Path(dst).write_text(html, encoding='utf-8')
    print(f'[patch] OK -> {dst} ({len(html)/1e6:.2f} MB)')


if __name__ == '__main__':
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    main(sys.argv[1], sys.argv[2])
