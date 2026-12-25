// 服・車・家・おつかいの表（純データ）。値段は円
import { realDoors } from '../world/real/doors.js';

/** 服 = 体ごと着替える */
export const LOOKS = [['manA', 'ふだん着（シャツ）', 0], ['tee', 'T シャツ', 3900], ['jacket', '革のジャケット', 28000], ['suit', 'スーツ', 68000], ['worker', '作業着', 6800], ['elder', 'カーディガン', 12800], ['ladyA', 'ワンピース', 12800], ['ladyB', 'ブラウスとパンツ', 9800], ['ladyC', '落ち着いた上着', 18800], ['office', 'オフィスの服', 22000], ['casual', 'カジュアル', 7800], ['sporty', 'スポーツウェア', 8800]];
const hex = (c) => [(c >> 16) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255].map((v) => +(v ** 2.2).toFixed(4));
export const DYES = [['もとの色', null], ['黒', hex(0x15171a)], ['白', hex(0xe8e4da)], ['紺', hex(0x1f3354)], ['赤', hex(0x8a2028)], ['緑', hex(0x36615c)], ['黄', hex(0xc9962a)], ['桃', hex(0xc77f92)], ['灰', hex(0x6b6f72)], ['水色', hex(0x6f9fc0)]];
export const HAIRS = [['もとの色', null], ['黒', hex(0x14100d)], ['こげ茶', hex(0x3a2619)], ['茶', hex(0x6b4a26)], ['金', hex(0xb08a4a)], ['赤', hex(0x7a2a18)], ['青', hex(0x2a4a8a)], ['桃', hex(0xb85a7a)], ['銀', hex(0xa8a8a6)]];
export const BODY = [['白', 0xeef0f0], ['銀', 0xa8adb0], ['黒', 0x15171a], ['赤', 0xa8141a], ['青', 0x1c4a9a], ['黄', 0xe0b010], ['緑', 0x1f5a40], ['橙', 0xd8601a], ['紫', 0x4a2a7a], ['桃', 0xd88aa4]];
/** 車の店。kind は cars/models.js の名前。中古は安いが、色を選べない */
export const NEW_CARS = { jp: ['scooter', 'bike', 'keitruck', 'kei', 'retro', 'coco', 'sedan', 'wagon', 'van', 'drift', 'suv', 'jeep', 'truck', 'cabrio', 'ev', 'camper', 'block', 'sports', 'mare', 'grand', 'limo', 'super'], us: ['scooter', 'bike', 'coco', 'sedan', 'chopper', 'van', 'suv', 'jeep', 'pickup', 'muscle', 'cabrio', 'ev', 'camper', 'block', 'sports', 'mare', 'grand', 'limo', 'super'] };
/** [車種, 値段, 売っている国（無ければ両方）] */
export const USED = [['scooter', 52000], ['bike', 140000], ['keitruck', 160000, 'jp'], ['kei', 180000], ['sedan', 420000], ['wagon', 540000, 'jp'], ['pickup', 680000, 'us'], ['drift', 980000, 'jp'], ['muscle', 1450000, 'us']];
/** レンタカー 1 日分 */
export const RENT = { jp: [['scooter', 2600], ['kei', 4800], ['bike', 5200], ['sedan', 7200], ['camper', 19800], ['cabrio', 22000]], us: [['sedan', 7500], ['suv', 9800], ['pickup', 10500], ['muscle', 18800], ['camper', 21000], ['cabrio', 23000]] };
/** 家。rent = 1 日の家賃（借りる家）、yen = 買う値段。park = 置ける車の数 */
const realHomes = (T) => ['tokyo', 'newyork'].flatMap((land) => realDoors(land, 'home').map((d) => ({ id: d.id, at: [d.x, d.z], ...T[d.id] })));
export const HOMES = [
  { id: 'jp1', land: 'jp', at: [-480, 390], name: '住宅街のアパート 1K', rent: 2400, yen: 0, park: 1, text: '南向きの 6 畳。駅まで歩いて 12 分。家賃は 1 日ごとに払います。' },
  { id: 'jp2', land: 'jp', at: [-1128, 312], name: '山手の一戸建て', yen: 32_000_000, park: 3, text: '庭と車庫のある、静かな家。' },
  { id: 'jp3', land: 'jp', at: [-212, -60], name: '駅前タワーの最上階', yen: 128_000_000, park: 4, text: '街の明かりを、ぜんぶ見下ろせます。' },
  { id: 'jp4', land: 'jp', at: [-1010, 1040], name: 'かやぶきの家', yen: 14_500_000, park: 2, text: 'いろりのある、里の古い家。' },
  { id: 'us1', land: 'us', at: [-430, 160], name: 'れんがのアパート 2 階', rent: 5200, yen: 0, park: 1, text: '非常階段つきの、古いアパート。家賃は 1 日ごとに払います。' },
  { id: 'us2', land: 'us', at: [390, 760], name: '郊外のプールつきの家', yen: 78_000_000, park: 3, text: '芝生の庭と、青いプール。' },
  { id: 'us3', land: 'us', at: [-1000, -300], name: '海の見える家', yen: 240_000_000, park: 4, text: 'ドアを開けると、すぐ砂浜です。' },
  { id: 'us4', land: 'us', at: [1040, 60], name: '砂漠のトレーラー', yen: 3_600_000, park: 2, text: '星がきれいで、となりの家は 2 km 先。' },
  ...realHomes({   // 本物の街の家。plan = 中の間取り、view = 窓の外を見る高さ
    tk1: { land: 'tokyo', plan: 'jp1', name: '谷中の下町アパート 1K', rent: 3200, yen: 0, park: 1, view: 5.5, text: '商店街のすぐ裏。家賃は 1 日ごとに払います。' }, tk2: { land: 'tokyo', plan: 'jp2', name: '松濤の一戸建て', yen: 380_000_000, park: 3, view: 5, text: '渋谷の駅から歩ける、静かなお屋敷町です。' }, tk3: { land: 'tokyo', plan: 'jp3', name: '六本木タワーの高層階', yen: 520_000_000, park: 4, view: 168, text: '東京タワーと街の明かりを、ぜんぶ見下ろせます。' }, tk4: { land: 'tokyo', plan: 'us1', name: '清澄白河の倉庫ロフト', yen: 86_000_000, park: 2, view: 8, text: 'れんがの壁を残した、広い部屋。近くに川があります。' },
    ny1: { land: 'newyork', plan: 'us1', name: 'イーストビレッジのアパート', rent: 9800, yen: 0, park: 1, view: 9, text: '非常階段つきの、古いアパート。家賃は 1 日ごとに払います。' }, ny2: { land: 'newyork', plan: 'us2', name: 'ブルックリン・ハイツの家', yen: 640_000_000, park: 3, view: 7, text: '対岸に、マンハッタンのビルが並びます。' }, ny3: { land: 'newyork', plan: 'jp3', name: '57 丁目のペントハウス', yen: 1_800_000_000, park: 4, view: 190, text: 'セントラルパークを、上から全部見わたせます。' }, ny4: { land: 'newyork', plan: 'us1', name: 'ハーレムのブラウンストーン', yen: 190_000_000, park: 2, view: 8, text: '石の階段のある、古くて立派な家です。' },
  }),
];
export const homeOf = (id) => HOMES.find((h) => h.id === id) || null;
/** ローン: 頭金 1 割、残りを 60 日に分けて払う */
export const LOAN = { down: 0.1, days: 60, rate: 1.15 };
export const daily = (yen) => Math.round((yen * (1 - LOAN.down) * LOAN.rate) / LOAN.days);
/** 釣れる物: [持ち物の id, 重み, 難しさ] */
export const CATCH = [['aji', 50, 0.3], ['tai', 20, 0.5], ['hirame', 11, 0.62], ['maguro', 2.5, 0.85], ['boot', 9, 0.15]];
export const pickCatch = (rnd) => { let s = 0; for (const c of CATCH) s += c[1]; let r = rnd() * s; for (const c of CATCH) { r -= c[1]; if (r <= 0) return c; } return CATCH[0]; };
/** 友だち: 仲よし度 → 呼び名 */
export const bond = (v) => (v >= 80 ? '親友' : v >= 45 ? '仲よし' : v >= 15 ? '友だち' : '知り合い');
