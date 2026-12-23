"""跡地 10 か所の差し込み。patch.py から、patch_sites・patch_site_quests・patch_city の後に呼ぶ。
段階 0（ゾンビの巣）の間は、集落のしくみ（安全地帯・敵を押し出す・行く・噂・人口の看板）を止める。もとの集落と人が住む街には効かない。"""
MODULES = ['ruin-list.js', 'ruin-kit.js', 'ruin-parts.js', 'ruin-green.js', 'ruin-parts2.js', 'ruin-core.js', 'ruin-folk.js', 'ruin-nest.js', 'ruin-main.js']
BOOT = 'window.__nrRuin&&window.__nrRuin.tick(dt);'


def ruin_script(wrap_many):
    return ',NRRUIN=' + wrap_many(MODULES, ['createRuin', 'ruinMats'])


def patch_ruin(html, sub_once):
    s = lambda a, b, label: sub_once(html, a, b, 'ruin ' + label)
    # 形: 段階ごとの部品・立つ人・材質
    html = s('for(const k of window.__nrAid?window.__nrAid.boxes(n.id):[])', 'for(const k of n.cls==="ruin"?window.__nrRuin?window.__nrRuin.boxes(n.id):[]:window.__nrAid?window.__nrAid.boxes(n.id):[])', 'boxes')
    html = s('for(const k of t.posts||[])o.push(', 'for(const k of t.posts||[])if(!(k[4]>(n.stage||0)))o.push(', 'posts')
    html = s('function vy(n,t){const e=k0(),', 'function vy(n,t){const e={...k0(),...NRRUIN.ruinMats(k0(),Pe)},', 'mats')
    # 住人: 段階 3 になるまで、まとめ役はいない。段階が変わったら選び直す
    html = s('l("leader",{x:n.x,z:n.z-4.2,yaw:0},!0)', '(n.cls!=="ruin"||n.stage>2)&&l("leader",{x:n.x,z:n.z-4.2,yaw:0},!0)', 'leader')
    html = s('window.__nrTownReset=id=>{for(const C of a)C.site.id===id&&C.group&&(', 'window.__nrTownReset=(id,fresh)=>{for(const C of a)C.site.id===id&&(fresh&&(C.people=null),C.group)&&(', 'reset')
    html = s('(d,C,B)||!!window.__nrAid&&window.__nrAid.inside(y.site,d,C,B)||', '(d,C,B)||!!window.__nrAid&&window.__nrAid.inside(y.site,d,C,B)||!!window.__nrRuin&&window.__nrRuin.inside(y.site,d,C,B)||', 'inside')
    html = s('`人口 ${y.site.pop}人`),side:ss', 'y.site.off?"立入禁止　ゾンビの巣":`人口 ${y.site.pop}人`),side:ss', 'gate sign')
    html = s('(window.__nrAid&&window.__nrAid.greet(C)||', '(window.__nrRuin&&window.__nrRuin.greet(C)||window.__nrAid&&window.__nrAid.greet(C)||', 'greet')
    html = s('u(window.__nrAid&&window.__nrAid.smallTalk(i)||c(My))', 'u(window.__nrRuin&&window.__nrRuin.smallTalk(i)||window.__nrAid&&window.__nrAid.smallTalk(i)||c(My))', 'small talk')
    # 巣の間（と、襲撃されている間）は、安全地帯ではない
    html = s('y.y<On+14&&a.some(({site:d})=>', 'y.y<On+14&&a.some(({site:d})=>!d.open&&', 'safe')
    html = s('for(const{site:d}of a){if(y.x<=d.x0', 'for(const{site:d}of a){if(d.open||y.x<=d.x0', 'block')
    # 行き先・噂・地図
    html = s('ro.filter(L=>L.id!==i.site.id)', 'ro.filter(L=>L.id!==i.site.id&&!L.off)', 'rumor')
    html = s('"<h3>人が暮らす場所</h3>"+ro.map(', '"<h3>人が暮らす場所</h3>"+ro.filter(i=>!i.off).map(', 'menu')
    html = s('go(n){if(Gt.active)return!1;', 'go(n){if(Gt.active)return!1;if((ro.find(e=>e.id===n)||{}).off)return $t.toast("まだゾンビの巣だ。歩いて行って、取り返そう"),!1;', 'go')
    html = s('l.fillStyle="#ffd23d";for(const T of s)l.fillRect(', 'for(const T of s)l.fillStyle=T.cls==="ruin"?T.off?"#c8362c":"#4fc46a":"#ffd23d",l.fillRect(', 'radar')
    html = s('c.fillStyle="#ffd23dd8",c.fillRect(nt-U/2', 'c.fillStyle=T.cls==="ruin"?T.off?"#c8362cd8":"#4fc46ad8":"#ffd23dd8",c.fillRect(nt-U/2', 'map')
    html = s('${N<.25?"":`　${T.pop}人`}`', '${N<.25?"":T.off?"　ゾンビの巣":`　${T.pop}人`}`', 'map label')
    html = s('U?"#ff9b6b":"#ffe27a"', 'U?"#ff9b6b":T.off?"#ff8a7a":T.cls==="ruin"?"#a6f0b4":"#ffe27a"', 'map label color')
    html = s('<small>${D.kind}　人口 ${D.pop}人　ここから', '<small>${D.off?"跡地　ゾンビを倒すと人が住める":`${D.kind}　人口 ${D.pop}人`}　ここから', 'map card')
    # つなぐ
    html = s('window.__nrSiteQ&&window.__nrSiteQ.kill(n),', 'window.__nrSiteQ&&window.__nrSiteQ.kill(n),window.__nrRuin&&window.__nrRuin.kill(n),', 'kill')
    html = s('text:()=>window.__nrSiteQ.hud(window.__nrStory.text())', 'text:()=>window.__nrRuin&&window.__nrRuin.hud()||window.__nrSiteQ.hud(window.__nrStory.text())', 'hud')
    html = s('...(window.__nrSiteQ?window.__nrSiteQ.marks(G.sites):[]),', '...(window.__nrSiteQ?window.__nrSiteQ.marks(G.sites):[]),...(window.__nrRuin?window.__nrRuin.marks():[]),', 'marks')
    return s('window.__nrAid=NRL.createAid(', 'window.__nrRuin=NRRUIN.createRuin({G,X:window.__nrX,storage:localStorage,reset:(id,f)=>window.__nrTownReset&&window.__nrTownReset(id,f),yen:()=>window.__nrHome&&window.__nrHome.yen,bank:()=>window.__nrBank,money:()=>window.__nrMoney});window.__nrAid=NRL.createAid(', 'create')
