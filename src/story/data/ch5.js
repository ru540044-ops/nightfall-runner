// 第3目標は章内の選択(kana)で内容が変わるため byFlag を使う
export default {
  id: 5, title: '感染の夜',
  summary: '街全体を覆う長い夜。ハンターが常駐する中、通信塔が襲われる。レンはカナかデータかを選ぶ。',
  spawn: [-14, 20, 8], mods: { nightHunters: 1 },
  radio: { enter: 'ch5.enter', exit: 'ch5.exit' },
  objectives: () => [
    { id: 'defend', type: 'defend', point: 'defend_pt', r: 30, needNight: true, delay: 5, gap: 6, text: 'UV発電機を防衛する',
      waves: [{ biter: 4, runner: 1 }, { biter: 3, runner: 3 }, { runner: 3, hunter: 1 }],
      radio: { start: 'ch5.defend.start', wave: 'ch5.def.wave', done: 'ch5.defend.done' } },
    { id: 'night', type: 'surviveNight', text: '長い夜を耐え抜く（ハンターが常駐）', radio: { start: 'ch5.night.start', done: 'ch5.night.done' } },
    { id: 'kanaChoice', type: 'choice', choice: 'kana', text: 'カナか、データか', radio: { start: 'ch5.kanaChoice.start' } },
    { id: 'after', byFlag: { flag: 'kana', values: {
      save: { type: 'reachPoint', point: 'kana_spot', r: 4, text: 'カナの通信塔へ向かう', radio: { start: 'ch5.after.save.start', done: 'ch5.save.done' } },
      data: { type: 'interact', target: 'npc_saka', text: 'サカキの端末から研究データを回収する', radio: { start: 'ch5.after.data.start', done: 'ch5.data.done' } },
    } } },
  ],
  next: () => 6,
};
