// 勢力ごとに第2目標が変わる（faction は第3章で確定済み）
const HELP = {
  sky: { id: 'help', type: 'interact', target: 'npc_mira', text: 'ミラから補給を受け取る', radio: { start: 'ch4.help.start', done: 'ch4.help.done' } },
  iron: { id: 'help', type: 'interact', target: 'npc_gen', text: 'ゲンに護衛を要請する', radio: { start: 'ch4.help.start', done: 'ch4.help.done' } },
  none: { id: 'help', type: 'counter', counter: 'gens', value: 2, text: 'UV発電機を合計2基復旧する', radio: { start: 'ch4.help.start', done: 'ch4.help.done' } },
};
export default {
  id: 4, title: '地下の鼓動',
  summary: 'サカキ博士の研究メモを追ってUV区画へ。ジンの裏切りが明らかになり、レンは決断を迫られる。',
  spawn: [-14, 20, 8], mods: {},
  radio: { enter: 'ch4.enter', exit: 'ch4.exit' },
  objectives: (f) => [
    { id: 'memo', type: 'findLog', log: 'res_saka_1', text: 'サカキ博士の研究メモ（端末）を探す', radio: { start: 'ch4.memo.start', done: 'ch4.memo.done' } },
    HELP[f.faction] || HELP.none,
    { id: 'escort', type: 'escort', point: 'esc_a', text: '路地でミラと合流し、倉庫まで護衛する',
      spawn: { kind: 'escort', route: 'alley_escort', ambush: { 1: { biter: 3 }, 2: { runner: 2, biter: 2 } } },
      radio: { start: 'ch4.escort.start', done: 'ch4.escort.done' } },
    { id: 'jin', type: 'interact', target: 'npc_jin', text: '路地でジンと対峙する', radio: { start: 'ch4.jin.start' } },
    { id: 'jinChoice', type: 'choice', choice: 'jin', text: 'ジンの処遇を決める', radio: { start: 'ch4.jinChoice.start' } },
  ],
  next: () => 5,
};
