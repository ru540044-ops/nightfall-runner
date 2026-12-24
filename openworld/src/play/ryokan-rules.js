// 旅館とお風呂の決まり（純ロジック）: 体の温まり方・ととのう・宿の段取り・せりふ
/** 体の様子。heat 0..100（30 = ふつう）、seq 0 → サウナで温まった 1 → 水風呂で冷えた 2 */
export const freshBody = () => ({ heat: 30, seq: 0, t: 0, washed: 0, warned: 0, rounds: 0 });
export const CALM_HOURS = 5;
const GO = { yu: [2, 2.2], herb: [1.7, 2.6], sauna: [4, 0.6], mizu: [-9, 0.8], rest: [0, 1.8], wash: [0.2, 1] };
/** at の所に dt 秒いる。戻り値 = 起きた事: '' / 'warm' 十分に温まった / 'cool' 冷えた / 'hot' のぼせそう / 'dizzy' のぼせた / 'calm' ととのった。mood は、元気の増える量 */
export function soak(b, at, dt) {
  const [h, m] = GO[at] || [0, 0]; b.t += dt; b.mood = 0; if (h) b.heat = Math.max(0, Math.min(100, b.heat + h * dt)); if (!h) b.heat += (30 - b.heat) * Math.min(1, dt * (at === 'rest' ? 0.12 : 0.04)); if (b.heat < 85) b.mood = m * dt; else b.warned = b.warned || 0;
  if (b.heat >= 100) { b.heat = 72; b.seq = 0; b.warned = 0; b.mood = -8; return 'dizzy'; } if (b.heat >= 85 && !b.warned && (at === 'yu' || at === 'herb')) { b.warned = 1; return 'hot'; } if (b.heat < 70) b.warned = 0;
  if (at === 'sauna' && b.heat >= 80 && b.seq !== 1) { b.seq = 1; return 'warm'; } if (at === 'mizu' && b.seq === 1 && b.heat <= 34) { b.seq = 2; b.t = 0; return 'cool'; } if (at === 'rest' && b.seq === 2 && b.t >= 6) { b.seq = 0; b.rounds++; return 'calm'; }
  return '';
}
/** 場所が変わった時（休む時間は、座ってから数える） */
export const move = (b) => { b.t = 0; return b; };
/** 体の温かさの目もり */
export const meter = (b) => { const n = Math.round(b.heat / 12.5); return '■'.repeat(n) + '□'.repeat(8 - n); };
/** 宿の様子: in 着いた → ate 夕食がすんだ → slept 朝になった → done 朝ごはんもすんだ */
export const STEPS = ['in', 'ate', 'slept', 'done'];
/** 今の部屋の形: 泊まっていない '' / 座卓 'day' / ふとん 'night' */
export const roomOf = (stay) => (!stay?.step ? '' : stay.step === 'ate' ? 'night' : 'day');
/** 泊まりの期限（チェックアウトを忘れても、2 日後には終わる） */
export const over = (stay, day) => !!stay?.step && day > stay.day + 2;
export const priceOf = (inn, two) => inn.stay * (two ? 2 : 1);
export const HINT = { in: 'お風呂は、廊下の右の奥です。夕食は、お部屋の座卓につくと運ばれてきます。', ate: 'お部屋に、おふとんを敷きました。', slept: 'おはようございます。朝ごはんは、お部屋の座卓でどうぞ。', done: 'ゆっくりできましたか？ お帰りは、いつでもどうぞ。' };
/** お客さんのせりふ */
export const GUEST = {
  day: ['ここの露天風呂、山が見えて最高ですよ。', 'サウナの後に水風呂、それから外のいす。これがたまりません。', '湯畑の足湯は、ただで入れるんですよ。', '毎年この季節に来るんです。', 'おまんじゅう、帳場の横で売っていますよ。', '湯上がりの牛乳は、腰に手を当てて飲むんです。', '長く入りすぎると、のぼせますからね。'],
  night: ['夜の露天風呂は、星がきれいですよ。', '夕食のおなべ、おいしかったなあ。', 'もう一回、お風呂に行こうかな。', '静かでいい夜ですね。'], morning: ['おはようございます。朝風呂、気持ちよかったですよ。', '朝ごはんの焼き魚、いい香りですね。'],
};
export const OKAMI = ['遠い所を、ようこそお越しくださいました。', '当館のお湯は、源泉かけ流しでございます。', 'お寒くございませんか？ お茶をどうぞ。', '露天風呂は、貸し切りでお使いいただけます。どうぞ、ごゆっくり。'];
export const MATE = ['ゆかた、似合ってるよ！', 'このお部屋、すごくいいね。', 'お風呂、気持ちよかった〜。', 'ごはん、楽しみだね。', 'また来ようね。'];
export const guestLine = (hour, n) => { const L = hour < 10 ? GUEST.morning : hour > 18 ? GUEST.night : GUEST.day; return L[n % L.length]; };
