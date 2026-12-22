"""敵（ゾンビ 14 種）の見た目の差し込み。patch.py から呼ぶ。
敵の動き・体力・当たり判定は元のまま。描く所（draw）・倒れる所（die）・部位が取れる所（lop）だけを zombie-view.js に替える。
?oldzombies で元の箱の体に戻る。絵の用意ができるまでの数コマも、元の体で描く。"""
MODULES = ['home-surface.js', 'limb-shader.js', 'people-shape.js', 'zombie-shape.js', 'zombie-rig.js', 'zombie-skin.js', 'zombie-corpse.js', 'zombie-view.js']


def zombies_script(add, wrap_many):
    """<script> の先頭に置く定義（NRZB = 部品、NRZBD = 形と絵のデータ）"""
    files = sorted((add.parent / 'assets' / 'zombies').glob('*.json'))
    data = '{' + ','.join('"%s":%s' % (f.stem, f.read_text(encoding='utf-8').strip()) for f in files) + '}'
    return ',NRZB=' + wrap_many(MODULES, ['createZombies']) + ',NRZBD=/oldzombies/.test(location.search)?null:' + data


def patch_zombies(html, sub_once):
    blood = '(p,s,c)=>Q.add(p,s,c)'
    html = sub_once(html, 'for(const It of _t){const jt=Math.atan2(G.x-It.p.x,G.z-It.p.z),ue=It.stun',
                    'const zv=window.__nrZV||(NRZBD&&window.__nrX?window.__nrZV=NRZB.createZombies({X:window.__nrX,data:NRZBD,table:Ne,doc:document,rim:window.__nrRimU??={value:0}}):null);'
                    'for(const It of zv?zv.draw(_t,et,St,G):_t){const jt=Math.atan2(G.x-It.p.x,G.z-It.p.z),ue=It.stun', 'zombie draw')
    html = sub_once(html, 'it.gone=!0,it.lift=0,rt(it,$,Math.atan2(G.x-it.p.x,G.z-it.p.z),.6);const ct=St.clone().setY(0).normalize(),Bt=it.p.y,Rt=new Map;',
                    'it.gone=!0,it.lift=0;if(window.__nrZV&&window.__nrZV.die(it,et,St,ht,$,G,' + blood + '))return;rt(it,$,Math.atan2(G.x-it.p.x,G.z-it.p.z),.6);const ct=St.clone().setY(0).normalize(),Bt=it.p.y,Rt=new Map;', 'zombie die')
    html = sub_once(html, 'function __lop(it,gr,St,ht=6){if(it.gone||it.dead)return!1;', 'function __lop(it,gr,St,ht=6){if(it.gone||it.dead)return!1;if(window.__nrZV&&window.__nrZV.lop(it,gr,St,ht,$,G,' + blood + '))return!0;', 'zombie lop')
    html = sub_once(html, 'At.length=0,B.count=0,Tt.length=0,Q.clear(),Pt.clear()}', 'At.length=0,B.count=0,Tt.length=0,Q.clear(),Pt.clear(),window.__nrZV&&window.__nrZV.clear()}', 'zombie reset')
    return sub_once(html, 'get corpses(){return At.length}', 'get corpses(){return At.length+(window.__nrZV?window.__nrZV.corpses:0)}', 'zombie corpses')
