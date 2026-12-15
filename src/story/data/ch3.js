export default {
  id: 3, title: '二つの旗',
  summary: 'ヴァンガードのゲンとスカイのミラが、それぞれ協力を求める。発電機を復旧し、どの旗を選ぶかを決める。',
  spawn: [-14, 20, 8], mods: {},
  radio: { enter: 'ch3.enter', exit: 'ch3.exit' },
  objectives: () => [
    { id: 'gen', type: 'interact', target: 'npc_gen', text: '路地の前哨でゲンの話を聞く', radio: { start: 'ch3.gen.start', done: 'ch3.gen.done' } },
    { id: 'power', type: 'counter', counter: 'gens', value: 1, text: 'UV発電機を1基復旧する', radio: { start: 'ch3.power.start', done: 'ch3.power.done' } },
    { id: 'faction', type: 'choice', choice: 'faction', text: '勢力を選ぶ', radio: { start: 'ch3.faction.start' } },
  ],
  next: () => 4,
};
