// 初回チュートリアル: 順番に 1 つずつ提示し、プレイヤーがその操作をしたら次へ。
// wait: { event } = bus イベントを待つ / { poll: 'move'|'look'|'dash' } = 入力状態を監視。touch / key は端末別の文言
export const TUTORIAL_STEPS = [
  { id: 'move', wait: { poll: 'move' }, touch: '左下のスティックで移動', key: 'WASD で移動' },
  { id: 'look', wait: { poll: 'look' }, touch: '画面の右半分をドラッグして視点を動かす', key: 'マウスで視点を動かす（クリックで開始）' },
  { id: 'jump', wait: { event: 'jump' }, touch: 'JUMP ボタンでジャンプ', key: 'Space でジャンプ' },
  { id: 'dash', wait: { poll: 'dash' }, touch: 'DASH を押しながら走る（スタミナを消費）', key: 'Shift を押しながら走る（スタミナを消費）' },
  { id: 'mantle', wait: { event: 'mantle' }, touch: '屋上の縁に向かってジャンプすると、自動でよじ登れる', key: '屋上の縁に向かってジャンプすると、自動でよじ登れる' },
  { id: 'attack', wait: { event: 'attack' }, touch: 'PIPE ボタンで鉄パイプ攻撃', key: '左クリックで鉄パイプ攻撃' },
  { id: 'kick', wait: { event: 'kick' }, touch: 'KICK で敵を蹴り飛ばして距離を取る', key: 'Q で敵を蹴り飛ばして距離を取る' },
  { id: 'light', wait: { event: 'lightToggle' }, touch: 'LIGHT で懐中電灯の ON/OFF（夜に必須）', key: 'F で懐中電灯の ON/OFF（夜に必須）' },
];
export const TUTORIAL_DONE_TEXT = 'チュートリアル完了。夜は UV の紫の光へ逃げ込もう。';
