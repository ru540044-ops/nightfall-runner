// ゲーム内コマンド（/who /ban /unban）。階級はサーバーの players.tier から読む。端末が送る階級は見ない。
import { json, fail } from '../../../shared/http.js';
import { hit, audit, playerBanStrikes } from '../../../shared/db.js';
import { autoDuration, countStrikes, banUntil, banState, describeDuration, REASONS } from '../../../shared/ban-policy.js';
import { TIER_NAMES } from '../../../shared/tiers.js';
import { canUse, canActOn, parseTarget, resolveDays, validReason, pickByName, isCmd, RATE, ERRORS } from '../../../shared/ingame-cmd.js';

const who = (p) => `${p.name || '名無し'}（${p.id.slice(0, 8)}）`;
const deny = (status, error) => fail(status, error, { message: ERRORS[error] || error });
// 相手を 1 人に決める。ID は先頭一致（複数なら断る）、名前は位置の表の近くの人
async function findTarget(db, me, t, now) {
  if (t.kind === 'id') {
    const rows = (await db.prepare("SELECT id, name, tier, banned, banned_until, ban_reason FROM players WHERE REPLACE(id,'-','') LIKE ?||'%' LIMIT 3").bind(t.prefix).all()).results;
    return rows.length === 1 ? { ok: true, p: rows[0] } : { ok: false, error: rows.length ? 'ambiguous' : 'not_found' };
  }
  const mine = await db.prepare('SELECT x, z FROM presence WHERE player_id=?').bind(me.id).first();
  if (!mine) return { ok: false, error: 'not_found' };
  const rows = (await db.prepare('SELECT player_id, name, x, z, updated_at FROM presence WHERE name=? LIMIT 6').bind(t.name).all()).results;
  const r = pickByName(rows, t.name, { id: me.id, x: mine.x, z: mine.z }, now);
  if (!r.ok) return r;
  return { ok: true, p: await db.prepare('SELECT id, name, tier, banned, banned_until, ban_reason FROM players WHERE id=?').bind(r.id).first() };
}
export async function postCmd(auth, env, now, body) {
  const me = auth.player, cmd = body && typeof body.cmd === 'string' ? body.cmd : '';
  if (!isCmd(cmd)) return deny(400, 'bad_command');
  if (!canUse(me.tier, cmd)) return deny(403, 'forbidden');                       // 階級はサーバーの値
  if (!(await hit(env.DB, 'cmd', me.id, RATE.limit, RATE.windowSec, now))) return deny(429, 'rate_limited');
  const t = parseTarget(body.target); if (!t) return deny(400, 'bad_target');
  const f = await findTarget(env.DB, me, t, now); if (!f.ok) return deny(404, f.error);
  const p = f.p; if (!p) return deny(404, 'not_found');
  if (p.id === me.id) return deny(400, 'self');
  const bs = banState(p, now);
  if (cmd === 'who') {
    const strikes = countStrikes(await playerBanStrikes(env.DB, p.id), now);
    return json({ ok: true, info: { id: p.id, name: p.name || '名無し', tier: p.tier || null, tierName: p.tier ? TIER_NAMES[p.tier] : 'なし', banned: bs.banned, until: bs.until ?? null, reason: bs.reason || '', strikes } });
  }
  if (!canActOn(me.tier, p.tier)) return deny(403, 'not_lower');
  if (cmd === 'unban') {
    if (!bs.banned) return deny(404, 'not_banned');
    await env.DB.batch([
      env.DB.prepare("UPDATE players SET banned=0, banned_until=NULL, ban_reason='' WHERE id=?").bind(p.id),
      env.DB.prepare('INSERT INTO ban_log(id,player_id,action,note,created_at) VALUES(?,?,?,?,?)').bind(crypto.randomUUID(), p.id, 'unban', `ゲーム内 /unban（${who(me)}）`, now),
    ]);
    await audit(env.DB, 'ingame_unban', p.id, `${who(me)}（${TIER_NAMES[me.tier]}）が解除`, now);
    return json({ ok: true, message: `${who(p)} の BAN を解除した` });
  }
  const reason = validReason(body.reason); if (!reason) return deny(400, 'bad_reason');
  const strikes = countStrikes(await playerBanStrikes(env.DB, p.id), now);
  const d = resolveDays(me.tier, body.days, autoDuration({ reason, strikes }).days); if (!d.ok) return deny(400, d.error);
  const label = `${REASONS[reason].label}（ゲーム内 /ban）`;
  await env.DB.batch([
    env.DB.prepare('UPDATE players SET banned=1, banned_until=?, ban_reason=? WHERE id=?').bind(banUntil(d.days, now), label, p.id),
    env.DB.prepare('INSERT INTO ban_log(id,player_id,action,reason,note,days,auto,created_at) VALUES(?,?,?,?,?,?,?,?)')
      .bind(crypto.randomUUID(), p.id, 'ban', reason, `ゲーム内 /ban（${who(me)}）`, d.days, body.days === undefined || body.days === 'auto' ? 1 : 0, now),
  ]);
  await audit(env.DB, 'ingame_ban', p.id, `${who(me)}（${TIER_NAMES[me.tier]}）が ${REASONS[reason].label} ${describeDuration(d.days)}`, now);
  return json({ ok: true, message: `${who(p)} を BAN した（${REASONS[reason].label}・${describeDuration(d.days)}）`, days: d.days, until: banUntil(d.days, now) });
}
