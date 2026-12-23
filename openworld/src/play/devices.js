// 端末の性能（純ロジック）: 電話 4 + おさがり・タブレット 2・パソコン 3。写真・電池・速さ・在宅の仕事に効く
import { STOCK } from './goods.js';

// cam 写真 1..5、zoom 選べる倍率、batt 電池がもつ時間（ゲームの時間）、speed 速さ 1..5、px 写真のこまかさ、work 在宅の仕事の給料の倍率
export const DEV = {
  old: { type: 'phone', n: 'おさがりの電話', cam: 1, zoom: [1], batt: 11, speed: 1, px: 0.6, text: '画面のすみに、ひびが入っています。' },
  phoneSE: { type: 'phone', cam: 2, zoom: [1, 2], batt: 16, speed: 3, px: 0.85, text: '小さくて、片手で全部に指がとどきます。' }, phone: { type: 'phone', cam: 3, zoom: [0.6, 1, 2], batt: 22, speed: 4, px: 1, text: '迷ったら、これ。広い景色も撮れます。' }, phonePro: { type: 'phone', cam: 5, zoom: [0.6, 1, 2, 5], batt: 27, speed: 5, px: 1.6, text: '夜の街も、月も、くっきり撮れます。' }, phoneMax: { type: 'phone', cam: 5, zoom: [0.6, 1, 2, 5], batt: 38, speed: 5, px: 1.6, text: '大きな画面と、2 日近くもつ電池。' },
  pad: { type: 'pad', speed: 3, work: 1.15, text: '絵をかく・映画を見る・本を読む。' }, padPro: { type: 'pad', speed: 5, work: 1.5, text: '紙のような書き心地。仕事の絵にも使えます。' },
  bookAir: { type: 'pc', speed: 3, work: 1.6, move: 1, text: '1 キロを切る軽さ。喫茶店でも、機内でも。' }, bookPro: { type: 'pc', speed: 4, work: 2.3, move: 1, text: '動画の編集も、すいすい進みます。' }, studio: { type: 'pc', speed: 5, work: 3.2, text: '大きな画面の、家に置くパソコン。いちばん速い 1 台です。' },
};
export const nameOf = (id) => STOCK[id]?.n || DEV[id]?.n || id;
export const freshDev = () => ({ phone: 'old', have: ['old'], batt: 100 });
export const phoneOf = (s) => DEV[s.dev.phone] || DEV.old;
/** いま使える、いちばん速い仕事の道具。home = 家の中（置き型も使える） */
export const toolOf = (s, home) => s.dev.have.filter((k) => DEV[k]?.work && (home || DEV[k].move || DEV[k].type === 'pad')).sort((a, b) => DEV[b].work - DEV[a].work)[0] || null;
export function getDev(s, id) { if (!DEV[id] || s.dev.have.includes(id)) return false; s.dev.have.push(id); if (DEV[id].type === 'phone') { s.dev.phone = id; s.dev.batt = 100; } return true; }
/** 電池。hours = たったゲームの時間、plug = 充電中 */
export function drain(s, hours, plug) { const d = s.dev; d.batt = Math.max(0, Math.min(100, d.batt + (plug ? (hours / 1.5) * 100 : -(hours / phoneOf(s).batt) * 100))); return d.batt; }
export const stars = (n) => '★'.repeat(n) + '☆'.repeat(5 - n);
export function specOf(id) { const d = DEV[id]; return d.type === 'phone' ? `写真 ${stars(d.cam)}　速さ ${stars(d.speed)}\n電池 ${d.batt} 時間　ズーム ${d.zoom.map((z) => z + '×').join('・')}` : `速さ ${stars(d.speed)}\n在宅の仕事の給料 ×${d.work}${d.type === 'pc' && !d.move ? '（家で使います）' : '・持ち歩けます'}`; }
/** 在宅の仕事 */
export const DESK = [['絵や写真を直す仕事', 2, 5200], ['文章を書く仕事', 3, 7400], ['動画を編集する仕事', 5, 14500]];
export const deskPay = (s, tool, yen) => Math.round((yen * DEV[tool].work * (1 + Math.min(1, (s.skill.desk || 0) * 0.03))) / 100) * 100;
