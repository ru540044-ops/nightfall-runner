export default {
  id: 6, title: '夜明けの選択',
  summary: 'UVコアのある屋上へ。起動の準備を耐え、街の夜をどうするかを最後に選ぶ。',
  spawn: [34, 20, -24], mods: { nightHunters: 1 },
  radio: { enter: 'ch6.enter' },
  objectives: () => [
    { id: 'core', type: 'reachZone', zone: 2, text: 'UVコアの屋上へ向かう', radio: { start: 'ch6.core.start', done: 'ch6.core.done' } },
    { id: 'hold', type: 'holdZone', zone: 2, seconds: 15, text: 'コアの起動準備を耐える', radio: { start: 'ch6.hold.start', done: 'ch6.hold.done' } },
    { id: 'boss', type: 'boss', point: 'core_boss', text: 'コアの守護者「アルファ・ハンター」を倒す',
      spawn: { kind: 'boss', at: [28, 20, -36] }, radio: { start: 'ch6.boss.start', done: 'ch6.boss.done' } },
    { id: 'final', type: 'choice', choice: 'final', text: 'UVコアの最終選択', radio: { start: 'ch6.final.start' } },
  ],
  next: null,
};
