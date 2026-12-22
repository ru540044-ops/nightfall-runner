// DEV パネル: 画面右端の「DEV」ボタンで開閉。値は window.NRT に直接書くので、移動・環境・描画の変更はリアルタイムに反映される。
// ふだんは「DEV + FPS」の小さいボタンだけ。押すと開く（開閉は nr-dev-open2 に保存。?dev=0 でたたむ、?dev=1 で開く）。タッチは isolate() でゲームに渡さない。
import { el, isolate, slider, toggle, button, copyText, CSS } from './dev-ui.js';
import { fmtLoad, loadOf } from './fps-monitor.js';

export function createDevPanel({ doc = document, tune, TU, G, X, audio, scaler, fps, custom, schemaSample }) {
  const st = doc.createElement('style'); st.textContent = CSS; doc.head.append(st);
  const panel = isolate(el(doc, 'div', { id: 'nrdev' })); panel.hidden = true;
  const btn = isolate(el(doc, 'button', { id: 'nrdev-btn', type: 'button', text: 'DEV', 'aria-label': 'デバッグパネル' }));
  doc.body.append(panel, btn);
  const refreshers = [];
  let paused = false, open = false, acc = 0, load = null;
  G.onPause(() => paused);

  let host = panel;   // 状態のあとは「調整メニュー」の中に入れる（最初は畳んで操作ボタンを隠さない）
  const section = (title, openIt = false) => {
    const d = el(doc, 'details', {}, el(doc, 'summary', { text: title })); if (openIt) d.open = true; host.append(d); return d;
  };
  const rerender = () => { if (!doc.body.classList.contains('playing') || paused) dispatchEvent(new Event('resize')); };   // 停止中でも見た目に反映
  const sliders = (group, d, on) => TU.SPEC.filter((s) => s[5] === group).forEach((s) => { const r = slider(doc, tune, s, on || rerender); refreshers.push(r.refresh); d.append(r); });
  const tg = (d, label, get, set) => { const t = toggle(doc, label, get, set); refreshers.push(t.refresh); return t; };
  const status = el(doc, 'div', { class: 'stat' });
  const say = (t) => { status.textContent = t; };

  // --- 状態 ---
  const info = section('状態（FPS・負荷・座標）', true);
  const stat = el(doc, 'div', { class: 'stat' }); info.append(stat, status);
  const pos = () => { const p = G.player.p; return `${p.x.toFixed(1)}, ${p.y.toFixed(1)}, ${p.z.toFixed(1)}`; };

  const menu = el(doc, 'details', { class: 'menu' }, el(doc, 'summary', { text: '▶ 調整メニュー（移動・環境・検証・マップ…）' }));
  panel.append(menu); host = menu;
  // --- 移動 / Natural Movement / 環境 ---
  const mv = section('移動（走る・ジャンプ・重力・スタミナ）'); sliders('move', mv);
  const nat = section('Natural Movement（慣性・FOV・ボブ・着地・マントル）'); sliders('nat', nat);
  const env = section('環境（時刻・霧・光・UV）');
  const hour = el(doc, 'input', { type: 'range', min: 0, max: 24, step: 0.25 }), hout = el(doc, 'output');
  const autoT = tg(env, '時刻 AUTO', () => tune.hour < 0, (v) => { tune.hour = v ? -1 : +hour.value; showHour(); rerender(); });
  const showHour = () => { hour.value = tune.hour < 0 ? 12 : tune.hour; hout.textContent = TU.hourLabel(tune.hour); autoT.refresh(); };
  hour.addEventListener('input', () => { tune.hour = +hour.value; showHour(); rerender(); });
  env.append(autoT, el(doc, 'div', { class: 'row' }, el(doc, 'label', { text: '時刻 0〜24h' }), hour, hout)); refreshers.push(showHour); showHour();
  sliders('env', env);

  // --- 検証 ---
  const ver = section('検証（無敵・ワープ・リセット）');
  ver.append(tg(ver, '無敵モード', () => tune.god, (v) => { tune.god = v; }));
  const nx = el(doc, 'input', { type: 'number', placeholder: 'X', step: 1 }), ny = el(doc, 'input', { type: 'number', placeholder: 'Y(任意)', step: 1 }), nz = el(doc, 'input', { type: 'number', placeholder: 'Z', step: 1 });
  const fill = () => { const p = G.player.p; nx.value = p.x.toFixed(1); ny.value = p.y.toFixed(1); nz.value = p.z.toFixed(1); };
  const warp = (x, y, z) => { const P = G.player; P.p.set(x, y, z); P.v.set(0, 0, 0); rerender(); say(`ワープ → ${pos()}`); };
  ver.append(el(doc, 'div', { class: 'row' }, nx, ny, nz),
    el(doc, 'div', { class: 'grid' },
      button(doc, '座標へワープ', () => { const x = parseFloat(nx.value), z = parseFloat(nz.value); if (!isFinite(x) || !isFinite(z)) return say('X と Z を入れてください'); const y = parseFloat(ny.value); warp(x, isFinite(y) ? y : G.player.p.y + 2, z); }),
      button(doc, 'スタートへ復帰', () => warp(0, 0, 6)),
      button(doc, '現在座標を入力欄へ', fill), button(doc, '座標をコピー', async () => say((await copyText(doc, pos())) === 'copied' ? `コピー: ${pos()}` : `座標: ${pos()}（手動でコピー）`))));
  let armed = 0;
  const wipe = button(doc, 'nr-* セーブ全消し', () => {
    if (!armed) { wipe.textContent = '本当に消す？もう一度'; armed = setTimeout(() => { armed = 0; wipe.textContent = 'nr-* セーブ全消し'; }, 3000); return; }
    clearTimeout(armed); const w = doc.querySelector('#wipe'); if (w) { w.click(); w.click(); } else { Object.keys(localStorage).filter((k) => k.startsWith('nr-')).forEach((k) => localStorage.removeItem(k)); location.reload(); }
  }, 'warn');
  ver.append(tg(ver, 'ゲーム停止（調整用）', () => paused, (v) => { paused = v; }), wipe);

  // --- 描画・音 ---
  const gfx = section('描画・動的解像度・オーディオ');
  const dyn = (k) => (v) => { tune[k] = v; if (k === 'dyn' && !v) scaler.reset(); };
  gfx.append(tg(gfx, '動的解像度', () => tune.dyn, dyn('dyn')), tg(gfx, 'PC でも動的解像度', () => tune.dynAll, dyn('dynAll')));
  for (const s of [['slowMs', '遅いと判断(ms)', 20, 100, 1], ['resMs', '解像度を下げ始める(ms)', 17, 100, 1], ['psMin', '解像度の下限', 0.4, 1, 0.02]]) { const r = slider(doc, tune, s); refreshers.push(r.refresh); gfx.append(r); }
  // 品質の段（0 全部 / 1 解像度 / 2 影を軽く / 3 ブルーム・AO 切 / 4 影を止める）。自動のときは重いと落ち、軽いと戻る
  gfx.append(tg(gfx, '品質を自動で落とす', () => tune.tierAuto, (v) => { tune.tierAuto = v; }));
  { const r = slider(doc, tune, ['tierFix', '品質の段（自動オフのとき固定）', 0, 4, 1]); refreshers.push(r.refresh); gfx.append(r); }
  const qStat = el(doc, 'div', { class: 'stat' }); gfx.append(qStat);
  const aStat = el(doc, 'div', { class: 'stat' });
  const mute = tg(gfx, 'ミュート', () => tune.mute, (v) => { tune.mute = v; try { localStorage.setItem('nr-mute', v ? '1' : '0'); } catch { /* 無視 */ } audio.applyMaster(); });
  const vol = slider(doc, tune, ['vol', '音量', 0, 1, 0.05], () => audio.applyMaster()); refreshers.push(vol.refresh);
  gfx.append(mute, vol, aStat);

  // --- マップ ---
  const mp = section('カスタムマップ（JSON 読込）');
  mp.append(el(doc, 'a', { class: 'btn', href: 'map-editor.html', target: '_blank', rel: 'noopener', text: 'マップエディタを開く（別タブ）' }));
  const mbox = el(doc, 'textarea', { placeholder: 'map-editor.html で Export した JSON を貼り付け', spellcheck: 'false' });
  const mst = el(doc, 'div', { class: 'stat' });
  const mshow = (r) => { mst.textContent = r.ok ? `読込 OK  屋上/障害物 ${r.blocks}  UV ${r.uv}  湧き ${r.spawns}  アイテム ${r.items}${r.warnings.length ? '\n⚠ ' + r.warnings.join('\n⚠ ') : ''}` : `✗ ${r.error}`; };
  mp.append(mbox, el(doc, 'div', { class: 'grid' },
    button(doc, 'JSON を読込', () => mshow(custom.load(mbox.value))), button(doc, 'サンプルを読込', () => { mbox.value = JSON.stringify(schemaSample, null, 1); mshow(custom.load(schemaSample)); }),
    button(doc, 'マップ解除', () => { custom.clear(); mst.textContent = '解除しました（アイテムは消えます）'; }, 'warn'), button(doc, '現在のマップをコピー', async () => { const m = custom.map(); mst.textContent = m ? ((await copyText(doc, JSON.stringify(m), mbox)) === 'copied' ? 'コピーしました' : '手動でコピーしてください（選択済み）') : 'マップは未読込'; })), mst);

  // --- 書き出し ---
  const ex = section('調整値の書き出し・取り込み');
  const io = el(doc, 'textarea', { placeholder: '調整値 JSON（ここに貼って「取り込み」）', spellcheck: 'false' });
  let diff = false;
  const out = (fmt) => async () => { const t = fmt(tune, !diff); io.value = t; say((await copyText(doc, t, io)) === 'copied' ? 'コピーしました' : '自動コピー不可: 選択済み → 長押しでコピー'); };
  ex.append(tg(ex, '変更点のみ', () => diff, (v) => { diff = v; }),
    el(doc, 'div', { class: 'grid' }, button(doc, 'JSON をコピー', out(TU.toJson)), button(doc, 'JS 定数をコピー', out(TU.toJs)),
      button(doc, '取り込み', () => { const n = TU.applyJson(tune, io.value); refreshers.forEach((f) => f()); audio.applyMaster(); rerender(); say(`${n} 項目を取り込みました`); }),
      button(doc, '既定値に戻す', () => { TU.resetTuning(tune); refreshers.forEach((f) => f()); audio.applyMaster(); rerender(); say('既定値に戻しました'); }, 'warn')), io);

  // --- 開閉・更新 ---
  const setOpen = (v) => { open = v; panel.hidden = !v; btn.classList.toggle('on', v); if (v) fill(); };
  const KEY = 'nr-dev-open2';   // 2 = たたんだ形が既定になった版（前の版の「開いたまま」は引き継がない）
  const saved = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
  const remember = (v) => { try { localStorage.setItem(KEY, v ? '1' : '0'); } catch { /* 保存できなくても動く */ } };
  btn.addEventListener('click', () => { setOpen(!open); remember(open); });
  const q = location.search;
  if (/[?&]dev=1/.test(q)) setOpen(true);
  else if (/[?&]dev=0/.test(q)) setOpen(false);
  else setOpen(saved() === '1');   // 既定はたたむ（ボタンに FPS だけ出す）。開いたら次回も開いたまま
  let fa = 1; const fpsEl = el(doc, 'small', { text: '--' }); btn.append(fpsEl);
  G.onUpdate((dt) => {
    const s = fps.tick(dt); if ((fa += dt) > 0.5) { fa = 0; fpsEl.textContent = s.fps.toFixed(0) + ' FPS'; }
    const r = X.renderer(); r.info.autoReset = false; load = loadOf(r.info); r.info.reset();   // 表をたたんでいても 1 フレーム分ずつ集計する（管理サイトの「描画の重さ」もこの数字を使う）
    if (!open) return;
    if ((acc += dt) < 0.3) return; acc = 0;
    const l = fmtLoad(load);
    stat.textContent = `${s.fps.toFixed(0)} FPS  ${s.ms.toFixed(1)} ms  (最悪 ${s.worst.toFixed(0)} ms)\n${l}\n解像度 ×${X.ps().toFixed(2)}  pixelRatio ${r.getPixelRatio().toFixed(2)}\n座標 ${pos()}`;
    const m = audio.last();
    { const q = window.__nrQ && window.__nrQ.stats(); qStat.textContent = q && q.enabled ? `品質 段${q.tier}  影 ${q.frozen ? '停止' : q.size}  AO ${q.ao ? 'あり' : 'なし'}  暖色 ×${q.warm}` : '品質 自動調整なし（?nogfx）'; }
    aStat.textContent = `音 ${audio.state}${m ? `  夜 ${m.night.toFixed(2)}  緊張 ${m.tension.toFixed(2)}  心拍 ${m.heart ? m.heartBpm.toFixed(0) : '-'}` : ''}`;
  });
  return { setOpen, el: panel, button: btn, say };
}
