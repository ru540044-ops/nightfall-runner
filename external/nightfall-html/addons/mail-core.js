// パソコンの「メール」（純ロジック）: 町や銀行から届く手紙。端末の中だけに保存する（`nr-mail-v1`、30 通まで）。
export const MAIL_KEY = 'nr-mail-v1', MAIL_MAX = 30;
const mailYen = (n) => `¥${Math.abs(n).toLocaleString('en-US')}`;
/** 出来事 → [差出人, 件名, 本文] */
export const LETTERS = {
  hello: () => ['カナ', 'パソコン、直しておいたよ', '画面のアイコンを押すと開くよ。銀行は、死んで手持ちを落とす前に使ってね。跡地のアプリには、まだゾンビがいる場所が全部のってる。——カナ'],
  taken: (n) => [n, 'ありがとう', `今日、${n} に戻ってこられました。まだがれきだらけですが、夜に灯りをつけられます。あなたのおかげです。家賃は、銀行の口座へ入れておきますね。`],
  town: (n) => [n, '町になりました', `${n} に、店の看板が出ました。まとめ役も決まりました。近くに来たら、寄っていってください。`],
  held: (n) => [n, '守ってくれて、ありがとう', '子供たちは、夜通し数を数えていました。「あと何体？」って。もう、みんな眠っています。'],
  lost: (n, v) => [n, '昨日の夜のこと', `群れに門を破られて、${v} 人が避難しました。明日には戻ると言っています。町は無くなっていません。また寄ってください。`],
  loan: (n, v) => ['第4銀行', 'ご融資のお知らせ', `${mailYen(v)} をお貸ししました。ゲームの 3 日のうちにお返しください。過ぎますと、担当の者がうかがいます。`],
  due: (n, v) => ['第4銀行', '【大切】本日がご返済日です', `ご返済額は ${mailYen(v)} です。明日からは、担当の者がうかがいます。少々、手荒い者たちです。`],
  crew: (n, v) => ['（差出人なし）', '取りに行く', `逃げても無駄だ。${v} 人で行く。金を用意しておけ。`],
  ai1: () => ['カナ', '道が光ってる！', '屋上から見えたよ。道のはしに、青い線がずーっと続いてる。あなたの AI がやったの？ 夜の巡回が、少し楽になった。——カナ'],
  ai2: () => ['ナイト（AI）', '見回りを始めました', 'ドローンを 4 機、飛ばしました。敵の頭の上に赤い印が出たら、わたしの目です。広告は、電気の余りで映しています。中身は、昔の街の記録です。'],
  ai3: () => ['ナイト（AI）', '少しだけ、かせぎました', '空いた時間に、計算の仕事を請けています。毎日の分は、銀行へ入れておきます。無駄づかいは、しないでください。'],
  ai4: () => ['カナ', '空、見て', '車が飛んでる。誰も乗っていないのに、ちゃんと道を守って走ってる。子供たちが、ずっと手を振ってるよ。——カナ'],
  ai5: () => ['ナイト（AI）', '街を、お返しします', '全部の部品がそろいました。真ん中の空に浮かんでいるのが、わたしです。夜が来ても、もう真っ暗にはなりません。ここは、あなたの街です。'],
  clear: () => ['第4銀行', 'ご返済ありがとうございました', '全額のご返済を確認しました。またのご利用をお待ちしております。担当の者たちも、お会いできなくなって寂しがっております。'],
};
export function createMail({ storage, on = () => {} }) {
  let l = []; try { const d = JSON.parse(storage.getItem(MAIL_KEY)); if (Array.isArray(d)) l = d.filter((m) => m && [m.from, m.title, m.text].every((v) => typeof v === 'string')).slice(0, MAIL_MAX).map((m, i) => ({ id: i, from: m.from, title: m.title, text: m.text, read: !!m.read })); } catch { /* 壊れた保存は、空にする */ }
  let next = l.length; const save = () => { try { storage.setItem(MAIL_KEY, JSON.stringify(l)); } catch { /* 無視 */ } };
  const api = {
    list: () => l.map((m) => ({ ...m })), get unread() { return l.filter((m) => !m.read).length; },
    send(kind, name = '', v = 0) { if (!Object.hasOwn(LETTERS, kind)) return false; const [from, title, text] = LETTERS[kind](name, v); if (l.some((m) => !m.read && m.from === from && m.title === title)) return false; l.unshift({ id: next++, from, title, text, read: false }); l.length = Math.min(MAIL_MAX, l.length); save(); on(title); return true; },
    open(id) { const m = l.find((q) => q.id === id); if (!m) return null; if (!m.read) { m.read = true; save(); } return { ...m }; }, clear() { l = l.filter((m) => !m.read); save(); },
  };
  if (!l.length && storage.getItem(MAIL_KEY) == null) api.send('hello'); return api;
}
