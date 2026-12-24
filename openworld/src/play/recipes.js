// 自分で作る料理の決まり（純ロジック）: 材料・レシピ・作り方の手順・出来ばえの星・料理レベル
/** 材料: [名前, 円, 切った時の色, コンビニでも買えるか] */
export const FOODS = {
  rice: ['米', 180, 0xfaf6ea, 1], egg: ['たまご', 60, 0xf6c83a, 1], onion: ['玉ねぎ', 80, 0xf2e6c4, 0], carrot: ['にんじん', 70, 0xf0803a, 0], potato: ['じゃがいも', 80, 0xf0dc90, 0], cabbage: ['キャベツ', 120, 0xb8dc8a, 0], lettuce: ['レタス', 140, 0x7ac03a, 1], tomato: ['トマト', 120, 0xd8301e, 0], negi: ['長ねぎ', 110, 0x9ac86a, 0], daikon: ['大根', 130, 0xfaf8f0, 0], mushroom: ['しいたけ', 160, 0x9a6a42, 0],
  tofu: ['とうふ', 90, 0xfaf4e4, 1], pork: ['ぶた肉', 280, 0xe8a090, 0], beef: ['牛肉', 620, 0xb8483a, 0], chicken: ['とり肉', 260, 0xf0c4a8, 0], shrimp: ['えび', 420, 0xf0a080, 0], noodle: ['中華めん', 110, 0xf2d890, 1], pasta: ['パスタ', 130, 0xf4dc98, 1], bread: ['食パン 2 枚', 90, 0xf0c880, 1], flour: ['小麦粉', 120, 0xf8f2e4, 1], cheese: ['チーズ', 220, 0xf2b01c, 1], milk: ['牛乳', 130, 0xffffff, 1], roux: ['カレールウ', 180, 0x8a4414, 1], miso: ['みそ', 150, 0xa8682c, 1], berry: ['いちご', 380, 0xd81e2a, 0], bacon: ['ベーコン', 240, 0xc05a3a, 1],
};
/** 釣った魚も使える（持ち物から） */
export const FISHES = ['aji', 'tai', 'hirame', 'maguro'], ANYFISH = 'fish';
/** 手順: [題（% = 材料の名前）, 押す回数, 緑の幅, 速さ, 台所に出す物] */
export const STEPS = {
  cut: ['%を切る', 3, 0.26, 1.05, 'board'], mix: ['ボウルで、よくまぜる', 3, 0.3, 1.2, 'bowl'], fry: ['フライパンで焼く　焼きすぎに注意', 2, 0.2, 0.72, 'pan'], stir: ['強火で、手早くいためる', 3, 0.24, 1.15, 'pan'], boil: ['なべで、ことこと煮る', 2, 0.24, 0.6, 'pot'], deep: ['油で、からっと揚げる', 2, 0.18, 0.78, 'oil'], bake: ['オーブンで焼く　こげる前に出す', 1, 0.16, 0.62, 'pan'], roll: ['手で、やさしくにぎる', 3, 0.28, 0.95, 'board'], season: ['味をととのえる', 1, 0.17, 0.88, 0], serve: ['きれいに盛りつける', 1, 0.2, 0.8, 'board'],
};
const r = (id, t, dish, need, steps, food, mood, lv = 1, box = 0, h = 0.5) => ({ id, t, dish, need, steps, food, mood, lv, box, h });
export const RECIPES = [
  r('medama', 'ベーコンエッグとトースト', 'baconeggs', ['bread', 'egg', 'bacon'], ['fry', 'season'], 36, 9), r('onigiri', 'おにぎり', 'onigiri', ['rice', 'rice'], ['roll', 'season'], 38, 7, 1, 1), r('yakimeshi', 'チャーハン', 'chahan', ['rice', 'egg', 'negi', 'pork'], ['cut:negi', 'stir', 'season'], 58, 12, 1, 1), r('salad', '彩りサラダ', 'salad', ['lettuce', 'tomato', 'egg'], ['cut:tomato', 'serve'], 24, 9), r('yakisoba', 'やきそば', 'yakisoba', ['noodle', 'cabbage', 'pork'], ['cut:cabbage', 'stir', 'season'], 54, 11), r('sando', 'たまごサンド', 'sandwich', ['bread', 'egg', 'lettuce'], ['mix', 'cut:lettuce', 'serve'], 38, 9, 1, 1), r('milk', 'いちごのパンケーキ', 'pancake', ['flour', 'egg', 'milk', 'berry'], ['mix', 'fry', 'serve'], 42, 19), r('okayu', 'たまごのみそ汁とごはん', 'breakfast', ['rice', 'egg', 'miso', ANYFISH], ['cut:fish', 'fry', 'boil'], 56, 13),
  r('curry', 'ごろごろ野菜のカレー', 'curry', ['rice', 'onion', 'carrot', 'potato', 'beef', 'roux'], ['cut:carrot', 'stir', 'boil'], 74, 18, 2, 1, 1), r('napolitan', 'ナポリタン', 'napolitan', ['pasta', 'onion', 'tomato', 'bacon'], ['cut:onion', 'boil', 'stir'], 62, 15, 2), r('oyako', '親子丼', 'oyakodon', ['rice', 'egg', 'chicken', 'onion'], ['cut:onion', 'boil', 'season'], 66, 15, 2), r('karaage', 'とりのからあげ', 'karaage', ['chicken', 'chicken', 'flour'], ['cut:chicken', 'mix', 'deep'], 58, 17, 2, 1), r('omurice', 'オムライス', 'omurice', ['rice', 'egg', 'egg', 'onion', 'chicken'], ['cut:onion', 'stir', 'fry'], 68, 18, 2), r('ramen', '手作りラーメン', 'ramen', ['noodle', 'pork', 'egg', 'negi'], ['cut:negi', 'boil', 'serve'], 66, 17, 2), r('gyoza', '手包みギョーザ', 'gyoza', ['flour', 'pork', 'cabbage', 'negi'], ['cut:cabbage', 'mix', 'roll', 'fry'], 52, 17, 2), r('shio', '魚の塩焼き', 'yakizakana', [ANYFISH, 'daikon'], ['cut:daikon', 'fry', 'season'], 50, 16, 2),
  r('hamburg', 'ハンバーグの定食', 'hamburgSet', ['beef', 'pork', 'onion', 'egg', 'rice', 'miso'], ['cut:onion', 'mix', 'fry', 'season'], 82, 23, 3, 1), r('katsu', 'とんかつ定食', 'katsuSet', ['pork', 'pork', 'egg', 'flour', 'cabbage', 'rice'], ['cut:cabbage', 'mix', 'deep'], 86, 23, 3), r('mabo', '麻婆豆腐', 'mabo', ['tofu', 'pork', 'negi', 'miso'], ['cut:tofu', 'stir', 'season'], 60, 18, 3), r('gratin', 'えびのグラタン', 'gratin', ['pasta', 'shrimp', 'milk', 'cheese', 'onion'], ['cut:onion', 'boil', 'bake'], 70, 22, 3), r('sashimi', '自分で釣った魚のお造り', 'sashimi', [ANYFISH, 'daikon'], ['cut:fish', 'cut:daikon', 'serve'], 46, 26, 3), r('pizza', '生地から作るピザ', 'pizza', ['flour', 'tomato', 'cheese', 'bacon'], ['mix', 'roll', 'bake'], 84, 24, 3), r('purin', '固めのプリン', 'purin', ['egg', 'egg', 'milk'], ['mix', 'bake', 'serve'], 18, 22, 3),
  r('nabe', 'みんなで囲む寄せなべ', 'nabe', ['tofu', 'mushroom', 'negi', 'carrot', 'pork', 'shrimp'], ['cut:mushroom', 'cut:negi', 'boil', 'season'], 84, 30, 4), r('tempura', '天ぷらの盛り合わせ', 'tempura', ['shrimp', 'shrimp', 'mushroom', 'carrot', 'flour', 'egg'], ['cut:carrot', 'mix', 'deep', 'serve'], 62, 27, 4), r('steak', '厚切りステーキ', 'steak', ['beef', 'beef', 'potato'], ['cut:potato', 'fry', 'season'], 90, 30, 4), r('kaisen', 'ぜいたく海鮮丼', 'kaisendon', ['rice', 'shrimp', ANYFISH, 'egg'], ['cut:fish', 'roll', 'serve'], 78, 30, 4), r('parfait', 'いちごのパフェ', 'parfait', ['berry', 'berry', 'milk', 'egg'], ['cut:berry', 'mix', 'serve'], 24, 32, 4),
  r('sushi', 'にぎり寿司', 'sushi', ['rice', 'rice', ANYFISH, 'shrimp', 'egg'], ['cut:fish', 'roll', 'roll', 'serve'], 74, 38, 5), r('fullcourse', 'おもてなしのうな重風', 'unaju', ['rice', ANYFISH, ANYFISH, 'egg'], ['cut:fish', 'fry', 'season', 'serve'], 92, 40, 5),
];
export const recipeOf = (id) => RECIPES.find((q) => q.id === id);
/** 料理レベル 1〜5。作るほど上がる（星が多いほど早い） */
const NEED = [0, 5, 14, 30, 54];
export const levelOf = (xp) => { let l = 1; for (let i = 0; i < NEED.length; i++) if (xp >= NEED[i]) l = i + 1; return l; };
export const nextOf = (xp) => NEED[levelOf(xp)] ?? null;
/** あたり n / 全部 of → 星 1〜3 */
export const starsOf = (n, of) => (n >= of ? 3 : n / of >= 0.6 ? 2 : 1);
/** 星で変わる回復。1 度作った品より、星が多いと初めての時だけおまけ */
export const mealOf = (q, stars) => ({ food: Math.round(q.food * [0.75, 1, 1.2][stars - 1]), mood: Math.round(q.mood * [0.6, 1, 1.5][stars - 1]) });
/** 冷蔵庫（pantry）と持ち物（魚）で、数がそろっているか。足りない物の並びを返す */
export function lacks(q, pantry, bag) { const left = { ...pantry }, out = []; let fish = FISHES.reduce((a, k) => a + (bag[k] || 0), 0); for (const k of q.need) { if (k === ANYFISH) { if (fish > 0) fish--; else out.push(k); } else if (left[k] > 0) left[k]--; else out.push(k); } return out; }
/** 材料を使う。魚は、安い物から */
export function use(q, pantry, bag) { if (lacks(q, pantry, bag).length) return false; for (const k of q.need) { const b = k === ANYFISH ? bag : pantry, id = k === ANYFISH ? FISHES.find((f) => bag[f] > 0) : k; b[id]--; if (!b[id]) delete b[id]; } return true; }
export const nameOfFood = (k) => (k === ANYFISH ? '魚' : FOODS[k][0]);
/** 店で買う時の値段。魚は売っている切り身 */
export const FISH_YEN = 980, yenOf = (k) => (k === ANYFISH ? FISH_YEN : FOODS[k][1]), sum = (list) => list.reduce((a, k) => a + yenOf(k), 0), HOME_FEE = 1.3;
/** 同じ物をまとめる: ['米', 2]… */
export const tally = (list) => { const m = new Map(); for (const k of list) m.set(k, (m.get(k) || 0) + 1); return [...m].map(([k, n]) => nameOfFood(k) + (n > 1 ? ` × ${n}` : '')); };
/** 手順を、目もりの遊びの設定にする。lv が高いほど、緑が少し広い */
export function stepOf(s, lv) { const [k, what] = s.split(':'), [t, times, wide, speed, prop] = STEPS[k]; return { title: t.replace('%', what ? nameOfFood(what) : '材料'), times, wide: Math.min(0.4, wide * (0.94 + lv * 0.06)), speed, prop, color: what ? (what === ANYFISH ? 0xe8a898 : FOODS[what][2]) : 0, what: k }; }
export const freshCook = () => ({ xp: 0, best: {}, made: 0 });
