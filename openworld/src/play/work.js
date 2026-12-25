// 仕事の進行: 受ける・目印・残り時間・給料・終わり
import { JOBS, goalOf, startJob, stepJob } from './jobs.js';

const TAG = { deliver: 'お届け', taxi: 'タクシー', race: 'タイムアタック' };
export function createWork(X, P) {
  const { G, save, hud, sound, clock } = X; let job = null, sec = -1;
  const W = {
    get job() { return job; },
    start(kind, from = null) {
      if (G.land.real) return hud.say(`${G.land.name}の仕事は、まだ準備中です。星渡市とサンタルナでは、働けます。`, 5);
      if (job) return hud.say('今の仕事が終わってからにしましょう。'); if (JOBS[kind].car && G.mode !== 'car') return hud.say('この仕事は、車に乗ってから始めます。'); if (P.cops.level) return hud.say('パトカーに追われていて、それどころではありません！');
      const m = G.me; job = startJob(kind, { land: G.land, rnd: Math.random, x: m.x, z: m.z, lv: save.skill[kind] || 0, from }); hud.say(kind === 'race' ? '光る輪を、順番に通ってください！' : job.stage === 'drop' ? `「${job.what}」を、${job.to}まで届けてください。` : kind === 'taxi' ? 'お客さんが待っています。光の柱で止まってください。' : `光の柱で、「${job.what}」を受け取ってください。`, 5); P.pins(); sound.blip(1);
    },
    quit(t = '仕事をやめました。') { if (!job) return; job = null; sec = -1; hud.goal(''); hud.say(t); P.pins(); },
    crash() { if (job) { job.crash++; if (job.kind === 'taxi' && job.stage === 'drop') hud.say('お客さん「もっと安全に！」', 2.5); } },
    step(dt) {
      if (!job) return; const m = G.me, r = G.ride, e = stepJob(job, dt, { x: m.x, y: m.y, z: m.z, v: r ? Math.hypot(r.vx, r.vz) : m.speed || 0, car: !!r }); if (e) {
        if (e.ev === 'fail') { sound.blip(0); return W.quit(e.text); } if (e.ev === 'done') { const j = job; if (j.kind === 'race') P.sns.event('race'); job = null; sec = -1; hud.goal(''); save.skill[j.kind] = (save.skill[j.kind] || 0) + 1; save.stats.jobs++; save.mood = Math.min(100, save.mood + 3); P.earn(e.pay, TAG[j.kind]); hud.say(e.text + (e.tip ? `（チップ ${P.$(e.tip)}）` : ''), 4.5); if (j.kind !== 'race' && !G.ride) G.me.play('bow', 1.4); P.pins(); P.again = { kind: j.kind, t: 12 }; void clock; return; } sound.blip(1); if (e.ev === 'pick') hud.say(e.text, 4.5); P.pins();
      }
      const g = goalOf(job), s = Math.ceil(job.left); if (s !== sec) { sec = s; const d = Math.hypot(g.x - m.x, g.z - m.z); hud.goal(`${TAG[job.kind]}　${job.kind === 'race' ? `${job.i + 1} / ${job.pts.length}　${job.t.toFixed(0)} 秒` : job.stage === 'pick' ? '受け取りへ' : job.kind === 'taxi' ? '行き先へ' : job.to + 'へ'}　あと ${d > 995 ? (d / 1000).toFixed(1) + ' km' : Math.round(d) + ' m'}　${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`); }
    },
    draw(beacon) { if (!job) return; const g = goalOf(job), race = job.kind === 'race'; beacon.add(g.x, 0.1, g.z, race ? 7 : job.kind === 'taxi' ? 3.4 : 1.7, race ? 16 : 38, race ? 0x3fc8ff : 0xffb52e); const n = race && job.pts[job.i + 1]; if (n) beacon.add(n.x, 0.1, n.z, 7, 7, 0x20507a); },
  }; return W;
}
