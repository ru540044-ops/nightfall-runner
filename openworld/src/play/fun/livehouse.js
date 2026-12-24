// ライブハウス: 夜の演奏を聞く。昼と夕方は、自分がステージに立って歌える（音に合わせてたたく）
import { chartOf, LEVELS, rankOf } from '../chart.js';

const PRICE = 2500, SING = 1000, LIGHT = [0.4, 1.15, 2, 3.1, 3.9];
export function createLive(F) {
  const { X, P, ui, toys } = F, { G, save, sound, hud } = X; let mode = '', t = 0, was = '', cam = 0, jump = 0, moved = false;
  const night = () => X.clock.hour >= 18 || X.clock.hour < 2, stageAct = (on) => { let n = 0; for (const p of F.folk) { if (p.role === 2 && !p.sit) F.play(p, on ? p.base : 'idle2'); if (p.role === 1) F.play(p, on && ++n % 3 ? ['', 'wave', 'dance'][n % 3] : 'idle2'); } };
  const S = {
    get mode() { return mode; }, get t() { return t; },
    ask() { F.open('info'); },
    watch() { if (!night()) return F.talk('月光', '演奏は、夜の 6 時からです。昼は、ステージで歌えますよ。', [{ t: 'わかった' }]); F.talk('月光', '今夜は「ナイトライン」の演奏です。1 ドリンクつき。', [{ t: '聞く', note: P.$(PRICE), f: () => F.pay(PRICE, () => { mode = 'watch'; t = 0; cam = 0; F.begin(S, '月光　ナイトライン', () => { F.stop(); }); was = sound.radio.on?.id || ''; sound.radio.stage('rock', 0.6); stageAct(true); ui.keys([{ t: '手を上げる', f: () => { G.me.play('wave', 1.4); sound.fun.cheer(0.5); jump++; } }, { t: 'おどる', f: () => { G.me.play('dance', 3); jump++; } }, { t: '見る所を変える', f: () => { cam = (cam + 1) % 3; } }]); }) }, { t: 'やめる' }]); },
    sing() { F.talk('月光', 'ステージに立ちますか？ 音に合わせて、たたいてください。うまく歌えると、お客さんがよろこびます。', [...LEVELS.map((L) => ({ t: `歌う（${L.name}）`, note: P.$(SING), f: () => F.pay(SING, () => go(L)) })), { t: 'やめる' }]); },
    near: () => null,
    step(dt) {
      if (!mode) return; t += dt; const [mx, mz] = F.plan.games.mic, beat = Math.sin(t * 6.6); if (mode === 'watch') { if (!moved) { moved = true; F.put(6.5, 9.2, Math.PI); } const C = [[6.5, 1.9, 11.4, 6.5, 1.75, 2.6, 46], [2.2, 1.7, 6.6, 7, 1.7, 2.4, 50], [6.5, 3.4, 14.5, 6.5, 1.5, 3.2, 52]][cam]; F.cam(...C); ui.info(`${Math.max(0, Math.ceil(60 - t))} 秒`); if (t > 60) return done(); } else { F.put(mx, mz - 0.45, 0, F.plan.rise); F.cam(mx + Math.sin(t * 0.4) * 1.6, 2.1, mz + 4.6, mx, 2, mz - 0.6, 48); }
      for (let i = 0; i < 5; i++) { const o = F.at(1.6 + i * 2.45, 4.55, 4.6); toys.put('L' + i, i % 2 ? 'beam1' : 'beam0', o[0], o[1], o[2], 0.5 + Math.sin(t * 1.3 + LIGHT[i]) * 0.45, Math.sin(t * 0.8 + LIGHT[i] * 2) * 0.9, 0, 1 + beat * 0.03); }
    },
    stop() { mode = ''; moved = false; stageAct(false); if (X.rhythm.open) X.rhythm.close(); sound.radio.tune(was); },
  };
  function go(L) { mode = 'sing'; t = 0; F.begin(S, 'ステージ', () => F.stop()); was = sound.radio.on?.id || ''; const st = sound.radio.list.find((q) => q.id === 'house'), { now } = sound.radio.stage('house'); stageAct(true); G.me.play('sing', 1e6); X.rhythm.start(`ライブ　${L.name}`, chartOf(L.id, st.bpm, 1 + Math.floor(Math.random() * 900)), now, (j) => { if (mode !== 'sing') return; if (!j) { F.stop(); return hud.say('歌を、途中でやめました。', 2.5); } const r = rankOf(j.score), tip = Math.round(j.score ** 1.6 * 4); if (tip) P.earn(tip, 'おひねり'); if (j.score >= 60) sound.fun.cheer(); F.end({ key: 'live_' + L.id, score: j.score, shine: j.score / 100, mood: 10 + j.score / 8, hours: 0.3, text: `${r} ランク・${j.score} 点。${j.score >= 80 ? '会場が、大さわぎです！' : j.score >= 60 ? 'あたたかい拍手をもらいました。' : '次は、もっと練習してから…。'}\nおひねり ${P.$(tip)} をもらいました。`, post: `ライブハウスで歌った🎤 ${r} ランク！ #月光`, again: S.sing }); }); }
  function done() { const p = P.pals.pal; if (p && save.friends[p.pal]) P.pals.up(p.pal, 6); F.end({ mood: 22 + Math.min(8, jump), hours: 1.5, shine: 0.7, text: 'さいごの曲が終わって、会場に灯りがつきました。耳が、まだじんじんします。', post: 'ライブ最高だった！！🎸 #月光 #ナイトライン' }); jump = 0; }
  return S;
}
