// 管理者の入口: 階級を聞く → CMD のボタンを出す → 階級の服を着せる。階級のない人には、何も出ない
import { createAct } from './act.js';
import { createEvents } from './events.js';
import { createExtra } from './extra.js';
import { createSnsAct } from './act-sns.js';
import { createInfo } from './info.js';
import { apiOf, createLink } from './link.js';
import { createPanel } from './panel.js';
import { createPower } from './power.js';
import { NAMES, bodyOf, formal, rankOf } from './tiers.js';

export function createAdmin(X, P) {
  const { save, hud, sound, G } = X, robe = { who: '', top: null, low: null, hair: null, tier: '' }, ask = async () => { try { return apiOf(await (await fetch('../online-config.json')).json(), location.search, location.hostname); } catch { return apiOf(null, location.search, location.hostname); } };
  const link = createLink({ api: ask(), fetchFn: (...a) => fetch(...a), storage: { getItem: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, setItem: (k, v) => localStorage.setItem(k, v) } }), root = document.getElementById('ui'), A = createAct(X, P), power = createPower(X, P), events = createEvents(X, P), view = createInfo(root, X), panel = createPanel(root, { link, A, save, keep: () => X.keep(), blip: (ok) => sound.blip(ok ? 1 : 0), say: hud.say }); let was = null;
  Object.assign(A, createExtra(X, P, { A, S: power, E: events, V: view }), createSnsAct(X, P));
  { const pick = X.map.onPick, ui = P.atlas.ui, go = ui.go, fly = (x, z, n) => { X.map.toggle(false); try { hud.say(A.warp(x, z, n), 2.5); } catch (e) { hud.say(e.message, 3); } }; X.map.onPick = (x, z) => (power.pick ? fly(x, z, '地図の所') : pick(x, z)); ui.go = (q) => (power.pick ? fly(q.x, q.z, q.name) : go(q)); }   // 「地図を押した所へ飛ぶ」
  link.onChange = () => { panel.show(); if (was && !link.tier) A.reset(); robe.tier = link.tier || ''; if (robe.tier) { robe.top = robe.low = bodyOf(robe.tier); if (save.coat === undefined) save.coat = 1; } if (link.tier && link.tier !== was) hud.say(`${NAMES[link.tier]} として入りました。「CMD」で、管理者のコマンドが使えます。`, 6); was = link.tier; }; link.ask();
  const copy = async () => { try { await navigator.clipboard.writeText(link.id); hud.say('ID をコピーしました。', 2.5); } catch { hud.say(link.id, 9); } };
  return {
    link, panel, A, power, events, step(dt) { events.step(dt); view.step(); }, get rank() { return rankOf(link.tier); }, get open() { return panel.open; },
    /** いま着ている階級の服。脱いでいる時・試着中・覆面の時は null */
    robe() { if (!robe.tier || !save.coat || G.trying || P.heist.mask) return null; const f = formal(save.who); robe.who = G.people.kinds.get(f)?.ready ? f : save.who; robe.hair = save.wear.hair || null; return robe; },
    /** 設定の画面の 1 行 */
    rows(page) {
      const none = !link.joined, sub = none ? '管理サイトで階級をもらう時に使います' : link.state === 'ban' ? 'いまは BAN 中です' : link.state === 'on' ? '' : 'つながりません';
      return [{ t: 'オンラインの ID', sub, note: link.tier ? NAMES[link.tier] : none ? 'まだ無い' : '階級なし', f: page(() => ({ title: 'オンラインの ID', text: none ? '番号だけの ID を作ります。名前やメールは送りません。ゾンビのゲームと同じ ID になります。' : `${link.id}\n${link.tier ? NAMES[link.tier] : '階級なし'}`, rows: link.joined ? [{ t: 'ID をコピーする', sub: '管理サイトの「プレイヤー」で、この ID に階級を付けます', f: copy }, { t: '階級を読み直す', f: async () => { await link.ask(); hud.say(link.state === 'on' ? `いまの階級: ${link.tier ? NAMES[link.tier] : 'なし'}` : 'つながりませんでした。', 3); X.phone.draw?.(); } }, ...(link.tier ? [{ t: '階級の服を着る', on: !!save.coat, note: save.coat ? 'オン' : 'オフ', f: () => { save.coat = save.coat ? 0 : 1; } }] : [])] : [{ t: 'ID を作る', f: async () => { await link.join(); hud.say(link.joined ? 'ID ができました。' : 'つながりませんでした。', 3); X.phone.draw?.(); } }] })) }];
    },
  };
}
