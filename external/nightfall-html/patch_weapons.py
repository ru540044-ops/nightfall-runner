"""武器 97 種の見た目の差し込み。patch.py から呼ぶ。
強さ・値段・耐久・攻撃の動き・持つ位置は元のまま。武器を組み立てる Ml() と、握る手 Hv() だけを weapon-view.js に替える。
?oldweapons で元の箱の組み合わせに戻る。"""
MODULES = ['weapon-forge.js', 'weapon-shapes.js', 'weapon-shapes-guns.js', 'weapon-shapes-admin.js', 'weapon-hand.js', 'pc-hand.js', 'weapon-view.js']


def weapons_script(add, wrap_each):
    """NRWP = 部品、NRWPD = スキャンの形と絵"""
    data = (add.parent / 'assets' / 'weapons' / 'scans.json').read_text(encoding='utf-8').strip()
    return ',NRWP=' + wrap_each(MODULES) + ',NRWPD=/oldweapons/.test(location.search)?null:' + data


def patch_weapons(html, sub_once):
    html = sub_once(html, 'const Ee=new Cn,Ae=new Hn(1,1,1,10),pi=new uo(1,1,8),', 'NRWPD&&(window.__nrWeap=NRWP.createWeapons({X:window.__nrX,scans:NRWPD,swap:Gv,base:Fh,doc:document}));const Ee=new Cn,Ae=new Hn(1,1,1,10),pi=new uo(1,1,8),', 'weapon view')
    html = sub_once(html, 'let r=n?.58:0;if(n==="pipe"){', 'let r=n?.58:0;const nw=n&&window.__nrWeap?window.__nrWeap.part(s,n,i,e):null;if(typeof nw==="number")r=nw;else if(n==="pipe"){', 'weapon build')
    # 短弓と連射クロスボウの改造部品も、弓と同じく矢の先に付ける
    html = sub_once(html, '["bow","sling","crossbow"].includes(n)&&s.children.slice(a)', '["bow","sling","crossbow"].concat(window.__nrWeap?["shortbow","repeater"]:[]).includes(n)&&s.children.slice(a)', 'weapon parts')
    # 握る手: 元の球の手は隠して、武器と一緒に動く手を付ける
    html = sub_once(html, 'e.clear(),e.add(Ml(c.type,c.mat,void 0,c.grade)))}', 'e.clear(),e.add(Ml(c.type,c.mat,void 0,c.grade)),window.__nrWeap&&window.__nrWeap.hand(e,c.type,(gi[c.type]||{}).kind,[i,s]))}window.__nrWeap&&t.children.forEach(c=>{c!==e&&(c.visible=!1)});', 'weapon hand')
    return html
