import { api } from '../api.js';
import { el, clear, fmt, spinner, stagger, bump } from '../ui.js';
import { renderBars, renderLines } from '../chart.js';

const COLORS = { reports: 'var(--bl)', players: 'var(--ok)', bans: 'var(--ac)', gifts: 'var(--wr)' };
const NAMES = { reports: '報告', players: '新規プレイヤー', bans: 'BAN', gifts: '受け取り済みプレゼント' };
const ICON = { report: '📩', ban: '⛔', gift: '🎁' };
const tz = () => -new Date().getTimezoneOffset();
const kindText = (a) => (a.type === 'report' ? `${a.kind === 'bug' ? 'バグ報告' : '問い合わせ'}: ${a.text}` : a.type === 'ban' ? `${a.kind === 'ban' ? 'BAN' : 'BAN 解除'}（${a.text || '-'}）` : `プレゼント${a.kind === 'claimed' ? '受け取り' : a.kind === 'revoked' ? '取り消し' : '付与'}: ${a.text}`);
const href = (a) => (a.type === 'report' ? `#/inbox/${a.id}` : a.type === 'ban' ? `#/players/${a.id}` : '#/gifts');

// 集計: 種類別の報告・プレゼント受け取り率・BAN・遊んだ人数
const bar = (label, n, p, color) => el('div', { class: 'sumrow' }, el('span', { text: label }), el('span', { class: 'sumbar', 'aria-hidden': 'true' }, el('i', { style: `width:${p}%;background:${color}` })), el('b', { text: `${n}（${p}%）` }));
function summaryCard(m) {
  if (!m || !m.ok) return el('div');
  const k = m.kinds || {}, g = m.gifts || {};
  return el('div', { class: 'card anim-fade-up' }, el('h2', { text: '集計' }),
    bar('バグ報告', k.bug?.n || 0, k.bug?.pct || 0, 'var(--ac)'), bar('問い合わせ', k.inquiry?.n || 0, k.inquiry?.pct || 0, 'var(--bl)'),
    bar('プレゼント受け取り率', `${g.claimed || 0}/${g.total || 0}`, g.rate ?? 0, 'var(--ok)'),
    bar('7 日以内に遊んだ人', m.active7, m.active7Pct, 'var(--wr)'),
    el('p', { class: 'muted', text: `BAN 中 ${m.bansActive} 人 ・ これまでの BAN ${m.bansTotal} 回 ・ 直近 7 日の新規 ${m.new7} 人 ・ 受け取り待ち ${g.pending || 0} 件` }));
}

export async function dashboard(view, _arg, alive) {
  let days = Number(sessionStorage.getItem('nr-dash-days')) || 14;
  const stats = el('div', { class: 'grid' }), charts = el('div'), feed = el('div'), chips = el('div', { class: 'row' }), sum = el('div');
  const prev = {};
  const card = (k, n, label, to) => { const b = el('b', { text: String(n ?? '-') }); if (prev[k] !== undefined && prev[k] !== n) bump(b); prev[k] = n; return el('a', { class: 'stat', href: to, style: 'text-decoration:none;color:inherit' }, b, el('span', { text: label })); };
  async function load() {
    const [s, t, a, m] = await Promise.all([api('GET', '/stats'), api('GET', `/timeseries?days=${days}&tz=${tz()}`), api('GET', '/activity'), api('GET', '/summary')]);
    if (!alive()) return;
    stats.replaceChildren(...stagger([card('nr', s.newReports, '新着の報告', '#/inbox'), card('or', s.openReports, '対応中の報告', '#/inbox'), card('pl', s.players, 'プレイヤー数', '#/players'), card('ac', s.active24h, '24時間以内のアクセス', '#/players'), card('bn', s.banned, '現在 BAN 中', '#/players'), card('pg', s.pendingGifts, '受け取り待ちのプレゼント', '#/gifts'), card('cg', s.claimedGifts, '受け取り済みのプレゼント', '#/gifts')]));
    sum.replaceChildren(summaryCard(m));
    const sr = t.series || {};
    const total = (k) => (sr[k] || []).reduce((x, p) => x + p.n, 0);
    charts.replaceChildren(
      el('div', { class: 'card anim-fade-up' }, el('h2', { text: `報告の数（日別・直近 ${days} 日 / 合計 ${total('reports')}）` }), sr.reports ? renderBars(sr.reports, { color: COLORS.reports, label: '日別の報告数' }) : null),
      el('div', { class: 'card anim-fade-up', style: 'animation-delay:60ms' }, el('h2', { text: '推移（新規プレイヤー・BAN・プレゼント）' }),
        el('div', { class: 'legend' }, ...['players', 'bans', 'gifts'].map((k) => el('span', {}, el('i', { style: `background:${COLORS[k]}` }), `${NAMES[k]} ${total(k)}`))),
        sr.players ? renderLines(['players', 'bans', 'gifts'].map((k) => ({ label: NAMES[k], color: COLORS[k], points: sr[k] }))) : null));
    feed.replaceChildren(el('div', { class: 'card' }, el('h2', { text: '直近の出来事' }), ...(a.items?.length ? stagger(a.items.map((x) => el('a', { class: 'feed', href: href(x) }, el('span', { text: ICON[x.type] }), el('span', { class: 'grow', text: kindText(x) }), el('small', { class: 'muted', text: fmt(x.at) })))) : [el('p', { class: 'muted', text: 'まだ出来事はありません' })])));
  }
  const draw = () => chips.replaceChildren(...[7, 14, 30].map((d) => el('button', { type: 'button', class: 'chip' + (d === days ? ' on' : ''), text: `${d} 日`, onclick: async () => { days = d; sessionStorage.setItem('nr-dash-days', String(d)); draw(); await load(); } })));
  draw();
  view.append(el('h1', { text: 'ダッシュボード' }), stats, sum, el('div', { class: 'row', style: 'margin:12px 0 8px' }, el('span', { class: 'muted', text: '集計期間' }), chips), charts, feed,
    el('p', { class: 'muted', text: '個人情報（連絡先など）は必要なときだけ見て、不要になった報告は削除してください。解決済みの報告は 90 日後に自動で消えます。この画面は 30 秒ごとに自動で更新されます。' }));
  view.append(spinner()); await load(); view.querySelector('.loading')?.remove();
  view.__refresh = load;
}
