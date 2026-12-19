// コマンドセンターの機能表の作り方（共通部品）。命令は管理サイトの窓口（admin.exec）と同じ検証を通る既存の種類だけを使う。
// msg は、命令 1 つ / 命令の並び（順に実行） / いまの位置を受け取って命令を返す関数、のどれでもよい
export const m = (cmd, extra = {}) => ({ cmd, ...extra });
export const cheat = (what, value) => (value === undefined ? m('cheat', { what }) : m('cheat', { what, value }));
export const tuneSet = (key, value) => m('set', { key, value });
export const mk = (id, min, group, label, msg) => ({ id, min, group, label, msg });
// 機能 f の命令を、命令の並びにそろえる（ctx = { x, y, z, yaw }）
export function messagesOf(f, ctx = { x: 0, y: 0, z: 0, yaw: 0 }) {
  const v = typeof f.msg === 'function' ? f.msg(ctx) : f.msg;
  return (Array.isArray(v) ? v : [v]).filter(Boolean);
}
