// 管理者のコマンド（表 2）を、ゲームに効かせる係。自分の力は power.js、街で起こす事は events.js
import { FOODS } from '../play/recipes.js';
import { ARMS, gain } from '../play/fight-rules.js';
import { ALWAYS } from '../world/always.js';

const stop = (t) => { throw new Error(t); };
/** A = 今までの係（act.js）。S = power、E = events、V = 画面（info・ui） */
export function createExtra(X, P, { A, S, E, V }) {
  const { G, save, clock, sound } = X, onfoot = () => { if (G.mode !== 'walk') stop('車や電車から降りて使ってください'); if (G.room) stop('外に出て使ってください'); }, nearCar = () => { if (G.ride) return G.ride; let b = null, d = 12; for (const r of G.rides) { const q = Math.hypot(r.x - G.me.x, r.z - G.me.z); if (q < d) { d = q; b = r; } } return b || stop('近くに、自分の車がありません'); };
  return {
    fly(v) { if (v) onfoot(); S.fly = v; return v ? '飛べるようになりました。見ている方へ進みます' : '飛ぶのをやめました'; }, ghost(v) { S.ghost = v; return v ? '壁を通りぬけられます' : 'もとに戻しました'; }, god(v) { S.god = v; if (v) P.fight.heal(); return v ? '無敵になりました' : 'もとに戻しました'; },
    size(v) { S.size = v; return `体の大きさ ${v} 倍`; }, hide(v) { S.hide = v; return v ? '姿を消しました。だれにも見つかりません' : '姿を現しました'; }, gravity(v) { S.grav = v; return `重力 ${v} 倍`; },
    cam(v) { if (v && (G.room || P.fun.game)) stop('外で使ってください'); S.cam(v); return v ? '自由なカメラです。視点のボタンで戻ります' : 'カメラを戻しました'; }, arms() { for (const k of Object.keys(ARMS)) { gain(save.arms, k); if (ARMS[k].gun) save.arms.box[k] = 999; } P.pins(); return '武器を全部もらいました。「武器」のボタンで持てます'; },
    pick(v) { S.pick = v; return v ? '地図を開いて、行きたい所を押してください' : 'もとに戻しました'; },
    firework(k) { E.firework(k); P.stream.sense.fire(); return '花火を上げます'; }, confetti() { E.paper(false); return '紙吹雪です'; }, bills() { E.paper(true); return 'お札の雨です（作り物なので、お金は増えません）'; }, scatter(y) { if (!P.cash.gift(y)) stop('外に出て使ってください'); return `${P.$(y)} をばらまきました`; }, freeCash(v) { if (v && G.mode !== 'car') onfoot(); P.cash.gratis(v); return v ? 'タダでまけます。「まく」を押してください。金額は「金額」で変えられます' : '札束をしまって、ふつうに戻しました'; }, festival(v) { if (v) onfoot(); E.openFestival(v); return v ? 'お祭りを開きます' : 'お祭りを片づけました'; }, parade() { onfoot(); E.startParade(); return 'パレードが来ます'; }, ufo() { E.callUfo(); return 'UFO が来ます。空を見てください'; },
    gather: () => `${E.gather()} 人が集まってきます`, dance(v) { E.dance(v); return v ? 'みんなで踊ります' : '踊りをやめました'; }, freeze(v) { G.still = v; return v ? '時間を止めました' : '動き出しました'; },
    shops(v) { ALWAYS.on = v; return v ? '店と施設が、24 時間開きます' : 'ふつうの時間に戻しました'; }, rate(v) { if (clock.real) stop('「現実の時計に合わせる」を、設定で切ってください'); clock.rate = v; return v ? `時間の速さ ${v} 倍` : '時計を止めました'; }, snow(v) { clock.snow = v; return v ? '雪が降ってきます。少しずつ積もります' : '雪がやみました。だんだんとけます'; },
    fix() { const r = nearCar(); r.hp = 100; if (r.model.ev) { if (r.own) r.own.batt = 100; else r.batt = 100; } return `${r.model.name}を直しました`; }, boost(v) { S.boost = v; for (const r of G.rides) r.turbo = 1; return `車の速さ ${v} 倍`; }, paint([n, c]) { const r = nearCar(); r.color = c; if (r.own) r.own.color = c; return `${r.model.name}を${n}にぬりました`; },
    fans(n) { save.live.subs += n; return `登録者 ${Math.floor(save.live.subs).toLocaleString('ja-JP')} 人`; }, verify() { save.sns.ok = 1; return 'SNS の名前の横に、公式マークが付きました'; }, calm() { save.live.heat = 0; save.live.ban = 0; return '炎上がおさまりました。配信できます'; },
    seen() { const L = P.atlas.list.filter((q) => q.id && !q.near && q.cat !== 'home'); for (const q of L) save.map.seen[q.id] ||= clock.day; return `${L.length} か所を「行った」にしました`; }, food() { for (const k of Object.keys(FOODS)) save.pantry[k] = Math.max(save.pantry[k] || 0, 10); return '料理の材料を、10 個ずつもらいました'; },
    info(v) { V.info(v); return v ? '数字を出しました' : '数字を消しました'; }, ui(v) { V.bare(!v); return v ? '画面の文字を出しました' : '画面の文字を消しました。「CMD」のあった所を押すと、また開けます'; },
    reset() { S.reset(); E.clear(); ALWAYS.on = false; G.still = false; clock.rate = 1; clock.snow = false; P.cops.free = false; P.cash.gratis(false); V.bare(false); A.speed(1); A.jump(1); A.crowd(1); A.traffic(1); sound.show.hum(0); return '全部もとに戻しました'; },
  };
}
