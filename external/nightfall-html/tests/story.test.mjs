import test from 'node:test';
import assert from 'node:assert/strict';
import { createStory } from '../addons/story.js';
import { ACTS } from '../addons/story-data.js';
import { createGuide } from '../addons/guide.js';
import { storePositions, SITES, siteBox } from '../addons/layout.js';

const mem = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) }; };
function env() {
  const log = { toast: [], reward: [], announce: [] }, bag = {}, storage = mem();
  const G = { toast: (t) => log.toast.push(t), reward: (s, e) => log.reward.push([s, e]), announce: (a, b) => log.announce.push([a, b]) };
  const kitchen = { bag };
  const siteName = (id) => id;
  const mk = () => createStory({ G, kitchen, siteName, storage });
  return { log, bag, storage, mk, story: mk() };
}
const btn = (r, cmd) => r.buttons.find((b) => b[0] === cmd);

test('データ: 5 幕で、受注先・報告先は実在する集落で、報酬は増えていく', () => {
  assert.equal(ACTS.length, 5);
  const ids = new Set(SITES.map((s) => s.id));
  ACTS.forEach((a, i) => { assert.ok(ids.has(a.giver) && ids.has(a.reporter)); if (i) assert.ok(a.reward.screws > ACTS[i - 1].reward.screws); });
});

test('受注は受注先のリーダーだけ。ほかの集落では行き先を案内', () => {
  const { story } = env();
  assert.ok(!btn(story.step('story', 'hamlet'), 'st:accept'));
  assert.ok(story.step('story', 'hamlet').text.includes('camp'));
  assert.ok(btn(story.step('story', 'camp'), 'st:accept'));
});

test('第1幕: 受注 → 報告先(ふたば)で報告 → 報酬と次の幕へ', () => {
  const { story, log } = env();
  story.step('st:accept', 'camp');
  assert.equal(story.state().accepted, true);
  assert.ok(!btn(story.step('story', 'camp'), 'st:report'), '報告先以外では報告できない');
  assert.ok(btn(story.step('story', 'hamlet'), 'st:report'));
  story.step('st:report', 'hamlet');
  assert.deepEqual(log.reward[0], [60, 40]); assert.equal(story.state().act, 1);
});

test('食材の納品: 足りないと報告できず、足りれば食材を消費して達成', () => {
  const { story, bag, log } = env();
  story.step('st:accept', 'camp'); story.step('st:report', 'hamlet');
  story.step('st:accept', 'hamlet'); bag['りんご'] = 2;
  assert.ok(!btn(story.step('story', 'hamlet'), 'st:report'));
  bag['薬草'] = 2;
  assert.ok(btn(story.step('story', 'hamlet'), 'st:report'));
  story.step('st:report', 'hamlet');
  assert.equal(Object.values(bag).reduce((a, n) => a + n, 0), 1, '3 個消費して 1 個残る');
  assert.deepEqual(log.reward.at(-1), [90, 80]);
});

test('討伐: 受注前のキルは数えない・指定外の敵は数えない・達成で報告可', () => {
  const { story } = env();
  story.step('st:accept', 'camp'); story.step('st:report', 'hamlet');
  story.step('st:accept', 'hamlet'); story.state(); 
  const bag = {}; 
  // 第2幕は納品。ここでは第3幕まで進めるため食材を用意し直す
});

test('討伐の流れ（第3〜5幕）', () => {
  const { story, bag } = env();
  story.step('st:accept', 'camp'); story.step('st:report', 'hamlet');
  story.step('st:accept', 'hamlet'); bag['a'] = 3; story.step('st:report', 'hamlet');
  story.kill({ type: 'walker' });                         // 受注前
  assert.equal(story.state().p, 0);
  story.step('st:accept', 'hamlet');                      // 第3幕（討伐15）
  for (let i = 0; i < 14; i++) story.kill({ type: 'runner' });
  assert.equal(story.done(), false);
  story.kill({ type: 'walker' }); assert.equal(story.done(), true);
  assert.ok(!btn(story.step('story', 'hamlet'), 'st:report'), '報告先は village');
  story.step('st:report', 'village'); assert.equal(story.state().act, 3);
  story.step('st:accept', 'village');                     // 第4幕（鎧か巨人）
  story.kill({ type: 'walker' }); assert.equal(story.done(), false);
  story.kill({ type: 'giant' }); assert.equal(story.done(), true);
  story.step('st:report', 'fort');
  story.step('st:accept', 'fort');                        // 第5幕（王）
  story.kill({ type: 'giant' }); assert.equal(story.done(), false);
  story.kill({ type: 'king' }); assert.equal(story.done(), true);
});

test('全クリアで終幕の演出とエピローグ', () => {
  const { story, bag, log } = env();
  story.step('st:accept', 'camp'); story.step('st:report', 'hamlet');
  story.step('st:accept', 'hamlet'); bag.x = 3; story.step('st:report', 'hamlet');
  story.step('st:accept', 'hamlet'); for (let i = 0; i < 15; i++) story.kill({ type: 'walker' }); story.step('st:report', 'village');
  story.step('st:accept', 'village'); story.kill({ type: 'armored' }); story.step('st:report', 'fort');
  story.step('st:accept', 'fort'); story.kill({ type: 'king' }); story.step('st:report', 'citadel');
  assert.equal(story.state().act, 5); assert.equal(log.announce.length, 1);
  assert.ok(story.step('story', 'citadel').text.includes('朝'));
  assert.equal(story.text(), '');
});

test('保存と復元（進行・受注・討伐数）。壊れた保存値は新規扱い', () => {
  const e = env();
  e.story.step('st:accept', 'camp'); e.story.step('st:report', 'hamlet'); e.story.step('st:accept', 'hamlet');
  const s2 = e.mk(); assert.deepEqual(s2.state(), { act: 1, accepted: true, p: 0 });
  const bad = { getItem: () => '{x', setItem() {} };
  assert.deepEqual(createStory({ G: {}, kitchen: { bag: {} }, siteName: (x) => x, storage: bad }).state(), { act: 0, accepted: false, p: 0 });
  const big = { getItem: () => JSON.stringify({ act: 99 }), setItem() {} };
  assert.equal(createStory({ G: {}, kitchen: { bag: {} }, siteName: (x) => x, storage: big }).state().act, 0);
});

test('案内: 店の位置は各集落の窓口で、ミニマップの印になり、近づくと一度だけ案内する', () => {
  const pos = storePositions(); assert.equal(pos.length, 21);
  for (const p of pos) { const b = siteBox(SITES.find((s) => s.id === p.id)); assert.ok(Math.abs(p.x - b.x) < b.hw && Math.abs(p.z - b.z) < b.hd); }
  const toasts = []; const g = createGuide({ G: { toast: (t) => toasts.push(t) }, stores: pos, storage: mem() });
  assert.equal(g.marks().length, 21); assert.ok(g.marks().every((m) => m.kind && m.color));
  g.tick(2, 9999, 9999); assert.equal(toasts.length, 0);
  g.tick(2, pos[0].x + 3, pos[0].z + 3); g.tick(2, pos[0].x + 3, pos[0].z + 3);
  assert.equal(toasts.length, 1, '一度だけ');
});
