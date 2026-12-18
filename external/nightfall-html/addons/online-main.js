// オンライン機能の組み立て。接続先が空なら何もしない（ゲームは今までどおり）
import { apiFromEnv, createOnline, createClock, KEY } from './online-core.js';
import { grantWeapon, createPending, BAG_LIMIT } from './online-gift.js';
import { createBanGuard } from './online-ban.js';
import { createOnlineUi } from './online-ui.js';

const POLL_MS = 5 * 60 * 1000;
const INBOX_KEY = 'nr-online-inbox';

export function createOnlineClient({ G, win, doc, storage, fetchFn, config, version = 'html-1' }) {
  const api = apiFromEnv(config, win.location.search, win.location.hostname);
  if (!api) return { enabled: false };
  const clock = createClock();
  const online = createOnline({ api, fetchFn, storage, clock });
  const pending = createPending(storage, KEY.pending);
  const guard = createBanGuard({ doc, G, clock });
  const history = {
    list() { try { const v = JSON.parse(storage.getItem(INBOX_KEY) || '[]'); return Array.isArray(v) ? v : []; } catch { return []; } },
    add(m) { const l = history.list().filter((x) => x.id !== m.id); l.unshift(m); try { storage.setItem(INBOX_KEY, JSON.stringify(l.slice(0, 20))); } catch { /* 無視 */ } },
  };
  const bagFull = () => G.gear.data().weapons.length >= BAG_LIMIT;
  // 診断情報は「同意のチェックを入れたとき」だけ送る。個人を特定するものは入れない
  const diagnostics = () => ({ ver: version, vw: win.innerWidth, vh: win.innerHeight, dpr: win.devicePixelRatio || 1, touch: 'ontouchstart' in win, lv: G.level ? G.level.lv : null, ua: String(win.navigator.userAgent || '').slice(0, 160) });

  // サーバーで受け取り → 持ち物へ。持ち物がいっぱいなら先に断る（受け取り済みにしてから失うのを防ぐ）
  async function claimGift(g) {
    if (g.local) {   // 引換コード: サーバー側は引き換え済み。入れられなければ端末に残して次回再挑戦
      const r = grantWeapon(G, g.item);
      if (!r.ok) pending.add(g.item);
      return { ...r, name: g.item.name };
    }
    if (bagFull()) return { ok: false, error: 'bag_full' };
    const s = await online.claim(g.id);
    if (!s.ok) return { ok: false, error: s.error };
    const r = grantWeapon(G, s.item);
    if (!r.ok) pending.add(s.item);   // サーバー側は受け取り済み。端末の待ち行列から後で入れる
    return r.ok ? { ok: true, name: s.item.name } : { ok: false, error: r.error === 'unknown_weapon' ? 'unknown_weapon' : 'later', name: s.item.name };
  }
  const ui = createOnlineUi({ doc, online, claimGift, diagnostics, history });

  function flushPending() {
    const keep = [];
    for (const it of pending.list()) { if (bagFull() || !grantWeapon(G, it).ok) keep.push(it); }
    if (keep.length !== pending.list().length) pending.replace(keep);
  }
  async function poll() {
    const r = await online.refresh();
    guard.set(r.ban);
    if (r.ok) { ui.setState(r); flushPending(); if (win.__nrLive) win.__nrLive.set(r.live); }
  }
  // BAN の表示はキャッシュから即時に出す（オフラインで起動しても止まる）
  guard.set(online.cachedBan());
  const mount = (n = 0) => { const host = doc.getElementById('options'); if (host) { ui.mountButton(host); ui.mountCodeButton(host); } else if (n < 20) win.setTimeout(() => mount(n + 1), 500); };
  mount();
  poll();
  win.setInterval(poll, POLL_MS);
  doc.addEventListener('visibilitychange', () => { if (!doc.hidden) poll(); });
  return { enabled: true, api, online, ui, guard, poll, claimGift, pending };
}

// 設定ファイル（release/online-config.json）を読んでから起動。読めない・空なら機能オフ
export async function startOnline(ctx) {
  let config = {};
  try { const r = await ctx.fetchFn('online-config.json', { cache: 'no-store' }); if (r.ok) config = await r.json(); } catch { /* 無し = オフ */ }
  return createOnlineClient({ ...ctx, config });
}
