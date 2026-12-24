// 映画館: 映画を選んで、席にすわって見る。灯りが落ちて、スクリーンで短い映画が流れる
import { FILMS, drawFilm, lengthOf } from './films.js';

const PRICE = 1900, CORN = 500, MUSIC = ['lofi', 'house', 'pop'];
export function createCinema(F) {
  const { X, P, ui } = F, { G, save, sound, screen, hud } = X; let film = null, t = 0, lead = 0, corn = false, was = '', with2 = null, ate = 0;
  function start(f, food) { film = f; corn = food; t = 0; lead = 2.2; ate = 0; const p = P.pals.pal; with2 = p && save.friends[p.pal] ? { id: p.pal, ...save.friends[p.pal] } : null; F.begin(S, f.name, () => quit()); const s = F.plan.games.screen, o = F.at(s[0], s[2], s[1]); screen.show(o[0], o[1], o[2], s[3], s[4]); was = sound.radio.on?.id || ''; sound.radio.tune(''); ui.info('まもなく、始まります'); ui.keys([]); const [x, z] = F.plan.seat; F.put(x, z, Math.PI); G.me.play('sit', 1e6); }
  function quit() { F.stop(); hud.say('途中で、席を立ちました。', 2.5); }
  const S = {
    get film() { return film; }, get t() { return t; }, set t(v) { t = v; },
    ask() { const L = FILMS.map((f) => [f, F.X.save.seen?.[f.name]]); F.talk('シネマ銀河', '本日の上映です。席は、まん中を取っておきました。', [...L.map(([f, n]) => ({ t: `${f.name}（${f.sub}）${n ? '　見た' : ''}`, note: P.$(PRICE), f: () => F.talk('シネマ銀河', 'ポップコーンは、いかがですか？', [{ t: 'キャラメル味をください', note: P.$(CORN), f: () => F.pay(PRICE + CORN, () => start(f, true)) }, { t: '映画だけにします', f: () => F.pay(PRICE, () => start(f, false)) }]) })), { t: 'やめる' }]); },
    near: () => null,
    step(dt) {
      if (!film) return; const s = F.plan.games.screen, [x, z] = F.plan.seat; if (lead > 0) { lead -= dt; P.rooms.opt.lit = Math.max(0.05, lead / 2.2); screen.paint(dt, (c, W, H) => { c.fillStyle = '#05060a'; c.fillRect(0, 0, W, H); }); if (lead <= 0) { P.rooms.opt.lit = 0.05; sound.radio.stage(MUSIC[film.p] || 'lofi', 0.2); ui.info(film.sub); } } else { t += dt; let go = true; screen.paint(dt, (c, W, H) => { go = drawFilm(c, W, H, film, t); }); if (t >= lengthOf(film) || !go) return finish(); if (corn && t > ate + 7) { ate = t; save.food = Math.min(100, save.food + 2); } }
      const a = innerWidth / innerHeight, fov = Math.max(33, Math.min(82, (2 * Math.atan(Math.tan(0.47) / a) * 180) / Math.PI)); F.cam(x, 1.62, z - 0.05, s[0], s[2] - 0.15, s[1], fov / (a < 1 ? 1.28 : 1)); F.put(x, z, Math.PI);
    },
    stop() { film = null; screen.hide(); if (P.rooms.opt) P.rooms.opt.lit = 1; sound.radio.tune(was); },
  };
  function finish() { const f = film, seen = (save.seen ||= {}); seen[f.name] = (seen[f.name] || 0) + 1; if (with2) P.pals.up(with2.id, 8); F.end({ mood: f.mood + (corn ? 4 : 0) + (seen[f.name] > 2 ? -10 : 0), hours: 2, hungry: corn ? 0 : 5, shine: 0.6, text: `「${f.name}」を見終わりました。${['胸が、じんとしました。', 'おなかが、すいてきました…。', '帰ったら、ネコをなでたくなりました。'][f.p]}${with2 ? `\n${with2.name}も、とても楽しそうです。` : ''}`, post: `映画「${f.name}」を見た🎬 ${['泣いた…。', '笑いすぎた！', 'ネコがかわいすぎる。'][f.p]} #シネマ銀河`, again: S.ask }); }
  return S;
}
