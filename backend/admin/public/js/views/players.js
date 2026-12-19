import { api, errText } from '../api.js';
import { el, clear, fmt, toast, confirmButton, tag, TIERS, KIND, STATUS } from '../ui.js';
import { TIMELINE_LABEL } from '../timeline-labels.js';
import { outfitBox } from '../outfit-preview.js';

const REASONS = { spam: 'スパム・連続投稿', abuse: '暴言・嫌がらせ', exploit: '不具合の悪用・チート', severe: '悪質な違反' };
const banText = (b) => (b.banned ? (b.until === null ? '無期限' : `〜 ${fmt(b.until)}`) : '');
const row = (p) => el('a', { class: 'item', href: `#/players/${p.id}`, style: 'text-decoration:none;color:inherit' },
  el('div', {}, p.ban.banned ? tag(`BAN ${banText(p.ban)}`, 'ban') : null, el('b', { text: p.name || '名無し' }), el('span', { class: 'muted', text: `  ${p.id.slice(0, 8)}` })),
  el('div', { class: 'sub', text: `報告 ${p.reports} 件 ・ 最終 ${fmt(p.last_seen)} ・ 初回 ${fmt(p.first_seen)}` }));

async function list(view) {
  const q = el('input', { type: 'search', placeholder: '名前・プレイヤーID', class: 'grow' });
  const only = el('input', { type: 'checkbox', id: 'onlyBan', style: 'width:auto;min-height:0' });
  const out = el('div');
  const load = async () => { const p = new URLSearchParams(); if (q.value.trim()) p.set('q', q.value.trim()); if (only.checked) p.set('banned', '1'); const r = await api('GET', `/players?${p}`); clear(out).append(...(r.items?.length ? r.items.map(row) : [el('p', { class: 'muted', text: '該当するプレイヤーはいません' })])); };
  let t; q.addEventListener('input', () => { clearTimeout(t); t = setTimeout(load, 300); }); only.addEventListener('change', load);
  view.append(el('h1', { text: 'プレイヤー' }), el('div', { class: 'row card' }, q, el('label', { for: 'onlyBan', style: 'margin:0;display:flex;gap:6px;align-items:center' }, only, 'BAN 中のみ')), out); await load();
}

async function detail(view, id) {
  const r = await api('GET', `/players/${id}`);
  if (!r.ok) { view.append(el('p', { class: 'msg', text: errText(r) }), el('a', { href: '#/players', text: '← 一覧へ' })); return; }
  const p = r.player, reload = () => { clear(view); return detail(view, id); };
  const reason = el('select', {}, ...Object.entries(REASONS).map(([k, v]) => el('option', { value: k, text: v })));
  const dur = el('select', {}, el('option', { value: 'auto', text: '自動（回数と重さで決まる）' }), el('option', { value: 'permanent', text: '無期限' }), ...[1, 3, 7, 14, 30, 90].map((d) => el('option', { value: d, text: `${d} 日間` })));
  const note = el('input', { placeholder: '補足（ゲームに表示される理由に付きます。個人情報は書かない）', maxlength: 200 });
  const preview = el('p', { class: 'muted' });
  const refresh = async () => { const x = await api('GET', `/players/${id}/ban-preview?reason=${reason.value}`); preview.textContent = x.ok ? `これまでの処分 ${x.strikes} 回（180 日以内）→ 自動の期間: ${x.label}（${x.step}/${x.of} 段階）` : ''; };
  reason.addEventListener('change', refresh); await refresh();
  const banBtn = confirmButton(p.ban.banned ? 'BAN をやり直す（上書き）' : 'BAN する', async () => {
    const x = await api('POST', `/players/${id}/ban`, { reason: reason.value, duration: dur.value === 'auto' || dur.value === 'permanent' ? dur.value : Number(dur.value), note: note.value });
    if (x.ok) { toast(`BAN しました（${x.label}${x.auto ? '・自動' : ''}）`); reload(); } else toast(errText(x), true);
  });
  const noteBox = el('textarea', { maxlength: 1000, placeholder: '運営だけが見るメモ（ゲームには出ません。個人情報は書かない）', 'aria-label': '運営メモ', style: 'min-height:90px' });
  noteBox.value = r.note || '';
  const noteSave = el('button', { type: 'button', class: 'primary', text: 'メモを保存', onclick: async () => { const x = await api('PUT', `/players/${id}/note`, { note: noteBox.value }); if (x.ok) toast('保存しました'); else toast(errText(x), true); } });
  const PJ = { speed: '移動', jump: 'ジャンプ', melee: '近接', stamina: 'スタミナ消費 軽減', fall: '落下ダメージ 軽減', guard: '被ダメージ 軽減', hp: '最大体力', regen: '自然回復/秒' }, pct = (k, v) => (k === 'hp' || k === 'regen' ? `+${v}` : `${k === 'stamina' || k === 'fall' || k === 'guard' ? '-' : '+'}${Math.round(v * 100)}%`);
  const powerText = r.powers ? Object.entries(r.powers).filter(([, v]) => v > 0).map(([k, v]) => `${PJ[k] || k} ${pct(k, v)}`).join('　') || 'なし' : 'なし';
  const RANKS = [['', 'なし'], ['petit', 'プチ管理者'], ['normal', '普通管理者'], ['full', '完全管理者'], ['head', 'ヘッドadmin'], ['admin', 'admin'], ['super', 'スーパー'], ['grand', 'グランド'], ['over', 'オーバー'], ['creator', 'Creator']];
  const rankSel = el('select', { 'aria-label': '階級（肩書き）' }, ...RANKS.map(([v, t]) => el('option', { value: v, text: t }))); rankSel.value = p.tier || '';
  const rankSave = el('button', { type: 'button', class: 'primary', text: '階級を保存', onclick: async () => { const x = await api('PUT', `/players/${id}/tier`, { tier: rankSel.value || null }); if (x.ok) toast('保存しました'); else toast(errText(x), true); } });
  const outfit = outfitBox(p.tier || ''); rankSel.addEventListener('change', () => outfit.setTier(rankSel.value || ''));
  const duelBox = el('input', { type: 'checkbox', 'aria-label': '対戦を受ける' }); duelBox.checked = !!p.duel_on;
  const duelSave = el('button', { type: 'button', class: 'primary', text: '対戦の設定を保存', onclick: async () => { const x = await api('PUT', `/players/${id}/duel`, { on: duelBox.checked }); if (x.ok) toast('保存しました'); else toast(errText(x), true); } });
  const TITLE_JA = { petit: 'プチ管理者', normal: '普通管理者', full: '完全管理者', head: 'ヘッドadmin', admin: 'admin', super: 'スーパー', grand: 'グランド', over: 'オーバー', creator: 'Creator' };
  const timeline = el('div', { class: 'card' }, el('h2', { text: `出来事の時系列（${r.timeline.length} 件）` }), ...(r.timeline.length ? r.timeline.slice(0, 40).map((t) => el(t.href ? 'a' : 'div', { class: 'feed', href: t.href, style: 'text-decoration:none;color:inherit' }, tag(TIMELINE_LABEL[t.type] || t.type, t.type.startsWith('ban') ? 'ban' : ''), el('span', { text: ' ' + t.text }), el('span', { class: 'muted', text: '  ' + fmt(t.at) }))) : [el('p', { class: 'muted', text: 'まだ出来事はありません' })]));
  view.append(el('p', {}, el('a', { href: '#/players', text: '← 一覧へ' })),
    el('div', { class: 'card' }, el('h1', { text: p.name || '名無し' }), el('p', { class: 'muted', text: `ID ${p.id}` }), el('p', { text: `初回 ${fmt(p.first_seen)} ・ 最終アクセス ${fmt(p.last_seen)}` }),
      p.ban.banned ? el('p', {}, tag(`BAN中 ${banText(p.ban)}`, 'ban'), p.ban.reason) : el('p', { class: 'ok', text: '現在 BAN されていません' }),
      p.ban.banned ? confirmButton('BAN を解除する', async () => { const x = await api('POST', `/players/${id}/unban`); if (x.ok) { toast('解除しました'); reload(); } else toast(errText(x), true); }, 'primary') : null),
    el('div', { class: 'card' }, el('h2', { text: '階級（肩書き）' }), el('p', { class: 'muted', text: '名前の横の札になります。強さや権限は変わりません。付け外しは監査ログに残ります。' }), rankSel, el('div', { class: 'row', style: 'margin-top:8px' }, rankSave)),
    el('div', { class: 'card' }, el('h2', { text: '服装（他のプレイヤーから見える人型）' }), el('p', { class: 'muted', text: '階級が上がるほど増えます。Creator だけ、金と黒の長いコート・光る目・背中の大きな光輪です。上の階級を選ぶと、見本が変わります（保存するまで反映されません）。' }), outfit),
    el('div', { class: 'card' }, el('h2', { text: '対戦（他のプレイヤーが倒せる）' }), el('p', { class: 'muted', text: '階級があり、ここをオンにしている間だけ、他のプレイヤーが倒せます（倒すと称号。Creator は武器も出ます）。オフなら何も起きません。' }),
      el('label', { class: 'row' }, duelBox, el('span', { text: ' 対戦を受ける' })), el('div', { class: 'row', style: 'margin-top:8px' }, duelSave),
      el('p', { class: 'muted', text: '階級の能力（自分のゲームで効く）: ' + powerText }),
      el('p', { class: 'muted', text: '取った称号: ' + (r.titles && r.titles.length ? r.titles.map((t) => `${t.name || TITLE_JA[t.tier] || t.tier}（${t.kills || 1} 回）`).join('、') : 'なし') })),
    el('div', { class: 'card' }, el('h2', { text: '運営メモ' }), noteBox, el('div', { class: 'row', style: 'margin-top:8px' }, noteSave)), timeline,
    el('div', { class: 'card' }, el('h2', { text: 'BAN する' }), el('p', { class: 'muted', text: 'BAN 中は、ゲームの起動と、問い合わせ・メッセージ・プレゼントがすべて止まります。期間は自動で決められます（1→3→7→30 日→無期限）。' }),
      el('label', { text: '理由' }), reason, el('label', { text: '期間' }), dur, preview, el('label', { text: '補足' }), note, el('div', { class: 'row', style: 'margin-top:10px' }, banBtn)),
    el('div', { class: 'card' }, el('h2', { text: '処分の履歴' }), ...(r.bans.length ? r.bans.map((b) => el('p', {}, el('span', { class: 'muted', text: fmt(b.created_at) + '  ' }), b.action === 'ban' ? `BAN ・ ${REASONS[b.reason] || b.reason} ・ ${b.days === null ? '無期限' : b.days + '日'}${b.auto ? '（自動）' : ''}${b.note ? ' ・ ' + b.note : ''}` : '解除')) : [el('p', { class: 'muted', text: 'なし' })])),
    el('div', { class: 'card' }, el('h2', { text: '報告' }), ...(r.reports.length ? r.reports.map((x) => el('a', { class: 'item', href: `#/inbox/${x.id}`, style: 'text-decoration:none;color:inherit' }, tag(STATUS[x.status], x.status), tag(KIND[x.kind], x.kind), x.subject, el('span', { class: 'sub', text: '  ' + fmt(x.created_at) }))) : [el('p', { class: 'muted', text: 'なし' })])),
    el('div', { class: 'card' }, el('h2', { text: 'プレゼント' }), ...(r.gifts.length ? r.gifts.map((g) => el('p', {}, el('span', { class: 'muted', text: fmt(g.created_at) + '  ' }), `${g.item.name}（${TIERS[g.item.tier - 1]}）`, tag(g.status === 'claimed' ? '受け取り済み' : g.status === 'revoked' ? '取り消し' : '受け取り待ち'))) : [el('p', { class: 'muted', text: 'なし' })])));
}
export const players = (view, arg) => (arg ? detail(view, arg) : list(view));
