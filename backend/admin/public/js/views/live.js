// ライブ設定: 遊んでいる全員のゲームに反映される倍率と、期間限定のイベント
import { api, errText } from '../api.js';
import { el, clear, fmt, toast, confirmButton, tag } from '../ui.js';

const left = (ms) => { const m = Math.max(1, Math.round(ms / 60000)); return m >= 60 ? `あと ${Math.floor(m / 60)} 時間 ${m % 60} 分` : `あと ${m} 分`; };
const fx = (v) => `×${Number(v).toFixed(2).replace(/\.?0+$/, '')}`;

export async function liveView(view, _arg, alive) {
  const first = await api('GET', '/live');
  if (!alive()) return;
  if (!first.ok) { view.append(el('h1', { text: 'ライブ設定' }), el('p', { class: 'muted', text: errText(first) })); return; }
  const meta = first.meta, vals = { ...first.config };
  const sliders = el('div'), evBox = el('div'), eff = el('p', { class: 'muted' });

  const drawSliders = () => {
    clear(sliders).append(...Object.keys(meta.range).map((k) => {
      const [lo, hi] = meta.range[k], out = el('b', { class: 'live-val', text: fx(vals[k]) });
      const input = el('input', { type: 'range', min: lo, max: hi, step: 0.05, value: vals[k], 'aria-label': meta.labels[k], style: 'width:100%;min-height:44px', oninput: (e) => { vals[k] = Number(e.target.value); out.textContent = fx(vals[k]); } });
      return el('div', { class: 'live-row' }, el('div', { class: 'row' }, el('span', { class: 'grow', text: meta.labels[k] }), out), input);
    }));
  };
  const drawEvents = (events) => clear(evBox).append(...(events.length ? events.map((e) => el('div', { class: 'item' },
    el('div', {}, tag(e.active ? '開催中' : (e.starts_at > Date.now() ? '予約' : '終了'), e.active ? 'ok' : ''), tag(e.target_player ? '個人' : '全員'), el('b', { text: e.title })),
    el('div', { class: 'sub', text: e.active ? `${left(e.ends_at - Date.now())}（${fmt(e.ends_at)} まで）` : `${fmt(e.starts_at)} 〜 ${fmt(e.ends_at)}${e.target_player ? ' ・ ' + e.target_player : ''}` }),
    e.active ? el('div', { class: 'row', style: 'margin-top:6px' }, confirmButton('止める', async () => { const x = await api('POST', `/live/events/${e.id}/stop`); if (x.ok) { toast('止めました'); reload(); } else toast(errText(x), true); })) : null))
    : [el('p', { class: 'muted', text: 'イベントはありません' })]));
  const drawEff = (e) => { eff.textContent = `いまゲームに届く値（全員向け）: ${Object.keys(meta.range).map((k) => `${meta.labels[k]} ${fx(e.mul[k])}`).join(' / ')}${e.lynelRush ? ' / ライネルがすぐ再出現' : ''}`; };
  async function reload() {
    const r = await api('GET', '/live'); if (!alive() || !r.ok) return;
    Object.assign(vals, r.config); drawSliders(); drawEvents(r.events); drawEff(r.effective);
  }

  const kind = el('select', { 'aria-label': 'イベントの種類' }, ...Object.entries(meta.kinds).map(([k, v]) => el('option', { value: k, text: v.title })));
  const hours = el('input', { type: 'number', min: 1, max: 336, value: 3, 'aria-label': '何時間', style: 'width:90px' });
  const target = el('input', { class: 'grow', placeholder: 'プレイヤーID（空欄なら全員）', maxlength: 36, 'aria-label': '対象' });
  const title = el('input', { class: 'grow', placeholder: '画面に出す名前（空欄なら標準）', maxlength: 40, 'aria-label': 'イベント名' });
  const save = el('button', { type: 'button', class: 'primary', text: '保存してゲームに反映', onclick: async () => {
    const x = await api('PUT', '/live/config', { config: vals }); if (x.ok) { toast('保存しました（ゲームは 1 分ほどで反映）'); reload(); } else toast(errText(x), true);
  } });
  const reset = el('button', { type: 'button', text: '全部 ×1 に戻す', onclick: () => { Object.assign(vals, meta.defaults); drawSliders(); } });
  const start = el('button', { type: 'button', class: 'primary', text: 'イベントを開始', onclick: async () => {
    const b = { kind: kind.value, hours: Number(hours.value) }; if (target.value.trim()) b.target = target.value.trim(); if (title.value.trim()) b.title = title.value.trim();
    const x = await api('POST', '/live/events', b); if (x.ok) { toast('開始しました'); title.value = ''; reload(); } else toast(errText(x), true);
  } });

  view.append(el('h1', { text: 'ライブ設定' }),
    el('div', { class: 'card' }, el('h2', { text: '倍率' }), el('p', { class: 'muted', text: '全員のゲームに反映されます（範囲を超える値は自動で丸められます）。' }), sliders, eff, el('div', { class: 'row', style: 'margin-top:8px' }, save, reset)),
    el('div', { class: 'card' }, el('h2', { text: 'イベント（期間限定）' }), el('div', { class: 'row' }, kind, hours, el('span', { class: 'muted', text: '時間' })), el('div', { class: 'row', style: 'margin-top:8px' }, target, title), el('div', { class: 'row', style: 'margin-top:8px' }, start)),
    evBox);
  drawSliders(); drawEvents(first.events); drawEff(first.effective);
  view.__refresh = reload;
}
