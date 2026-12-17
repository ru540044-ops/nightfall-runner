// 固定ウィンドウの回数制限（純ロジック）。D1 には「キー・ウィンドウ開始・回数」だけ保存する
export const windowStart = (now, windowSec) => Math.floor(now / (windowSec * 1000)) * windowSec * 1000;
export const rateKey = (scope, id, now, windowSec) => `${scope}:${id}:${windowStart(now, windowSec)}`;
export const allowed = (count, limit) => count <= limit;   // count は「今回を含めた回数」
