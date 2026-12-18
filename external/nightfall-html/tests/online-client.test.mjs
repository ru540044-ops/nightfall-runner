import { readFileSync } from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeApi, apiFromEnv, createClock, banActive, createOnline, errorText, normalizeCode, KEY } from '../addons/online-core.js';
import { grantWeapon, createPending, BAG_LIMIT } from '../addons/online-gift.js';

const mem = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k), _m: m }; };
const fakeG = (n = 0) => { let d = { weapons: Array.from({ length: n }, () => ({ type: 'pipe', grade: 'std', mat: null, dur: -1 })), idx: 0 }; return { gear: { data: () => JSON.parse(JSON.stringify(d)), load: (x) => { d = { ...x, weapons: x.weapons.filter((w) => w.type !== 'ghost') }; } } }; };
const res = (status, body) => ({ status, json: async () => body });

test('接続先: https かローカルの http だけ。空・不正は機能オフ', () => {
  assert.equal(normalizeApi('https://api.example.com/x?y'), 'https://api.example.com');
  assert.equal(normalizeApi('http://127.0.0.1:8787'), 'http://127.0.0.1:8787');
  assert.equal(normalizeApi('http://evil.example.com'), '');
  assert.equal(normalizeApi('javascript:alert(1)'), '');
  assert.equal(normalizeApi(''), ''); assert.equal(normalizeApi(null), '');
});
test('?nrapi= の上書きは、ページ自身がローカルのときだけ効く', () => {
  const cfg = { api: 'https://real.example.com' };
  assert.equal(apiFromEnv(cfg, '?nrapi=http://127.0.0.1:8787', '127.0.0.1'), 'http://127.0.0.1:8787');
  assert.equal(apiFromEnv(cfg, '?nrapi=http://127.0.0.1:8787', 'game.example.com'), 'https://real.example.com');
  assert.equal(apiFromEnv({ api: '' }, '', 'game.example.com'), '');
});
test('サーバー時計: 端末の時計を進めても BAN の期限は短くならない', () => {
  let perf = 0, local = 1000; const c = createClock(() => perf, () => local);
  assert.equal(c.now(), 1000);               // 未同期は端末時計
  c.sync(5000); perf = 300; local = 999999;  // 端末の時計だけ大きく進めた
  assert.equal(c.now(), 5300);
  assert.equal(banActive({ until: 6000 }, c.now()), true);
  assert.equal(banActive({ until: 5200 }, c.now()), false);
  assert.equal(banActive({ until: null }, c.now()), true);   // 無期限
  assert.equal(banActive(null, 1), false);
});
test('createOnline: 初回に匿名 ID を作って保存し、/me の BAN をキャッシュする', async () => {
  const storage = mem(); const calls = [];
  const fetchFn = async (url, o) => {
    calls.push([o.method, url.replace('http://x', ''), o.headers['x-player-id']]);
    if (url.endsWith('/api/register')) return res(200, { ok: true, id: 'p1', token: 't1' });
    if (url.endsWith('/api/me')) return res(200, { ok: true, now: 5000, ban: { until: 9000, reason: 'テスト' }, messages: [], gifts: [] });
  };
  const o = createOnline({ api: 'http://x', fetchFn, storage });
  const r = await o.refresh();
  assert.equal(r.ok, true); assert.deepEqual(r.ban, { until: 9000, reason: 'テスト' });
  assert.equal(JSON.parse(storage.getItem(KEY.creds)).id, 'p1');
  assert.deepEqual(calls[1], ['GET', '/api/me', 'p1']);
  assert.deepEqual(o.cachedBan(), { until: 9000, reason: 'テスト' });
});
test('オフライン: 通信できなくても、前回の BAN はキャッシュから残る（例外を投げない）', async () => {
  const storage = mem(); storage.setItem(KEY.creds, JSON.stringify({ id: 'p1', token: 't1' })); storage.setItem(KEY.ban, JSON.stringify({ until: null, reason: 'x' }));
  const o = createOnline({ api: 'http://x', fetchFn: async () => { throw new Error('net'); }, storage });
  const r = await o.refresh();
  assert.equal(r.ok, false); assert.equal(r.offline, true); assert.deepEqual(r.ban, { until: null, reason: 'x' });
  const rep = await o.report({ kind: 'bug' }); assert.equal(rep.ok, false); assert.equal(rep.error, 'offline');
});
test('サーバーに ID が無い（401）なら、作り直して再試行する', async () => {
  const storage = mem(); storage.setItem(KEY.creds, JSON.stringify({ id: 'old', token: 'old' })); let regs = 0;
  const fetchFn = async (url, o) => {
    if (url.endsWith('/api/register')) { regs++; return res(200, { ok: true, id: 'new', token: 'nt' }); }
    return o.headers['x-player-id'] === 'new' ? res(200, { ok: true, now: 1, ban: null, messages: [], gifts: [] }) : res(401, { ok: false, error: 'unauthorized' });
  };
  const r = await createOnline({ api: 'http://x', fetchFn, storage }).refresh();
  assert.equal(r.ok, true); assert.equal(regs, 1);
});
test('エラー文言: 既知のコードは日本語、未知はコード付き', () => {
  assert.match(errorText('code_invalid'), /コード/); assert.match(errorText('zzz'), /zzz/);
});
test('武器の付与: 持ち物に 1 本増える／ 20 本なら断る／ ゲームに無い武器は失敗として返す', () => {
  const G = fakeG(0);
  assert.deepEqual(grantWeapon(G, { kind: 'weapon', type: 'dragon', dur: -1 }), { ok: true });
  assert.equal(G.gear.data().weapons.at(-1).type, 'dragon');
  assert.equal(G.gear.data().weapons.at(-1).dur, -1);
  assert.equal(grantWeapon(fakeG(BAG_LIMIT), { kind: 'weapon', type: 'dragon' }).error, 'bag_full');
  assert.equal(grantWeapon(G, { kind: 'weapon', type: 'ghost' }).error, 'unknown_weapon');
  assert.equal(grantWeapon(G, { kind: 'x' }).ok, false); assert.equal(grantWeapon(G, null).ok, false);
});
test('端末の待ち行列: 追加・読み出し・置き換え・壊れた保存値でも落ちない', () => {
  const s = mem(), p = createPending(s, 'k');
  p.add({ type: 'a' }); p.add({ type: 'b' }); assert.equal(p.list().length, 2);
  p.replace([{ type: 'b' }]); assert.deepEqual(p.list(), [{ type: 'b' }]);
  s.setItem('k', '{broken'); assert.deepEqual(p.list(), []);
});

test('貼り付けたコードの整形: 説明文・小文字・ハイフン/空白の有無に関わらず XXXX-XXXX-XXXX になる', () => {
  assert.equal(normalizeCode('ABCD-EFGH-JKLM'), 'ABCD-EFGH-JKLM');
  assert.equal(normalizeCode('  abcd efgh jklm  '), 'ABCD-EFGH-JKLM');
  assert.equal(normalizeCode('運営からのコード → abcdefghjklm です'), 'ABCD-EFGH-JKLM');
  assert.equal(normalizeCode('コード: 2345-6789-ABCD\n'), '2345-6789-ABCD');
  assert.equal(normalizeCode('ABCD-EFGH'), '', '足りない');
  assert.equal(normalizeCode('ABCD-EFGH-JKL0'), '', '使われない文字（0）が入っていたら拒否');
  assert.equal(normalizeCode('ABCD-EFGH-JKLI'), '', 'I は使われない文字');
  assert.equal(normalizeCode(''), ''); assert.equal(normalizeCode(null), '');
});
test('受け取り済みなのに入れられなかったときの案内（古い版・あとで入る）', async () => {
  const { errorText } = await import('../addons/online-core.js');
  assert.match(errorText('later'), /次にゲームを開いたとき/);
  const ui = readFileSync(new URL('../addons/online-ui.js', import.meta.url), 'utf8');
  assert.equal((ui.match(/古い版のため/g) || []).length, 2);   // コード引き換えとプレゼント受け取りの両方で案内する
});
