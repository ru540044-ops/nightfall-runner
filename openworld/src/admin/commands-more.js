// 管理者のコマンドの表 2: 自分の力・街で起こす事・車・配信・そのほか。形は commands.js の COMMANDS と同じ
import { STEPS, nameOf } from '../play/cash-rules.js';
import { num, number, plain, toggle } from './args.js';
import { SNS_AWAY, SNS_YOMI } from './commands-sns.js';

/** お金をばらまく金額 */
const strew = (a, A) => { const v = num(a, STEPS[0], STEPS[5], true); return v === null ? null : A.scatter(v); };
const ON = (a, b = 'もとに戻す') => [[a, 'on'], [b, 'off']];
export const PAINT = { black: ['黒', 0x09090c], white: ['白', 0xf2f3f4], red: ['赤', 0xb3141c], blue: ['青', 0x1450b8], yellow: ['黄色', 0xf0c010], green: ['緑', 0x147a46], pink: ['ピンク', 0xf078b0], gold: ['金', 0xd8a63a] };
export const SHELLS = { mix: 'いろいろ', ball: '丸', ring: '輪', willow: 'しだれ', palm: 'やし', heart: 'ハート' };
export const MORE = {
  fly: { g: '力', min: 3, use: '/fly on|off', t: '空を飛ぶ（見ている方へ進む。ジャンプで上へ、蹴るで下へ、走るで速く）', quick: ON('飛ぶ', 'やめる'), run: toggle('fly') },
  ghost: { g: '力', min: 4, use: '/ghost on|off', t: '壁を通りぬける', quick: ON('通りぬける'), run: toggle('ghost') },
  god: { g: '力', min: 4, use: '/god on|off', t: '無敵（けが・落ちる・おなか・車のこわれが無くなる）', quick: ON('無敵'), run: toggle('god') },
  size: { g: '力', min: 3, use: '/size 0.3〜4', t: '体の大きさ（倍）。部屋の中では、もとの大きさ', quick: [['ちび', '0.4'], ['ふつう', '1'], ['2 倍', '2'], ['巨人', '4']], run: number('size', 0.3, 4) },
  hide: { g: '力', min: 5, use: '/hide on|off', t: '姿を消す（人にも警察にも見つからない）', quick: ON('消える', '現れる'), run: toggle('hide') },
  gravity: { g: '力', min: 4, use: '/gravity 0.1〜2', t: '落ちる速さ（倍）', quick: [['月', '0.17'], ['半分', '0.5'], ['ふつう', '1']], run: number('gravity', 0.1, 2) },
  cam: { g: '力', min: 3, use: '/cam on|off', t: '自由なカメラ（自分はその場に残る。160 m まで）', quick: ON('動かす', 'やめる'), run: toggle('cam') },
  arms: { g: '力', min: 4, use: '/arms', t: '武器を全部もらう（弾もいっぱい）', quick: [['もらう', '']], run: plain('arms') },
  reset: { g: '力', min: 1, use: '/reset', t: '力と、街で起こした事を、全部もとに戻す', quick: [['全部もとに戻す', '']], run: plain('reset') },
  pick: { g: '移動', min: 2, use: '/pick on|off', t: '地図を押した所へ、すぐ飛ぶ', quick: ON('オン', 'オフ'), run: toggle('pick') },
  back: { g: '移動', min: 2, use: '/back', t: '飛ぶ前にいた所へ戻る', quick: [['戻る', '']], run: plain('back') },
  firework: { g: 'イベント', min: 2, use: '/firework mix|ball|ring|willow|palm|heart', t: '花火を上げる（夜がきれい）', quick: Object.entries(SHELLS).map(([k, n]) => [n, k]), run: ([a = 'mix'], A) => (Object.hasOwn(SHELLS, a) ? A.firework(a) : null) },
  confetti: { g: 'イベント', min: 1, use: '/confetti', t: '紙吹雪を降らせる', quick: [['降らせる', '']], run: plain('confetti') },
  bills: { g: 'イベント', min: 4, use: '/bills', t: 'お札の雨（作り物。お金は増えない）', quick: [['降らせる', '']], run: ([a], A) => (a === undefined ? A.bills() : strew(a, A)) },
  scatter: { g: 'お金', min: 4, use: '/scatter 金額（1 万〜10 億）', t: 'お金をばらまく（自分のお金は減らない。街の人が拾う）', quick: STEPS.map((y, i) => [nameOf(i), String(y)]), run: ([a], A) => strew(a, A) },
  free: { g: 'お金', min: 4, use: '/free on|off', t: 'タダでまく（札束を持って、画面の「まく」を押すたびに、何回でも）', quick: ON('オン', 'オフ'), run: toggle('freeCash') },
  festival: { g: 'イベント', min: 5, use: '/festival on|off', t: '近くの道で、お祭りを開く（屋台・踊り・花火）', quick: ON('開く', '片づける'), run: toggle('festival') },
  parade: { g: 'イベント', min: 5, use: '/parade', t: '近くの大通りを、パレードが通る', quick: [['始める', '']], run: plain('parade') },
  ufo: { g: 'イベント', min: 6, use: '/ufo', t: 'UFO を呼ぶ', quick: [['呼ぶ', '']], run: plain('ufo') },
  gather: { g: 'イベント', min: 4, use: '/gather', t: '近くの人を、自分のまわりに集める', quick: [['集める', '']], run: plain('gather') },
  dance: { g: 'イベント', min: 4, use: '/dance on|off', t: '街の人が、みんな踊る', quick: ON('踊る', 'やめる'), run: toggle('dance') },
  freeze: { g: 'イベント', min: 6, use: '/freeze on|off', t: '自分のほかは、時間が止まる', quick: ON('止める', '動かす'), run: toggle('freeze') },
  shops: { g: '街', min: 4, use: '/shops on|off', t: '店と施設を、いつでも開ける', quick: ON('24 時間開ける'), run: toggle('shops') },
  time: { g: '時間', min: 4, use: '/time 0〜60', t: '時間の進む速さ（倍）', quick: [['止める', '0'], ['ふつう', '1'], ['10 倍', '10'], ['60 倍', '60']], run: number('rate', 0, 60) },
  snow: { g: '時間', min: 3, use: '/snow on|off', t: '雪を降らせて、街を白くする', quick: ON('降らせる', 'やめる'), run: toggle('snow') },
  fix: { g: '車', min: 1, use: '/fix', t: '乗っている車（近くの車）を直して、電池もいっぱいにする', quick: [['直す', '']], run: plain('fix') },
  boost: { g: '車', min: 4, use: '/boost 1〜3', t: '自分の車の速さ（倍）', quick: [['ふつう', '1'], ['1.5 倍', '1.5'], ['3 倍', '3']], run: number('boost', 1, 3) },
  paint: { g: '車', min: 2, use: '/paint 色', t: '車の色をぬりかえる', quick: Object.entries(PAINT).map(([k, q]) => [q[0], k]), run: ([a], A) => (Object.hasOwn(PAINT, a || '') ? A.paint(PAINT[a]) : null) },
  fans: { g: '配信', min: 5, use: '/fans 数', t: '配信の登録者を増やす', quick: [['＋1,000 人', '1000'], ['＋10 万人', '100000']], run: number('fans', 1, 10_000_000, { whole: true }) },
  verify: { g: 'SNS', min: 6, use: '/verify', t: 'SNS の公式マークをもらう', quick: [['もらう', '']], run: plain('verify') },
  calm: { g: '配信', min: 3, use: '/calm', t: '炎上と、配信の停止を消す', quick: [['消す', '']], run: plain('calm') },
  seen: { g: '自分', min: 5, use: '/seen', t: '地図の場所を、全部「行った」にする', quick: [['全部', '']], run: plain('seen') },
  food: { g: '自分', min: 3, use: '/food', t: '料理の材料を、全部もらう', quick: [['もらう', '']], run: plain('food') },
  info: { g: '画面', min: 2, use: '/info on|off', t: '場所・速さ・画面の重さを、数字で出す', quick: ON('出す', '消す'), run: toggle('info') },
  ui: { g: '画面', min: 2, use: '/ui on|off', t: '画面の文字とボタンを消す（きれいに撮る時に）', quick: [['消す', 'off'], ['出す', 'on']], run: toggle('ui') },
};
/** 使ったら CMD の画面を閉じて、街を見せる物 */
export const AWAY = new Set(['fly', 'ghost', 'size', 'hide', 'cam', 'pick', 'back', 'go', 'tp', 'home', 'land', 'fence', 'royal', 'car', 'firework', 'confetti', 'bills', 'scatter', 'free', 'festival', 'parade', 'ufo', 'gather', 'dance', 'freeze', 'snow', 'ui', ...SNS_AWAY]);
/** 探す時の読み方（漢字の言葉だけ） */
export const YOMI = { ...SNS_YOMI, hour: 'じこく', tp: 'ざひょう とぶ', jump: 'じゃんぷ たかい', parade: 'ぱれーど だし', ufo: 'ゆーふぉー うちゅうじん', unban: 'かいじょ', weather: 'てんき あめ はれ', day: 'ひにち あした', go: 'ばしょ とぶ', home: 'いえ じたく', land: 'くに にほん', yen: 'おかね えん', stock: 'かぶ', royal: 'くるま', car: 'くるま', own: 'くるま', clear: 'てはい けいさつ', wanted: 'てはい けいさつ', safe: 'けいさつ', tools: 'ごうとう どうぐ', open: 'みせ ぎんこう', fence: 'とうなんしょう', full: 'でんち', coat: 'ふく かいきゅう', speed: 'はしる はやい', closet: 'ふく', house: 'いえ', friends: 'ともだち', crowd: 'ひと', traffic: 'くるま',
  fly: 'そらをとぶ ひこう', ghost: 'かべ', god: 'むてき', size: 'からだ おおきさ きょじん', hide: 'すがた とうめい', gravity: 'じゅうりょく つき', cam: 'じゆうなかめら', arms: 'ぶき じゅう', reset: 'もとにもどす', pick: 'ちず とぶ', back: 'もどる まえ', firework: 'はなび', confetti: 'かみふぶき', bills: 'おさつ おかね あめ', scatter: 'おかね ばらまき かねばらまき さつたば', free: 'ただ むりょう おかね ばらまき', festival: 'おまつり やたい', gather: 'ひとをあつめる', dance: 'おどる', freeze: 'じかんをとめる', shops: 'みせ', time: 'じかん はやさ', snow: 'ゆき', fix: 'なおす くるま でんち', boost: 'くるま はやさ', paint: 'くるま いろ', fans: 'とうろくしゃ はいしん', verify: 'こうしきまーく', calm: 'えんじょう', seen: 'ちず ばしょ', food: 'りょうり ざいりょう', info: 'すうじ おもさ ばしょ', ui: 'がめん けす', who: 'かいきゅう', ban: 'きんし' };
