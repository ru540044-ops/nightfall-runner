"""町（住人・店・犬の見た目）の差し込み。patch.py から呼ぶ。
住人: 元のゲームの人（箱 10 個の人形）の動きはそのまま使い、描く所だけ people-view.js に替える。?nopeople で元の人形に戻る。"""
import json
from patch_squad import SQUAD_MODULES


def people_script(add, wrap_many):
    """<script> の先頭に置く定義（NRPPL = 部品、NRPPLD = 形と絵のデータ）"""
    mod = wrap_many(['home-surface.js', 'limb-shader.js', 'site-folk.js', 'people-shape.js', 'people-asset.js', 'people-view.js', 'weapon-forge.js'] + SQUAD_MODULES, ['createPeople', 'createSquadFor'])
    data = (add.parent / 'assets' / 'people' / 'people.json').read_text(encoding='utf-8')
    return ',NRPPL=' + mod + ',NRPPLD=/nopeople/.test(location.search)?null:' + data


def patch_people(html, sub_once):
    html = sub_once(html, '&&(L=Y,f=E)}),C.people.forEach((E,b)=>{g(C,E,y),u(C,E,b)}),C.body.instanceMatrix.needsUpdate=!0}}return{tick:I,',
                    '&&(L=Y,f=E)});const nr=window.__nrPeople||(NRPPLD&&window.__nrX?window.__nrPeople=NRPPL.createPeople({X:window.__nrX,data:NRPPLD,doc:document}):null),nv=!!(nr&&nr.ready);'
                    'C.people.forEach((E,b)=>{g(C,E,y);if(nv)E.tag&&E.tag.position.set(E.x,On+2.2*E.scale,E.z);else u(C,E,b)});C.body.visible=!nv;'
                    'if(nv)nr.town(C.people,On,d,p);else C.body.instanceMatrix.needsUpdate=!0}window.__nrPeople&&window.__nrPeople.commit(A)}return{tick:I,', 'people draw')
    return sub_once(html, 'if(!y){f=null;for(const d of a)d.group&&(d.group.visible=!1)}', 'if(!y){f=null;window.__nrPeople&&window.__nrPeople.hide();for(const d of a)d.group&&(d.group.visible=!1)}', 'people hide')
