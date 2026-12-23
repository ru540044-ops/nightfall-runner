"""パソコンの差し込み（addons/pc-*.js・mail-core.js）。patch.py から、patch_weapons と patch_bank の後に呼ぶ。
持ち替えの最後に「ノートパソコン」を足す。武器の一覧には入れないので、落とす・売る・壊れる・合成の対象にならない。"""
MODULES = ['mail-core.js', 'pc-app.js', 'pc-main.js']   # スマホの画面の部品（phone-ui.js）より後に置く
EXPORTS = ['createPcSystem']
BOOT = ('window.__nrPc=NRHOME.createPcSystem({G,home:window.__nrHome,bank:window.__nrBank,money:window.__nrMoney,ruin:()=>window.__nrRuin,ai:()=>window.__nrAi,doc:document,storage:localStorage,'
        'laptop:cam=>window.__nrWeap?window.__nrWeap.laptop(cam):null,clock:()=>(document.querySelector("#time")||{}).textContent||""});window.__nrMail=window.__nrPc.mail;')


def patch_pc(html, sub_once):
    s = lambda a, b, label: sub_once(html, a, b, 'pc ' + label)
    # 持ち替え: 最後の武器の次がパソコン、その次が最初の武器
    html = s('function d(){if(i.length<2)return m("ほかの武器はまだない");', 'function d(){const np=window.__nrPc;if(np){if(np.held){np.hold(!1),a=0,e.changed(),m(Si(y()).name);return}if(a>=i.length-1){np.hold(!0),m("💻 ノートパソコン（攻撃ボタンで開く）");return}}if(i.length<2)return m("ほかの武器はまだない");', 'cycle')
    html = s('changed:()=>dn.show(),heal(n)', 'changed:()=>{window.__nrPc&&window.__nrPc.hold(!1),dn.show()},heal(n)', 'changed')
    html = s('function Mu(){(Gt.active||!pn.kick())&&dn.request()}', 'function Mu(){if(window.__nrPc&&window.__nrPc.use())return;(Gt.active||!pn.kick())&&dn.request()}', 'strike')
    html = s('const F=i.climb||i.ride||i.tumble||i.cling||V,H=o.stats()', 'const F=window.__nrPc&&window.__nrPc.held||i.climb||i.ride||i.tumble||i.cling||V,H=o.stats()', 'no attack')
    html = s('&&!o.busy();a(o.weapon()),r(h,M&&(', '&&!o.busy();window.__nrPc&&window.__nrPc.draw(t,M,i.stride);a(o.weapon()),r(h,M&&!(window.__nrPc&&window.__nrPc.held)&&(', 'draw')
    html = s('t=$t.stats().name+(n.dur===1/0?"":" "+n.dur);', 't=window.__nrPc&&window.__nrPc.held?"💻 PC":$t.stats().name+(n.dur===1/0?"":" "+n.dur);', 'name')
    html = s('window.__nrBank.tick(dt),', 'window.__nrBank.tick(dt),window.__nrPc.tick(dt),', 'tick')
    # 持ち物の画面からも持てる
    html = s('+st("包帯 × "+r,', '+st("💻 ノートパソコン","銀行・株・お金・跡地・メール　落とさない",window.__nrPc&&window.__nrPc.held?"<i>手に持っている</i>":j("pc:1","手に持つ"))+st("包帯 × "+r,', 'bag')
    return s('if(G==="heal"&&r&&e.heal(45)', 'if(G==="pc"&&window.__nrPc)return window.__nrPc.hold(!0),mt();if(G==="heal"&&r&&e.heal(45)', 'bag hold')
