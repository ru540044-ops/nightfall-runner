import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dayKey, fillDays, normDays, clampTz } from '../shared/timeseries.js';
import { cell, toCsv } from '../shared/csv.js';
import { validateBulk, sortSql, normSort } from '../shared/bulk.js';
import { ALL, CATEGORIES, SPECS } from '../scripts/anim-specs.mjs';
import { css, catalog } from '../scripts/gen-anims.mjs';
import { niceMax, linePath, bars, scaleY } from '../admin/public/js/chart.js';
import { createAutoRefresh } from '../admin/public/js/autorefresh.js';
import { createUndo } from '../admin/public/js/undo.js';
import { createTemplates, DEFAULTS } from '../admin/public/js/templates.js';
import { createSelection } from '../admin/public/js/selection.js';
import { createFilters } from '../admin/public/js/filters.js';
import { score, rank, createKeys } from '../admin/public/js/palette.js';

const mem = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)) }; };
const pub = (p) => readFileSync(new URL(`../admin/public/${p}`, import.meta.url), 'utf8');

test('日別集計: 日付キー・ゼロ埋め・タイムゾーン', () => {
  const now = Date.UTC(2026, 11, 17, 20, 0);   // UTC 20:00
  assert.equal(dayKey(now), '2026-12-17'); assert.equal(dayKey(now, 9 * 3600000), '2026-12-18');   // JST では翌日
  const f = fillDays([{ day: '2026-12-16', n: 3 }, { day: '2026-12-17', n: '2' }], 3, now);
  assert.deepEqual(f.map((x) => x.n), [0, 3, 2]); assert.deepEqual(f.map((x) => x.day), ['2026-12-15', '2026-12-16', '2026-12-17']);
  assert.equal(fillDays(null, 7, now).length, 7);
  assert.equal(normDays('30'), 30); assert.equal(normDays('5'), 14); assert.equal(clampTz(99999), 840); assert.equal(clampTz('abc'), 0);
});
test('CSV: 引用符・改行・数式の無効化・BOM', () => {
  assert.equal(cell('a,b'), '"a,b"'); assert.equal(cell('say "hi"'), '"say ""hi"""'); assert.equal(cell('1\n2'), '"1\n2"'); assert.equal(cell(null), '');
  for (const bad of ['=1+1', '+1', '-1', '@SUM(A1)']) assert.equal(cell(bad), `'${bad}`, `${bad} は式として実行されない`);
  const out = toCsv([['件名', (r) => r.s], ['数', (r) => r.n]], [{ s: '=cmd', n: 2 }]);
  assert.ok(out.startsWith('\ufeff件名,数')); assert.ok(out.includes("'=cmd,2"));
});
test('一括更新の検証: 件数・ID・状態', () => {
  assert.equal(validateBulk({ ids: ['A1', 'A1', 'B2'], status: 'resolved' }).value.ids.length, 2);
  assert.equal(validateBulk({ ids: [], status: 'open' }).error, 'no_ids');
  assert.equal(validateBulk({ ids: Array.from({ length: 101 }, (_, i) => `a${i}`), status: 'open' }).error, 'too_many');
  assert.equal(validateBulk({ ids: ["x'; DROP TABLE reports;--"], status: 'open' }).error, 'bad_id');
  assert.equal(validateBulk({ ids: ['a'], status: 'zzz' }).error, 'bad_status'); assert.equal(validateBulk(null).ok, false);
  assert.equal(normSort('zzz'), 'unresolved'); assert.match(sortSql('old'), /ASC/); assert.match(sortSql("x; DROP"), /CASE/);
});
test('アニメーション: ちょうど 120 個・8 カテゴリの内訳・重複なし', () => {
  assert.equal(ALL.length, 120);
  const want = { in: 20, out: 15, emph: 20, load: 15, notice: 15, btn: 15, page: 10, chart: 10 };
  for (const [k] of CATEGORIES) assert.equal(SPECS[k].length, want[k], `${k} の数`);
  assert.equal(new Set(ALL.map((a) => a.id)).size, 120, 'id の重複');
  assert.ok(ALL.every((a) => /^[a-z0-9-]+$/.test(a.id)));
});
test('アニメーション: transform / opacity だけ・時間の上限', () => {
  for (const a of ALL) {
    for (const [, d] of Object.entries(a.kf)) for (const decl of d.split(';')) assert.match(decl.split(':')[0], /^(transform|opacity)$/, `${a.id}: 使えないプロパティ ${decl}`);
    assert.ok(a.iter === 'infinite' ? a.sec <= 1.6 : a.sec <= 0.6, `${a.id}: 時間が長い (${a.sec}s)`);
  }
});
test('アニメーション: 生成済みの CSS・カタログが定義と一致し、数が 120 のまま', () => {
  let keyframes = 0, classes = 0;
  for (const [cat] of CATEGORIES) { const file = pub(`css/anim-${cat}.css`); assert.equal(file, css(cat), `anim-${cat}.css が古い（node backend/scripts/gen-anims.mjs）`); keyframes += (file.match(/@keyframes /g) || []).length; classes += (file.match(/^\.anim-/gm) || []).length; }
  assert.equal(keyframes, 120); assert.equal(classes, 120); assert.equal(pub('js/anim-catalog.js'), catalog());
});
test('動きを減らす設定: すべて止める規則がある', () => { assert.match(pub('css/motion.css'), /prefers-reduced-motion:reduce\)\{\*,\*::before,\*::after\{animation:none!important/); });
test('グラフの計算', () => {
  assert.equal(niceMax(0), 4); assert.equal(niceMax(7), 10); assert.equal(niceMax(130), 200); assert.equal(niceMax(3), 4);
  assert.equal(scaleY(0, 10, 100, 20), 80); assert.equal(scaleY(10, 10, 100, 20), 20);
  assert.match(linePath([0, 5, 10], 10, 200, 100), /^M20\.0,80\.0L100\.0,50\.0L180\.0,20\.0$/);
  const b = bars([0, 10], 10, 200, 100); assert.equal(b.length, 2); assert.equal(b[0].h, 0); assert.ok(b[1].h > 0 && b[1].x > b[0].x);
  assert.equal(linePath([3], 4, 100, 50).startsWith('M'), true);
});
test('自動更新: 見えている間だけ動き、戻ったら間隔を過ぎていれば即更新', async () => {
  let t = 0, ticks = 0; const timers = []; const doc = { hidden: false, l: {}, addEventListener(n, f) { this.l[n] = f; }, removeEventListener(n) { delete this.l[n]; } };
  const a = createAutoRefresh({ intervalMs: 1000, tick: async () => { ticks++; }, doc, setT: (f, ms) => { timers.push([f, ms]); return timers.length; }, clearT: () => {}, now: () => t });
  a.start(); assert.equal(a.isRunning(), true); assert.equal(timers.at(-1)[1], 1000);
  t = 1000; await a._fire(); assert.equal(ticks, 1);
  doc.hidden = true; t = 2000; await a._fire(); assert.equal(ticks, 1, '裏にいる間は更新しない');
  t = 5000; doc.hidden = false; doc.l.visibilitychange(); await Promise.resolve(); await Promise.resolve(); assert.equal(ticks, 2, '戻ったらすぐ更新');
  a.stop(); assert.equal(a.isRunning(), false); assert.equal(doc.l.visibilitychange, undefined);
});
test('元に戻す: 取り消し・時間切れで確定・新しい操作で前の分を確定', async () => {
  const log = []; const ts = []; const u = createUndo({ ttlMs: 10, setT: (f) => { ts.push(f); return ts.length; }, clearT: () => {}, onShow: (l) => log.push('show:' + l), onHide: () => log.push('hide') });
  u.push({ label: 'A', undo: async () => log.push('undoA'), commit: () => log.push('commitA') });
  assert.equal(u.active(), true); assert.equal(await u.undo(), true); assert.deepEqual(log, ['show:A', 'hide', 'undoA']); assert.equal(u.active(), false);
  u.push({ label: 'B', undo: async () => log.push('undoB'), commit: () => log.push('commitB') }); ts.at(-1)();   // 時間切れ
  assert.ok(log.includes('commitB') && !log.includes('undoB')); assert.equal(u.active(), false);
  u.push({ label: 'C', undo: async () => {}, commit: () => log.push('commitC') }); u.push({ label: 'D', undo: async () => {}, commit: () => log.push('commitD') });
  assert.ok(log.includes('commitC') && !log.includes('commitD'), '新しい操作が来たら前のものが確定する'); assert.equal(await u.undo(), true); assert.equal(await u.undo(), false);
});
test('テンプレート・選択・保存した絞り込み', () => {
  const t = createTemplates(mem()); assert.equal(t.list().length, DEFAULTS.length);
  assert.equal(t.add('', 'x'), false); assert.equal(t.add('名前', '本文'), true); assert.equal(t.list().length, DEFAULTS.length + 1);
  const id = t.list().at(-1).id; t.remove(id); assert.equal(t.list().length, DEFAULTS.length);
  const s = mem(); s.setItem('nr-admin-templates', '{broken'); assert.equal(createTemplates(s).list().length, DEFAULTS.length, '壊れた保存値でも落ちない');
  let n = -1; const sel = createSelection((x) => { n = x; }); sel.toggle('a'); sel.setAll(['b', 'c']); assert.equal(n, 3); assert.equal(sel.toggle('a'), false); assert.equal(sel.size(), 2); sel.clear(); assert.equal(n, 0);
  const f = createFilters(mem()); assert.equal(f.save('', {}), false); f.save('未対応のバグ', { status: 'new', kind: 'bug', q: 'x'.repeat(200) });
  assert.equal(f.list()[0].q.length, 60); f.save('未対応のバグ', { status: 'open' }); assert.equal(f.list().length, 1); f.remove('未対応のバグ'); assert.equal(f.list().length, 0);
});
test('コマンドパレットの検索とショートカット', () => {
  assert.ok(score('受信', '受信トレイを開く') > score('受信', 'ダッシュボードを開く')); assert.equal(score('zzz', 'abc'), 0); assert.ok(score('ibx', 'inbox') > 0);
  const items = [{ label: 'ダッシュボードを開く' }, { label: '受信トレイを開く', hint: 'inbox' }]; assert.equal(rank('inbox', items)[0].label, '受信トレイを開く'); assert.equal(rank('', items).length, 2);
  const calls = []; let timer; const k = createKeys({ go: (v) => calls.push('go:' + v), openPalette: () => calls.push('pal'), focusSearch: () => calls.push('focus'), help: () => calls.push('help'), setT: (f) => { timer = f; return 1; }, clearT: () => {} });
  const ev = (key, o = {}) => ({ key, preventDefault() {}, target: { tagName: 'BODY' }, ...o });
  k(ev('k', { ctrlKey: true })); k(ev('g')); k(ev('i')); k(ev('/')); k(ev('?')); k(ev('g')); timer(); k(ev('i'));
  assert.deepEqual(calls, ['pal', 'go:inbox', 'focus', 'help'], '1 秒たつと g の待ちは解除される');
  assert.equal(k(ev('g', { target: { tagName: 'INPUT' } })), false, '入力欄では反応しない');
});
