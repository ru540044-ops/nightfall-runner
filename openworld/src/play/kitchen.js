// 台所: 材料を買う・レシピを選ぶ・手順の遊び・出来ばえ・食べる / お弁当 / 友だちと / SNS。決まりは recipes.js
import { COOKING } from '../world/shop/cooking.js';
import { DISHES } from '../world/shop/dishes.js';
import { ANYFISH, FISHES, FOODS, HOME_FEE, RECIPES, lacks, levelOf, mealOf, nextOf, starsOf, stepOf, sum, tally, use } from './recipes.js';
import { add, eat } from './wallet.js';

const QUICK = [['トーストと目玉焼き', 220, { food: 24, mood: 5, dish: 'toastset' }], ['カレーライス（温めるだけ）', 480, { food: 48, mood: 12, dish: 'curry' }], ['ステーキとサラダ（下ごしらえずみ）', 1600, { food: 70, mood: 26, dish: 'steak' }], ['お弁当を作って持っていく', 420, null]], STAR = ['', '★☆☆', '★★☆', '★★★'];
const SAY = ['', 'ちょっと失敗。でも、食べられます。', 'おいしくできました！', '完ぺき！ お店の味です！'];
export function createKitchen(X, P) {
  const { G, save, dialog, hud, clock, sound, prop, gauge, studio } = X, R = P.rooms, C = save.cook, lv = () => levelOf(C.xp); let on = null, spot = null, was = 0;
  const show = (who, text, picks, aside = false) => dialog.show({ who, text, picks, near: { x: G.me.x, z: G.me.z }, aside, close: () => { if (on && on.done && !on.busy) K.stop(); } }), bye = { t: 'やめる' };
  /** 台所の場所: 調理台のまん中とコンロ。R.data = 部屋 */
  function bench() {
    const D = R.data, s = D.plan.spots.find((q) => q[0] === 'cook'), L = D.plan.items.filter((q) => q[0] === 'kitchen').sort((a, b) => Math.hypot(a[1] - s[1], a[2] - s[2]) - Math.hypot(b[1] - s[1], b[2] - s[2])), [, x, z, yaw, o = {}] = L[0], w = o.w || 2.6, S = Math.sin(yaw), c = Math.cos(yaw), at = (lx, y, lz) => [D.at[0] + x + lx * c + lz * S, D.at[1] + y, D.at[2] + z - lx * S + lz * c];
    return { yaw, board: at(w * 0.015 + 0.01, 0.895, 0.08), fire: at(w * 0.27 + 0.13, 0.915, 0.08), stand: at(w * 0.11, 0, 0.72) };
  }
  const look = ([x, y, z]) => { const m = G.me, dx = x - m.x, dz = z - m.z, d = Math.hypot(dx, dz) || 0.01; G.cam.yaw = Math.atan2(-dx, -dz); G.cam.pitch = -Math.atan2(m.y + 1.42 - y, d - 0.1); m.yaw = G.cam.yaw + Math.PI; };
  const put = (kind, colors) => { const p = kind === 'board' || kind === 'bowl' ? spot.board : spot.fire; prop.show((Q) => COOKING[kind](Q, colors), ...p, spot.yaw); look(p); };
  const K = {
    get on() { return !!on; },
    /** 台所の窓 */
    open() {
      const n = nextOf(C.xp), have = Object.values(save.pantry).reduce((a, b) => a + b, 0); show('台所', `料理レベル ${lv()}${n === null ? '（最高）' : `（あと ${Math.ceil(n - C.xp)} で上がる）`}`, [{ t: 'レシピから作る', note: `${RECIPES.filter((q) => q.lv <= lv() && !lacks(q, save.pantry, save.bag).length).length} 品 作れる`, f: K.list }, { t: '冷蔵庫を見る', note: `${have} 個`, f: K.fridge }, { t: 'かんたんに済ませる', f: () => show('台所', '何にしますか？', [...QUICK.map(([t, yen, it]) => ({ t, note: P.$(yen), f: () => { if (!P.pay(yen)) return hud.say('お金が足りません。', 2.5); P.fade('料理をしています', t, 1.3, () => { clock.pass(0.5); if (it) { eat(save, it); hud.say('おいしくできました。', 2.5); } else { add(save, 'bento'); hud.say('お弁当を、持ち物に入れました。', 3); } }); } })), { t: '戻る', f: K.open }]) }, bye]);
    },
    fridge() { const L = Object.entries(save.pantry), F = FISHES.filter((k) => save.bag[k]); show('冷蔵庫', L.length || F.length ? L.map(([k, n]) => `${FOODS[k][0]} × ${n}`).concat(F.length ? [`魚 × ${F.reduce((a, k) => a + save.bag[k], 0)}`] : []).join('、') : '空っぽです。八百屋かコンビニで、材料を買いましょう。', [{ t: 'レシピを見る', f: K.list }, { t: '戻る', f: K.open }]); },
    list() {
      const L = RECIPES.filter((q) => q.lv <= lv()).map((q) => [q, lacks(q, save.pantry, save.bag)]).sort((a, b) => a[1].length - b[1].length), more = RECIPES.filter((q) => q.lv === lv() + 1).length;
      show('レシピ', more ? `料理レベル ${lv() + 1} になると、あと ${more} 品ふえます。` : '全部のレシピを覚えました。', [...L.map(([q, no]) => ({ t: q.t + (C.best[q.id] ? '　' + STAR[C.best[q.id]] : ''), note: no.length ? `あと ${no.length} つ` : '作れる', f: () => K.ask(q) })), { t: '戻る', f: K.open }]);
    },
    ask(q) { const no = lacks(q, save.pantry, save.bag), yen = Math.round((sum(no) * HOME_FEE) / 10) * 10; show(q.t, `材料: ${tally(q.need).join('、')}${no.length ? `\n足りない物: ${tally(no).join('、')}` : ''}`, [no.length ? { t: '足りない物を、届けてもらって作る', note: P.$(yen), off: !P.can(yen), f: () => { if (!P.pay(yen)) return; K.stock(no); K.start(q); } } : { t: '作る', f: () => K.start(q) }, { t: 'ほかのレシピ', f: K.list }, bye]); },
    stock(list) { for (const k of list) if (k === ANYFISH) add(save, 'aji'); else save.pantry[k] = (save.pantry[k] || 0) + 1; },
    start(q) {
      if (!use(q, save.pantry, save.bag)) return; dialog.close(); const m = G.me; was = { x: m.x, z: m.z }; spot = bench(); const colors = q.need.filter((k) => !['rice', 'egg', 'flour', 'milk'].includes(k)).map((k) => (k === ANYFISH ? 0xe8a898 : FOODS[k][2])); if (!colors.length) colors.push(0xf6e8b8); on = { q, i: 0, hit: 0, all: 0, colors, done: false }; m.x = spot.stand[0]; m.z = spot.stand[2]; m.vx = m.vz = 0; m.speed = 0; G.seat = { eye: 1.42 }; m.play('listen', 1e6); G.cam.first = true; K.next(); G.cam.snap();
    },
    next() {
      const q = on.q, s = q.steps[on.i]; if (!s) return K.finish(); const o = stepOf(s, lv()); if (o.prop) put(o.prop, o.color ? [o.color, ...on.colors] : on.colors); on.all += o.times;
      gauge.start({ ...o, low: 1, title: `${on.i + 1} / ${q.steps.length}　${o.title}`, beat: (ok) => sound.blip(ok ? 1 : 0), done: (n) => { on.hit += n; on.i++; K.next(); } });
    },
    finish() {
      const q = on.q, stars = starsOf(on.hit, on.all), first = stars > (C.best[q.id] || 0), l0 = lv(); on.done = true; on.stars = stars; clock.pass(q.h); C.made++; C.xp += stars * (first ? 1.5 : 1) * (0.8 + q.lv * 0.2); if (first) C.best[q.id] = stars; prop.show((Q) => DISHES[q.dish](Q), ...spot.board, spot.yaw); look(spot.board); sound.bell(); const l1 = lv(); if (l1 > l0) hud.say(`料理レベルが ${l1} に上がりました！ 新しいレシピを覚えました。`, 5); P.sns.event('cook', { f: q.t }); X.keep(); K.done();
    },
    /** 出来上がり: 何をするか */
    done() {
      const { q, stars } = on, pal = P.pals.pal, f = pal && save.friends[pal.pal]; show(`${q.t}　${STAR[stars]}`, SAY[stars], [{ t: '食べる', f: () => K.eat() }, ...(f ? [{ t: `${f.name}といっしょに食べる`, f: () => K.eat(f) }] : []), ...(q.box ? [{ t: 'お弁当にして持っていく', f: () => { add(save, 'bento'); K.stop(); hud.say('お弁当を、持ち物に入れました。', 3); } }] : []), { t: '写真をとって、SNS にのせる', off: !!on.shot || save.dev.batt <= 0, note: on.shot ? 'のせました' : '', f: K.shot }], true);
    },
    eat(f) { const { q, stars } = on, it = mealOf(q, stars); eat(save, it); if (f) P.pals.treat({ mood: it.mood + stars * 6 }); hud.say(f ? `${f.name}「${['うん…個性的な味！', 'おいしい！ また作って！', 'すごい！ お店が開けるよ！'][stars - 1]}」` : ['ごちそうさまでした。次は、もっとうまくいきそう。', 'ごちそうさまでした。元気が出ました。', '最高の一皿でした。心まで満たされました。'][stars - 1], 3.5); G.me.play('talk', 1.4); K.stop(); },
    /** 料理だけを、きれいに撮ってのせる */
    async shot() { const { q, stars } = on, me = on; me.shot = me.busy = 1; hud.say('写真をとっています…', 2); const url = await studio.ask({ k: 'food', dish: q.dish, seed: 0.4 }, true); me.busy = 0; if (url) P.sns.post({ small: url, place: 'おうち', kind: 'food', score: [30, 58, 84][stars - 1] + q.lv * 2 }, `${q.t}を作りました！ ${STAR[stars]} #おうちごはん`); if (on === me) K.done(); },
    stop() { if (!on) return; on = null; gauge.stop(); prop.hide(); G.seat = null; G.me.act = null; G.me.x = was.x; G.me.z = was.z; G.cam.pitch = -0.08; G.cam.snap(); },
    /** 店の材料売り場。all = 八百屋（全部ある）、無ければコンビニ（一部だけ） */
    shop(who, all, back) {
      const has = (k) => k !== ANYFISH && (all || FOODS[k][3]), buy = (list, yen, text) => { if (!P.pay(yen)) return show(who, 'お金が足りません。', [{ t: '戻る', f: () => K.shop(who, all, back) }]); K.stock(list); P.sns.event('buy'); show(who, `${text}を買いました。冷蔵庫に入れておきます。`, [{ t: 'もっと買う', f: () => K.shop(who, all, back) }, { t: '店の品書きに戻る', f: back }]); };
      const sets = RECIPES.filter((q) => q.lv <= lv()).map((q) => [q, lacks(q, save.pantry, save.bag)]).filter(([, no]) => no.length && no.some(has)), one = () => show(who, 'どれにしますか？（1 回分ずつ）', [...Object.entries(FOODS).filter(([k]) => has(k)).map(([k, [n, yen]]) => ({ t: n + (save.pantry[k] ? `（家に ${save.pantry[k]}）` : ''), note: P.$(yen), f: () => { if (!P.pay(yen)) return hud.say('お金が足りません。', 2.5); K.stock([k]); one(); } })), { t: '戻る', f: () => K.shop(who, all, back) }]);
      show(who, '作りたい料理を選ぶと、足りない材料をまとめて買えます。', [{ t: '材料を 1 つずつ買う', f: one }, ...sets.map(([q, no]) => { const L = no.filter(has), rest = no.length - L.length; return { t: q.t + (rest ? `（ほかに ${rest} つ必要）` : ''), note: P.$(sum(L)), f: () => buy(L, sum(L), tally(L).join('、')) }; }), { t: '店の品書きに戻る', f: back }]);
    },
    step() { if (on && !G.room) { on = null; gauge.stop(); prop.hide(); } },
  }; return K;
}
