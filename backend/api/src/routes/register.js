import { json, fail, readJson } from '../../../shared/http.js';
import { newId, newToken, sha256Hex } from '../../../shared/crypto.js';
import { validateRegister } from '../../../shared/validate.js';
import { LIMITS } from '../../../shared/limits.js';
import { hit } from '../../../shared/db.js';

export async function register(request, env, now) {
  // 連続登録の防止。IP は保存せず、1 日ごとに変わるソルト付きハッシュを「1 時間だけ」回数制限に使う
  const ip = request.headers.get('cf-connecting-ip') || 'local';
  const day = new Date(now).toISOString().slice(0, 10);
  if (!(await hit(env.DB, 'register', (await sha256Hex(`${day}|${ip}`)).slice(0, 24), LIMITS.registerPerHour, 3600, now))) return fail(429, 'rate_limited');
  const body = await readJson(request, 2000);
  if (body.error) return fail(400, body.error);
  const v = validateRegister(body.value);
  const id = newId(), token = newToken();
  await env.DB.prepare('INSERT INTO players(id,token_hash,name,first_seen,last_seen) VALUES(?,?,?,?,?)').bind(id, await sha256Hex(token), v.value.name, now, now).run();
  return json({ ok: true, id, token }, 201);
}
