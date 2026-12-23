// パソコンの「AI」の画面の中身（ブロックの表を作るだけ。画面には触らない）。
import { DATA, MAX_STAGE, PARTS, STAGES } from './ai-core.js';
import { advice, greeting } from './ai-talk.js';

const aiYen = (n) => `¥${n.toLocaleString('en-US')}`, LOOK = [['many', '多い'], ['few', '少ない'], ['off', 'なし']];
/** 今すぐ強くできる部品の数（アイコンの赤い数字） */
export const readyParts = (ai) => PARTS.filter((p) => !ai.why(p.id)).length;
export function createAiUi({ ai, look: seen }) {
  let note = '';
  return {
    home() { note = ''; },
    blocks() {
      const s = ai.stage, done = PARTS.filter((p) => ai.level(p.id) > s).length, next = PARTS.find((p) => ai.level(p.id) === s && s < MAX_STAGE);
      return [
        { t: 'h', text: `🤖 ナイト　段階 ${s} / ${MAX_STAGE}「${STAGES[s]}」` }, { t: 'p', text: greeting(s), lead: 1 }, { t: 'p', text: `今やるとよい事: ${advice({ ...seen(), stage: s, next: next && next.name })}` },
        { t: 'kv', k: 'データ', v: String(ai.data) }, ...(ai.earn ? [{ t: 'kv', k: '1 日のかせぎ（銀行へ）', v: aiYen(ai.earn) }] : []), ...(note ? [{ t: 'p', text: note }] : []),
        { t: 'h', text: s < MAX_STAGE ? `部品（あと ${6 - done} 個で 段階 ${s + 1}「${STAGES[s + 1]}」）` : '部品（全部そろいました）' },
        ...PARTS.map((p) => { const c = ai.cost(p.id), why = ai.why(p.id); return { t: 'item', text: `${p.icon} ${p.name}　Lv ${ai.level(p.id)}${why && c ? `　${why}` : ''}`, acts: c ? [{ id: `a:up.${p.id}`, label: `${aiYen(c.yen)}・データ ${c.data}`, off: !!why }] : [] }; }),
        { t: 'p', text: `データは、敵を倒す（${DATA.kill}・大きい敵 ${DATA.big}・ボス ${DATA.boss}）、物資箱を開ける（${DATA.crate}）、跡地を取り返す（${DATA.ruin}）と増えます。` },
        { t: 'h', text: '街の光' }, { t: 'row', acts: LOOK.map(([id, label]) => ({ id: `a:look.${id}`, label, on: ai.show === id })) }, { t: 'p', text: '重い時は「少ない」か「なし」にしてください。' },
        { t: 'p', text: 'ナイトはゲームの中だけの AI です。ネットにはつながらず、お金もかかりません。' },
      ];
    },
    /** 押されたボタン（「a:」の後ろ） */
    act(id) {
      const [op, v] = id.split('.'); if (op === 'look') { ai.look(v); note = ''; return; } if (op !== 'up') return;
      const r = ai.upgrade(v), p = PARTS.find((q) => q.id === v); note = r.ok ? `${p.name} を Lv ${ai.level(v)} にしました。` : `できませんでした: ${r.why}`;
    },
  };
}
