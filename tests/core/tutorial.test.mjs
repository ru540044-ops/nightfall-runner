import test from 'node:test';
import assert from 'node:assert/strict';
import { createBus } from '../../src/core/events.js';
import { createTutorialFlow } from '../../src/core/tutorial-flow.js';
import { TUTORIAL_STEPS } from '../../src/config/tutorial.js';

function make() {
  const bus = createBus(), input = { moveX: 0, moveY: 0, lookTotal: 0, held: { dash: false } }, log = [];
  const flow = createTutorialFlow({ steps: TUTORIAL_STEPS, bus, input, onStep: (s, i, n) => log.push(['step', s?.id, i, n]), onDone: (sk) => log.push(['done', sk]) });
  return { bus, input, log, flow };
}
const settle = (f, sec = 1) => f.tick(sec);

test('チュートリアルの定義: 全ステップに端末別の文言と有効な待ち条件がある', () => {
  const ids = new Set();
  for (const s of TUTORIAL_STEPS) {
    assert.ok(s.id && !ids.has(s.id)); ids.add(s.id); assert.ok(s.touch.length > 5 && s.key.length > 5);
    assert.ok(s.wait.event || ['move', 'look', 'dash'].includes(s.wait.poll));
  }
});
test('入力・イベントに応じて順に進み、最後に完了する', () => {
  const { bus, input, log, flow } = make(); flow.start();
  assert.deepEqual(log.at(-1), ['step', 'move', 0, 8]);
  input.moveY = 1; settle(flow); assert.equal(log.at(-1)[1], 'move', '提示直後(gap中)は進まない'); settle(flow); assert.equal(log.at(-1)[1], 'look');
  input.moveY = 0; input.lookTotal += 2; settle(flow, 1); settle(flow, 1); assert.equal(log.at(-1)[1], 'jump');
  settle(flow); bus.emit('jump'); assert.equal(log.at(-1)[1], 'dash');
  input.held.dash = true; settle(flow, 1); settle(flow, 1); input.held.dash = false; assert.equal(log.at(-1)[1], 'mantle');
  for (const ev of ['mantle', 'attack', 'kick', 'lightToggle']) { settle(flow); bus.emit(ev); }
  assert.deepEqual(log.at(-1), ['done', false]); assert.equal(flow.running, false);
});
test('提示直後のイベントでは進まない（誤爆防止）／別ステップのイベントは無視', () => {
  const { bus, input, log, flow } = make(); flow.start(); input.moveX = 1; settle(flow, 2); settle(flow, 2); // → look
  input.lookTotal += 5; settle(flow, 2); settle(flow, 2); // → jump
  bus.emit('attack'); assert.equal(log.at(-1)[1], 'jump');
  bus.emit('jump'); assert.equal(log.at(-1)[1], 'jump', 'gap 中');
});
test('スキップで即終了し、以後イベントに反応しない', () => {
  const { bus, log, flow } = make(); flow.start(); flow.skip();
  assert.deepEqual(log.at(-1), ['done', true]); bus.emit('jump'); flow.tick(5); assert.equal(log.at(-1)[0], 'done');
  const n = log.length; flow.skip(); assert.equal(log.length, n, '二重スキップは無視');
});
