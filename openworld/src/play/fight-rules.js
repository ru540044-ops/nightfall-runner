// けんか・武器・カツアゲの決まり（純ロジック）。血・傷・死ぬ表現は無い。倒れた人は、必ず起き上がる。子どもには、何もできない
export const HP = { me: 100, man: 40, tough: 70, boss: 110 };
export const isKid = (p) => String(p.kind).startsWith('kid');

/** 技: at = 当たる時刻、sec = 1 回の長さ、reach = 届く長さ、push = 飛ばす強さ、floor = 必ず倒す */
export const MOVES = {
  punch: { clip: 'punch', at: 0.17, sec: 0.4, dmg: 12, reach: 1.5, push: 1.2 },
  punch2: { clip: 'punchL', at: 0.15, sec: 0.4, dmg: 12, reach: 1.5, push: 1.2 },
  punch3: { clip: 'hook', at: 0.22, sec: 0.55, dmg: 18, reach: 1.55, push: 3.2 },
  kick: { clip: 'kick', at: 0.25, sec: 0.6, dmg: 20, reach: 1.85, push: 6.5 },
  swing: { clip: 'swing', at: 0.24, sec: 0.6, dmg: 26, reach: 2, push: 4.2 },
};
const COMBO = ['punch', 'punch2', 'punch3'];
/** 続けて押した時の、次の技。n = 何回目か。武器（バット・木刀）を持つと、振る */
export const nextMove = (n, club) => (club ? 'swing' : COMBO[n % 3]);

/** 武器: gun = 銃、rays = 1 回に出る弾、spread = 散らばり（ラジアン）、mag = 1 回に入る弾、box = 弾 1 箱の値段（mag の数だけ入る） */
export const ARMS = {
  bat: { n: '金属バット', yen: 4800, dmg: 28, text: '重くて、よく飛ばす' },
  sword: { n: '木刀', yen: 3600, dmg: 22, quick: 0.82, text: '軽くて、早く振れる' },
  pistol: { n: 'ハンドガン', yen: 98_000, gun: 1, hold: 'pistol', dmg: 45, range: 45, rays: 1, spread: 0.012, gap: 0.24, mag: 12, box: 2400, load: 1.3, kick: 0.35, text: '12 発' },
  shotgun: { n: 'ショットガン', yen: 168_000, gun: 1, hold: 'rifle', dmg: 26, range: 24, rays: 7, spread: 0.04, gap: 0.9, mag: 6, box: 3600, load: 1.9, kick: 1, text: '6 発・近くに強い' },
  ak: { n: 'AK47', yen: 380_000, gun: 1, hold: 'rifle', auto: 1, dmg: 34, range: 80, rays: 1, spread: 0.024, gap: 0.105, mag: 30, box: 7200, load: 2.1, kick: 0.45, text: '30 発・続けて撃てる' },
};
export const freshArms = () => ({ have: [], now: '', in: {}, box: {} });
/** 買う・手に入れる。銃は、弾が 1 箱ついてくる */
export function gain(a, id) { if (!ARMS[id] || a.have.includes(id)) return false; a.have.push(id); if (ARMS[id].gun) { a.in[id] = ARMS[id].mag; a.box[id] = (a.box[id] || 0) + ARMS[id].mag; } return true; }
export const addBox = (a, id) => (a.box[id] = Math.min(999, (a.box[id] || 0) + ARMS[id].mag));
/** 弾をこめる。戻り値 = 入れた数 */
export function reload(a, id) { const W = ARMS[id], n = Math.min(W.mag - (a.in[id] || 0), a.box[id] || 0); if (n <= 0) return 0; a.in[id] = (a.in[id] || 0) + n; a.box[id] -= n; return n; }
/** 次の武器。'' = しまう */
export const cycle = (a) => { const L = ['', ...a.have]; return L[(L.indexOf(a.now) + 1) % L.length]; };
/** 国ごとの値段。日本の銃は盗難商だけなので高い */
export const priceOf = (id, land) => Math.round((ARMS[id].yen * (ARMS[id].gun && land === 'jp' ? 1.9 : 1)) / 100) * 100;
export const boxPrice = (id, land) => Math.round((ARMS[id].box * (land === 'jp' ? 1.9 : 1)) / 100) * 100;

/** なぐられた人が、どうするか: 'flee' 逃げる・'fight' やり返す・'cower' 頭をかかえる。seed = その人の決まった数 */
export function reactOf(p, armed = false) { const s = (p.seed * 7.31) % 1, brave = ['worker', 'tee', 'jacket', 'sporty'].includes(p.kind) ? 0.28 : 0.1; if (isKid(p) || p.kind === 'elder') return 'flee'; return !armed && s < brave ? 'fight' : s > 0.86 ? 'cower' : 'flee'; }
/** 「金を出せ」への返事: 'pay' 払う・'no' 断る・'fight' 怒る。club = バットや木刀を見せている */
export function answerOf(p, club, rnd = Math.random) { const r = rnd() - (club ? 0.22 : 0), b = reactOf(p) === 'fight' ? 0.35 : 0.08; return r < 0.52 ? 'pay' : r < 1 - b ? 'no' : 'fight'; }
/** その人から取れるお金 */
export function purseOf(p, gun, rnd = Math.random) { const rich = ['suit', 'office', 'ladyC'].includes(p.kind) ? 1.7 : 1, v = (2000 + rnd() ** 1.6 * 14_000) * rich * (gun ? 1.35 : 0.8); return Math.round(Math.max(1000, Math.min(30_000, v)) / 100) * 100; }

/** 手配の重さ: なぐる 1・カツアゲ 2・撃つ 3 */
export const HEAT = { hit: 1, mug: 2, shoot: 3 };
/** 倒されて取られるお金: 3 割（上は 10 万円） */
export const lossOf = (yen) => Math.round(Math.min(100_000, yen * 0.3));
/** からまれた時に、言われる金額 */
export const demandOf = (yen, rnd = Math.random, step = 500) => Math.round(Math.max(3000, Math.min(49_500, yen * (0.1 + rnd() * 0.1))) / step) * step;

/** p から見て、(x, z) が正面 arc（ラジアン）の中で、reach より近いか */
export function inFront(p, yaw, x, z, reach, arc) { const dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz); if (d > reach) return false; if (d < 0.5) return true; const a = Math.atan2(dx, dz) - yaw; return Math.abs(a - Math.round(a / 6.28319) * 6.28319) < arc; }
/** 弾の線 (ox, oz) → (dx, dz)（長さ 1）に、人（半径 r）が当たる距離。当たらなければ -1 */
export function lineHit(ox, oy, oz, dx, dy, dz, p, r = 0.34, tall = 1.75) { const ax = p.x - ox, az = p.z - oz, h = Math.hypot(dx, dz); if (h < 1e-4) return -1; const t = (ax * dx + az * dz) / (h * h), m = Math.hypot(ox + dx * t - p.x, oz + dz * t - p.z), y = oy + dy * t - (p.y || 0); return t > 0 && m < r && y > -0.05 && y < (p.down > 0 ? 0.5 : tall) ? t : -1; }
