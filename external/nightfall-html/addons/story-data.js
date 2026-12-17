// メインクエスト（全 5 幕）のデータ。台詞を足すだけで増やせる。giver/reporter は集落 id（リーダーに話しかけて受注/報告）
// 目標: talk = 報告先で話すだけ / deliver = 食材を n 個渡す / kill = 指定の敵（types 省略で何でも）を n 体
export const ACTS = [
  { id: 1, title: '伝言', giver: 'camp', reporter: 'hamlet', goal: { type: 'talk' },
    brief: 'ここは第4セクターの外れだ。UV灯が切れかけて、夜が長くなってる。ふたば集落のリーダーに伝言を届けてくれ。「野営地は無事だ。UVコアの手がかりを探している」と。',
    todo: 'ふたば集落のリーダーに伝言を届ける', report: '野営地から来たのか。無線のカナが言っていた通りだ。よく無事で着いたな。これは礼だ。', reward: { screws: 60, exp: 40 } },
  { id: 2, title: '腹ごしらえ', giver: 'hamlet', reporter: 'hamlet', goal: { type: 'deliver', n: 3 },
    brief: '人が増えて食料が足りない。食べ物を3つ集めて持ってきてくれないか。集落のスーパーで買ってもいいし、外で拾ってもいい。',
    todo: '食材を3つ集めてふたば集落のリーダーに渡す', report: 'ありがたい！ これで子どもたちも食べられる。先に進むなら、みなと村へ道を拓いてほしい。', reward: { screws: 90, exp: 80 } },
  { id: 3, title: '道を拓く', giver: 'hamlet', reporter: 'village', goal: { type: 'kill', n: 15 },
    brief: 'みなと村への道は、ゾンビだらけで誰も通れない。15体倒して道を拓いてくれ。終わったら、みなと村のリーダーに会うといい。',
    todo: 'ゾンビを15体倒して、みなと村のリーダーに会う', report: '本当に道を拓いたのか！ 俺たちは船と井戸を守るので手一杯だった。次は、くろがね拠点の力が要る。', reward: { screws: 150, exp: 160 } },
  { id: 4, title: '鉄の門', giver: 'village', reporter: 'fort', goal: { type: 'kill', n: 1, types: ['armored', 'giant'] },
    brief: 'くろがね拠点は壁が高い。でも門の前を、鎧ゾンビか巨人ゾンビがうろついて入れない。どちらか1体を倒して、拠点のリーダーに会ってくれ。',
    todo: '鎧ゾンビか巨人ゾンビを倒して、くろがね拠点のリーダーに会う', report: '門を塞いでいたやつを倒したか。いい腕だ。UVコアは大拠点にある。あそこの屋敷の奥だ。', reward: { screws: 260, exp: 300 } },
  { id: 5, title: '夜明けの王', giver: 'fort', reporter: 'citadel', goal: { type: 'kill', n: 1, types: ['king'] },
    brief: '大拠点の外に、ゾンビ王がいる。あいつがいる限り夜は終わらない。倒して、あかつき大拠点のリーダーに報告してくれ。',
    todo: 'ゾンビ王を倒して、あかつき大拠点のリーダーに報告する', report: 'ゾンビ王が倒れた……！ UVコアが動き出す。長い夜が、ようやく明けるぞ。', reward: { screws: 600, exp: 800 } },
];
export const EPILOGUE = 'おかげで第4セクターに朝が来た。UVコアの光は街の端まで届くだろう。また何かあったら頼む。';
export const FINALE = ['STORY CLEAR', '第4セクターに夜明けが来た'];
