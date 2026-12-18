// 開発ツール: 管理サイトの中でゲームを動かし、チート・敵・ワープ・計測・調整値を操作する
import { el, toast } from '../ui.js';
import { createBridge, DEFAULT_GAME, originOf } from '../dev/bridge.js';
import { section, btn, row } from '../dev/kit.js';
import { playerPanel } from '../dev/panel-player.js';
import { worldPanel } from '../dev/panel-world.js';
import { tunePanel } from '../dev/panel-tune.js';
import { monitorPanel } from '../dev/panel-monitor.js';
import { animPanel } from '../dev/panel-anim.js';

const GAME_KEY = 'nr-admin-game';
export const SHORTCUT_HELP = 'P 一時停止 / N 1 フレーム / H 全回復 / V 無敵 / K 敵を消す / 1〜4 速度（×0.5 / 1 / 2 / 3）';

export async function devtools(view, _arg, alive) {
  const saved = localStorage.getItem(GAME_KEY) || DEFAULT_GAME;
  const urlIn = el('input', { value: saved, 'aria-label': 'ゲームの URL', spellcheck: 'false', autocapitalize: 'off', inputmode: 'url' });
  const status = el('span', { class: 'tag', text: '接続待ち' }), msg = el('p', { class: 'sub dv-msg', role: 'status' });
  const frameBox = el('div', { class: 'dv-frame' });
  const ctx = { actions: {}, paused: false, helloCbs: [], stateCbs: [], logCbs: [], onHello: (f) => ctx.helloCbs.push(f), onState: (f) => ctx.stateCbs.push(f), onLog: (f) => ctx.logCbs.push(f), say: (t, err = false) => { msg.textContent = t; msg.className = 'sub dv-msg' + (err ? ' err' : ''); }, send: async () => ({ ok: false, msg: 'ゲームにつながっていません' }) };
  let bridge = null, lastHello = null, watch = null;
  const mon = monitorPanel(ctx), world = worldPanel(ctx), player = playerPanel(ctx), tune = tunePanel(ctx), anim = animPanel(ctx);
  const setStatus = (t, cls = '') => { status.textContent = t; status.className = `tag ${cls}`; };

  function connect() {
    bridge && bridge.dispose(); clearInterval(watch); frameBox.replaceChildren(); lastHello = null;
    const url = urlIn.value.trim(), origin = originOf(url);
    if (!origin) { setStatus('URL が不正', 'bug'); ctx.say('https:// から始まる URL を入れてください', true); return; }
    localStorage.setItem(GAME_KEY, url);
    const frame = el('iframe', { src: url, title: 'ゲーム', allow: 'fullscreen; autoplay', referrerpolicy: 'no-referrer' }); frameBox.append(frame);
    bridge = createBridge({ frame, gameUrl: url, on: { hello: (h) => { lastHello = h; setStatus('接続中', 'resolved'); ctx.helloCbs.forEach((f) => f(h)); }, state: (s) => { if (!lastHello) hail(); setStatus('接続中', 'resolved'); ctx.stateCbs.forEach((f) => f(s)); }, log: (m) => ctx.logCbs.forEach((f) => f(m)) } });
    ctx.send = (cmd) => bridge.send(cmd); setStatus('接続待ち', 'new');
    // ゲームが読み込まれるまで、1 秒おきに「こんにちは」を送って待つ
    let tries = 0; frame.addEventListener('load', () => { tries = 0; });
    watch = setInterval(() => { if (!alive() || !frameBox.isConnected) return stop(); if (lastHello) return; if (++tries > 90) { setStatus('応答なし', 'bug'); clearInterval(watch); return; } hail(); }, 1000);
  }
  const hail = () => bridge && bridge.send({ cmd: 'snapshot' }).then((r) => { if (!r.ok && /返事/.test(r.msg || '')) return; });
  function stop() { clearInterval(watch); bridge && bridge.dispose(); document.removeEventListener('keydown', onKey); window.removeEventListener('hashchange', stop); }
  window.addEventListener('hashchange', stop, { once: true });

  // ショートカット（文字入力中・修飾キー付きは除く）
  function onKey(e) {
    if (!alive()) return stop();
    const t = e.target; if (e.ctrlKey || e.metaKey || e.altKey || (t && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
    const k = e.key.toLowerCase(), A = ctx.actions, map = { p: A.pause, n: A.step, h: A.heal, v: A.god, k: A.clear, 1: () => A.speed(0.5), 2: () => A.speed(1), 3: () => A.speed(2), 4: () => A.speed(3) };
    if (map[k]) { e.preventDefault(); map[k](); }
  }
  document.addEventListener('keydown', onKey);

  urlIn.addEventListener('keydown', (e) => { if (e.key === 'Enter') connect(); });
  view.append(
    el('h2', { text: '開発ツール' }),
    el('p', { class: 'sub', text: 'この画面の中でゲームを動かして操作します。管理サイトから来たメッセージだけをゲームが受け付けます（他の人のゲームは操作できません）。' }),
    row(el('div', { class: 'grow' }, urlIn), btn('つなぎ直す', connect, 'primary'), btn('初期の URL に戻す', () => { urlIn.value = DEFAULT_GAME; connect(); }), status),
    el('div', { class: 'dv-layout' }, el('div', {}, frameBox, el('p', { class: 'sub', text: 'ゲームの中をクリックして始めます。パソコンでカーソルが消えたら Esc で戻せます（ゲームは一時停止します）。スマホでは画面を直接タップできます。' })), el('div', { class: 'dv-side' },
      msg,
      section('チート・プレイヤー', true, ...player),
      section('敵', false, ...world.enemies),
      section('ワープ', false, ...world.warp),
      section('時間（速度・一時停止・1 フレーム送り）', false, ...world.time),
      section('攻撃アニメ図鑑（120 種）', false, ...anim.book),
      section('欠損表現・縄', false, ...anim.rope),
      section('計測（FPS・描画負荷・メモリ）', true, ...mon.perf),
      section('ログ（出来事・エラー）', false, ...mon.log),
      section('調整値・プリセット', false, ...tune),
      el('p', { class: 'sub', text: `ショートカット: ${SHORTCUT_HELP}` }),
    )),
  );
  connect();
}
