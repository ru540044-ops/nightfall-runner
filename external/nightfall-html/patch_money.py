"""通貨と株の差し込み（addons/market-*.js・wallet-core.js・phone-money.js・phone-chart.js）。patch.py から呼ぶ。
部品は、家とスマホの束（NRHOME）に入れる。ゲーム本体で変えるのは、食材の一覧を渡す所と、UV 拠点をつけた時の知らせの 2 か所だけ。"""
MODULES = ['market-data.js', 'market-news.js', 'market-core.js', 'wallet-core.js', 'market-main.js', 'phone-chart.js', 'phone-money.js']
BOOT = 'window.__nrMoney=NRHOME.createMoney({G,X:window.__nrX,home:window.__nrHome,storage:localStorage,doc:document,win:window});'


def patch_money(html, sub_once):
    s = lambda a, b, label: sub_once(html, a, b, 'money ' + label)
    html = s('window.__nrKitchen=kitchen;', 'window.__nrKitchen=kitchen;window.__nrFoodList=[...ITEMS.values()];', 'foods')
    html = s('Ln.has(i)||(Ln.add(i),Ln.size,', 'Ln.has(i)||(Ln.add(i),window.__nrMoney&&window.__nrMoney.pad(),', 'pad')
    return html
