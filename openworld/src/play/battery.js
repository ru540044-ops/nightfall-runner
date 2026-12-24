// 電気自動車の電池と充電の決まり（純ロジック）。電池は 0〜100 %
export const YEN = 40, TOW = 12_000, PLUG = 380_000, WARN = [20, 10, 5];
/** dist m を速さ v（m/s）で走った時に減る分（%）。速いほど、よく減る */
export const use = (model, dist, v) => (dist / 1000 / model.range) * 100 * (0.92 + 0.6 * (v / 45) ** 2);
/** 充電の速さ（% / 秒）。80 % から先は、ゆっくり */
export const rate = (b) => (b < 80 ? 4 : 1.6);
/** dt 秒の充電。yen = 持っているお金。戻り値 { up 増えた分, pay 払うお金 } */
export function charge(b, dt, yen) { const up = Math.min(100 - b, rate(b) * dt, yen / YEN); return { up: Math.max(0, up), pay: Math.max(0, up) * YEN }; }
/** 今の電池で、あと何 km 走れるか（ふつうの速さで） */
export const reach = (model, b) => (b / 100) * model.range;
/** 前の値 a から b に減った時に、知らせる % */
export const warned = (a, b) => WARN.filter((w) => a > w && b <= w).pop() || 0;
