// 管理サイト → ゲームの命令の検証（純ロジック。DOM・ゲームに触れない）
// 受け付けるのは、決めた種類と値の範囲だけ。任意のコードは実行しない。
export const ADMIN_ORIGINS = ['https://nightfall-admin.ru540044.workers.dev'];
const LOCAL = /^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/;
export const CHEATS = ['level', 'screws', 'heal', 'weaponAll', 'weapon', 'hour', 'god', 'rope', 'hp', 'hppct', 'hpmax'];
export const WARPS = ['start', 'lynel'];
const num = (v, lo, hi) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : null);
const int = (v, lo, hi) => { const n = num(v, lo, hi); return n === null ? null : Math.round(n); };
const name = (v) => (typeof v === 'string' && /^[a-zA-Z0-9_-]{1,32}$/.test(v) ? v : null);

// 送り元の URL が許可リストにあるか。?nrdebug のときだけローカルも許可（試験用）
export function originAllowed(origin, { debug = false, extra = [] } = {}) {
  if (typeof origin !== 'string') return false;
  return ADMIN_ORIGINS.includes(origin) || extra.includes(origin) || (debug && LOCAL.test(origin));
}
// spec: tuning.js の SPEC（[key, label, min, max, step, group]）
export function validate(msg, spec = []) {
  if (!msg || typeof msg !== 'object' || msg.nr !== 'admin' || typeof msg.cmd !== 'string') return { ok: false, why: '形式が違います' };
  const id = typeof msg.id === 'string' || typeof msg.id === 'number' ? msg.id : null;
  const no = (why) => ({ ok: false, why, id });
  const yes = (cmd) => ({ ok: true, cmd, id });
  switch (msg.cmd) {
    case 'ping': case 'snapshot': case 'clear': case 'bind': return yes({ type: msg.cmd });
    case 'anim': { const v = int(msg.index, 0, 119); return v === null ? no('番号は 0〜119') : yes({ type: 'anim', index: v }); }
    case 'gore': return ['normal', 'soft', 'off'].includes(msg.mode) ? yes({ type: 'gore', mode: msg.mode }) : no('欠損表現は normal / soft / off');
    case 'set': {
      const row = spec.find((s) => s[0] === msg.key); if (!row) return no('その調整値はありません');
      const v = num(msg.value, row[2], row[3]); return v === null ? no('値が数字ではありません') : yes({ type: 'set', key: row[0], value: v });
    }
    case 'cheat': {
      if (!CHEATS.includes(msg.what)) return no('そのチートはありません');
      if (msg.what === 'level') { const v = int(msg.value, 1, 50); return v === null ? no('Lv は 1〜50') : yes({ type: 'cheat', what: 'level', value: v }); }
      if (msg.what === 'hp') { const v = int(msg.value, 1, 100000); return v === null ? no('HP は 1〜100000') : yes({ type: 'cheat', what: 'hp', value: v }); }
      if (msg.what === 'hppct') { const v = int(msg.value, 1, 100); return v === null ? no('割合は 1〜100') : yes({ type: 'cheat', what: 'hppct', value: v }); }
      if (msg.what === 'hpmax') { const v = int(msg.value, 0, 100000); return v === null ? no('最大 HP のボーナスは 0〜100000') : yes({ type: 'cheat', what: 'hpmax', value: v }); }
      if (msg.what === 'screws') { const v = int(msg.value, -100000, 1000000); return v === null ? no('ネジの数が不正です') : yes({ type: 'cheat', what: 'screws', value: v }); }
      if (msg.what === 'rope') { const v = int(msg.value, 1, 20); return v === null ? no('縄の数が不正です') : yes({ type: 'cheat', what: 'rope', value: v }); }
      if (msg.what === 'hour') { const v = num(msg.value, -1, 24); return v === null ? no('時刻は 0〜24（-1 で自動）') : yes({ type: 'cheat', what: 'hour', value: v }); }
      if (msg.what === 'weapon') { const t = name(msg.value); return t ? yes({ type: 'cheat', what: 'weapon', value: t }) : no('武器の名前が不正です'); }
      if (msg.what === 'god') return yes({ type: 'cheat', what: 'god', value: !!msg.value });
      return yes({ type: 'cheat', what: msg.what });
    }
    case 'spawn': { const kind = name(msg.kind), n = int(msg.n ?? 1, 1, 10); return kind && n ? yes({ type: 'spawn', kind, n }) : no('敵の種類か数が不正です'); }
    case 'ai': return yes({ type: 'ai', frozen: !!msg.frozen });
    case 'deep': { if (msg.layer === undefined) return yes({ type: 'deep', on: !!msg.on }); const l = int(msg.layer, 1, 2); return l === null ? no('層は 1 か 2') : yes({ type: 'deep', on: !!msg.on, layer: l }); }
    case 'money': { const n = int(msg.n, 1, 1000000); return !['usd', 'eur', 'gold', 'nc'].includes(msg.cur) || n === null ? no('通貨は usd / eur / gold / nc、数は 1〜1000000') : yes({ type: 'money', cur: msg.cur, n }); }   // 通貨をもらう
    case 'bank': return ['set', 'owe'].includes(msg.op) && Number.isSafeInteger(msg.n) && msg.n >= 0 && msg.n <= 99999999999 ? yes({ type: 'bank', op: msg.op, n: msg.n }) : ['day', 'men'].includes(msg.op) ? yes({ type: 'bank', op: msg.op }) : no('銀行の命令は set / owe / day / men');
    case 'world': return ['home', 'jp'].includes(msg.to) ? yes({ type: 'world', to: msg.to }) : no('行き先は home か jp');
    case 'brain': return Number.isInteger(msg.n) && msg.n >= 0 && ((msg.op === 'set' && msg.n <= 5) || (msg.op === 'data' && msg.n <= 99999)) ? yes({ type: 'brain', op: msg.op, n: msg.n }) : no('AI の命令は set 0〜5 か data 0〜99999');
    case 'ruin': return msg.op === 'raid' ? yes({ type: 'ruin', op: 'raid' }) : msg.op === 'set' && Number.isInteger(msg.stage) && msg.stage >= 0 && msg.stage <= 3 && Number.isInteger(msg.no) && msg.no >= 0 && msg.no <= 10 ? yes({ type: 'ruin', op: 'set', no: msg.no, stage: msg.stage }) : no('跡地の命令は raid か、番号（0 = 全部）と段階 0〜3');
    case 'market': return ['up', 'down', 'news', 'reset'].includes(msg.op) ? yes({ type: 'market', op: msg.op }) : no('株の命令は up / down / news / reset');
    case 'yen': {   // 通貨 yen（管理者・コマンド用）。add = 足す / set = その額にする
      if (msg.add !== undefined) { const v = int(msg.add, 1, 99999999999); return v === null ? no('yen は 1〜99999999999') : yes({ type: 'yen', add: v }); }
      if (msg.set !== undefined) { const v = int(msg.set, 0, 99999999999); return v === null ? no('yen は 0〜99999999999') : yes({ type: 'yen', set: v }); }
      return no('yen の命令が空です');
    }
    case 'home': {   // 家: go = 帰る（待ち時間なし）/ tier = 大きさを無料で変える（s・m・l）
      if (msg.go) return yes({ type: 'home', go: true });
      if (typeof msg.tier === 'string' && ['s', 'm', 'l', 'tower', 'shelter', 'secure'].includes(msg.tier)) return yes({ type: 'home', tier: msg.tier });
      return no('家の命令は go か tier（s・m・l・tower・shelter・secure）');
    }
    case 'life': {   // 家の暮らし: sleep = 寝る / power = 発電所 / dogs = ついてくる犬（最大 2）/ meal = 食料庫へ料理を入れる
      if (msg.sleep) return yes({ type: 'life', sleep: true });
      if (typeof msg.power === 'boolean') return yes({ type: 'life', power: msg.power });
      if (Array.isArray(msg.dogs)) { const ids = msg.dogs.map(Number); return ids.length <= 2 && ids.every((n) => Number.isInteger(n) && n >= 0 && n < 10) ? yes({ type: 'life', dogs: ids }) : no('犬は 0〜9 を 2 匹まで'); }
      if (typeof msg.meal === 'string' && /^[a-z]{2,12}\.[a-z0-9]{2,12}$/.test(msg.meal)) { const n = int(msg.n === undefined ? 1 : msg.n, 1, 50); return n === null ? no('個数は 1〜50') : yes({ type: 'life', meal: msg.meal, n }); }
      return no('暮らしの命令は sleep・power・dogs・meal');
    }
    case 'ride': return ['super', 'fort', 'jet'].includes(msg.kind) ? yes({ type: 'ride', kind: msg.kind }) : no('乗り物は super・fort・jet');   // 特別な乗り物を無料で出す
    case 'hitbox': return yes({ type: 'hitbox', on: !!msg.on });
    case 'warp': {   // 東の端は日本（world-list.js）
      if (typeof msg.to === 'string') { const to = name(msg.to); return to ? yes({ type: 'warp', to }) : no('行き先が不正です'); }
      const x = num(msg.x, -2000, 5700), z = num(msg.z, -2000, 2000), y = msg.y === undefined ? null : num(msg.y, -50, 500);
      return x === null || z === null ? no('座標が不正です') : yes({ type: 'warp', x, y, z });
    }
    case 'time': {
      if (msg.scale !== undefined) { const v = num(msg.scale, 0.25, 3); return v === null ? no('速度は 0.25〜3') : yes({ type: 'time', scale: v }); }
      if (msg.paused !== undefined) return yes({ type: 'time', paused: !!msg.paused });
      if (msg.step) return yes({ type: 'time', step: true });
      return no('時間の命令が空です');
    }
    default: return no('知らない命令です');
  }
}
// 受信の判定（メッセージ全体）: 埋め込まれていて、送り元が親ウィンドウで、URL が許可リストにあること
export function accept(ev, { win, debug }) {
  if (!win || win.parent === win) return false;
  if (ev.source !== win.parent) return false;
  return originAllowed(ev.origin, { debug });
}
