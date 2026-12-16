// 環境マップの再生成判定（純関数）。夜への遷移中だけ作り直し、停止中は何もしない
export const REBAKE_DELTA = 0.04;
export const REBAKE_MIN_SECS = 1;
export function shouldRebake(prevNf, nf, sinceLast, enabled) {
  if (!enabled) return false;
  if (prevNf == null) return true;
  if (sinceLast < REBAKE_MIN_SECS) return false;
  return Math.abs(nf - prevNf) >= REBAKE_DELTA;
}
