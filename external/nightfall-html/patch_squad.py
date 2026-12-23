"""部隊の兵隊の見た目の差し込み。patch.py から呼ぶ（住人の差し込み patch_town.py の後）。
動き・体力・攻撃・援軍は元のゲーム（$M）のまま。箱 20 個で描いていた所だけ squad-view.js に替える。?nopeople で元の箱の兵隊に戻る。"""

SQUAD_MODULES = ['squad-fit.js', 'squad-pose.js', 'squad-arms.js', 'squad-gear.js', 'squad-skin.js', 'squad-view.js']


def patch_squad(html, sub_once):
    html = sub_once(html, 'Tt=0;for(const F of u)F.p.distanceTo(t.p)<60&&At(F);Q(v),',
                    'Tt=0;const nq=window.__nrSquad||(NRPPLD&&window.__nrX?window.__nrSquad=NRPPL.createSquadFor(window.__nrX,NRPPLD,document):null),nv=!!(nq&&nq.ready);'
                    'for(const F of u){const D=F.p.distanceTo(t.p);D<60&&(nv?nq.add(F,D):At(F))}nv&&nq.commit(v,m);Q(v),', 'squad draw')
    return sub_once(html, 'show(v){i.visible=v},get ready(){return B>=Ya.spear}', 'show(v){i.visible=v,v||window.__nrSquad&&window.__nrSquad.hide()},get ready(){return B>=Ya.spear}', 'squad show')
