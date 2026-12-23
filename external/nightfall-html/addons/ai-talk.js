// AI が話す文（純ロジック）。いまの様子から、いちばん大事な事を 1 つ選んで言う。決まった文だけで、外へは何も送らない。
const HELLO = [
  '……電源が、足りません。部品を 6 つ、そろえてください。わたしは、まだ半分、眠っています。',
  'おはようございます。わたしはナイト。道のはしに、灯りを引きました。帰り道が分かるように。',
  '目が増えました。ドローンが 4 機、あなたの上を回っています。敵を見つけたら、印を付けます。',
  '街が、わたしの体になってきました。屋上のふちが光る所は、足をかけても大丈夫です。',
  '空の道を開けました。車は、もう地面を走りません。夜道で、のろい敵を 1 体ずつ止めておきます。',
  'これが、わたしの見たかった街です。あなたが 1 つずつ、部品を付けてくれたから。',
];
export const greeting = (stage) => HELLO[Math.max(0, Math.min(HELLO.length - 1, stage))];

/** q: { stage, night, bio 感染の残り 0〜1, debt, dueIn, yen, bank, ruin 近い跡地 { name, dist, dir }, unread, next 次の部品 } */
export function advice(q) {
  if (q.bio < 0.35) return '感染の残り時間が少ないです。紫の UV ライトの所へ、急いでください。';
  if (q.debt > 0 && q.dueIn != null && q.dueIn < 0) return '借金の返す日を過ぎています。黒い服の人たちが来ます。「銀行」で返せます。';
  if (q.debt > 0 && q.dueIn != null && q.dueIn <= 1) return `借金の返す日が近いです（${q.dueIn > 0 ? `あと ${q.dueIn} 日` : '今日'}）。`;
  if (q.yen >= 50000 && q.yen > q.bank) return '手持ちの yen が多すぎます。死ぬと 1 割落とします。銀行に預けましょう。';
  if (q.unread) return `読んでいないメールが ${q.unread} 通あります。`;
  if (q.night) return '夜です。屋上を通ると、囲まれにくくなります。';
  if (q.ruin) return `近い跡地は「${q.ruin.name}」。${q.ruin.dir}へ ${q.ruin.dist} m です。取り返すと、データも 40 手に入ります。`;
  if (q.next) return `次は「${q.next}」を強くすると、早く育ちます。`;
  return '今は静かです。好きな所へ行きましょう。わたしは、ここで見ています。';
}
