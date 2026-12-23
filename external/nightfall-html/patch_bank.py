"""銀行と借金取りの差し込み（addons/bank-*.js・debt-*.js・phone-bank.js）。patch.py から、patch_ruin の後に呼ぶ。
部品は、家とスマホの束（NRHOME）に入れる。借金取りは、街の敵の枠を借りて動く（敵の総数は変わらない）。体は街の住人の形で描く。"""
MODULES = ['bank-core.js', 'bank-main.js', 'phone-bank.js', 'debt-core.js']
LATE = ['debt-main.js']   # スマホの画面の部品（phone-ui.js）より後に置く
EXPORTS = ['createBankFor', 'createDebt', 'defineRepo']
BOOT = ('window.__nrBank=NRHOME.createBankFor({G,home:window.__nrHome,storage:localStorage});'
        'window.__nrDebt=NRHOME.createDebt({G,X:window.__nrX,bank:window.__nrBank,home:window.__nrHome,doc:document,scaler:()=>window.__nrLynel&&window.__nrLynel.scaler,'
        'busy:()=>!!(window.__nrRides&&window.__nrRides.inside)||document.body.classList.contains("talking")});')


def patch_bank(html, sub_once):
    s = lambda a, b, label: sub_once(html, a, b, 'bank ' + label)
    html = s('window.__nrHome&&(window.__nrHome.tick(dt),', 'window.__nrHome&&(window.__nrHome.tick(dt),window.__nrBank.tick(dt),window.__nrDebt.tick(dt),', 'tick')
    html = s('NRAB0=NRAB.defineTiers(Ne),', 'NRAB0=NRAB.defineTiers(Ne),NRREPO0=NRHOME.defineRepo(Ne),', 'define')
    # 描く・倒れる・部位が取れる・なぐられる
    html = s('zv.draw(_t,et,St,G)', 'zv.draw(window.__nrDebt?window.__nrDebt.rest(_t):_t,et,St,G)', 'draw')
    html = s('it.gone=!0,it.lift=0;if(window.__nrZV&&', 'it.gone=!0,it.lift=0;if(it.type==="repo"){window.__nrDebt&&window.__nrDebt.down(it);return}if(window.__nrZV&&', 'down')
    html = s('function __lop(it,gr,St,ht=6){if(it.gone||it.dead)return!1;', 'function __lop(it,gr,St,ht=6){if(it.gone||it.dead||it.type==="repo")return!1;', 'lop')
    html = s('Oe-=l,Ze(138,27,.46,.36)', 'Oe-=l,r.type==="repo"&&window.__nrDebt&&window.__nrDebt.hit(r),Ze(138,27,.46,.36)', 'hit')
    # 窓口の人と話す・画面の 1 行
    html = s('return B==="grocer"&&C.push(["groceries","食材を買う"])', 'B==="merchant"&&i.site.bank&&window.__nrBank&&C.push(["bank","銀行の窓口（預ける・借りる）"]);return B==="grocer"&&C.push(["groceries","食材を買う"])', 'counter')
    html = s('if(C==="back")return u("ほかに何かある？");', 'if(C==="bank")return p(),window.__nrPhone.openPhone("bank");if(C==="back")return u("ほかに何かある？");', 'counter open')
    return s('text:()=>window.__nrRuin&&window.__nrRuin.hud()||', 'text:()=>window.__nrDebt&&window.__nrDebt.hud()||window.__nrRuin&&window.__nrRuin.hud()||', 'hud')
