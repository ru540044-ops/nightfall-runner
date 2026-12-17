import test from 'node:test';
import assert from 'node:assert/strict';
import { LADDER, autoDuration, countStrikes, banState, banUntil, describeDuration, REASONS } from '../shared/ban-policy.js';
import { validateReport, validateMessage, validateBan, validateGrant, validateReportPatch, validateRedeem, validateRegister } from '../shared/validate.js';
import { canClaim, canRevoke, makeCode, validateItem, TIERS } from '../shared/gift-state.js';
import { WEAPONS } from '../shared/weapon-catalog.js';
import { readFileSync } from 'node:fs';
import { extractWeapons } from '../scripts/gen-weapon-catalog.mjs';
import { signSession, verifySession, timingSafeEqual, newToken, newId, sha256Hex } from '../shared/crypto.js';
import { rateKey, windowStart, allowed } from '../shared/rate-limit.js';
import { clean, isId, isToken } from '../shared/text.js';
import { corsHeaders } from '../shared/http.js';

const DAY = 86400000, NOW = 1_800_000_000_000;

test('BAN 期間の自動設計: 回数と重さではしごを上る（最後は無期限）', () => {
  assert.deepEqual(LADDER, [1, 3, 7, 30, null]);
  assert.equal(autoDuration({ reason: 'spam', strikes: 0 }).days, 1);
  assert.equal(autoDuration({ reason: 'spam', strikes: 1 }).days, 3);
  assert.equal(autoDuration({ reason: 'spam', strikes: 2 }).days, 7);
  assert.equal(autoDuration({ reason: 'spam', strikes: 3 }).days, 30);
  assert.equal(autoDuration({ reason: 'spam', strikes: 4 }).days, null);
  assert.equal(autoDuration({ reason: 'abuse', strikes: 0 }).days, 3, '重い違反は 2 段目から');
  assert.equal(autoDuration({ reason: 'exploit', strikes: 0 }).days, 7);
  assert.equal(autoDuration({ reason: 'severe', strikes: 0 }).days, 30);
  assert.equal(autoDuration({ reason: 'severe', strikes: 5 }).days, null, '範囲を超えても壊れない');
  assert.equal(autoDuration({ reason: '未知', strikes: 0 }).days, 1, '未知の理由は最も軽い扱い');
  for (const r of Object.keys(REASONS)) for (let s = 0; s < 8; s++) assert.ok(autoDuration({ reason: r, strikes: s }).step <= LADDER.length);
});
test('回数は 180 日以内の BAN だけ数える（時間がたてば許される）', () => {
  const log = [{ action: 'ban', created_at: NOW - 10 * DAY }, { action: 'unban', created_at: NOW - 5 * DAY }, { action: 'ban', created_at: NOW - 200 * DAY }, { action: 'ban', created_at: NOW - 179 * DAY }];
  assert.equal(countStrikes(log, NOW), 2);
});
test('BAN の状態判定: 期限切れは自動で解除、無期限は残る', () => {
  assert.deepEqual(banState({ banned: 0 }, NOW), { banned: false });
  assert.deepEqual(banState({ banned: 1, banned_until: NOW + 1000, ban_reason: 'x' }, NOW), { banned: true, until: NOW + 1000, reason: 'x' });
  assert.equal(banState({ banned: 1, banned_until: NOW - 1 }, NOW).banned, false);
  assert.equal(banState({ banned: 1, banned_until: null, ban_reason: '' }, NOW).until, null);
  assert.equal(banUntil(7, NOW), NOW + 7 * DAY); assert.equal(banUntil(null, NOW), null);
  assert.equal(describeDuration(null), '無期限'); assert.equal(describeDuration(3), '3日間');
});
test('報告の検証: 種類・長さ・ハニーポット・診断は同意があるときだけ', () => {
  const base = { kind: 'bug', subject: '落ちる', body: '屋上から落ちると固まる' };
  assert.equal(validateReport(base).ok, true);
  assert.equal(validateReport({ ...base, kind: 'x' }).error, 'bad_kind');
  assert.equal(validateReport({ ...base, subject: 'a' }).error, 'subject_required');
  assert.equal(validateReport({ ...base, body: 'abc' }).error, 'body_required');
  assert.equal(validateReport({ ...base, website: 'http://spam' }).error, 'spam');
  assert.equal(validateReport({ ...base, diag: { fps: 30 } }).value.diag, null, '同意なしは捨てる');
  assert.equal(validateReport({ ...base, diag: { fps: 30 }, consent: true }).value.diag, '{"fps":30}');
  assert.equal(validateReport({ ...base, diag: { a: 'x'.repeat(5000) }, consent: true }).error, 'diag_too_large');
  const long = validateReport({ ...base, body: 'あ'.repeat(5000) }).value.body; assert.equal(long.length, 2000);
  assert.equal(clean('a\u0000b\u0007c', 10), 'abc');
});
test('メッセージ・BAN・報告更新・引換コードの検証', () => {
  assert.equal(validateMessage({ title: 'お知らせ', body: '本文' }).value.expiresInDays, null);
  assert.equal(validateMessage({ title: '', body: 'x' }).error, 'title_required');
  assert.equal(validateMessage({ title: 't', body: 'b', expiresInDays: 0 }).error, 'bad_expiry');
  assert.equal(validateBan({ reason: 'spam' }).value.days, 'auto');
  assert.equal(validateBan({ reason: 'spam', duration: 'permanent' }).value.days, null);
  assert.equal(validateBan({ reason: 'spam', duration: 14 }).value.days, 14);
  assert.equal(validateBan({ reason: 'spam', duration: -1 }).error, 'bad_duration');
  assert.equal(validateBan({ reason: 'nope' }).error, 'bad_reason');
  assert.equal(validateReportPatch({ status: 'resolved' }).ok, true);
  assert.equal(validateReportPatch({ status: 'x' }).error, 'bad_status');
  assert.equal(validateReportPatch({}).error, 'nothing_to_update');
  assert.equal(validateRedeem({ code: 'abcd-efgh-jkmn' }).value.code, 'ABCD-EFGH-JKMN');
  assert.equal(validateRedeem({ code: 'zzz' }).error, 'bad_code');
  assert.equal(validateRegister({ name: ' たろう ' }).value.name, 'たろう');
});
test('プレゼント: 武器は強さ 1〜7、受け取りは本人・未受領のときだけ', () => {
  assert.deepEqual(validateItem({ type: 'dragon', name: 'にせ', tier: 1 }), { kind: 'weapon', type: 'dragon', name: '火竜放射器', tier: 7, tierName: '最強', dur: 300 }, '名前・強さは武器表から決める');
  assert.equal(validateItem({ type: 'pipe' }).dur, -1, '耐久∞');
  for (const bad of [{ type: 'nope' }, { type: '__proto__' }, { type: 'constructor' }, { name: '鉄パイプ', tier: 1 }, null, 'pipe']) assert.equal(validateItem(bad), null);
  assert.equal(TIERS.length, 8); assert.ok(Object.keys(WEAPONS).length >= 40);
  assert.equal(validateGrant({ item: { type: 'pipe' }, reportId: 'r1' }).value.reportId, 'r1');
  assert.equal(validateGrant({ item: { type: 'zzz' } }).error, 'bad_item');
  const g = { player_id: 'p1', status: 'pending' };
  assert.equal(canClaim(g, 'p1').ok, true);
  assert.equal(canClaim(g, 'p2').error, 'not_yours');
  assert.equal(canClaim({ ...g, status: 'claimed' }, 'p1').error, 'already_claimed');
  assert.equal(canClaim({ ...g, status: 'revoked' }, 'p1').error, 'revoked');
  assert.equal(canClaim(null, 'p1').error, 'not_found');
  assert.equal(canRevoke(g), true); assert.equal(canRevoke({ status: 'claimed' }), false);
  assert.match(makeCode(crypto.getRandomValues(new Uint8Array(12))), /^[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}$/);
});
test('セッション署名: 改ざん・期限切れ・別の鍵は拒否', async () => {
  const t = await signSession('secret', { role: 'admin' }, 60, NOW);
  assert.equal((await verifySession('secret', t, NOW + 1000)).role, 'admin');
  assert.equal(await verifySession('secret', t, NOW + 61_000), null, '期限切れ');
  assert.equal(await verifySession('other', t, NOW), null, '別の鍵');
  const [b, s] = t.split('.'); assert.equal(await verifySession('secret', `${b}x.${s}`, NOW), null, '本文の改ざん');
  assert.equal(await verifySession('secret', 'garbage', NOW), null); assert.equal(await verifySession('', t, NOW), null);
});
test('トークンと ID の形式・比較', async () => {
  assert.ok(isToken(newToken())); assert.ok(isId(newId())); assert.notEqual(newToken(), newToken());
  assert.equal((await sha256Hex('abc')).length, 64);
  assert.equal(timingSafeEqual('abc', 'abc'), true); assert.equal(timingSafeEqual('abc', 'abd'), false); assert.equal(timingSafeEqual('abc', 'abcd'), false);
  assert.equal(isId('../etc/passwd'), false); assert.equal(isToken('short'), false);
});
test('回数制限のキーはウィンドウごとに変わる', () => {
  assert.equal(windowStart(NOW, 3600) % 3_600_000, 0);
  assert.notEqual(rateKey('report', 'p', NOW, 3600), rateKey('report', 'p', NOW + 3_600_000, 3600));
  assert.equal(rateKey('report', 'p', NOW, 3600), rateKey('report', 'p', NOW + 1000, 3600));
  assert.equal(allowed(5, 5), true); assert.equal(allowed(6, 5), false);
});
test('CORS は許可したオリジンにだけ返す', () => {
  const req = (o) => new Request('https://api.example/x', { headers: o ? { origin: o } : {} });
  assert.equal(corsHeaders(req('https://game.example'), 'https://game.example')['access-control-allow-origin'], 'https://game.example');
  assert.equal(corsHeaders(req('https://evil.example'), 'https://game.example')['access-control-allow-origin'], undefined);
  assert.equal(corsHeaders(req(null), 'https://game.example')['access-control-allow-origin'], undefined);
  assert.equal(corsHeaders(req('https://x.example'), '*')['access-control-allow-origin'], 'https://x.example');
});

test('武器表はゲームの HTML と一致している（ゲームに武器が増えたら gen-weapon-catalog を再実行）', () => {
  const html = readFileSync(new URL('../../external/nightfall-html/release/NIGHTFALL-RUNNER.html', import.meta.url), 'utf8');
  assert.deepEqual(extractWeapons(html), WEAPONS);
});
