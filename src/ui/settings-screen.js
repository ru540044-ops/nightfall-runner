import { bus } from '../core/events.js';
import { settings } from '../core/settings.js';
import { DIFFICULTY, DIFFICULTY_IDS } from '../config/difficulty.js';
import { pause, resume, h } from './pause.js';

const DIFF_DESC = { easy: '感染が遅く、敵が弱く少ない。UVで HP がよく回復する。', normal: '標準。', hard: '感染が速く、敵が強く多い。UVの回復は弱い。' };
// 設定画面: 難易度 / 視点感度 / 音量 / 環境音量 / ヒント表示。タイトルでも、ゲーム中（一時停止）でも開ける。変更は即時反映・自動保存
export function createSettingsScreen() {
  const root = document.getElementById('scr-settings'), title = document.getElementById('scr-title');
  let open = false, paused = false;
  const slider = (label, key, min, max, step, fmt) => {
    const row = h('div', 'st__row'), name = h('label', '', label), val = h('span', 'st__val', fmt(settings.get(key)));
    const inp = h('input'); inp.type = 'range'; inp.min = min; inp.max = max; inp.step = step; inp.value = settings.get(key); inp.setAttribute('aria-label', label);
    inp.addEventListener('input', () => { settings.set(key, +inp.value); val.textContent = fmt(settings.get(key)); });
    row.append(name, val, inp); return row;
  };
  function render() {
    root.replaceChildren();
    const w = h('div', 'st'), head = h('div', 'st__head'); head.append(h('span', '', 'SETTINGS'));
    const x = h('button', 'st__btn st__x', '閉じる ✕'); x.type = 'button'; x.addEventListener('click', closeIt); head.append(x); // 縦に長いので上にも閉じるを置く
    w.append(head);
    const dr = h('div', 'st__row'), seg = h('div', 'st__seg'), desc = h('div', 'st__desc', DIFF_DESC[settings.get('difficulty')]);
    dr.append(h('span', 'st__name', '難易度'));
    for (const id of DIFFICULTY_IDS) {
      const b = h('button', settings.get('difficulty') === id ? 'is-on' : '', DIFFICULTY[id].label); b.type = 'button';
      b.addEventListener('click', () => { settings.set('difficulty', id); render(); }); seg.append(b);
    }
    dr.append(seg, desc); w.append(dr);
    w.append(slider('視点感度', 'lookSens', 0.4, 2.5, 0.1, (v) => `×${v.toFixed(1)}`), slider('音量', 'volume', 0, 1, 0.05, (v) => `${Math.round(v * 100)}%`), slider('環境音（風・遠吠え）', 'ambience', 0, 1, 0.05, (v) => `${Math.round(v * 100)}%`));
    const hr = h('div', 'st__row'), hs = h('div', 'st__seg'); hr.append(h('span', 'st__name', '操作ヒント（初回チュートリアル）'));
    for (const [v, l] of [[true, 'ON'], [false, 'OFF']]) { const b = h('button', settings.get('hints') === v ? 'is-on' : '', l); b.type = 'button'; b.addEventListener('click', () => { settings.set('hints', v); if (v) settings.set('tutorialDone', false); render(); }); hs.append(b); } // ON にすると次の New Game でチュートリアルをもう一度表示
    hr.append(hs); w.append(hr);
    const qr = h('div', 'st__row'), qs = h('div', 'st__seg'); qr.append(h('span', 'st__name', '画質（AUTO は端末で自動選択。重いと自動で下がる）'));
    for (const [v, l] of [['auto', 'AUTO'], ['low', 'LOW'], ['mid', 'MID'], ['high', 'HIGH']]) { const b = h('button', settings.get('quality') === v ? 'is-on' : '', l); b.type = 'button'; b.addEventListener('click', () => { settings.set('quality', v); render(); }); qs.append(b); }
    qr.append(qs); w.append(qr);
    const foot = h('div', 'st__foot');
    const reset = h('button', 'st__btn', '初期値に戻す'); reset.type = 'button'; reset.addEventListener('click', () => { settings.reset(); render(); });
    const close = h('button', 'st__btn st__btn--primary', '閉じる'); close.type = 'button'; close.addEventListener('click', closeIt);
    foot.append(reset, close); w.append(foot); root.append(w);
  }
  function openIt() {
    if (open) return; open = true; paused = pause(); render(); root.hidden = false;
    if (!title.hidden) title.hidden = true; else title.dataset.back = '';
  }
  function closeIt() {
    if (!open) return; open = false; root.hidden = true;
    if (paused) resume(); else title.hidden = false; // タイトルから開いた場合はタイトルへ戻る
    paused = false;
  }
  bus.on('ui:settings', () => (open ? closeIt() : openIt()));
  document.getElementById('btn-settings').addEventListener('click', openIt);
  document.getElementById('btn-settings-title').addEventListener('click', openIt);
}
