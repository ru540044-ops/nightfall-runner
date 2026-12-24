// 階級の表（純データ）。並びと名前は backend/shared/tiers.js と同じ（単体テストで一致を確かめる）。階級を決めるのはサーバーだけ
export const TIERS = ['petit', 'normal', 'full', 'head', 'admin', 'super', 'grand', 'over', 'creator'];
export const NAMES = { petit: 'プチ管理者', normal: '普通管理者', full: '完全管理者', head: 'ヘッドadmin', admin: 'admin', super: 'スーパー', grand: 'グランド', over: 'オーバー', creator: 'Creator' };
export const rankOf = (t) => TIERS.indexOf(t) + 1;
const hex = (c) => [(c >> 16) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255].map((v) => +(v ** 2.2).toFixed(4));
/** 服。cape = 長さ（m、0 = 無し）、main 布の色、back 裏地、trim ふちの色、body 体の服の色。part は、下の階級の物も全部つく */
export const DRESS = {
  petit: { main: 0x2f6fc0, back: 0x1c3f70, trim: 0xc8ccd2, body: 0x1b2430, cape: 0, part: 'band' },
  normal: { main: 0x2a8a5c, back: 0x17503a, trim: 0xc8ccd2, body: 0x18261f, cape: 0, part: 'shoulder' },
  full: { main: 0x6a3fb0, back: 0x3a2066, trim: 0xd2d6dc, body: 0x1d1830, cape: 0.5, part: 'cape' },
  head: { main: 0xa81c2c, back: 0x5a0d18, trim: 0xe0b44a, body: 0x15151a, cape: 0.95, part: 'collar' },
  admin: { main: 0x1a2f6a, back: 0xc8ccd4, trim: 0xe0b44a, body: 0x10131c, cape: 1.0, part: 'belt' },
  super: { main: 0x0f7280, back: 0x083a44, trim: 0xe0b44a, body: 0x0c1518, cape: 1.02, part: 'gem' },
  grand: { main: 0x5e1030, back: 0xe0b44a, trim: 0xe8bc50, body: 0x14090e, cape: 1.05, part: 'crown' },
  over: { main: 0xe6e6ee, back: 0x7a8ad0, trim: 0xf0cc6a, body: 0xd8d8e0, cape: 1.08, part: 'halo' },
  creator: { main: 0x0a0a0d, back: 0xd8a63a, trim: 0xf0c050, body: 0x09090b, cape: 1.12, part: 'coat' },
};
export const partsOf = (t) => TIERS.slice(0, rankOf(t)).map((k) => DRESS[k].part);
export const bodyOf = (t) => (DRESS[t] ? hex(DRESS[t].body) : null);
/** 正装に合う体。男性の服はスーツ、女性の服はそのまま（色だけ変える） */
export const formal = (who) => (['manA', 'tee', 'jacket', 'suit', 'worker', 'elder'].includes(who) ? 'suit' : who);
