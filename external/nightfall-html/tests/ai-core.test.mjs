import test from 'node:test';
import assert from 'node:assert/strict';
import { createYen } from '../addons/yen-core.js';
import { AI_DAY, AI_KEY, BIO_SLOW, COST, DATA, EARN, MAX_STAGE, PARTS, createAi } from '../addons/ai-core.js';
import { advice, greeting } from '../addons/ai-talk.js';
import { LETTERS } from '../addons/mail-core.js';

const mem = (o = {}) => ({ getItem: (k) => o[k] ?? null, setItem: (k, v) => { o[k] = String(v); }, o });
const make = (o = {}) => { const storage = o.storage || mem(), yen = createYen(storage), log = []; if (o.yen != null) yen.set(o.yen); return { storage, yen, log, A: createAi({ storage, yen, on: (...a) => log.push(a) }) }; };
const fill = (A) => { for (const p of PARTS) assert.equal(A.upgrade(p.id).ok, true, p.id); };

test('値段の表: 段階が上がるほど高い。全部で ¥693,000 とデータ 678', () => {
  assert.equal(PARTS.length, 6); assert.equal(COST.length, MAX_STAGE); let y = 0, d = 0; COST.forEach((c, i) => { y += c.yen * 6; d += c.data * 6; if (i) assert.ok(c.yen > COST[i - 1].yen && c.data > COST[i - 1].data); }); assert.deepEqual([y, d], [693000, 678]);
});

test('強くする: yen とデータの両方が要る。6 つそろうと段階が上がる', () => {
  const { A, yen, log } = make({ yen: 100000 }); assert.equal(A.stage, 0); const no = A.upgrade('power'); assert.equal(no.ok, false); assert.match(no.why, /データ/); assert.equal(yen.balance, 100000, '失敗したら減らない');
  A.gain(12); assert.equal(A.data, 12); fill(A); assert.equal(A.stage, 1); assert.equal(A.data, 0); assert.equal(yen.balance, 97000); assert.deepEqual(log.filter((q) => q[0] === 'stage'), [['stage', 1]]);
  A.gain(6); yen.set(1999); const poor = A.upgrade('cpu'); assert.equal(poor.ok, false); assert.match(poor.why, /yen/); assert.equal(A.data, 6); assert.equal(A.upgrade('nope').ok, false);
});

test('先に進めすぎない: 1 つの部品だけ 2 段先へは上げられない', () => { const { A } = make({ yen: 1e7 }); A.gain(1000); assert.equal(A.upgrade('cpu').ok, true); const r = A.upgrade('cpu'); assert.equal(r.ok, false); assert.match(r.why, /ほかの部品/); });

test('最後まで: 段階 5 で止まる。かせぎと感染の遅さは段階で決まる', () => {
  const { A, yen } = make({ yen: 1e9 }); A.gain(99999); for (let s = 1; s <= MAX_STAGE; s++) { fill(A); assert.equal(A.stage, s); assert.equal(A.earn, EARN[s]); assert.equal(A.bio, s === 5 ? BIO_SLOW : 1); } assert.equal(A.upgrade('cpu').ok, false); assert.ok(EARN[3] < EARN[4] && EARN[4] < EARN[5]); assert.equal(EARN[2], 0); assert.ok(yen.balance > 0);
});

test('かせぎ: 1 日ごとに知らせる。段階 2 までは無い', () => { const { A, log } = make(); A.tick(AI_DAY + 1); assert.equal(log.length, 0); A.set(3); log.length = 0; for (let k = 0; k < 10; k++) A.tick(AI_DAY / 10); A.tick(0.1); assert.deepEqual(log, [['earn', EARN[3]]]); });

test('データの入り方: 敵・大きい敵・ボス・箱・跡地', () => { const { A } = make(); A.earnFrom('kill'); A.earnFrom('big'); A.earnFrom('boss'); A.earnFrom('crate'); A.earnFrom('ruin'); A.earnFrom('held'); A.earnFrom('zzz'); assert.equal(A.data, DATA.kill + DATA.big + DATA.boss + DATA.crate + DATA.ruin + DATA.held); });

test('保存: 読み直しても同じ。壊れた保存でも動く。街の光の設定も残る', () => {
  const a = make({ yen: 1e6 }); a.A.gain(50); fill(a.A); a.A.upgrade('cool'); a.A.look('few'); const b = make({ storage: a.storage }); assert.equal(b.A.stage, 1); assert.equal(b.A.level('cool'), 2); assert.equal(b.A.data, a.A.data); assert.equal(b.A.show, 'few');
  for (const bad of ['{', '[]', 'null', '{"p":{"cpu":99,"gpu":"x"},"data":-5,"show":"zz"}']) { const c = make({ storage: mem({ [AI_KEY]: bad }) }); assert.ok(c.A.stage === 0 && c.A.data === 0 && c.A.show === 'many', bad); }
});

test('命令: 段階をすぐ決める', () => { const { A, log } = make(); assert.equal(A.set(4), 4); assert.equal(A.stage, 4); assert.equal(A.set(99), 5); assert.equal(A.set(0), 0); assert.ok(log.some((q) => q[0] === 'set')); });

test('話す文: いちばん大事な事を先に言う。どの状態でも空にならない', () => {
  const base = { stage: 2, night: false, bio: 1, debt: 0, dueIn: null, yen: 500, bank: 0, ruin: null, unread: 0, next: '頭脳' };
  assert.match(advice({ ...base, debt: 5000, dueIn: -1, ruin: { name: 'x', dist: 5, dir: '北' } }), /借金/); assert.match(advice({ ...base, bio: 0.2, night: true }), /感染/); assert.match(advice({ ...base, yen: 90000 }), /銀行/); assert.match(advice({ ...base, ruin: { name: '市役所', dist: 300, dir: '北' } }), /市役所.*300 m/);
  for (let s = 0; s <= 5; s++) { assert.ok(greeting(s).length > 10); assert.ok(advice({ ...base, stage: s }).length > 5); } for (let s = 1; s <= 5; s++) { const l = LETTERS['ai' + s]('', s); assert.equal(l.length, 3); assert.ok(l.every((t) => t.length > 1)); }
});

test('命令: /ai と、敵を止める命令（前からある ai）は別の物', async () => {
  const { validate } = await import('../addons/admin-bridge-core.js'), v = (o) => validate({ nr: 'admin', ...o }, []);
  assert.deepEqual(v({ cmd: 'ai', frozen: true }).cmd, { type: 'ai', frozen: true }); assert.deepEqual(v({ cmd: 'brain', op: 'set', n: 5 }).cmd, { type: 'brain', op: 'set', n: 5 }); assert.deepEqual(v({ cmd: 'brain', op: 'data', n: 500 }).cmd, { type: 'brain', op: 'data', n: 500 });
  for (const bad of [{ op: 'set', n: 6 }, { op: 'set', n: -1 }, { op: 'set' }, { op: 'data', n: 1e6 }, { op: 'x', n: 1 }]) assert.equal(v({ cmd: 'brain', ...bad }).ok, false);
});
