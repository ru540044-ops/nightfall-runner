// エンディング定義と判定（docs/STORY_BIBLE.md 5 節と一致させる）
export const ENDINGS = {
  sky_dawn: { title: '空の夜明け', tone: 'good', text: ['屋上の街から夜が消えた。スカイ・コロニーの子供たちは、初めて星のない朝を見る。', '路地は影に残された。レンは光の縁に立ち、まだ走れる自分の脚を確かめる。'] },
  iron_order: { title: '鉄の秩序', tone: 'neutral', text: ['配給と規律のもと、街は静かになった。夜は来ない。外へ出る自由もない。', 'ゲンは言う。「これが生き延びるということだ」。レンの腕の数字は止まっていた。'] },
  lone_runner: { title: '孤独の走者', tone: 'neutral', text: ['コアは砕け、夜は戻った。誰の旗も背負わず、レンは次の屋上へ跳ぶ。', '無線の向こうでカナが笑う。「日没までに戻って来なよ」。'] },
  shared_dawn: { title: '共有の夜明け', tone: 'best', text: ['全員で灯した光が、街の端から端までを照らした。感染の波は引いていく。', 'レンのタイマーが止まる。カナの声が、朝を告げた。'] },
  eternal_night: { title: '永遠の夜', tone: 'bad', text: ['光は足りなかった。コアは暴走し、街は闇に沈む。', '最後に聞こえたのは、誰のものでもない警報だけだった。'] },
};
// state: { flags, counters }
export function resolveEnding(st) {
  const { final, faction, kana, jin } = st.flags, gens = st.counters.gens || 0;
  if (final === 'destroy') return 'lone_runner';
  if (final === 'release') return gens >= 3 && kana === 'save' && jin === 'spare' ? 'shared_dawn' : 'eternal_night';
  if (final === 'activate') {
    if (gens < 1) return 'eternal_night';
    return faction === 'sky' ? 'sky_dawn' : faction === 'iron' ? 'iron_order' : 'eternal_night';
  }
  return null;
}
