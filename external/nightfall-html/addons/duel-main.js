// 対戦の配線: 攻撃の始まりを見つけて、近くの「殴れる印」の人を狙い、サーバーに当たりを送る。結果（称号・報酬）はサーバーの返事のまま表示する
// 自分が倒されたときは、位置送信の返事の知らせを出すだけ（遊びは止めない）
import { pickTarget, risingEdge, canFire, loadTitles, loadKills, titleStage, nextStage, titleName, hitText, killLines, TIER_ORDER } from './duel-core.js';

const KEY = 'nr-duel-titles', KEY_K = 'nr-duel-kills';
export function createDuel({ G, X, getOnline, getOthers, doc, win, storage, congrats = () => {}, enabled = () => true }) {
  let prev = false, last = -1e9, busy = false, titles = loadTitles(storage.getItem(KEY)), kills = loadKills(storage.getItem(KEY_K)), lastHitToast = 0, synced = false;
  const save = () => { try { storage.setItem(KEY, JSON.stringify(titles)); storage.setItem(KEY_K, JSON.stringify(kills)); } catch { /* 容量いっぱいでも遊びは止めない */ } };
  const client = () => { const o = getOnline && getOnline(); return o && o.enabled && o.online.hasCreds() ? o : null; };
  const addTitle = (t) => { if (!titles.includes(t)) { titles = TIER_ORDER.filter((x) => x === t || titles.includes(x)); save(); } };
  async function syncTitles() {   // 端末を変えても称号が戻るよう、サーバーの記録で上書きする（増えるだけ）
    const o = client(); if (!o) return; const r = await o.online.call('GET', '/api/me'); if (r && r.ok && Array.isArray(r.titles)) { for (const t of r.titles) { addTitle(t.tier); kills[t.tier] = Math.max(kills[t.tier] || 0, Number(t.kills) || 1); } save(); synced = true; }
  }
  async function fire() {
    const o = client(); if (!o || busy) return;
    let w = null; try { w = X.weaponNow(); } catch { w = null; } if (!w || !w.type) return;
    const P = G.player.p, t = pickTarget(getOthers(), { x: P.x, y: P.y, z: P.z }, G.player.yaw || 0, w.kind); if (!t) return;
    busy = true; last = win.performance.now();
    try {
      const r = await o.online.call('POST', '/api/duel/hit', { target: t.id, weapon: w.type });
      if (!r || !r.ok || !r.hit) return;
      if (!r.killed) { const now = win.performance.now(); if (now - lastHitToast > 1200) { lastHitToast = now; G.toast(hitText(r)); } return; }
      if (r.title) { addTitle(r.title.tier); kills[r.title.tier] = Math.max(kills[r.title.tier] || 0, r.title.kills || 1); save(); }
      congrats({ title: r.title && r.title.stageUp ? r.title.name : '', name: r.target, lines: killLines(r) });
      if (r.prize && r.prize.giftId && o.claimGift) {   // 報酬の武器は、その場で持ち物へ
        const c = await o.claimGift({ id: r.prize.giftId, item: { type: r.prize.type } });
        G.toast(c && c.ok ? `${r.prize.name} を手に入れた！` : c && c.error === 'bag_full' ? '持ち物がいっぱいです。空けてから、オンラインのプレゼントで受け取れます' : `${r.prize.name} はあとで受け取れます（オンラインのプレゼント）`);
        if (o.poll) o.poll();
      }
    } finally { busy = false; }
  }
  return {
    tick() {
      if (!enabled()) { prev = false; return; }
      let sw = false; try { sw = !!X.swinging(); } catch { sw = false; }
      if (risingEdge(prev, sw) && canFire(win.performance.now(), last)) fire().catch(() => { busy = false; });
      prev = sw; if (!synced && client() && win.performance.now() > 4000) { synced = true; syncTitles().catch(() => { synced = false; }); }
    },
    onPresence(r) { if (r && r.me && r.me.notify) G.toast(`${r.me.notify}…数秒で戻ります`); },
    titles: () => titles.slice(),
    titlesHtml: () => `<h2>称号（階級つきの人を倒す。1 回・10 回・50 回で上がる）</h2>` + TIER_ORDER.map((t) => { const k = kills[t] || 0, st = titleStage(k), nx = nextStage(k);
      return `<div class="row"><b class="${st ? 'on2' : ''}">${st ? '★ ' : ''}${titleName(t, Math.max(1, st))}</b><i>${st ? `${k} 回${nx ? `（あと ${nx}）` : '（最高）'}` : '未獲得'}</i></div>`; }).join(''),
    kills: () => ({ ...kills }),
    fire, syncTitles,
  };
}
