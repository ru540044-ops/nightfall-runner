// オンライン表示: 自分の位置を送り、近くの人を受け取る（2 秒ごとのポーリング）。見えるだけ。勝敗・報酬には使わない
import { json, fail } from '../../../shared/http.js';
import { validatePresence, pickNearby, PRESENCE } from '../../../shared/tiers.js';
import { powersOf } from '../../../shared/powers.js';

export async function postPresence(auth, env, now, body) {
  const v = validatePresence(body); if (!v.ok) return fail(400, v.error);
  const p = v.value, { player } = auth;
  await env.DB.prepare(`INSERT INTO presence(player_id,name,tier,x,y,z,yaw,ride,deep,say,say_at,updated_at,duel) VALUES(?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11,?12,?13)
    ON CONFLICT(player_id) DO UPDATE SET name=excluded.name, tier=excluded.tier, duel=excluded.duel, x=excluded.x, y=excluded.y, z=excluded.z, yaw=excluded.yaw, ride=excluded.ride, deep=excluded.deep,
      say=CASE WHEN excluded.say IS NULL THEN presence.say ELSE excluded.say END, say_at=CASE WHEN excluded.say IS NULL THEN presence.say_at ELSE excluded.say_at END, updated_at=excluded.updated_at`)
    .bind(player.id, player.name || '', player.tier || null, p.x, p.y, p.z, p.yaw, p.ride, p.deep, p.say, p.say === null ? null : now, now, player.tier && player.duel_on ? 1 : 0).run();
  const rows = await env.DB.prepare('SELECT p.*, d.down_until FROM presence p LEFT JOIN duel_state d ON d.player_id=p.player_id WHERE p.updated_at>? AND p.player_id<>? ORDER BY p.updated_at DESC LIMIT 200').bind(now - PRESENCE.freshMs, player.id).all();
  const st = await env.DB.prepare('SELECT down_until, notify FROM duel_state WHERE player_id=?').bind(player.id).first();
  if (st && st.notify) await env.DB.prepare('UPDATE duel_state SET notify=NULL WHERE player_id=?').bind(player.id).run();   // 知らせは 1 回だけ
  return json({ ok: true, now, others: pickNearby(rows.results, { id: player.id, x: p.x, z: p.z, deep: p.deep }, now), me: { tier: player.tier || null, powers: powersOf(player.tier), downUntil: st && st.down_until > now ? st.down_until : 0, notify: st ? st.notify || null : null } });
}
