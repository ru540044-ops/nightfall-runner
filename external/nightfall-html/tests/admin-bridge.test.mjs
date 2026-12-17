import test from 'node:test';
import assert from 'node:assert/strict';
import { validate, originAllowed, accept, ADMIN_ORIGINS } from '../addons/admin-bridge-core.js';
import { SPEC } from '../addons/tuning.js';

const m = (o) => ({ nr: 'admin', id: 1, ...o });
const ADM = ADMIN_ORIGINS[0];

test('送り元: 管理サイトだけ許可。ローカルは ?nrdebug のときだけ', () => {
  assert.equal(originAllowed(ADM), true);
  assert.equal(originAllowed('https://evil.example.com'), false);
  assert.equal(originAllowed('https://nightfall-admin.ru540044.workers.dev.evil.com'), false);
  assert.equal(originAllowed('http://127.0.0.1:8800'), false);
  assert.equal(originAllowed('http://127.0.0.1:8800', { debug: true }), true);
  assert.equal(originAllowed('http://localhost.evil.com', { debug: true }), false);
  assert.equal(originAllowed(undefined), false);
});
test('受信: 埋め込まれていて、親から来て、許可 URL のときだけ受ける', () => {
  const parent = {}, win = { parent };
  assert.equal(accept({ source: parent, origin: ADM }, { win }), true);
  assert.equal(accept({ source: {}, origin: ADM }, { win }), false, '親以外は拒否');
  assert.equal(accept({ source: parent, origin: 'https://x.com' }, { win }), false);
  const top = {}; top.parent = top;
  assert.equal(accept({ source: top, origin: ADM }, { win: top }), false, '埋め込まれていないゲームは何も受けない');
});
test('形式が違う・知らない命令は拒否', () => {
  for (const x of [null, 'x', {}, { nr: 'other', cmd: 'ping' }, m({ cmd: 5 }), m({ cmd: 'eval', code: '1' }), m({ cmd: '__proto__' })]) assert.equal(validate(x, SPEC).ok, false);
  assert.equal(validate(m({ cmd: 'ping' }), SPEC).ok, true);
});
test('set: SPEC にある調整値だけ、範囲内に丸める', () => {
  const r = validate(m({ cmd: 'set', key: 'run', value: 999 }), SPEC); assert.equal(r.ok, true); assert.equal(r.cmd.value, SPEC.find((s) => s[0] === 'run')[3]);
  assert.equal(validate(m({ cmd: 'set', key: 'constructor', value: 1 }), SPEC).ok, false);
  assert.equal(validate(m({ cmd: 'set', key: 'run', value: 'abc' }), SPEC).ok, false);
  assert.equal(validate(m({ cmd: 'set', key: 'run', value: NaN }), SPEC).ok, false);
  assert.equal(validate(m({ cmd: 'set', key: 'run', value: Infinity }), SPEC).ok, false);
});
test('cheat: 値の範囲と名前の形式', () => {
  assert.equal(validate(m({ cmd: 'cheat', what: 'level', value: 500 }), SPEC).cmd.value, 50);
  assert.equal(validate(m({ cmd: 'cheat', what: 'level', value: 0 }), SPEC).cmd.value, 1);
  assert.equal(validate(m({ cmd: 'cheat', what: 'screws', value: 1e12 }), SPEC).cmd.value, 1000000);
  assert.equal(validate(m({ cmd: 'cheat', what: 'weapon', value: 'dragon' }), SPEC).cmd.value, 'dragon');
  assert.equal(validate(m({ cmd: 'cheat', what: 'weapon', value: '../x;alert(1)' }), SPEC).ok, false);
  assert.equal(validate(m({ cmd: 'cheat', what: 'wipe' }), SPEC).ok, false, 'セーブ消去などは受け付けない');
  assert.equal(validate(m({ cmd: 'cheat', what: 'hour', value: 30 }), SPEC).cmd.value, 24);
  assert.equal(validate(m({ cmd: 'cheat', what: 'heal' }), SPEC).ok, true);
});
test('spawn / warp / time', () => {
  assert.deepEqual(validate(m({ cmd: 'spawn', kind: 'walker', n: 99 }), SPEC).cmd, { type: 'spawn', kind: 'walker', n: 10 });
  assert.equal(validate(m({ cmd: 'spawn', kind: '<script>' }), SPEC).ok, false);
  assert.deepEqual(validate(m({ cmd: 'warp', to: 'start' }), SPEC).cmd, { type: 'warp', to: 'start' });
  assert.equal(validate(m({ cmd: 'warp', x: 1e9, z: 0 }), SPEC).cmd.x, 2000);
  assert.equal(validate(m({ cmd: 'warp', x: 'a', z: 0 }), SPEC).ok, false);
  assert.equal(validate(m({ cmd: 'time', scale: 10 }), SPEC).cmd.scale, 3);
  assert.equal(validate(m({ cmd: 'time', scale: 0 }), SPEC).cmd.scale, 0.25);
  assert.equal(validate(m({ cmd: 'time' }), SPEC).ok, false);
  assert.equal(validate(m({ cmd: 'time', step: true }), SPEC).cmd.step, true);
});
test('deep: 地下へ / 地上へ', () => {
  assert.deepEqual(validate(m({ cmd: 'deep', on: true }), SPEC).cmd, { type: 'deep', on: true });
  assert.deepEqual(validate(m({ cmd: 'deep' }), SPEC).cmd, { type: 'deep', on: false });
});
