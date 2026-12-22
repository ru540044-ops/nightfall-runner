"""新しい乗り物 3 台（スーパーカー・移動要塞トラック・プライベートジェット）の差し込み。patch.py から呼ぶ。
元のゲームの乗り物の表（Bi）に 3 行足し、車体を組み立てる ly() の先頭で新しい種類だけ ride-view.js に渡す。元の 18 台・保存・運転は変えない。"""
MODULES = ['weapon-forge.js', 'ride-forge.js', 'ride-car.js', 'ride-fort.js', 'ride-jet.js', 'ride-view.js', 'ride-table.js', 'ride-ui.js', 'ride-main.js']
# __nrHome より後・__nrPhone より後に作る（相手は毎回 window から読む）
BOOT = ('if(!window.__nrRides&&window.__nrHome)window.__nrRides=NRRIDE.createRides({G,X:window.__nrX,cabin:NRHOME.createCabin({X:window.__nrX,assets:NRHOMEA,doc:document}),doc:document,'
        'home:()=>window.__nrHome,life:()=>window.__nrLife,phone:()=>window.__nrPhone});window.__nrRides&&window.__nrRides.tick(dt);')


def rides_script(add, wrap_each):
    return ',NRRIDE=' + wrap_each(MODULES)


def patch_rides(html, sub_once):
    html = sub_once(html, 'cam:[8.5,10,13]}},cy=Jt+90', 'cam:[8.5,10,13]},...NRRIDE.TABLE},cy=Jt+90', 'ride table')
    # 車体: 元の乗用車を 1 台作って、運転する人の形だけもらう
    html = sub_once(html, 'function ly(n,t){ay();', 'function ly(n,t){if(NRRIDE.isNew(n)){const o=ly("car","std"),y=o.rider;y.removeFromParent();_a(o);return window.__nrRides.build(n,y)}ay();', 'ride build')
    # ネジで作る一覧には出さない（スマホで買う）
    html = sub_once(html, 'const R=Object.entries(Bi).map(([tt,T])=>{', 'const R=Object.entries(Bi).filter(([q])=>!NRRIDE.isNew(q)).map(([tt,T])=>{', 'ride menu')
    html = sub_once(html, 'ネジは敵を倒すと手に入る。一度作れば何度でも呼べる。</p>', 'ネジは敵を倒すと手に入る。一度作れば何度でも呼べる。スーパーカー・移動要塞・ジェットは、スマホの「乗り物」で買える。</p>', 'ride menu text')
    # 乗り物の中の部屋にいる間は、別の乗り物を呼べない
    return sub_once(html, 'act(n,t){return Gt.active?!1:(n!=="rgrade"', 'act(n,t){return Gt.active||n!=="rgrade"&&window.__nrRides&&window.__nrRides.inside?!1:(n!=="rgrade"', 'ride inside')
