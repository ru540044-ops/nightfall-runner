import { api } from '../api.js';
import { el } from '../ui.js';

export async function dashboard(view) {
  const s = await api('GET', '/stats');
  const card = (n, label, href) => el('a', { class: 'stat', href, style: 'text-decoration:none;color:inherit' }, el('b', { text: String(n ?? '-') }), el('span', { text: label }));
  view.append(el('h1', { text: 'ダッシュボード' }), el('div', { class: 'grid' },
    card(s.newReports, '新着の報告', '#/inbox'), card(s.openReports, '対応中の報告', '#/inbox'),
    card(s.players, 'プレイヤー数', '#/players'), card(s.active24h, '24時間以内のアクセス', '#/players'),
    card(s.banned, '現在 BAN 中', '#/players'), card(s.pendingGifts, '受け取り待ちのプレゼント', '#/gifts'), card(s.claimedGifts, '受け取り済みのプレゼント', '#/gifts')),
  el('p', { class: 'muted', text: '個人情報（連絡先など）は必要なときだけ見て、不要になった報告は削除してください。解決済みの報告は 90 日後に自動で消えます。' }));
}
