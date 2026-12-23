#!/usr/bin/env python3
"""添付の単一 HTML（NIGHTFALL-RUNNER）に 集落拡大 + スーパー(食材購入) を足すパッチ。

使い方: python3 -I patch.py <元のHTML> <出力HTML>
元ファイルは変更しない。各置換は「ちょうど1か所だけ一致」を検査し、外れたら中止する。
追加コードは addons/*.js（ES module）の `export` を外し、IIFE で包んで埋め込む。
"""
import math
import json, re, sys, pathlib

HERE = pathlib.Path(__file__).resolve().parent
ADD = HERE / 'addons'
sys.path.insert(0, str(HERE))
from patch_town import people_script, patch_people  # noqa: E402
from patch_squad import patch_squad  # noqa: E402
from patch_hud import hud_script, HUD_BOOT  # noqa: E402
from patch_zombies import zombies_script, patch_zombies  # noqa: E402
from patch_weapons import weapons_script, patch_weapons  # noqa: E402
from patch_rides import rides_script, patch_rides, BOOT as RIDE_BOOT  # noqa: E402
from patch_street import street_script, patch_street  # noqa: E402
from patch_sharp import WINDOW_GLSL, sharp_script, patch_sharp  # noqa: E402
from patch_city import BOOT as CITY_BOOT, city_script, patch_city  # noqa: E402
from patch_money import BOOT as MONEY_BOOT, MODULES as MONEY_MODULES, patch_money  # noqa: E402
from patch_sites import patch_sites, patch_site_quests  # noqa: E402
from patch_ruin import BOOT as RUIN_BOOT, patch_ruin, ruin_script  # noqa: E402
from patch_ai import BOOT as AI_BOOT, ai_script, patch_ai  # noqa: E402
from patch_world import BOOT as WORLD_BOOT, UI as WORLD_UI, patch_world  # noqa: E402
from patch_pc import BOOT as PC_BOOT, EXPORTS as PC_EXPORTS, MODULES as PC_MODULES, patch_pc  # noqa: E402
from patch_bank import BOOT as BANK_BOOT, EXPORTS as BANK_EXPORTS, LATE as BANK_LATE, MODULES as BANK_MODULES, patch_bank  # noqa: E402


def wrap(name, exports, extra=''):
    """ES module のソースを、名前空間付きの IIFE に変換して返す"""
    src = (ADD / name).read_text(encoding='utf-8')
    src = re.sub(r'^export\s+', '', src, flags=re.M)
    src = re.sub(r"^import .*$", '', src, flags=re.M)
    return '(()=>{' + src + extra + 'return{' + ','.join(exports) + '}})()'


def wrap_many(names, exports):
    """複数の ES module を 1 つの IIFE にまとめる（互いの export をそのまま参照できる）"""
    src = ''
    for n in names:
        t = (ADD / n).read_text(encoding='utf-8')
        t = re.sub(r'^export\s+', '', t, flags=re.M)
        src += re.sub(r"^import .*$", '', t, flags=re.M) + '\n'
    return '(()=>{' + src + 'return{' + ','.join(exports) + '}})()'


def js_val(v):
    if v is True: return '!0'
    if v is False: return '!1'
    return json.dumps(v, ensure_ascii=False)


def weapon_row(w):
    dur = '1/0' if w['dur'] == 0 else js_val(w['dur'])
    row = [js_val(w['name']), str(w['tier']), js_val(w['kind'])] + [js_val(w[k]) for k in ('dmg', 'reach', 'cool', 'cost', 'knock')] + [dur, js_val(w['price'])]
    if w.get('opts'):
        row.append('{' + ','.join(f'{k}:{js_val(v)}' for k, v in w['opts'].items()) + '}')
    return w['key'] + ':[' + ','.join(row) + ']'


def apply_extra_weapons(html, extra):
    """武器表に行を足し、階級「管理者」・見た目・攻撃・パッシブ効果を元ゲームに繋ぐ"""
    rows = ','.join(weapon_row(w) for w in extra)
    html = sub_once(html, '{auto:!0}]},gi={},xl={};', '{auto:!0}],' + rows + '},gi={},xl={};', 'weapons table')
    html = sub_once(html, '{name:"最強",color:"#ff4d6d"}],Pv={pipe:', '{name:"最強",color:"#ff4d6d"},{name:"管理者",color:"#ff2fd0"}],Pv={pipe:', 'tier names')
    html = sub_once(html, 'function Lv(n,t,{box:e,cyl:i,cone:s,ball:o,ring:r}){const a=Math.PI/2;',
                    'function Lv(n,t,{box:e,cyl:i,cone:s,ball:o,ring:r}){{const w=NRWX(n,t,{box:e,cyl:i,cone:s,ball:o,ring:r});if(w!==void 0)return w}const a=Math.PI/2;', 'weapon model')
    html = sub_once(html, 'H.kind==="melee"||H.kind==="sweep"?s(210,49,.21,.085):H.kind==="throw"||H.kind==="rocket"?',
                    'H.arms?(window.__nrArms&&window.__nrArms.use(o.weapon().type)&&o.wear()):H.kind==="melee"||H.kind==="sweep"?s(210,49,.21,.085):H.kind==="throw"||H.kind==="rocket"?', 'weapon use')
    html = sub_once(html, 'fx:t.fx,pierce:!!t.pierce,', 'fx:t.fx,arms:t.arms,pierce:!!t.pierce,', 'weapon stats')
    html = sub_once(html, 'st.y<-12&&(t.fallDamage=32,', 'st.y<-12&&(t.fallDamage=window.__nrArms&&window.__nrArms.noFall()?0:32*(window.__nrPower?window.__nrPower.fall:1),', 'fall')
    html = sub_once(html, 'h?NRT.run:NRT.walk)*(this.haste||1)', 'h?NRT.run:NRT.walk)*(this.haste||1)*(window.__nrArms?window.__nrArms.speedMul():1)*(window.__nrPower?window.__nrPower.speed:1)', 'boots speed')
    html = sub_once(html, 's.y=this.wall?6:NRT.jump', 's.y=this.wall?6:NRT.jump*(window.__nrArms?window.__nrArms.jumpMul():1)*(window.__nrPower?window.__nrPower.jump:1)', 'boots jump')
    return html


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

    tuning = wrap('tuning.js', ['DEFAULTS', 'SPEC', 'createTuning', 'dayAt', 'hourOf', 'hourLabel', 'toJson', 'toJs', 'applyJson', 'resetTuning'])
    html = sub_once(html, '// Two thumbs at once must not pinch-zoom the page: iOS ignores the viewport tag for that.',
                    'globalThis.NRTUNE=' + tuning + ';globalThis.NRT=NRTUNE.createTuning();try{NRT.mute=localStorage.getItem("nr-mute")==="1"}catch{}\n'
                    '// Two thumbs at once must not pinch-zoom the page: iOS ignores the viewport tag for that.', 'head NRT')
    layout = wrap_many(['ruin-list.js', 'site-list2.js', 'site-list3.js', 'site-list.js', 'layout.js', 'site-quest-data.js', 'site-quests.js', 'site-folk.js', 'site-aid.js', 'site-lux.js'], ['createAid', 'createLux', 'createSiteQuests', 'SITES', 'siteBox', 'generateLayout', 'layouts', 'STORE', 'storePositions', 'ABOUT'])
    store = wrap_many(['store-plan.js', 'store3d.js'], ['buildStore'])
    shop = wrap('shop-logic.js', ['PRICE', 'assortment', 'freshState', 'bucketOf', 'remaining', 'canBuy', 'recordSale', 'BUCKET_MS', 'BAG_CAP', 'MAX_GRADE', 'STOCK_MAX', 'sellable']) 
    shop_ui = wrap('shop-ui.js', ['createShop'])
    rank = wrap('rank-drops.js', ['setRank', 'rank', 'chance', 'MAT', 'BANDAGE', 'pick', 'gate'])
    diff = wrap('difficulty.js', ['apply', 'count'])
    travel = wrap('travel.js', ['check', 'cost'])
    trash = wrap('auto-trash.js', ['createTrash'])
    story_data = (ADD / 'story-data.js').read_text(encoding='utf-8')
    story_data = re.sub(r'^export\s+', '', story_data, flags=re.M)
    story = wrap('story.js', ['createStory'])
    story = story.replace('(()=>{', '(()=>{' + story_data, 1)
    guide = wrap('guide.js', ['createGuide'])
    hud = wrap('story-hud.js', ['createHud'])
    devm = wrap_many(['dev-ui.js', 'fps-monitor.js', 'dev-panel.js', 'hud-tidy.js'], ['createDevPanel', 'createFps', 'createHudTidy'])
    scale = wrap('dyn-scale.js', ['createScaler'])
    audm = wrap_many(['dyn-audio-mix.js', 'dyn-audio.js', 'audio-bridge.js'], ['createAudio', 'createBridge'])
    mapm = wrap_many(['map-schema.js', 'map-custom.js'], ['createCustomMap', 'SAMPLE'])
    extra = json.loads((ADD / 'weapons-extra.json').read_text(encoding='utf-8'))
    extra = extra + json.loads((ADD / 'admin-boss-weapon.json').read_text(encoding='utf-8'))   # 管理者ボスの固有武器（ヘッドadmin の報酬）
    duelm = wrap_many(['duel-core.js', 'duel-main.js'], ['createDuel'])
    powerm = wrap_many(['power-core.js', 'power-main.js'], ['createPower'])
    lvpace = wrap_many(['level-pace.js', 'level-pace-ui.js', 'level-pace-main.js'], ['createPace', 'need', 'loadTotal', 'perkPoints'])
    abm = wrap_many(['lynel-spawn.js', 'admin-boss-data.js', 'admin-boss-ui.js', 'admin-boss-view.js', 'admin-boss-main.js'], ['createAdminBoss', 'defineTiers', 'TIERS'])
    arms = wrap_many(['arms-logic.js', 'arms-extra.js', 'arms-fx.js', 'arms-heavy.js', 'admin-arms2.js', 'admin-arms.js'], ['createArms', 'ARMS', 'passives'])
    wmodel = wrap('weapons-model.js', ['createModelFor'])
    lynel = wrap_many(['level-scale.js', 'lynel-data.js', 'lynel-brain.js', 'lynel-body.js', 'lynel-model.js', 'lynel-arrows.js', 'lynel-spawn.js', 'lynel-main.js'], ['createLynel', 'define', 'createScaler', 'hpMul', 'dmgMul', 'LYNEL'])
    adm = wrap_many(['admin-bridge-core.js', 'admin-bridge-stats.js', 'admin-bridge-hitbox.js', 'admin-bridge.js'], ['createAdminBridge', 'validate', 'originAllowed'])
    deep = wrap_many(['deep-sync.js', 'deep-gate.js', 'deep-look.js', 'deep-zones.js', 'deep-layer.js'], ['createDeepSync', 'createGates', 'createDeepLook', 'createZones', 'zoneAt', 'floraPlan', 'gatePlan', 'packRoots', 'unpackRoots', 'pickFollowers', 'ring', 'nearGate', 'createLayers', 'layerPlan2', 'planProblems', 'syncFacade', 'LAYER2'])
    presence = wrap_many(['presence-core.js', 'outfit-core.js', 'outfit-view.js', 'presence-main.js'], ['createPresence', 'createOutfit', 'partsOf', 'partsFor'])
    cmdm = wrap_many(['cmd-build.js', 'cmd-feat-life.js', 'cmd-feat-arms.js', 'cmd-feat-world.js', 'cmd-feat-home.js', 'cmd-feat-money.js', 'cmd-core.js', 'cmd-slash.js', 'cmd-ui.js', 'cmd-main.js'], ['createCmd'])
    homem = wrap_many(['yen-core.js', 'home-tiers.js', 'lux-layout.js', 'lux-frame.js', 'lux-parts.js', 'lux-parts2.js', 'lux-shell.js', 'lux-furnish.js', 'lux-areas.js', 'lux-yard.js', 'lux-gen.js', 'basic-plan.js', 'home-plan.js', 'garage-logic.js', 'phone-logic.js', 'life-state.js', 'delivery-logic.js', 'rooms-logic.js', 'dogs-logic.js', 'home-mats.js', 'home-surface.js', 'home-models.js', 'limb-shader.js', 'dogs-view.js', 'box-batch.js', 'home-build.js', 'store-plan.js', 'store-print.js', 'store-goods.js', 'store-view.js', 'dogs-main.js', 'home-main.js', 'home-life.js'] + MONEY_MODULES + BANK_MODULES + ['phone-ui.js'] + BANK_LATE + PC_MODULES + WORLD_UI + ['phone-life.js', 'phone-main.js', 'ride-cabin-plan.js', 'ride-cabin.js'], ['createHome', 'createMoney', 'createPhone', 'createLife', 'createStoreView', 'createCabin'] + BANK_EXPORTS + PC_EXPORTS + ['createFlights'])
    progress = wrap_many(['cosmetics-core.js', 'progress-core.js', 'progress-track.js', 'progress-ui.js', 'progress-main.js'], ['createProgress'])
    anim = wrap_many(['anim-data.js', 'anim-pick.js', 'anim-play.js'], ['createAnimPlayer', 'ANIMS', 'CATEGORIES', 'COUNT'])
    dis = wrap_many(['dismember-logic.js', 'dismember-main.js', 'rope-logic.js', 'rope-main.js'], ['createDismember', 'createRope', 'MODES', 'MODE_LABEL', 'INFECTED'])
    live = wrap('live-config.js', ['createLive'])
    import base64
    photo = wrap('gfx-photo.js', ['createPhoto'])
    photo_data = {k: 'data:image/jpeg;base64,' + base64.b64encode((HERE / 'assets' / 'photo' / (k + '.jpg')).read_bytes()).decode() for k in ('road', 'wall')}
    home_assets = '{models:' + (HERE / 'assets' / 'home' / 'models.json').read_text(encoding='utf-8').strip() + ',surfaces:' + (HERE / 'assets' / 'home' / 'surfaces.json').read_text(encoding='utf-8').strip() + '}'
    props_json = (HERE / 'assets' / 'props' / 'props.json').read_text(encoding='utf-8').strip()
    gfx = wrap_many(['gfx-noise.js', 'gfx-textures.js', 'gfx-materials.js', 'gfx-lights.js', 'gfx-glow.js', 'gfx-grade.js', 'gfx-halo.js', 'gfx-city.js', 'gfx-props.js', 'gfx-tier.js', 'gfx-quality.js', 'gfx-main.js'], ['createGfx', 'createQuality', 'rustSet', 'grimeSet'])
    onl = wrap_many(['dev-ui.js', 'online-core.js', 'online-gift.js', 'online-ban.js', 'online-ui.js', 'online-main.js'], ['startOnline', 'createOnlineClient'])

    # 1) 集落一覧 ro: 新しい範囲・人口（x0..z1 の計算は元の .map をそのまま使う）
    html = slice_replace(
        html, 'const ro=[{id:"camp"', '.map(n=>{const t=n.i0*24-12',
        'const NRL=' + layout + ',NRRD=' + rank + ',NRDF=' + diff + ',NRTR=' + travel + ',NRTRASH=' + trash +
         ',NRLYN=' + lynel + ',NRAB=' + abm + ',NRDUEL=' + duelm + ',NRPOWER=' + powerm + ',NRCMD=' + cmdm + ruin_script(wrap_many) + ai_script(wrap_many) + people_script(ADD, wrap_many) + zombies_script(ADD, wrap_many) + weapons_script(ADD, lambda names: wrap_many(names, ['createWeapons'])) + rides_script(ADD, lambda names: wrap_many(names, ['createRides', 'TABLE', 'isNew'])) + street_script(wrap_many) + sharp_script(wrap) + hud_script(wrap) + city_script(wrap_many) + ',NRDOG=' + (HERE / 'assets' / 'dog' / 'dog.json').read_text(encoding='utf-8').strip() + ',NRFOOD=' + (HERE / 'assets' / 'store' / 'foods.json').read_text(encoding='utf-8').strip() + ',NRHOMEA=' + home_assets + ',NRHOME=' + homem + ',NRPACEC=/classiclevel/.test(location.search),NRPACE=' + lvpace + ',NRPX=(n,b)=>window.__nrPace?window.__nrPace.exp(n,b):b' + ',NRARMS=' + arms + ',NRWD=' + json.dumps(extra, ensure_ascii=False) + ',NRWX=(' + wmodel + ').createModelFor(NRWD),NRDEVM=' + devm + ',NRSC=' + scale + ',NRAUM=' + audm + ',NRMAPM=' + mapm + ',NRLIVE=' + live + ',NRONL=' + onl + ',NRADM=' + adm + ',NRDEEP=' + deep + ',NRPROG=' + progress + ',NRPRES=' + presence + ',NRANIM=' + anim + ',NRDIS=' + dis +
        ',NRSCALER=NRSC.createScaler({get:()=>Ps,set:v=>{Ps=v;xu()},isTouch:()=>an,tune:NRT,canRaise:()=>window.__nrQ?window.__nrQ.canRaise():true})' +
        ',NRX=window.__nrX={renderer:()=>hn,ps:()=>Ps,ls:()=>ls(),safe:()=>Pn,ctx:()=>qs,'
        'agents(){try{return vn.agents}catch{return null}},ne(){try{return Ne}catch{return null}},scene(){try{return $e}catch{return null}},'
        'player(){return Ut},squads(){return as},clock(v){if(typeof v==="number"&&Number.isFinite(v))_o=v;return _o},lv(){return Le.lv},active(){return we},kit(){return{Group:he,Mesh:ie,Box:Cn,Basic:We,Std:Pe,Cyl:Hn,Cone:uo,Sphere:_n,Inst:Pi,Vec3:de,Texture:fr,Geometry:ze,Attribute:ge,noise:NRSTN.value}},deepGround(x,z){return si(x,z)},rides(){return Se},rideTypes(){return Bi},camera(){return ne},'
        'deepOn(){return Gt.active},deepEnter(){Gt.enter()},deepExit(){wu()},deepApi(){return Gt},deepLayer(){return window.__nrLayers?window.__nrLayers.layer:1},'
        'harm(n,s){J0(n,s.isVector3?s:new W(s.x,s.y,s.z))},safeAt(t){t=t.isVector3?t:new W(t.x,t.y,t.z);return!!(pn.safe(t)||oe.safe(t)||es.safe(t))},'
        'hurt(a,d){return dn.hurt(a,d,new W(0,0,1),{knock:0,stun:0})},'
        'solids(){return pe},solid(x,y,z){return pe.some(h=>!h.soft&&x>h.x-.3&&x<h.X+.3&&z>h.z-.3&&z<h.Z+.3&&h.Y>y+.5&&h.y<y+1.6)},sites(){return ro},towns(){const q=[pn,oe,es].find(k=>k&&k.towns);return q?q.towns:[]},'
        'swinging(){return dn.swinging},weaponNow(){try{const w=$t.current(),s=$t.stats();return{type:w&&w.type,kind:s&&s.kind}}catch{return null}},'
        'tiers(t){return Object.keys(gi).filter(k=>gi[k].tier===t&&k!=="pipe")},dur(t,g){return Fo(t,g)},wname(t){return gi[t]?.name||t},tierName(n){return Cs[n-1]?.name||""},'
        'post(){const t=NRT,r=hn;$e.fog.density*=t.fogMul;r.toneMappingExposure*=t.exposure;Sl.intensity*=t.hemi;'
        'if(t.uvRange!==1||NRX.uv){zs.distance=23*t.uvRange;NRX.uv=t.uvRange!==1}NRGFX.post();window.__nrQ&&window.__nrQ.post();NRPHOTO.update(NRT)}}' +
        ',NRGFXM=(' + gfx + '),NRGFX=window.__nrGfx=NRGFXM.createGfx({Canvas:fr,PointLight:Lh,doc:document,X:NRX,tune:NRT,isTouch:()=>an,day:()=>ls(),hemi:()=>Sl,inside:()=>{const h=window.__nrHome,r=window.__nrRides;return!!(r&&r.inside)||!!(h&&h.elevated&&h.atHome())},bloom:()=>jo,warmMul:()=>window.__nrQ?window.__nrQ.state.warm:1,quality:()=>window.__nrQ?window.__nrQ.state:null,composer:()=>Cl,propsData:' + props_json + ',three:()=>({ShaderPass:Oh,Points:x0,Geometry:ze,Attribute:ge,Material:cn,Additive:qn,PoolMesh:Pi,PoolPlane:ho,PoolMaterial:We,StdMaterial:Pe,Attr:ge,Texture:fr,vertexShader:qf.vertexShader}),base:()=>NRDISP.base(),enabled:!/nogfx/.test(location.search)})' +
        ',NRQ=window.__nrQ=NRGFXM.createQuality({renderer:()=>hn,light:()=>xn,bloom:()=>jo,isTouch:()=>an,tune:NRT,getPs:()=>Ps,scalerActive:()=>NRT.dyn&&(NRT.dynAll||an),enabled:!/nogfx/.test(location.search)})' +
        ',NRPHOTO=window.__nrPhoto=(' + photo + ').createPhoto({Texture:fr,doc:document,data:' + json.dumps(photo_data) + ',targets:{road:(window.__nrPhR??={value:null}),wall:(window.__nrPhW??={value:null})},amountU:(window.__nrPhA??={value:0}),enabled:!/nogfx/.test(location.search)})' +
        ',NRXY=/nrdebug/.test(location.search)&&(window.__nrXy=n=>Xy(n,1)),NRST=' + story + ',NRGUIDE=' + guide + ',NRHUD=' + hud + ',NRS=' + store + ',NRSHOPL=' + shop + ',NRSHOP=globalThis.NRSHOP=' + shop_ui +
        ',ro=NRL.SITES.map(s=>({id:s.id,name:s.name,kind:s.kind,pop:s.pop,i0:s.i0,i1:s.i1,j0:s.j0,j1:s.j1,kids:s.opt&&s.opt.kids,opt:s.opt,cls:s.cls,off:s.cls==="ruin"}))',
        'ro')
    # 2) 配置表 V0（camp は元のまま、他は生成）
    html = slice_replace(html, 'const V0={camp:', ',Td="ケンジ', 'const V0=NRL.layouts()', 'V0')
    # 3) 集落の組み立て: 食料品店を追加
    html = sub_once(html, 'return{boxes:i,flames:s,stations:o,guards:r,gates:I}}function xy(',
                    't.store&&NRS.buildStore(h,o,e,t.store,a,l);return{boxes:i,flames:s,stations:o,guards:r,gates:I}}function xy(', 'gy return')
    html = patch_sites(html, sub_once)   # 外側の集落（飾りの当たり判定・台詞・離れたら片付ける）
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
    # 5) 料理アドオンの kitchen を店から使えるようにし、新しい仕組みを初期化する
    init = ('window.__nrShop=NRSHOP.createShop({G,kitchen,ITEMS,TIERS,KINDS,L:NRSHOPL});window.__nrKitchen=kitchen;'
            'NRRD.setRank(()=>G.level.lv);'
            'window.__nrTrash=NRTRASH.createTrash({TIERS,COLORS:TIER_COLOR});'
            'window.__nrStory=NRST.createStory({G,kitchen,siteName:id=>(G.sites.find(x=>x.id===id)||{}).name||id});'
            'window.__nrGuide=NRGUIDE.createGuide({G,stores:NRL.storePositions()});'
            'const nrHud=NRHUD.createHud({story:window.__nrStory});'
            'G.onUpdate(dt=>{nrHud.tick();window.__nrGuide.tick(dt,player.p.x,player.p.z)});'
            'window.__nrCustom=NRMAPM.createCustomMap({G,tune:NRT});window.loadCustomMap=j=>window.__nrCustom.load(j);'
            'window.__nrAudio=NRAUM.createAudio({tune:NRT});window.__nrAudioInit=c=>window.__nrAudio.init(c);'
            'NRAUM.createBridge({G,X:window.__nrX,audio:window.__nrAudio});'
            'window.__nrDev=NRDEVM.createDevPanel({tune:NRT,TU:NRTUNE,G,X:window.__nrX,audio:window.__nrAudio,scaler:NRSCALER,fps:NRDEVM.createFps(),custom:window.__nrCustom,schemaSample:NRMAPM.SAMPLE});window.__nrTidy=NRDEVM.createHudTidy({doc:document,storage:localStorage});G.onUpdate(dt=>window.__nrTidy.tick(dt));'
            'window.__nrLive=NRLIVE.createLive({G,storage:localStorage});'
            'window.__nrOnline=null;NRONL.startOnline({G,win:window,doc:document,storage:localStorage,fetchFn:(u,o)=>fetch(u,o),version:"html-1"}).then(o=>{window.__nrOnline=o}).catch(()=>{});'
            'window.__nrArms=NRARMS.createArms({X:window.__nrX,G});G.onUpdate(dt=>window.__nrArms.tick(dt));'
            'window.__nrLynel=NRLYN.createLynel({X:window.__nrX,G,storage:localStorage});G.onUpdate(dt=>window.__nrLynel.tick(dt));'
            'window.__nrAdminBoss=NRAB.createAdminBoss({X:window.__nrX,G,storage:localStorage,doc:document,scaler:()=>window.__nrLynel&&window.__nrLynel.scaler,enabled:()=>!/noadminboss/.test(location.search)});G.onUpdate(dt=>window.__nrAdminBoss.tick(dt));'
            'window.__nrAdmin=NRADM.createAdminBridge({G,X:window.__nrX,tune:NRT,TU:NRTUNE,audio:window.__nrAudio,win:window,lynel:()=>window.__nrLynel});G.onUpdate(dt=>window.__nrAdmin.tick(dt));'
            'window.__nrOutfitMk=NRPRES.createOutfit;window.__nrPresBoot=()=>{window.__nrPres=NRPRES.createPresence({people:NRPPLD&&{heights:NRPPLD,make:()=>NRPPL.createPeople({X:window.__nrX,data:NRPPLD,doc:document,assets:window.__nrPeople?window.__nrPeople.assets:void 0})},G,X:window.__nrX,getOnline:()=>window.__nrOnline,doc:document,win:window,enabled:()=>window.__nrX.active(),onResult:r=>{window.__nrDuel&&window.__nrDuel.onPresence(r);window.__nrPower&&window.__nrPower.onPresence(r)}});window.__nrDuel=NRDUEL.createDuel({G,X:window.__nrX,getOnline:()=>window.__nrOnline,getOthers:()=>window.__nrPres.list,doc:document,win:window,storage:localStorage,congrats:o=>window.__nrAdminBoss&&window.__nrAdminBoss.congrats(o),enabled:()=>window.__nrX.active()&&!/noduel/.test(location.search)})};'
            'window.__nrPgBoot=()=>{window.__nrPg=NRPROG.createProgress({G,X:window.__nrX,day:()=>ls(),doc:document,storage:localStorage,mats:()=>window.__nrWMats?Object.values(window.__nrWMats()[0]).concat(Object.values(window.__nrWMats()[1])):[],enabled:()=>window.__nrX.active()})};'
            'window.__nrDeepBoot=()=>{const X=window.__nrX,deep=X.deepApi();window.__nrSync=NRDEEP.createDeepSync({G,X,deep,storage:localStorage});window.__nrGate=NRDEEP.createGates({G,X,sync:NRDEEP.syncFacade(()=>window.__nrLayers&&window.__nrLayers.layer===2&&window.__nrLayers.sync2?window.__nrLayers.sync2:window.__nrSync),plan:NRDEEP.gatePlan(G.sites)});const lk=()=>!/nogfx/.test(location.search)&&(!window.__nrQ||window.__nrQ.state.tier<4);window.__nrLook=NRDEEP.createDeepLook({X,tune:NRT,isTouch:()=>an,enabled:lk,active:()=>!window.__nrLayers||window.__nrLayers.layer===1});window.__nrZones=NRDEEP.createZones({G,X,active:()=>!window.__nrLayers||window.__nrLayers.layer===1});window.__nrLayers=NRDEEP.createLayers({G,X,host:window.__nrLayerHost,storage:localStorage,enabled:()=>!/nolayer2/.test(location.search),makeExtras:dp=>({sync:NRDEEP.createDeepSync({G,X,deep:dp,storage:localStorage,key:\'nr-deep-2\'}),look:NRDEEP.createDeepLook({X,tune:NRT,isTouch:()=>an,enabled:lk,getDeep:()=>dp,active:()=>window.__nrLayers.layer===2})})})};'
            'G.onUpdate(dt=>{if(!window.__nrSync)window.__nrDeepBoot();window.__nrSync.tick(dt);window.__nrGate.tick(dt);window.__nrLook.tick(dt);window.__nrZones.tick(dt);window.__nrLayers.tick(dt);if(!window.__nrPg)window.__nrPgBoot();window.__nrPg.tick(dt);if(!window.__nrPres)window.__nrPresBoot();window.__nrPres.tick(dt);window.__nrDuel&&window.__nrDuel.tick(dt);if(!window.__nrPace)window.__nrPace=NRPACE.createPace({G,X:window.__nrX,doc:document,storage:localStorage,classic:NRPACEC});window.__nrPace.tick(dt);if(!window.__nrPower)window.__nrPower=NRPOWER.createPower({G,X:window.__nrX,enabled:()=>!/nopower/.test(location.search)});window.__nrPower.tick(dt);if(!window.__nrCmd&&window.__nrAdmin)window.__nrCmd=NRCMD.createCmd({G,X:window.__nrX,admin:window.__nrAdmin,power:window.__nrPower,doc:document,enabled:()=>!/nocmd/.test(location.search),getOnline:()=>window.__nrOnline});window.__nrCmd&&window.__nrCmd.tick(dt);if(!window.__nrHome&&window.__nrAdmin){window.__nrHome=NRHOME.createHome({G,X:window.__nrX,admin:window.__nrAdmin,doc:document,storage:localStorage,assets:NRHOMEA,enabled:()=>!/nophone/.test(location.search)});window.__nrStoreView=NRHOME.createStoreView({X:window.__nrX,assets:NRHOMEA,foods:NRFOOD,doc:document});window.__nrLife=NRHOME.createLife({dogModel:NRDOG,G,X:window.__nrX,home:window.__nrHome,doc:document,storage:localStorage,enabled:()=>!/nophone/.test(location.search)});' + MONEY_BOOT + BANK_BOOT + PC_BOOT + 'window.__nrPhone=NRHOME.createPhone({G,X:window.__nrX,home:window.__nrHome,life:window.__nrLife,money:window.__nrMoney,bank:window.__nrBank,doc:document,getOnline:()=>window.__nrOnline,enabled:()=>!/nophone/.test(location.search)})}window.__nrHome&&(window.__nrHome.tick(dt),window.__nrStoreView.tick(window.__nrX.ls(),performance.now()/1000),window.__nrLife.tick(dt),window.__nrMoney.tick(dt),window.__nrPhone.tick(dt));' + RIDE_BOOT + CITY_BOOT + RUIN_BOOT + AI_BOOT + WORLD_BOOT + '});'
            + HUD_BOOT +
            'window.__nrAnim=NRANIM.createAnimPlayer({G});'
            'window.__nrDis=NRDIS.createDismember({G,X:window.__nrX,storage:localStorage,lop:(a,g,d)=>window.__nrLop?window.__nrLop(a,g,d):!1});'
            'window.__nrRope=NRDIS.createRope({G,X:window.__nrX,storage:localStorage,doc:document,win:window});'
            'G.onUpdate(dt=>{window.__nrAnim.tick(dt);window.__nrDis.tick(dt);window.__nrRope.tick(dt)});'
            'G.onUpdate(dt=>window.__nrGfx.tick(dt));'
            '(function m(n){const h=document.getElementById("options");if(h)window.__nrDis.mountSettings(h,document);else if(n<20)setTimeout(()=>m(n+1),500)})(0);'
            '/nrdebug/.test(location.search)&&(window.__nrG=G)')
    html = sub_once(html, 'const kitchen=makeKitchen(G,{changed:()=>save(),touched:()=>{}})',
                    'const kitchen=makeKitchen(G,{changed:()=>save(),touched:()=>{}});' + init, 'kitchen')

    html = sub_once(html, 'const s=Gt.active?0:ls();', 'const s=ls();', 'deep infection follows day/night')

    # 攻撃アニメ 120 種・部位欠損・縄（addons/anim-*.js, dismember-*.js, rope-*.js）
    html = sub_once(html, 'return{hold:h,pose(c,u,f,A="melee",p=!1){if(t.visible=u,!u)return;',
                    'const __pose=function(c,u,f,A="melee",p=!1){if(t.visible=u,!u)return;', 'anim: pose wrap start')
    html = sub_once(html, 'e.rotation.set(-.63-.29*B*L,0,-.37+.22*g-.7*S+2.73*B*(A==="sweep"?1.15:1))}}}function Qv(n){',
                    'e.rotation.set(-.63-.29*B*L,0,-.37+.22*g-.7*S+2.73*B*(A==="sweep"?1.15:1))};'
                    'return{hold:h,pose(c,u,f,A,p){__pose(c,u,f,A,p),u&&window.__nrAnim&&window.__nrAnim.apply(t,e,c)}}}function Qv(n){', 'anim: pose wrap end')
    html = sub_once(html, 't.rotation.z+=u*.26,t.rotation.x-=u*.16}function $(){',
                    't.rotation.z+=u*.26,t.rotation.x-=u*.16,window.__nrAnim&&window.__nrAnim.cam(t)}function $(){', 'anim: camera kick')
    html = sub_once(html, 'hit:(...n)=>Je.hit(...n),busy:',
                    'hit:(...n)=>{const w=window;w.__nrAnim&&w.__nrAnim.onHit(...n),w.__nrDis&&w.__nrDis.onHit(...n),w.__nrRope&&w.__nrRope.onHit(...n);return Je.hit(...n)},busy:', 'hit hook')
    html = sub_once(html, 'const l=(Ne[r.type]?.dmg??25)*Se.armor*Je.guard;',
                    'const l=(Ne[r.type]?.dmg??25)*(window.__nrDis?window.__nrDis.dmgMul(r):1)*Se.armor*Je.guard;', 'one-armed enemy hits weaker')
    # 敵の描画: 取れた腕・頭を描かない / 取れた部位を別の部品として飛ばす / 倒れるとき取れた部位を二重にしない / 復活で元に戻す
    html = sub_once(html, 'const F=new yi,H=new me,P=new W;function z(it){',
        'function __lop(it,gr,St,ht=6){if(it.gone||it.dead)return!1;rt(it,$,Math.atan2(G.x-it.p.x,G.z-it.p.z),.6);'
        'const ct=St.clone().setY(0).normalize(),list=[];i.forEach((vt,It)=>{if(!pt(vt)||r[It]!==gr)return;list.push({world:vt.matrixWorld.clone(),color:j(vt,it).clone()})});'
        'if(!list.length)return!1;const jt=new W,ue=new W;for(const ve of list)jt.add(ue.setFromMatrixPosition(ve.world));jt.divideScalar(list.length);'
        'const qe=new me().makeTranslation(-jt.x,-jt.y,-jt.z);for(const ve of list)ve.rel=qe.clone().multiply(ve.world);'
        'const nn={list,p:jt.clone(),q:new yi,topple:!1,angle:0,spin:0,axis:new W(ct.z,0,-ct.x).normalize(),v:new W,w:new W,rest:!1};'
        'nn.v.copy(ct).multiplyScalar(2+ht*.3).add(new W((Math.random()-.5)*5,2.5+Math.random()*2.5,(Math.random()-.5)*5));nn.w.set(Math.random()-.5,Math.random()-.5,Math.random()-.5).multiplyScalar(14);'
        'At.push({pieces:[nn],floor:it.p.y,age:0,at:it.p.clone(),type:it.type}),At.length>x&&At.shift();Q.add({x:jt.x,y:it.p.y,z:jt.z},.5+Math.random()*.4,it.type==="bloater"||it.type==="spitter"?4147720:3998982);return!0}'
        'window.__nrLop=__lop;const F=new yi,H=new me,P=new W;function z(it){', 'dismember: lop')
    html = sub_once(html, 'i.forEach((vt,It)=>{if(!pt(vt))return;let jt=r[It];',
                    'i.forEach((vt,It)=>{if(!pt(vt)||it.lost&&it.lost[r[It]])return;let jt=r[It];', 'dismember: corpse skips lost')
    html = sub_once(html, 'for(const qe of i)pt(qe)&&(d.setMatrixAt(ct,qe.matrixWorld),d.setColorAt(ct,j(qe,It)),ct++);for(const qe of s)pt(qe)&&vt(qe,qe.matrixWorld,It)}',
        'for(let qi=0;qi<i.length;qi++){const qe=i[qi];pt(qe)&&!(It.lost&&It.lost[r[qi]])&&(d.setMatrixAt(ct,qe.matrixWorld),d.setColorAt(ct,j(qe,It)),ct++)}'
        'if(!(It.lost&&It.lost[1]))for(const qe of s)pt(qe)&&vt(qe,qe.matrixWorld,It)}', 'dismember: draw near')
    html = sub_once(html, 'for(const[ve,ei]of nn.solid)C.setMatrixAt(Bt,R.multiplyMatrices(D,ei)),C.setColorAt(Bt,j(ve,It)),Bt++;for(const[ve,ei]of nn.lit)vt(ve,R.multiplyMatrices(D,ei),It)}',
        'for(const[ve,ei]of nn.solid){if(It.lost&&It.lost[r[i.indexOf(ve)]])continue;C.setMatrixAt(Bt,R.multiplyMatrices(D,ei)),C.setColorAt(Bt,j(ve,It)),Bt++}'
        'if(!(It.lost&&It.lost[1]))for(const[ve,ei]of nn.lit)vt(ve,R.multiplyMatrices(D,ei),It)}', 'dismember: draw mid')
    html = sub_once(html, 'vt.p.copy(vt.home),vt.dead=vt.gone=!1,vt.hp=vt.full,', 'vt.p.copy(vt.home),vt.dead=vt.gone=!1,vt.lost=null,vt.hp=vt.full,', 'dismember: roam respawn')
    html = sub_once(html, 'it.hunt=!1,it.p.copy(it.home),it.dead=it.gone=!1,it.hp=it.full??2,', 'it.hunt=!1,it.p.copy(it.home),it.dead=it.gone=!1,it.lost=null,it.hp=it.full??2,', 'dismember: reset')
    html = sub_once(html, 'Mt=it=>{it.hp=it.full,it.hunt=!0,it.dead=it.gone=!1,', 'Mt=it=>{it.hp=it.full,it.hunt=!0,it.dead=it.gone=!1,it.lost=null,', 'dismember: hunter respawn')
    html = sub_once(html, 'const e=Math.max(0,Math.min(.1,t/1e3));Tl=n,',
                    'const e=Math.max(0,Math.min(.1,t/1e3))*(window.__nrTime?window.__nrTime.k:1);Tl=n,', 'time scale')

    # 5b) 見た目の強化: 武器・乗り物の共有材質に錆・傷・汚れの質感を足す（addons/gfx-*.js）。材質は使い回す
    html = sub_once(html, 'return gu??={rust:n(9062948,', 'return gu??=NRGFX.kit({rust:n(9062948,', 'gfx kit start')
    html = sub_once(html, ',vl={};for(const n in Fh)vl[n]=Fh[n].clone(),', ',vl={};NRGFX.kit(Fh,"weapon");window.__nrWMats=()=>[Fh,vl];for(const n in Fh)vl[n]=Fh[n].clone(),', 'gfx weapon kit')
    html = sub_once(html, 'coat:n(2503487)}}const bl=', 'coat:n(2503487)})}const bl=', 'gfx kit end')

    # 6) ランク制ドロップ・ドロップ率の引き下げ
    html = sub_once(html, 'if(M>1||Math.random()<G.chance){', 'if(M>1||Math.random()<(window.__nrLive?window.__nrLive.drop(NRRD.chance($,G.chance)):NRRD.chance($,G.chance))){', 'drop chance')
    html = sub_once(html, 'Ur(Tc(Ja(G.tiers)).filter(', 'Ur(Tc(NRRD.pick(G.tiers,NRRD.rank())).filter(', 'weapon tier')
    html = sub_once(html, 'Ur(Qa(Ja(G.tiers)))', 'Ur(Qa(NRRD.pick(G.tiers,NRRD.rank())))', 'mat tier')
    html = sub_once(html, 'Math.random()<.65&&b({kind:"mat"', 'Math.random()<NRRD.MAT&&b({kind:"mat"', 'mat rate')
    html = sub_once(html, 'Math.random()<.14&&(r++', 'Math.random()<NRRD.BANDAGE&&(r++', 'bandage rate')
    html = sub_once(html, 'const G=Ja(Q==="boss"?{4:.15,5:.35,6:.34,7:.16}:{2:.26,3:.34,4:.22,5:.11,6:.05,7:.02}),M=Math.random()',
                    'const G=NRRD.gate(Ja(Q==="boss"?{4:.15,5:.35,6:.34,7:.16}:{2:.26,3:.34,4:.22,5:.11,6:.05,7:.02}),NRRD.rank()),M=Math.random()', 'chest prize')

    # 7) 自動ゴミ箱: 拾う瞬間に判定して捨てる + 持ち物画面のタブ
    html = sub_once(html, 'function _(Q){const{item:$}=Q;if($.kind==="mat")',
                    'function _(Q){const{item:$}=Q;{const NT=window.__nrTrash,tr=$.kind==="mat"?_e[$.type].tier:gi[$.type].tier;if(NT&&NT.trash($.kind==="mat"?"mat":"weapon",tr))return m(`【${Cs[tr-1].name}】${$.kind==="mat"?_e[$.type].name:Si({...$,mat:null}).name} を自動で捨てた`),!0}if($.kind==="mat")', 'pickup')
    html = sub_once(html, 'else f==="towns"?$=e.towns.menu(st,j):', 'else f==="trash"?$=window.__nrTrash.menu():f==="towns"?$=e.towns.menu(st,j):', 'trash tab body')
    html = sub_once(html, '["towns","集落"],["rides","乗り物"]]', '["towns","集落"],["rides","乗り物"],["trash","ゴミ箱"]]', 'trash tab')
    html = sub_once(html, 'G==="grade"&&(l=M),', 'G==="grade"&&(l=M),G==="trash"&&window.__nrTrash.toggle(M),', 'trash toggle')

    # 8) ゾンビを強く・多く
    html = sub_once(html, '},D0=n=>Object.entries(n)', '},NRDF0=NRDF.apply(Ne),NRLYN0=NRLYN.define(Ne),NRAB0=NRAB.defineTiers(Ne),D0=n=>Object.entries(n)', 'difficulty')
    html = sub_once(html, 'for(let Rt=0;Rt<Bt;Rt++){const Wt=new W(', 'for(let Rt=0;Rt<NRDF.count(Bt);Rt++){const Wt=new W(', 'density')
    html = sub_once(html, 'c=[-1.9,.8,2.2,-.6,-2.3,1.6,.12,-1.2,1.1,2.6,-2.6]', 'c=[-1.9,.8,2.2,-.6,-2.3,1.6,.12,-1.2,1.1,2.6,-2.6,1.9,-.9,.4,-1.7]', 'spread')

    # 8b) 襲撃ボスの体力にもレベル倍率をかける
    html = sub_once(html, 'Bt.full=40+St*30,', 'Bt.full=Math.round((40+St*30)*(window.__nrLynel?window.__nrLynel.scaler.hpMul():1)),', 'raid boss hp')

    # 8c) レベルの進み方: 必要経験値・既存セーブの換算・山場まで待たせる・強化ポイント 2 レベルごと・強化画面は自動で出さない（?classiclevel で元どおり）
    html = sub_once(html, 'const Cd=50,Vc=n=>30+(n-1)*20;', 'const Cd=50,Vc=n=>NRPACE.need(n,NRPACEC);', 'level curve')
    html = sub_once(html, 'try{n=Math.max(0,Number(localStorage.getItem("nr-exp"))||0)}catch{}', 'try{n=NRPACE.loadTotal(localStorage,NRPACEC)}catch{}', 'level load')
    html = sub_once(html, 'earn(c){const u=t;n+=c,l(),h(),', 'earn(c){const u=t;c=window.__nrPace?window.__nrPace.hold(c,{t,e,cap:Cd}):c;n+=c,l(),h(),', 'level hold')
    html = sub_once(html, 'levelled(){g++},', 'levelled(){g+=window.__nrPace?window.__nrPace.perksOnLevel(Le.lv):1},openPerk(){return!p&&!I.length&&g>0?(V(),!0):!1},', 'perk grant')
    html = sub_once(html, 'if(!p&&t.calmEnough()&&(I.length?F():g>0&&V()),A){', 'if(!p&&t.calmEnough()&&(I.length?F():g>0&&NRPACEC&&V()),A){', 'perk auto 1')
    html = sub_once(html, 'p=null,N.hidden=!0,t.resume(),I.length?F():g>0&&V()}', 'p=null,N.hidden=!0,t.resume(),I.length?F():g>0&&NRPACEC&&V()}', 'perk auto 2')
    html = sub_once(html, 'g=Math.max(0,Math.min(3,w-1-O))', 'g=Math.max(0,Math.min(3,NRPACE.perkPoints(w,NRPACEC)-O))', 'perk load')
    html = sub_once(html, '体力 ${Le.maxHp}`),Je.levelled()}', '体力 ${Le.maxHp}`),Je.levelled(),window.__nrPace&&window.__nrPace.onLevel()}', 'level fx')

    # 8d) 階級の能力: 近接の強さ・最大体力（速さ・ジャンプ・落下は上の接続に掛けてある）
    html = sub_once(html, 'return{power:(1+y("power")*.2)*(D?2.5:1),crit:D}', 'return{power:(1+y("power")*.2)*(D?2.5:1)*(window.__nrPower?window.__nrPower.melee:1),crit:D}', 'power melee')
    html = sub_once(html, 'get maxHp(){return 100+(t-1)*15+i.hp}', 'get maxHp(){return 100+(t-1)*15+i.hp+(window.__nrPower?window.__nrPower.hpAdd:0)+(window.__nrHpBonus|0)}', 'power maxhp')

    # 9) メインクエスト: 撃破の通知・リーダーの会話
    html = sub_once(html, 'function Xy(n,t){$t.loot(n)', 'function Xy(n,t){window.__nrStory&&window.__nrStory.kill(n),window.__nrLynel&&window.__nrLynel.onKill(n),window.__nrAdminBoss&&window.__nrAdminBoss.onKill(n),window.__nrLive?window.__nrLive.loot(()=>$t.loot(n)):$t.loot(n)', 'kill hook')
    html = sub_once(html, 'as.kill(),Le.kill(n.type)&&ea(),', 'as.kill(),Le.earn(NRPX(n,window.__nrLive?window.__nrLive.exp((Ne[n.type]||Ne.walker).exp):(Ne[n.type]||Ne.walker).exp))&&ea(),', 'live exp base')
    html = sub_once(html, 'Le.earn(Ne[n.type]?.exp||12)&&ea(),t||Je.kill', 'Le.earn(NRPX(n,window.__nrLive?window.__nrLive.exp(Ne[n.type]?.exp||12):Ne[n.type]?.exp||12))&&ea(),t||Je.kill', 'live exp')
    html = sub_once(html, '["leader","guard","farmer"].includes(B)&&C.push(r?.giver===i.id',
                    'B==="leader"&&C.push(["story","メインクエスト"]),["leader","guard","farmer"].includes(B)&&C.push(r?.giver===i.id', 'story menu')
    html = sub_once(html, 'if(C==="groceries"||C.startsWith("sg:")){',
                    'if(C==="story"||C.startsWith("st:")){const R=window.__nrStory&&window.__nrStory.step(C,i.site.id);return R?u(R.text,R.buttons):u("今は話すことがない。")}if(C==="groceries"||C.startsWith("sg:")){', 'story handler')

    # 10) 村への移動: 行ったことのある所だけ・ネジ消費・夜と追跡中は不可・クールダウン
    html = sub_once(html, """ if(G.chased){G.toast('追われている間は移動できない');return false}
 past.length=0
 return go(id)
}""", """ const dst=G.sites.find(x=>x.id===id),LAST='nr-travel'
 if(dst&&Math.hypot(dst.x-player.p.x,dst.z-player.p.z)<25){G.toast('もうここにいる');return false}if(dst&&window.__nrCity&&window.__nrCity.world.at(player.p.x)!==window.__nrCity.world.at(dst.x)){G.toast('別の国です。空港から飛行機で帰ってください');return false}
 let last=0;try{last=+localStorage.getItem(LAST)||0}catch{}
 const r=NRTR.check({dist:dst?Math.hypot(dst.x-player.p.x,dst.z-player.p.z):0,balance:G.gear.data().scrap,night:document.querySelector('#phase')?.textContent==='NIGHT',chased:G.chased,last,now:Date.now()})
 if(!r.ok){G.toast(r.msg);return false}
 if(!G.gear.spend(r.cost))return false
 past.length=0
 const ok=go(id)
 if(ok===false)G.gear.gain(r.cost);else{try{localStorage.setItem(LAST,String(Date.now()))}catch{}}
 return ok
}""", 'travel go')
    html = sub_once(html, "`${text}　${compass(s.x,s.z)}の方角`", "`${text}　${compass(s.x,s.z)}の方角${known?'　移動 ネジ '+NRTR.cost(Math.hypot(s.x-player.p.x,s.z-player.p.z)):''}`", 'travel cost')
    html = sub_once(html, '人が暮らす場所（歩いて見つけると「行く」が使える）</h3>', '人が暮らす場所（行ったことのある所へ ネジで移動。夜と追跡中は不可・5分に1回）</h3>', 'travel heading')

    # 11) スーパーのミニマップ印
    html = sub_once(html, 'G.land.marks=()=>[...marks(),', 'G.land.marks=()=>[...marks(),...(window.__nrGuide?window.__nrGuide.marks():[]),', 'guide marks')
    html = sub_once(html, 'G.land.marks=()=>[...marks(),...(window.__nrGuide?window.__nrGuide.marks():[]),', 'G.land.marks=()=>[...marks(),...(window.__nrGuide?window.__nrGuide.marks():[]),...(window.__nrGate?window.__nrGate.marks():[]),', 'gate marks')
    html = patch_site_quests(html, sub_once)


    # 12) DEV: 移動・Natural Movement の定数を NRT に（既定値は元と同じ）
    for old, new, label in [
        ('h?9.8:5.8)*(this.haste||1)', 'h?NRT.run:NRT.walk)*(this.haste||1)', 'run/walk'),
        ('s.y=this.wall?6:7.7', 's.y=this.wall?6:NRT.jump', 'jump'),
        ('s.y-=t*(this.wall?5:21)', 's.y-=t*(this.wall?5:NRT.gravity)', 'gravity'),
        ('this.tumble?4:this.slide?.83:this.ground?14:3.4', 'this.tumble?4:this.slide?.83:this.ground?NRT.accelGround:NRT.accelAir', 'accel'),
        ('?-.073/(this.vigor||1):.141', '?-NRT.stamina/(this.vigor||1):NRT.regen', 'stamina'),
        ('Hi((i-5)*2.1,0,14)', 'Hi((i-5)*NRT.fovGain,0,NRT.fovMax)', 'fov'),
        ('Math.sin(this.stride)*.047*s', 'Math.sin(this.stride)*NRT.bob*s', 'bob'),
        ('Hi(-s.y*.024,0,.4)', 'Hi(-s.y*NRT.land,0,.4)', 'landing dip'),
        ('Math.min(1,p.t+=t/.43)', 'Math.min(1,p.t+=t/NRT.climbTime)', 'mantle time'),
        ('m.Y-i.y<1.65&&s.y<3', 'm.Y-i.y<NRT.mantleReach&&s.y<3', 'mantle reach'),
        ('this.slide=.78,s.multiplyScalar(1.15)', 'this.slide=NRT.slideTime,s.multiplyScalar(1.15)', 'slide'),
        ('this.grace=this.ground?.2:Math.max(0,this.grace-t)', 'this.grace=this.ground?NRT.coyote:Math.max(0,this.grace-t)', 'coyote'),
    ]:
        html = sub_once(html, old, new, 'NRT ' + label)
    # 13) 時刻の上書き（昼夜値と HUD の時計）
    html = sub_once(html, 'function ls(){if(Ki>=0)return Qy[Ki];', 'function ls(){if(NRT.hour>=0)return NRTUNE.dayAt(NRT.hour);if(Ki>=0)return Qy[Ki];', 'ls hour')
    html = sub_once(html, 'const c=Math.floor(940+390*(1-n));', 'const nrH=NRT.hour>=0?NRT.hour%24:Ki>=0?-1:NRTUNE.hourOf(_o),c=nrH>=0?Math.floor(nrH*60):Math.floor(940+390*(1-n));', 'clock')
    html = sub_once(html, 'n>.6?"DAYLIGHT":n>.1?"DUSK":"NIGHT"', 'n>.6?"DAYLIGHT":n>.1?(nrH>=0&&nrH<12?"DAWN":"DUSK"):"NIGHT"', 'dawn')
    # 14) 無敵モード（体力・免疫タイマーが尽きても死なない）
    html = sub_once(html, 'if((Oe<=0||ri<=0)&&lo(!0),tp()', 'if(window.__nrArms&&window.__nrArms.god()&&(Oe=Le.maxHp,ri<=0&&(ri=ao)),NRT.god&&(Oe<=0&&(Oe=Le.maxHp),ri<=0&&(ri=ao)),(Oe<=0||ri<=0)&&lo(!0),tp()', 'god')
    html = apply_extra_weapons(html, extra)
    # 15) 光・霧・露出・Hemisphere・UV 距離の倍率（光を決めた後・描く前）と動的解像度
    #     画面を描くのは na() の最後（Ud）なので、その直前に入れる（na() の後に入れると、描き終わった後の計算になって何も変わらない）
    html = sub_once(html, 'Xt("#sun").textContent="↓",Ud(', 'Xt("#sun").textContent="↓",NRX.post(),Ud(', 'post hook deep')
    html = sub_once(html, 'Xt("#sun").textContent=n>.1?"☀︎":"☾",Ud(', 'Xt("#sun").textContent=n>.1?"☀︎":"☾",NRX.post(),Ud(', 'post hook')
    html = sub_once(html, 'an&&Ps>.68&&(zr=t>43?zr+1:Math.max(0,zr-2),zr>=10&&(Ps=Math.max(.68,Ps-.16),xu(),zr=0));', 'NRSCALER.step(t);window.__nrQ.step(t);', 'dyn scale')
    # 15b) 品質の段（gfx-quality）: 影の描き直しの間引きと、AO パスの切り替え
    html = sub_once(html, 'Math.abs(xn.target.position.z-ne.position.z+9)>3||Math.abs(xn.target.position.x-ne.position.x)>4||Math.abs(xn.target.position.y-Math.min(0,ne.position.y-2))>3',
                    'Math.abs(xn.target.position.z-ne.position.z+9)>3*(window.__nrQ?window.__nrQ.state.redraw:1)||Math.abs(xn.target.position.x-ne.position.x)>4*(window.__nrQ?window.__nrQ.state.redraw:1)||Math.abs(xn.target.position.y-NRSY(ne.position.y))>3*(window.__nrQ?window.__nrQ.state.redraw:1)', 'shadow redraw scale')
    # 空中の邸宅（y=44）にいるときは、影を描く範囲もその高さへ動かす（街では今までどおり屋上より下）
    html = sub_once(html, 'xn.target.position.set(ne.position.x,Math.min(0,ne.position.y-2),ne.position.z-9)', 'xn.target.position.set(ne.position.x,NRSY(ne.position.y),ne.position.z-9)', 'shadow height')
    html = sub_once(html, 'let Di=!1;const Xt=n=>', 'let Di=!1;const NRSY=y=>y>32?y-2:Math.min(0,y-2);const Xt=n=>', 'shadow height fn')
    html = sub_once(html, 's.enabled=c>.7,n.render()', 's.enabled=c>.7&&(!window.__nrQ||window.__nrQ.state.ao),n.render()', 'ao tier')
    # 15c) 濡れた路面: 水たまりのしきい値に uniform nrWet（gfx-grade の wetValue。?nogfx では 0 のまま）を足す
    html = sub_once(html, 'o.onBeforeCompile=r=>{r.vertexShader=`varying vec2 coords;\n`+', 'o.onBeforeCompile=r=>{r.vertexShader=`varying vec2 coords;\nvarying float nrV;\n`+', 'win vary')
    html = sub_once(html, 'coords=(a.y>.65?p.xz:(a.x>.65?p.zy:p.xy))*.28;', 'coords=(a.y>.65?p.xz:(a.x>.65?p.zy:p.xy))*.28; nrV=a.y>.65?0.:1.;', 'win nrV')
    html = sub_once(html, 'i&&(r.uniforms.fissures={value:$i.cracks}),', 'i&&(r.uniforms.fissures={value:$i.cracks},r.uniforms.nrWet=window.__nrWetU??={value:0}),', 'wet uniform')
    html = sub_once(html, '(i?"uniform sampler2D fissures; ":"")', '(i?"uniform sampler2D fissures; uniform float nrWet; ":"")', 'wet decl')
    html = sub_once(html, 'float water=1.-smoothstep(.052,.069,basin);', 'float water=1.-smoothstep(.052+nrWet,.069+nrWet,basin);', 'wet water')
    # 15d) 実写の細部: 路面・壁の材質に、掛け算マップ（nrPh）と強さ（nrPhA）を足す。読み込めるまで強さ 0
    html = sub_once(html, 'r.fragmentShader=(e?"uniform vec2 feet[8]; ":"")+', 't||(r.uniforms.nrPh=n==="concrete"?(window.__nrPhW??={value:null}):(window.__nrPhR??={value:null}),r.uniforms.nrPhA=window.__nrPhA??={value:0}),n==="concrete"&&(r.uniforms.nrWin=window.__nrWinU??={value:0},r.uniforms.nrWinG=window.__nrWinG??={value:0}),r.fragmentShader=(t?"":"uniform sampler2D nrPh; uniform float nrPhA; ")+(n==="concrete"?"uniform float nrWin; uniform float nrWinG; varying float nrV;\\n":"")+(e?"uniform vec2 feet[8]; ":"")+', 'photo decl')
    html = sub_once(html, 'clamp(micro*5.3+.32,.23,1.32)*(1.-.54*damp);', 'clamp(micro*5.3+.32,.23,1.32)*(1.-.54*damp); diffuseColor.rgb*=mix(vec3(1.),texture2D(nrPh,coords*1.3).rgb*2.55,nrPhA);', 'photo road')
    html = sub_once(html, 'clamp(.55+wash*1.8,.55,1.35);', 'clamp(.55+wash*1.8,.55,1.35); diffuseColor.rgb*=mix(vec3(1.),texture2D(nrPh,coords*1.3).rgb*2.55,nrPhA);\\n vec3 nrWc=vec3(0.); float nrWl=0.;\\n if(nrV>.5){ vec2 nw=coords/.28; vec2 ncs=vec2(3.1,3.7); vec2 nid=floor(nw/ncs); vec2 nf=fract(nw/ncs); float nh=fract(sin(dot(nid,vec2(12.9898,78.233)))*43758.5453); float nh2=fract(nh*7.13); vec2 nd=abs(nf-vec2(.5,.52)); ' + WINDOW_GLSL, 'photo wall')
    html = sub_once(html, '`)},o}function hv(){', '`).replace("#include <lights_physical_fragment>",t?"#include <lights_physical_fragment>":"roughnessFactor=clamp(roughnessFactor*mix(1.,.55+.9*dot(texture2D(nrPh,coords*1.3).rgb*2.55,vec3(.333)),nrPhA*.25),.04,1.);\\n#include <lights_physical_fragment>").replace("#include <emissivemap_fragment>",n==="concrete"?"#include <emissivemap_fragment>\\ntotalEmissiveRadiance+=nrWc*nrWl*nrWin;":"#include <emissivemap_fragment>")},o}function hv(){', 'photo rough')
    # 15e) ゾンビの輪郭の光（フレネル）: 共有の皮膚材質に、視線に対して斜めの面を青白く光らせる emissive を足す。?nogfx では強さ 0
    html = sub_once(html, 'it.fragmentShader=it.fragmentShader.replace("#include <roughnessmap_fragment>",', 'it.uniforms.nrRim=window.__nrRimU??={value:0},it.uniforms.nrWound=window.__nrWoundU??={value:0},it.fragmentShader="uniform float nrRim; uniform float nrWound;\\n"+it.fragmentShader.replace("#include <emissivemap_fragment>","#include <emissivemap_fragment>\\ntotalEmissiveRadiance+=vec3(.30,.46,.95)*nrRim*pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),2.6);").replace("#include <roughnessmap_fragment>",', 'zombie rim')
    # 15f) ゾンビの傷・血の跡: 皮膚の模様のノイズから、暗い血の染みとあざを重ねる（強さ nrWound。?nogfx では 0）
    html = sub_once(html, 'diffuseColor.rgb*=vec3(.97,.88,.83)*(.55+spots*.76);', 'diffuseColor.rgb*=vec3(.97,.88,.83)*(.55+spots*.76); float nrWa=smoothstep(.60,.80,texture2D(map,vMapUv*.9+vec2(.31,.67)).g)*nrWound; float nrWb=smoothstep(.55,.75,texture2D(map,vMapUv*1.7+vec2(.12,.41)).g)*nrWound*.5; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.34,.20,.30),nrWb*(1.-nrWa)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.20,.012,.008),clamp(nrWa,0.,1.)*.85);', 'zombie wound col')
    html = sub_once(html, 'float roughnessFactor=mix(.71,.31,blood)+.16*(spots-.5);', 'float roughnessFactor=mix(.71,.31,blood)+.16*(spots-.5); roughnessFactor=mix(roughnessFactor,.22,clamp(nrWa,0.,1.)*.8);', 'zombie wound rough')
    # 15h) 地下（DEEP ZONE）を広げる: 境界 ±76 → ±DEEP_R。地面・天井の板、プレイヤーと敵の移動範囲、根・溶岩・丘・敵・柱を足す
    #     （置き場所は固定の値。既存の配置と乱数の順は変えず、追加分だけ別の乱数を使う）
    #     座標は「地下の内側の座標」（原点が中心。ゲームの世界では x と z が反転し、z に +50 がつく）。外側の輪（|x|>112 または |z|>112）は 3 つの区画:
    #     溶岩の湖（西。世界では東）/ 胞子の森（東。世界では西）/ 古い地下駅（北と南）。名前と範囲は addons/deep-zones.js
    DEEP_R = 160; DEEP_S = 2 * DEEP_R + 16
    deep_roots = [[-98, -24], [96, 22], [-92, 70], [30, 100], [-34, -98], [-146, -8], [140, 70], [0, 136], [0, -136]]
    deep_lava = [[-84, -8, 9, 6], [80, -20, 10, 7], [-96, 40, 8, 6], [70, 76, 9, 6], [-60, 88, 10, 7], [100, 56, 8, 5], [20, -96, 9, 6], [-12, 100, 8, 6],
                 [-150, 14, 9, 8], [-134, 44, 8, 7], [-148, 78, 9, 8], [-134, 108, 8, 7], [-148, 138, 9, 8], [-132, -34, 8, 7], [140, -40, 7, 5], [136, 120, 7, 5]]
    deep_hills = [[-84, 20, 10, 6], [82, -6, 9, 6], [-100, -60, 10, 7], [98, -70, 9, 6], [60, 96, 10, 7], [-70, 100, 9, 6], [-20, -84, 8, 6], [40, -92, 10, 7], [-96, 86, 9, 6], [100, 90, 8, 5],
                  [150, 10, 12, 6], [130, 50, 11, 5], [146, 100, 12, 6], [132, 140, 10, 5], [150, -60, 11, 6],
                  [-60, 134, 10, 5], [60, 138, 12, 6], [-100, 146, 10, 5], [100, 132, 10, 5], [-40, -132, 10, 5], [70, -136, 11, 6], [-100, -140, 10, 5], [0, 150, 9, 4]]
    seed = 424242; deep_mutants = []
    while len(deep_mutants) < 52:
        seed = seed * 16807 % 2147483647; x = seed / 2147483647 * (2 * DEEP_R - 16) - (DEEP_R - 8)
        seed = seed * 16807 % 2147483647; z = seed / 2147483647 * (2 * DEEP_R - 16) - (DEEP_R - 8)
        if max(abs(x), abs(z)) > 70 and all(math.hypot(x - lx, z - lz) > max(la, lb) + 3 for lx, lz, la, lb in deep_lava): deep_mutants.append([round(x), round(z)])
    for rx, rz in deep_roots[5:]: deep_mutants += [[rx + 8, rz + 6], [rx - 7, rz - 8]]   # 新しい根の見張り（2 体ずつ）
    lst = lambda a: ','.join('[' + ','.join(str(v) for v in r) + ']' for r in a)
    html = sub_once(html, 'Math.max(0,Math.max(Math.abs(n),Math.abs(t))-76)*1.95', 'Math.max(0,Math.max(Math.abs(n),Math.abs(t))-%d)*1.95' % DEEP_R, 'deep rn edge')
    html = sub_once(html, 'Qf(184,184,256,rn)', 'Qf(%d,%d,%d,rn)' % (DEEP_S, DEEP_S, 340), 'deep ground')
    html = sub_once(html, 'r.map.repeat.set(37,37)', 'r.map.repeat.set(%d,%d)' % (round(37 * DEEP_S / 184), round(37 * DEEP_S / 184)), 'deep ground tex')
    html = sub_once(html, 'Qf(184,184,96,(S,L)=>24+', 'Qf(%d,%d,%d,(S,L)=>24+' % (DEEP_S, DEEP_S, round(96 * DEEP_S / 184)), 'deep roof')
    html = sub_once(html, 'Math.abs(ot.x)<75&&ot.z>-25&&ot.z<125', 'Math.abs(ot.x)<%d&&ot.z>%d&&ot.z<%d' % (DEEP_R - 1, 51 - DEEP_R, 49 + DEEP_R), 'deep hunt clamp')
    html = sub_once(html, 'U.x=Js(U.x,-76,76),U.z=Js(U.z,-26,126)', 'U.x=Js(U.x,-%d,%d),U.z=Js(U.z,%d,%d)' % (DEEP_R, DEEP_R, 50 - DEEP_R, 50 + DEEP_R), 'deep player clamp')
    html = sub_once(html, '[58,44]],du=[[6,13,4.9,6.9]', '[58,44],' + lst(deep_roots) + '],du=[[6,13,4.9,6.9]', 'deep roots')
    html = sub_once(html, '[14,-62,7,6]],lv=[[-16,6,6,5]', '[14,-62,7,6],' + lst(deep_lava) + '],lv=[[-16,6,6,5]', 'deep lava')
    html = sub_once(html, '[-8,-52,6,7]];function', '[-8,-52,6,7],' + lst(deep_hills) + '];function', 'deep hills')
    html = sub_once(html, '[-20,52],[30,44],[-44,-20]]){const w=ko(Z,rn(Z,D),D);', '[-20,52],[30,44],[-44,-20],' + lst(deep_mutants) + ']){const w=ko(Z,rn(Z,D),D);', 'deep mutants')
    trunks = '{let q=2024;const rq=()=>(q=q*16807%2147483647)/2147483647;for(let S=0;S<200;S++){const L=rq()*@W@-@H@,E=rq()*@W@-@H@;Math.max(Math.abs(L),Math.abs(E))>74&&wc.every(([b,N])=>Qr(L-b,E-N)>9)&&m(L,E,6+rq()*14)}}for(let S=0;S<2600;S++){const L=ee()'
    trunks = trunks.replace('@W@', str(2 * DEEP_R - 8)).replace('@H@', str(DEEP_R - 4))
    html = sub_once(html, 'for(let S=0;S<2600;S++){const L=ee()', trunks, 'deep trunks')
    html = sub_once(html, '<span>UV ROOTS</span>' + '<i></i>' * 7 + '</div>', '<span>UV ROOTS</span>' + '<i></i>' * (7 + len(deep_roots)) + '</div>', 'deep roots hud')
    # 15i) 地下の第 2 層: 地下の世界を作る関数を 2 回呼べるようにし、配列（根・溶岩・丘）と Gt の向き先を、地上にいる間に入れ替える
    html = sub_once(html, 'const Gt=Rv($e,Ut,vn,Ze),fe=aM(', 'let NRL0=$e.children.length,Gt=Rv($e,Ut,vn,Ze),NRLH=window.__nrLayerHost={arrays:{wc,du,lv},roots1:$e.children.slice(NRL0),scene:$e,make:()=>Rv($e,Ut,vn,Ze),get:()=>Gt,set:n=>{Gt=n}},fe=aM(', 'deep layer host')
    # 16) AudioContext の初期化（START 押下＝初回ユーザー操作の中）と、カスタム UV ゾーンの安全判定
    html = sub_once(html, 'n&&(qs??=new n,qs.resume())', 'n&&(qs??=new n,qs.resume(),window.__nrAudioInit&&window.__nrAudioInit(qs))', 'audio init')
    html = sub_once(html, '||es.safe(t)||pn.safe(t)', '||es.safe(t)||pn.safe(t)||(window.__nrCustom&&window.__nrCustom.safe(t))', 'custom uv safe')

    html = patch_squad(patch_people(html, sub_once), sub_once)
    html = patch_zombies(html, sub_once)
    html = patch_weapons(html, sub_once)
    html = patch_rides(html, sub_once)
    html = patch_street(html, sub_once)
    html = patch_sharp(html, sub_once)
    html = patch_city(html, sub_once)
    html = patch_money(html, sub_once)   # お金（通貨 4 種）と株
    html = patch_ruin(html, sub_once)   # 跡地 10 か所
    html = patch_bank(html, sub_once)   # 銀行と借金取り
    html = patch_pc(html, sub_once)   # 手に持つパソコンと、スマホの「PC」
    html = patch_ai(html, sub_once)   # AI と未来の街
    html = patch_world(html, sub_once)   # 外国のマップ（日本）
    pathlib.Path(dst).write_text(html, encoding='utf-8')
    print(f'[patch] OK -> {dst} ({len(html)/1e6:.2f} MB)')


if __name__ == '__main__':
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    main(sys.argv[1], sys.argv[2])
