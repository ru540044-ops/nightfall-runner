import { json, fail } from '../../../shared/http.js';
import { validateGrant } from '../../../shared/validate.js';
import { LIMITS } from '../../../shared/limits.js';
import { makeCode, canRevoke } from '../../../shared/gift-state.js';
import { audit } from '../../../shared/db.js';
import { isId } from '../../../shared/text.js';

const view = (g) => ({ ...g, item: JSON.parse(g.item_json), item_json: undefined });
export async function listGifts(url, env) {
  const st = url.searchParams.get('status');
  const rows = await env.DB.prepare(`SELECT g.id, g.player_id, g.report_id, g.code, g.item_json, g.reason, g.status, g.created_at, g.claimed_at, p.name AS player_name
    FROM gifts g LEFT JOIN players p ON p.id=g.player_id ${['pending', 'claimed', 'revoked'].includes(st) ? 'WHERE g.status=?' : 'WHERE ?'} ORDER BY g.created_at DESC LIMIT ?`)
    .bind(['pending', 'claimed', 'revoked'].includes(st) ? st : 1, LIMITS.listLimit).all();
  return json({ ok: true, items: rows.results.map(view) });
}
// 付与: 報告に紐づけると報告者に自動で届く。code:true なら 1 回限りの引換コードを発行
export async function grant(env, body, now) {
  const v = validateGrant(body);
  if (!v.ok) return fail(400, v.error);
  let playerId = null;
  if (v.value.reportId) {
    const r = await env.DB.prepare('SELECT player_id FROM reports WHERE id=?').bind(v.value.reportId).first();
    if (!r) return fail(404, 'report_not_found');
    playerId = r.player_id;
  } else if (body.playerId) {
    if (!isId(body.playerId) || !(await env.DB.prepare('SELECT 1 FROM players WHERE id=?').bind(body.playerId).first())) return fail(404, 'player_not_found');
    playerId = body.playerId;
  }
  const wantCode = body.code === true;
  if (!playerId && !wantCode) return fail(400, 'target_required');
  const code = wantCode ? makeCode(crypto.getRandomValues(new Uint8Array(12))) : null;
  if (wantCode) playerId = null;   // コードは誰でも 1 回だけ引き換えられる
  const id = crypto.randomUUID();
  await env.DB.prepare('INSERT INTO gifts(id,player_id,report_id,code,item_json,reason,created_at) VALUES(?,?,?,?,?,?,?)').bind(id, playerId, v.value.reportId, code, JSON.stringify(v.value.item), v.value.reason, now).run();
  await audit(env.DB, 'gift_grant', playerId || code || '', `${v.value.item.name} (${v.value.item.tierName})`, now);
  return json({ ok: true, id, code }, 201);
}
export async function revoke(env, id, now) {
  const g = await env.DB.prepare('SELECT status FROM gifts WHERE id=?').bind(id).first();
  if (!g) return fail(404, 'not_found');
  if (!canRevoke(g)) return fail(409, g.status);
  await env.DB.prepare("UPDATE gifts SET status='revoked' WHERE id=? AND status='pending'").bind(id).run();
  await audit(env.DB, 'gift_revoke', id, '', now);
  return json({ ok: true });
}
