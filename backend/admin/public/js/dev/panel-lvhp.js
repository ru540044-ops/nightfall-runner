// コマンドセンターの操作盤: レベルと HP（現在値・設定・プリセット・履歴）
import { el } from '../ui.js';
import { btn, row, grid, numInput } from './kit.js';

export const PRESETS = [
  { name: '新人（Lv5）', lv: 5, bonus: 0, pct: 100 }, { name: '中盤（Lv20・HP +300）', lv: 20, bonus: 300, pct: 100 },
  { name: '終盤（Lv50・HP +2000）', lv: 50, bonus: 2000, pct: 100 }, { name: '即死テスト（HP 1）', pct: 0 },
];
const bar = (cls) => { const f = el('i'); return { f, box: el('div', { class: `cc-bar ${cls}`, role: 'presentation' }, f) }; };

export function lvhpPanel({ send, say }) {
  const cur = { lv: 0, hp: 0, maxHp: 0, hpb: 0, god: false }, hist = [];
  const lvOut = el('b', { class: 'cc-big', text: '—' }), hpOut = el('b', { class: 'cc-big', text: '—' }), subOut = el('span', { class: 'sub', text: 'ゲームを始めると数字が出ます' });
  const hpBar = bar('hp'), histBox = el('ol', { class: 'cc-hist', 'aria-label': '操作の履歴' });
  const go = async (cmd, label) => {
    const r = await send(cmd); say(r.msg || (r.ok ? '完了' : '失敗'), !r.ok); if (r.ok && r.msg) applyAck(r.msg);
    hist.unshift(`${new Date().toLocaleTimeString('ja-JP')}  ${label}  → ${r.ok ? (r.msg || '完了') : '失敗: ' + (r.msg || '')}`); hist.length = Math.min(hist.length, 20);
    histBox.replaceChildren(...hist.map((t) => el('li', { text: t }))); return r;
  };
  const setLv = (v) => go({ cmd: 'cheat', what: 'level', value: Math.max(1, Math.min(50, Math.round(v))) }, `Lv ${Math.round(v)}`);
  const setHp = (v) => go({ cmd: 'cheat', what: 'hp', value: Math.round(v) }, `HP ${Math.round(v)}`);
  const setPct = (p) => go({ cmd: 'cheat', what: 'hppct', value: p }, `HP ${p}%`);
  const setBonus = (v) => go({ cmd: 'cheat', what: 'hpmax', value: Math.max(0, Math.round(v)) }, `最大 HP ボーナス +${Math.round(v)}`);
  const lvIn = numInput('Lv (1〜50)', { min: 1, max: 50, step: 1, value: 10 }), hpIn = numInput('今の HP', { min: 1, step: 10, value: 100 }), bonusIn = numInput('最大 HP ボーナス', { min: 0, max: 100000, step: 100, value: 500 });
  const god = btn('無敵: OFF', async () => { const on = !cur.god; const r = await go({ cmd: 'cheat', what: 'god', value: on }, `無敵 ${on ? 'ON' : 'OFF'}`); if (r.ok) { cur.god = on; god.textContent = `無敵: ${on ? 'ON' : 'OFF'}`; } });
  const heal = () => go({ cmd: 'cheat', what: 'heal' }, '全回復');
  async function preset(p) {
    if (p.lv) await setLv(p.lv); if (p.bonus !== undefined) await setBonus(p.bonus);
    if (p.pct === 0) await setHp(1); else if (p.pct) await heal();
  }
  function render() {
    lvOut.textContent = cur.lv ? `Lv ${cur.lv}` : '—'; hpOut.textContent = cur.maxHp ? `${cur.hp} / ${cur.maxHp}` : '—';
    const r = cur.maxHp ? Math.max(0, Math.min(1, cur.hp / cur.maxHp)) : 0; hpBar.f.style.transform = `scaleX(${r})`; hpBar.box.dataset.low = r < 0.25 ? '1' : '';
    subOut.textContent = `最大 HP のボーナス +${cur.hpb}（ゲームを開き直すと 0 に戻ります）`;
  }
  // ゲームの状態の知らせは数秒おき（重い端末ではもっと遅い）。命令の返事で先に画面を更新し、続けて押しても古い値で計算しない
  function applyAck(t) {
    let m;
    if ((m = /^Lv (\d+)/.exec(t))) cur.lv = +m[1];
    else if ((m = /^HP (\d+)（最大 (\d+)）/.exec(t))) { cur.hp = +m[1]; cur.maxHp = +m[2]; }
    else if ((m = /^HP (\d+)（(\d+)%）/.exec(t))) cur.hp = +m[1];
    else if ((m = /^最大 HP (\d+)（ボーナス \+(\d+)）/.exec(t))) { cur.maxHp = +m[1]; cur.hpb = +m[2]; cur.hp = Math.min(cur.hp, cur.maxHp); }
    else if (t === '全回復') cur.hp = cur.maxHp;
    render();
  }
  function onState(s) { Object.assign(cur, { lv: s.lv, hp: s.hp, maxHp: s.maxHp, hpb: s.hpb | 0 }); render(); }
  const step = (d) => btn(d > 0 ? `+${d}` : `${d}`, () => setLv(cur.lv + d));
  const body = [
    el('div', { class: 'cc-live' }, el('div', {}, el('span', { class: 'sub', text: 'レベル' }), lvOut), el('div', { class: 'cc-hp' }, el('span', { class: 'sub', text: 'HP / 最大 HP' }), hpOut, hpBar.box), subOut),
    el('h3', { text: 'レベル' }),
    row(lvIn, btn('Lv を設定', () => setLv(+lvIn.value), 'primary')),
    grid(step(-10), step(-1), step(1), step(10), btn('Lv 1', () => setLv(1)), btn('Lv 50', () => setLv(50))),
    el('h3', { text: 'HP' }),
    row(hpIn, btn('HP を設定', () => setHp(+hpIn.value), 'primary')),
    grid(...[10, 25, 50, 100].map((p) => btn(`${p}%`, () => setPct(p))), btn('瀕死（HP 1）', () => setHp(1)), btn('全回復（HP・スタミナ）', heal, 'primary'), god),
    el('h3', { text: '最大 HP のボーナス' }),
    row(bonusIn, btn('ボーナスを設定', () => setBonus(+bonusIn.value), 'primary'), btn('0 に戻す', () => setBonus(0))),
    el('h3', { text: 'プリセット' }),
    grid(...PRESETS.map((p) => btn(p.name, () => preset(p)))),
    el('h3', { text: '操作の履歴（直近 20 件）' }), histBox,
  ];
  return { body, onState, cur };
}
