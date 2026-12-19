// 階級つきプレイヤーとの対戦。位置は presence の表（端末の自己申告）を使い、距離・間隔・体力・称号・報酬はここで決める
import { json, fail } from '../../../shared/http.js';
import { DUEL, judgeHit, applyHit, canPrize, pickPrize, titleName, titleStage, weaponOf } from '../../../shared/duel.js';
import { validateItem } from '../../../shared/gift-state.js';
import { TIER_NAMES } from '../../../shared/tiers.js';

const isBanned = (p, now) => !!p.banned && (p.banned_until == null || p.banned_until > now);
export async function postDuelHit(auth, env, now, body, rnd = Math.random) {
  const prefix = body && typeof body.target === 'string' && /^[0-9a-f]{8}$/.test(body.target) ? body.target : null;
  if (!prefix || !weaponOf(body.weapon)) return fail(400, 'bad_request');
  const me = auth.player, db = env.DB;
  const att = await db.prepare('SELECT * FROM presence WHERE player_id=?').bind(me.id).first();
  if (!att) return json({ ok: true, hit: false, reason: 'no_presence' });
  const cands = await db.prepare("SELECT * FROM presence WHERE player_id LIKE ?||'%' AND player_id<>? AND updated_at>? LIMIT 6").bind(prefix, me.id, now - DUEL.freshMs).all();
  const tgt = cands.results.sort((a, b) => Math.hypot(a.x - att.x, a.z - att.z) - Math.hypot(b.x - att.x, b.z - att.z))[0];
  if (!tgt) return json({ ok: true, hit: false, reason: 'target_gone' });
  const [tp, state, last] = await Promise.all([
    db.prepare('SELECT id, name, tier, duel_on, banned, banned_until FROM players WHERE id=?').bind(tgt.player_id).first(),
    db.prepare('SELECT * FROM duel_state WHERE player_id=?').bind(tgt.player_id).first(),
    db.prepare('SELECT last_at FROM duel_attacker WHERE player_id=?').bind(me.id).first(),
  ]);
  if (tp && isBanned(tp, now)) tp.banned = 1; else if (tp) tp.banned = 0;
  const j = judgeHit({ att, tgt, tgtPlayer: tp, weapon: body.weapon, now, lastAttackAt: last ? last.last_at : 0, state });
  if (!j.ok) return json({ ok: true, hit: false, reason: j.error });
  const r = applyHit(state, tp.tier, j.dmg, now), n = r.next;
  const stmts = [
    db.prepare('INSERT INTO duel_attacker(player_id,last_at) VALUES(?1,?2) ON CONFLICT(player_id) DO UPDATE SET last_at=?2').bind(me.id, now),
    db.prepare('INSERT INTO duel_state(player_id,hp,hit_at,down_until,shield_until) VALUES(?1,?2,?3,?4,?5) ON CONFLICT(player_id) DO UPDATE SET hp=?2,hit_at=?3,down_until=?4,shield_until=?5')
      .bind(tp.id, n.hp, n.hit_at, n.down_until, n.shield_until),
  ];
  const out = { ok: true, hit: true, dmg: j.dmg, hpPct: r.hpPct, killed: r.killed, target: tp.name || '名無し' };
  if (r.killed) {
    const [again, lastPrize, had, prog] = await Promise.all([
      db.prepare('SELECT 1 AS x FROM duel_kills WHERE killer_id=? AND target_id=? AND at>?').bind(me.id, tp.id, now - DUEL.repeatKillMs).first(),
      db.prepare('SELECT MAX(at) AS at FROM duel_kills WHERE killer_id=? AND prize IS NOT NULL').bind(me.id).first(),
      db.prepare('SELECT 1 AS x FROM player_titles WHERE player_id=? AND tier=?').bind(me.id, tp.tier).first(),
      db.prepare('SELECT kills FROM title_progress WHERE player_id=? AND tier=?').bind(me.id, tp.tier).first(),
    ]);
    stmts.push(db.prepare('UPDATE duel_state SET notify=?2 WHERE player_id=?1').bind(tp.id, `${me.name || '名無し'}に倒された`));
    if (!again) {
      let prize = null;
      if (canPrize(tp.tier, lastPrize && lastPrize.at, now)) {
        const item = validateItem({ type: pickPrize(rnd) });
        if (item) { const giftId = crypto.randomUUID(); prize = item; stmts.push(db.prepare("INSERT INTO gifts(id,player_id,report_id,code,item_json,reason,created_at) VALUES(?,?,NULL,NULL,?,?,?)").bind(giftId, me.id, JSON.stringify(item), `${TIER_NAMES[tp.tier]}を倒した報酬`, now)); out.prize = { name: item.name, tierName: item.tierName, type: item.type, giftId }; }
      }
      stmts.push(db.prepare('INSERT INTO duel_kills(id,killer_id,target_id,tier,prize,at) VALUES(?,?,?,?,?,?)').bind(crypto.randomUUID(), me.id, tp.id, tp.tier, prize ? prize.type : null, now));
      stmts.push(db.prepare('INSERT OR IGNORE INTO player_titles(player_id,tier,at) VALUES(?,?,?)').bind(me.id, tp.tier, now));
      const kills = (prog ? prog.kills : had ? 1 : 0) + 1, stage = titleStage(kills), prevStage = titleStage(kills - 1);
      stmts.push(db.prepare('INSERT INTO title_progress(player_id,tier,kills) VALUES(?1,?2,?3) ON CONFLICT(player_id,tier) DO UPDATE SET kills=?3').bind(me.id, tp.tier, kills));
      out.title = { tier: tp.tier, name: titleName(tp.tier, stage), first: !had, stage, kills, stageUp: stage > prevStage };
    } else out.repeat = true;
  }
  await db.batch(stmts);
  return json(out);
}
export const titlesOf = async (db, id) => (await db.prepare('SELECT t.tier AS tier, t.at AS at, COALESCE(p.kills, 1) AS kills FROM player_titles t LEFT JOIN title_progress p ON p.player_id=t.player_id AND p.tier=t.tier WHERE t.player_id=? ORDER BY t.at').bind(id).all())
  .results.map((t) => { const stage = Math.max(1, titleStage(t.kills)); return { tier: t.tier, name: titleName(t.tier, stage), at: t.at, kills: t.kills, stage }; });
