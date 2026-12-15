import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { CHAPTERS } from '../../src/story/chapters.js';
import { SIDE_QUESTS } from '../../src/story/sideQuests.js';
import { LOGS } from '../../src/story/logs.js';
import { RADIO, pickRadio, pickAmbient } from '../../src/story/radio.js';
import { AMBIENT } from '../../src/story/radio-ambient.js';
import { CHOICES } from '../../src/story/choices.js';
import { TYPES } from '../../src/story/objective-types.js';
import { ENEMY_POOL } from '../../src/config/enemies.js';
import { locate, TERMINALS, SPAWNS, allInteractables, ROUTES } from '../../src/world/story-layout.js';

const flagSets = [];
for (const faction of [null, 'sky', 'iron', 'none']) for (const kana of [null, 'save', 'data']) flagSets.push({ faction, jin: null, kana, final: null });
const allObjectives = () => {
  const out = [];
  for (const c of Object.values(CHAPTERS)) for (const f of flagSets) for (const o of c.objectives(f)) {
    if (o.byFlag) for (const v of Object.values(o.byFlag.values)) out.push([`ch${c.id}`, { ...o, ...v }]); else out.push([`ch${c.id}`, o]);
  }
  for (const s of Object.values(SIDE_QUESTS)) for (const o of s.objectives) out.push([s.id, o]);
  return out;
};
test('章は連番で、遷移先が存在し、最終章のみ next なし', () => {
  const ids = Object.keys(CHAPTERS).map(Number); assert.deepEqual(ids, [1, 2, 3, 4, 5, 6]);
  for (const c of Object.values(CHAPTERS)) {
    assert.ok(c.title && c.summary); assert.ok(Array.isArray(c.spawn) && c.spawn.length === 3);
    if (c.id < 6) assert.equal(c.next({}), c.id + 1); else assert.ok(!c.next);
    assert.ok(Object.values(SPAWNS).some((p) => p.join() === c.spawn.join()), `ch${c.id} spawn は SPAWNS に登録された座標`);
  }
});
test('全目標のタイプが存在し、必須パラメータを持ち、対象 id が配置されている', () => {
  for (const [owner, o] of allObjectives()) {
    assert.ok(TYPES[o.type], `${owner}: type ${o.type}`); assert.ok(o.text, `${owner}: text`);
    if (o.type === 'interact') assert.ok(locate(o.target), `${owner}: interact ${o.target}`);
    if (o.type === 'collectSet') for (const i of o.items) assert.ok(locate(i), `${owner}: ${i}`);
    if (o.type === 'reachPoint') assert.ok(locate(o.point), `${owner}: point ${o.point}`);
    if (o.type === 'findLog') { assert.ok(LOGS[o.log], `${owner}: log ${o.log}`); assert.ok(locate('log:' + o.log)); }
    if (o.type === 'choice') assert.ok(CHOICES[o.choice]);
    if (o.type === 'holdZone' || (o.type === 'reachZone' && o.zone !== 'any')) assert.ok(locate('zone:' + o.zone));
    if (o.type === 'counter') assert.ok(o.counter && o.value > 0);
    if (['defend', 'boss', 'escort'].includes(o.type)) assert.ok(locate(o.point), `${owner}: point ${o.point}`);
    if (o.type === 'defend') for (const w of o.waves) for (const t of ['biter', 'runner', 'hunter']) assert.ok((w[t] || 0) <= ENEMY_POOL[t], `${owner}: 波の ${t} 数がプール上限以下`);
    if (o.spawn?.kind === 'escort') { assert.ok(ROUTES[o.spawn.route], `${owner}: route`); for (const i of Object.keys(o.spawn.ambush || {})) assert.ok(+i > 0 && +i < ROUTES[o.spawn.route].length); }
    if (o.spawn?.kind === 'boss') assert.equal(o.spawn.at.length, 3);
  }
});
test('参照されている無線キーがすべて存在する', () => {
  const keys = new Set(['sys.night', 'sys.day', 'sys.chase', 'sys.chaseUp', 'sys.safe', 'sys.lowBio', 'sys.dead', 'side.new', 'side.accept', 'uv.on']);
  for (const c of Object.values(CHAPTERS)) { c.radio?.enter && keys.add(c.radio.enter); c.radio?.exit && keys.add(c.radio.exit); }
  for (const [, o] of allObjectives()) { o.radio?.start && keys.add(o.radio.start); o.radio?.done && keys.add(o.radio.done); if (o.radio?.wave) o.waves.forEach((_, i) => keys.add(`${o.radio.wave}.${i}`)); }
  for (const k of ['escort.ambush', 'escort.down', 'escort.retry', 'escort.done']) keys.add(k);
  for (const s of Object.values(SIDE_QUESTS)) { s.reward?.radio && keys.add(s.reward.radio); s.radio?.done && keys.add(s.radio.done); }
  for (const [id, c] of Object.entries(CHOICES)) for (const o of c.options) keys.add(`choice.${id}.${o.id}`);
  for (const k of allInteractables().filter((i) => i.kind === 'talk')) keys.add('talk.' + k.id);
  for (const k of keys) assert.ok(pickRadio(k, { chapter: 1, faction: null }), `無線キー未定義: ${k}`);
  for (const [k, lines] of Object.entries(RADIO)) for (const l of lines) { assert.equal(l.length, 2, k); assert.ok(l[1].length > 3); }
  assert.ok(pickRadio('ch4.help.done', { chapter: 4, faction: 'sky' })[0][0] === 'MIRA', '勢力別差し替え');
});
test('ログは 40 件、端末と 1 対 1 で対応し、カテゴリが妥当', () => {
  assert.equal(Object.keys(LOGS).length, 40); assert.equal(TERMINALS.length, 40);
  assert.deepEqual(TERMINALS.map((t) => t[0]).sort(), Object.keys(LOGS).sort());
  for (const l of Object.values(LOGS)) { assert.ok(['diary', 'radio', 'research'].includes(l.cat)); assert.ok(l.title && l.text); }
});
test('サイド依頼は 20 件で報酬のログ/無線・受注台詞が有効', () => {
  const s = Object.values(SIDE_QUESTS); assert.equal(s.length, 20);
  for (const q of s) { assert.ok(RADIO[`side.${q.id}.accept`], `受注台詞: ${q.id}`); assert.ok(RADIO[q.reward.radio], `完了台詞: ${q.id}`); assert.ok(q.title && q.desc && q.objectives.length); assert.equal(typeof q.unlock, 'function'); if (q.reward.log) assert.ok(LOGS[q.reward.log]); }
});
test('無線台詞は 150 行以上で、環境無線が章・昼夜ごとに引ける', () => {
  const n = Object.values(RADIO).reduce((a, l) => a + l.length, 0); assert.ok(n >= 150, `行数 ${n}`);
  for (const phase of ['day', 'night']) for (let c = 1; c <= 6; c++) assert.ok(pickAmbient(phase, c, () => 0), `ambient ${phase} ch${c}`);
  assert.equal(pickAmbient('day', undefined), null);
  for (const a of [...AMBIENT.day, ...AMBIENT.night]) for (const l of a.lines) assert.equal(l.length, 2);
});
test('NPC は章ごとの会話を持つ', () => {
  for (const [id, chs] of [['npc_mira', [2, 3, 4, 5, 6]], ['npc_gen', [3, 4, 5, 6]], ['npc_jin', [4, 5, 6]], ['npc_saka', [4, 5, 6]]])
    for (const c of chs) assert.ok(pickRadio(`talk.${id}`, { chapter: c })?.length >= 1, `${id} ch${c}`);
  assert.ok(pickRadio('talk.npc_mira', { chapter: 3 }).length >= 2, '会話は複数行');
});
test('配置 id は重複せず、全て有効な座標', () => {
  const ids = allInteractables().map((i) => i.id); assert.equal(new Set(ids).size, ids.length);
  for (const i of allInteractables()) assert.ok([i.x, i.y, i.z].every(Number.isFinite));
});
test('src/story の全ファイルが 400 行以内', () => {
  const walk = (d) => readdirSync(d).flatMap((n) => { const p = join(d, n); return statSync(p).isDirectory() ? walk(p) : [p]; });
  for (const f of walk('src/story')) assert.ok(readFileSync(f, 'utf8').split('\n').length <= 400, f);
});
