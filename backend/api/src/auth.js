// プレイヤー認証: X-Player-Id / X-Player-Token。トークンはハッシュで照合する
import { isId, isToken } from '../../shared/text.js';
import { sha256Hex, timingSafeEqual } from '../../shared/crypto.js';
import { expireBan } from '../../shared/db.js';
import { banState } from '../../shared/ban-policy.js';

export async function authPlayer(request, env, now = Date.now()) {
  const id = request.headers.get('x-player-id'), token = request.headers.get('x-player-token');
  if (!isId(id) || !isToken(token)) return null;
  let p = await env.DB.prepare('SELECT * FROM players WHERE id=?').bind(id).first();
  if (!p || !timingSafeEqual(await sha256Hex(token), p.token_hash)) return null;
  p = await expireBan(env.DB, p, now);
  return { player: p, ban: banState(p, now) };
}
