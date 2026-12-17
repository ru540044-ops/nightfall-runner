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

    layout = wrap('layout.js', ['SITES', 'siteBox', 'generateLayout', 'layouts', 'STORE'])
    store = wrap('store3d.js', ['buildStore', 'buildSign'])
    shop = wrap('shop-logic.js', ['PRICE', 'assortment', 'freshState', 'bucketOf', 'remaining', 'canBuy', 'recordSale', 'BUCKET_MS', 'BAG_CAP', 'MAX_GRADE', 'STOCK_MAX', 'sellable']) 
    shop_ui = wrap('shop-ui.js', ['createShop'])

    # 1) 集落一覧 ro: 新しい範囲・人口（x0..z1 の計算は元の .map をそのまま使う）
    html = slice_replace(
        html, 'const ro=[{id:"camp"', '.map(n=>{const t=n.i0*24-12',
        'const NRL=' + layout + ',NRS=' + store + ',NRSHOPL=' + shop + ',NRSHOP=globalThis.NRSHOP=' + shop_ui +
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
    # 5) 料理アドオンの kitchen を店から使えるようにする
    html = sub_once(html, 'const kitchen=makeKitchen(G,{changed:()=>save(),touched:()=>{}})',
                    'const kitchen=makeKitchen(G,{changed:()=>save(),touched:()=>{}});window.__nrShop=NRSHOP.createShop({G,kitchen,ITEMS,TIERS,KINDS,L:NRSHOPL});window.__nrKitchen=kitchen;/nrdebug/.test(location.search)&&(window.__nrG=G)', 'kitchen')

    pathlib.Path(dst).write_text(html, encoding='utf-8')
    print(f'[patch] OK -> {dst} ({len(html)/1e6:.2f} MB)')


if __name__ == '__main__':
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    main(sys.argv[1], sys.argv[2])
