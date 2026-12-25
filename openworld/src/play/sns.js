// SNS「hitokoma」を街とつなぐ: 写真を撮る・投稿する・お知らせ・街で起きたこと。写真は端末の中だけに保存する
import { placeOf } from '../core/place.js';
import { BRANDS } from '../world/shop/brands.js';
import { createFeed, freshSns } from '../sns/feed.js';
import { scoreOf } from '../sns/fame.js';
import { phoneOf, nameOf } from './devices.js';
import { chicOf } from './goods.js';
import { createSnsUi } from '../ui/sns.js';
import { buzzOf } from './live-grow.js';
import { createCircle, isGroup } from '../sns/circle.js';
import { addBad, burnOf, coolBad, stirUp } from '../sns/trend.js';
import { createInvites } from './invites.js';
import { SCENE } from '../sns/lines-scene.js';
import { scenesOf } from './live-chat.js';

const KEY = 'ow-sns-v1', POSE = ['idle', 'wave', 'talk', 'listen', 'bow'];
export function createSns(X, P) {
  let ui = null;
  const { G, save, hud, clock, sound, studio, finder } = X, S = (save.sns = { ...freshSns(), time: 0, ...save.sns }); let photos = {}, quiet = 0, land = '', pose = 0; try { photos = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { photos = {}; }
  const W = { now: () => S.time, land: () => G.land.base, hour: () => clock.hour, rain: () => clock.w.rain, friends: () => save.friends, day: () => clock.day, burn: () => burnOf(S, save.live.heat) }, F = createFeed(S, W), circle = createCircle(S, W), invites = createInvites(X, P, circle, S), cache = new Map(), night = () => (clock.hour < 5.6 || clock.hour > 18.6 ? 1 : 0);
  /** 写った時のようす（コメントを合わせる） */
  const seen = () => (P.stream ? scenesOf(P.stream.sense.look({ v: 0, t: 0, self: !!G.lens?.self })).filter(([k]) => SCENE.jp[k]).sort((a, b) => b[1] - a[1]).map((q) => q[0]) : []);
  const store = () => { for (let k = 0; k < 6; k++) try { localStorage.setItem(KEY, JSON.stringify(photos)); return true; } catch { const old = Object.keys(photos).sort((a, b) => a - b)[0]; if (!old) return false; delete photos[old]; } return false; };
  const drop = (id) => { delete photos[id]; X.clips.shelf.drop(id); };
  const keep = (id, make) => { let v = cache.get(id); if (v) { cache.delete(id); cache.set(id, v); return v; } v = make(); cache.set(id, v); v.then((u) => { if (!u) cache.delete(id); }); if (cache.size > 90) cache.delete(cache.keys().next().value); return v; }, body = (id) => (id === 'me' ? { kind: save.who, look: { top: save.wear.top, low: save.wear.low, hair: save.wear.hair } } : F.known(id));
  const near = () => (P.store.id || (G.room ? '' : P.store.doors.find((d) => Math.hypot(d.x - G.me.x, d.z - G.me.z) < 24)?.id) || ''), here = () => (P.store.id ? BRANDS[P.store.id].name : P.flight.stage === 'fly' || P.flight.stage === 'cabin' ? '飛行機の中' : P.flight.stage === 'lounge' ? '空港のラウンジ' : G.room ? (P.flight.on ? G.land.air.name : 'おうち') : near() ? BRANDS[near()].name + 'の前' : placeOf(G.land, G.me).split('・').pop());
  const N = {
    /** スマホの画面 */
    page() { ui ||= createSnsUi(N); N.open = true; ui.draw(); return { el: ui.el, back: () => ui.back(), stop: () => { N.open = false; ui.stop(); studio.clear(); } }; }, shot() { X.phone.toggle(false); N.camera(); }, save: (u) => X.savePhoto(u),
    F, S, chic: () => chicOf(save), open: false, photo: (id) => photos[id] || null, me: () => ({ id: 'me', name: S.name, at: S.at, fans: S.fans, ok: !!S.ok }), invites, burn: W.burn, land: W.land, day: W.day, yen: (v) => P.$(v), send: (id, t) => (isGroup(id) ? circle.send(id, t) : F.send(id, t)),
    /** 投稿の写真・顔の写真（1 度撮ったら、とっておく） */
    pic(q) { if (q.clip) return X.clips.shelf.get(q.img).then((f) => f || photos[q.img] || null); if (q.img) return Promise.resolve(photos[q.img] || null); const s = q.shot, p = s.who ? body(s.who) : null; return keep(q.id, () => studio.ask(s.k === 'poster' ? { k: 'poster', n: s.n } : s.k === 'clip' ? { k: 'clip', what: s.what, dish: s.dish, p, seed: s.seed, w: 270, h: 480 } : { k: s.k, dish: s.what, item: s.k === 'item' ? s.what : null, p, seed: s.seed })); },
    face(id) { const p = body(id); if (!p) return Promise.resolve(null); if (p.brand) return keep('face:' + id, () => studio.ask({ k: 'poster', part: 'e', n: p.art })); return p.kind ? keep('face:' + id + (id === 'me' ? JSON.stringify(p.look) + p.kind : ''), () => studio.ask({ k: 'face', p, seed: (p.at || 'me').length / 24, w: 132, h: 132 }, true)) : Promise.resolve(null); },
    /** カメラを開く */
    camera() {
      if (save.dev.batt <= 0) return hud.say('電話の電池が切れています。家か車で充電すると、また撮れます。', 3.5); if (P.bathing.on) return hud.say('お風呂では、撮影できません。', 3); if (G.mode === 'fly' || G.dialog.open) return; const D = phoneOf(save), first = G.cam.first, walk = G.mode === 'walk'; pose = 0;
      finder.show({ zoom: D.zoom, self: walk, name: nameOf(save.dev.phone), onLens(l) { G.lens = { ...l }; if (walk) { G.cam.first = !l.self; if (l.self) { G.me.play(POSE[pose], 1e6); G.cam.pitch = 0; } else if (!G.seat) G.me.act = null; } G.cam.snap(); }, onPose() { pose = (pose + 1) % POSE.length; G.me.play(POSE[pose], 1e6); },
        async onShot() { sound.shutter(); P.sns.event('photo'); const self = !!G.lens.self, kind = self ? 'self' : P.flight.on && G.room ? (X.prop.on ? 'food' : 'plane') : G.room ? 'home' : night() ? 'night' : G.rides.some((r) => Math.hypot(r.x - G.me.x, r.z - G.me.z) < 9) ? 'car' : 'city', place = here(), brand = near(), k = Math.min(1.6, D.px), s = await studio.now(Math.round(720 * k), Math.round(900 * k), D.cam < 3 ? (night() ? 2 : 0.5) * (3 - D.cam) : 0); return { ...s, kind, place, brand, sc: seen(), score: scoreOf({ cam: D.cam, chic: chicOf(save), night: night(), self, fresh: !S.places.includes(place), hour: clock.hour, kind }) }; },
        onClose() { if (G.lens?.self) G.me.yaw = G.cam.yaw + Math.PI; G.lens = null; if (!G.seat) { G.me.act = null; G.cam.first = G.room && P.flight.on && P.flight.stage !== 'gate' && P.flight.stage !== 'lounge' ? true : first; } G.cam.snap(); }, tags: () => [...F.trends().slice(0, 2).map((t) => t.tag), '#' + here().replace(/[・の\s].*$/, ''), ...(clock.hour > 16 && clock.hour < 19 ? ['#夕焼け'] : night() ? ['#夜の街'] : ['#いい天気'].filter(() => clock.w.rain < 0.3)), ...(clock.w.rain > 0.4 ? ['#雨の日'] : []), '#今日の 1 枚'].map((t) => t.replace(/ /g, '')), onPost: (s, t) => N.post(s, t), onStory: (s, t) => { N.start(); F.story(s.small, t); hud.say('ストーリーにのせました。24 時間で消えます。', 3); }, onSave: (url) => X.savePhoto(url),
        /** 今から 3 秒の動画 */ async onRec() { const C = X.clips; C.roll(true); await new Promise((ok) => setTimeout(ok, 3150)); const f = await C.cut(0); C.roll(false); return f; }, onClip: (f, t) => N.clip(f, t), onFail: () => hud.say('今は、動画を撮れませんでした。もう一度どうぞ。', 3) });
    },
    /** 動画をのせる。o.up = 配信の切り抜きの、盛り上がり */
    clip(frames, text, o = {}) {
      N.start(); const id = S.next; photos[id] = frames[0]; X.clips.shelf.put(id, frames); const { gone } = F.post({ img: id, clip: 1, text, place: here(), kind: 'clip', sc: seen(), score: Math.min(100, Math.round(o.up ? 50 + o.up * 90 : 34 + phoneOf(save).cam * 8)) }); for (const g of gone) drop(g);
      const old = S.posts.filter((q) => q.clip)[8]; if (old) { old.clip = 0; X.clips.shelf.drop(old.img); } store(); if (o.up) { const n = buzzOf(save.live, o.up, S.fans); save.live.buzz = Math.min(6000, (save.live.buzz || 0) + n); hud.say(`切り抜きをのせました！ 次の配信に、${Math.round(n)} 人くらい見に来そうです。`, 4); } else hud.say('動画をのせました！ 「hitokoma」のショートで見られます。', 3.5); sound.blip(1); return true;
    },
    /** 文だけの投稿・アンケート */
    say(text, poll = null) { N.start(); F.post({ img: null, card: 1, text, kind: 'talk', poll, score: Math.min(62, 26 + text.length * 0.4 + (poll ? 12 : 0)) }); sound.blip(1); },
    /** あやまる投稿。配信の炎上も、少し下がる */
    sorry() { const k = F.sorry(clock.day, 'このたびは、ご迷惑をおかけして、本当に申し訳ありませんでした。これからは、気をつけます。'); if (!k) return false; save.live.heat = Math.max(0, save.live.heat - 14 * k); X.keep(); return true; },
    start(name = '', at = '') { if (S.on) return; const tail = String(Math.floor(Math.random() * 9000) + 1000); if (!F.list.length) F.fill(); F.join(name.trim().slice(0, 16) || 'わたし', at.trim().toLowerCase().replace(/[^a-z0-9._]/g, '').slice(0, 20) || 'hoshi_' + tail); },
    post(s, text) { N.start(); const id = S.next; photos[id] = s.small; const { paid, gone } = F.post({ img: id, text, place: s.place, kind: s.kind, sc: s.sc || seen(), score: s.score, brand: s.brand }); for (const g of gone) drop(g); store(); if (paid) P.earn(paid, 'お店からの報酬'); else hud.say('投稿しました！ 「hitokoma」のアプリで、反応を見られます。', 3.5); sound.blip(1); }, erase(id) { const i = F.erase(id); if (i) { drop(i); store(); } },
    event(k) { F.event(k); addBad(S, k); stirUp(S, k, G.land.base, S.time); }, badge: () => (S.unread > 0 ? Math.min(99, S.unread) : ''),
    /** 国が変わった時・初めて開いた時 */
    fresh() { if (land === G.land.base && F.list.length) return; land = G.land.base; studio.clear(); F.fill(); },
    step(dt, hours) { quiet -= dt; if (hours > 0) { S.time += hours; coolBad(S, hours); } if (!S.on) return; invites.step(dt, Math.max(0, hours)); if (land !== G.land.base && F.list.length) N.fresh(); F.step(Math.max(0, hours), N.open); }, day() { const pay = F.day(); if (pay) { save.yen += pay; P.after2(18, () => hud.say(`［hitokoma］広告の収入が、${P.$(pay)} 入りました。`, 4)); } },
  };
  F.onTell = (k, who, text) => { if (N.open) return N.onNote?.(); if (quiet > 0 || save.dev.batt <= 0 || G.mode === 'fly') return; quiet = 40; const p = F.known(who); hud.say(`［hitokoma］${p ? p.name : ''}${text}`, 3.5); sound.blip(1); }; return N;
}
