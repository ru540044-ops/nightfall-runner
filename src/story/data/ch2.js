export default {
  id: 2, title: '空の回廊',
  summary: 'カナの案内で屋上伝いにスカイ・コロニーを目指す。隙間を跳び、板橋を渡り、夜にはナイトハンターの影が迫る。',
  spawn: [12, 18, -30], mods: {},
  radio: { enter: 'ch2.enter', exit: 'ch2.exit' },
  objectives: () => [
    { id: 'bridge', type: 'reachPoint', point: 'bridge_mid', r: 4, text: '屋上伝いに板橋へ向かう', radio: { start: 'ch2.bridge.start', done: 'ch2.bridge.done' } },
    { id: 'gate', type: 'reachPoint', point: 'sky_gate', r: 4, text: 'スカイ・コロニーのゲートへ', radio: { start: 'ch2.gate.start', done: 'ch2.gate.done' } },
    { id: 'mira', type: 'interact', target: 'npc_mira', text: 'ミラと話す', radio: { start: 'ch2.mira.start', done: 'ch2.mira.done' } },
    { id: 'kill', type: 'kill', enemy: 'any', count: 3, text: '感染体を3体倒す（パイプ/キック）', radio: { start: 'ch2.kill.start', done: 'ch2.kill.done' } },
  ],
  next: () => 3,
};
