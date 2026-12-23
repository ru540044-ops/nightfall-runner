import test from 'node:test'; import assert from 'node:assert/strict';
import { createMail, LETTERS, MAIL_KEY, MAIL_MAX } from '../addons/mail-core.js';
import { APPS, ruinBlocks } from '../addons/pc-app.js';
import { createPcSystem } from '../addons/pc-main.js';
import { forgeBase, forgeCarry, forgeLid } from '../addons/pc-hand.js';
import { Forge } from '../addons/weapon-forge.js';
import { TABS } from '../addons/phone-logic.js';
const store = (v) => { const m = new Map(v ? [[MAIL_KEY, v]] : []); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, x) => m.set(k, x) }; };

test('メール: 最初の 1 通・未読・開くと既読・保存', () => {
  const s = store(), m = createMail({ storage: s }); assert.equal(m.unread, 1); const id = m.list()[0].id; assert.equal(m.open(id).from, 'カナ'); assert.equal(m.unread, 0);
  assert.equal(m.send('taken', '旧市役所'), true); assert.equal(m.send('taken', '旧市役所'), false, '読む前に同じ手紙は増えない'); assert.equal(m.send('taken', '第4銀行 本店'), true); assert.equal(m.unread, 2);
  const n = createMail({ storage: s }); assert.deepEqual(n.list().map((q) => q.from), ['第4銀行 本店', '旧市役所', 'カナ']); assert.equal(n.unread, 2); n.clear(); assert.equal(n.list().length, 2); n.open(n.list()[0].id); n.open(n.list()[1].id); n.clear(); assert.equal(createMail({ storage: s }).list().length, 0, '消した後に、最初の手紙は戻らない');
});
test('メール: 知らない種類・壊れた保存・上限', () => {
  const m = createMail({ storage: store('{x') }); assert.equal(m.list().length, 0); assert.equal(m.send('nope'), false); assert.equal(m.send('constructor'), false); for (let i = 0; i < 50; i++) m.send('taken', `町${i}`); assert.equal(m.list().length, MAIL_MAX); assert.equal(new Set(m.list().map((q) => q.id)).size, MAIL_MAX); assert.equal(m.open(9999), null);
  assert.equal(createMail({ storage: store('[1,null,{"from":"a","title":"b","text":"c"},{"from":1}]') }).list().length, 1); for (const k of Object.keys(LETTERS)) { const l = LETTERS[k]('名前', 5000); assert.equal(l.length, 3); assert.ok(l.every((v) => v && !v.includes('undefined')), k); }
});
test('跡地の一覧は近い順。アプリの並びとスマホのタブ', () => {
  const b = ruinBlocks([{ name: '遠い', stage: 0, left: 24, phase: 'nest', x: 500, z: 0 }, { name: '近い', stage: 3, pop: 24, left: 0, phase: 'done', x: 10, z: 0 }, { name: '主', stage: 0, left: 0, phase: 'big', x: 50, z: 0 }], { x: 0, z: 0 });
  assert.equal(b[0].v, '1 / 3'); assert.deepEqual(b.slice(2).map((q) => q.k), ['🏘 近い', '🧟 主', '🧟 遠い']); assert.match(b[2].v, /^町・24 人/); assert.match(b[3].v, /^巣の主だけ/); assert.match(b[4].v, /^残り 24/);
  assert.equal(APPS.length, 7); assert.equal(new Set(APPS.map((a) => a[0])).size, 7); assert.ok(TABS.some(([id]) => id === 'pc'));
});
test('ノートパソコンの形: 大きさ・三角形の数・手は本体の右の端', () => {
  const box = (o) => { const lo = [9, 9, 9], hi = [-9, -9, -9]; let n = 0; for (const p of Object.values(o)) { n += p.pos.length / 9; for (let i = 0; i < p.pos.length; i++) { assert.ok(Number.isFinite(p.pos[i])); lo[i % 3] = Math.min(lo[i % 3], p.pos[i]); hi[i % 3] = Math.max(hi[i % 3], p.pos[i]); } } return { lo, hi, n }; };
  const b = box(forgeBase(new Forge()).finish(0.35)), l = box(forgeLid(new Forge()).finish(0.35)), h = box(forgeCarry(new Forge()).finish(0.35));
  assert.ok(Math.abs(b.hi[0] - b.lo[0] - 0.31) < 0.002 && Math.abs(b.hi[2] - b.lo[2] - 0.215) < 0.002); assert.ok(l.lo[2] > -0.001 && l.hi[2] < 0.22); assert.ok(h.lo[0] > 0.05 && h.hi[0] < 0.4); assert.ok(b.n + l.n + h.n * 2 < 9000, `三角形 ${b.n + l.n + h.n * 2}`);
});
test('持つ・しまう・攻撃ボタンで開く', () => {
  const calls = [], node = () => ({ style: {}, classList: { s: new Set(), add(c) { this.s.add(c); }, remove(c) { this.s.delete(c); }, contains(c) { return this.s.has(c); } }, append() {}, replaceChildren() {}, setAttribute() {}, addEventListener() {}, remove() {}, querySelector: () => null });
  const doc = { createElement: node, documentElement: node(), head: node(), body: node(), addEventListener() {}, defaultView: { dispatchEvent() {} }, exitPointerLock() { calls.push('unlock'); }, pointerLockElement: {}, querySelector: () => null }; let reset;
  const G = { onPause(f) { this.paused = f; }, onReset(f) { reset = f; }, sound() {}, toast() {}, player: { p: { x: 0, y: 0, z: 0 } }, driving: false, level: { lv: 1 } }, yen = { balance: 5 }, bank = { balance: 1, debt: 0, crew: () => 0, log: () => [], limit: () => 1 }, money = { wallet: { stocks: () => [] }, onTick() {} };
  const P = createPcSystem({ G, home: { yen }, bank, money, ruin: () => null, doc, storage: store() }); assert.equal(P.use(), false); assert.equal(P.isOpen, false); P.hold(true); assert.equal(P.held, true); assert.equal(P.use(), true); assert.equal(P.isOpen, true); assert.equal(G.paused(), true, '開いている間は止まる'); assert.deepEqual(calls, ['unlock']);
  P.close(); G.driving = true; assert.equal(P.use(), true); assert.equal(P.isOpen, false, '運転中は開かない'); reset(true); assert.equal(P.held, false);
});
