// メインクエスト進行（受注・進捗・報告・保存）。ゲーム本体には依存せず、必要な物は引数で受ける
import { ACTS, EPILOGUE, FINALE } from './story-data.js';
const KEY = 'nr-story';
export const GRADED = (a) => a;

export function createStory({ G, kitchen, siteName, storage = localStorage }) {
  let st = { act: 0, accepted: false, p: 0 };
  try {
    const d = JSON.parse(storage.getItem(KEY));
    if (d && Number.isInteger(d.act) && d.act >= 0 && d.act <= ACTS.length) st = { act: d.act, accepted: !!d.accepted, p: Math.max(0, d.p | 0) };
  } catch { /* 新規 */ }
  const save = () => { try { storage.setItem(KEY, JSON.stringify(st)); } catch { /* 保存失敗は無視 */ } };
  const cur = () => ACTS[st.act];
  const held = () => Object.values(kitchen.bag || {}).reduce((a, n) => a + (n > 0 ? n : 0), 0);
  // 目標を満たしているか（talk は報告先で話せば満たす）
  const done = () => {
    const a = cur(); if (!a || !st.accepted) return false;
    if (a.goal.type === 'kill') return st.p >= a.goal.n;
    if (a.goal.type === 'deliver') return held() >= a.goal.n;
    return true;
  };
  const progress = () => {
    const a = cur(); if (!a) return '';
    if (a.goal.type === 'kill') return `${Math.min(st.p, a.goal.n)} / ${a.goal.n}`;
    if (a.goal.type === 'deliver') return `${Math.min(held(), a.goal.n)} / ${a.goal.n}`;
    return '';
  };
  const text = () => {   // HUD の一行
    const a = cur();
    if (!a) return '';
    if (!st.accepted) return `依頼 ${a.id}/${ACTS.length}：${siteName(a.giver)}のリーダーに会う`;
    return `依頼 ${a.id}/${ACTS.length}：${a.todo} ${progress()}`.trim();
  };
  const consume = (n) => {   // 弱い食材から n 個渡す
    const bag = kitchen.bag, names = Object.keys(bag).filter((k) => bag[k] > 0);
    let left = n;
    for (const name of names) { const take = Math.min(bag[name], left); bag[name] -= take; left -= take; if (!left) break; }
  };
  const back = [['back', 'ほかの話をする']];

  function root(siteId) {
    if (st.act >= ACTS.length) return { text: EPILOGUE, buttons: back };
    const a = cur();
    if (!st.accepted) {
      if (siteId !== a.giver) return { text: `次の依頼は${siteName(a.giver)}のリーダーから聞いてくれ。`, buttons: back };
      return { text: `【依頼 ${a.id}／${ACTS.length}：${a.title}】${a.brief}`, buttons: [['st:accept', '引き受ける'], ...back] };
    }
    if (done() && siteId === a.reporter) return { text: `【${a.title}】達成の報告だな。${a.goal.type === 'deliver' ? `食材を${a.goal.n}つ受け取るぞ。` : ''}`, buttons: [['st:report', '報告する'], ...back] };
    if (done()) return { text: `目標は達成した。報告は${siteName(a.reporter)}のリーダーへ。`, buttons: back };
    return { text: `【${a.title}】${a.todo}。（${progress() || '進行中'}）`, buttons: back };
  }
  function accept(siteId) {
    const a = cur();
    if (!a || st.accepted || siteId !== a.giver) return root(siteId);
    st.accepted = true; st.p = 0; save();
    G.toast(`依頼を受けた：${a.title}`);
    return { text: `頼んだぞ。${a.todo}。`, buttons: back };
  }
  function report(siteId) {
    const a = cur();
    if (!a || !st.accepted || !done() || siteId !== a.reporter) return root(siteId);
    if (a.goal.type === 'deliver') consume(a.goal.n);
    G.reward(a.reward.screws, a.reward.exp);
    st.act++; st.accepted = false; st.p = 0; save();
    G.toast(`依頼達成！ ネジ +${a.reward.screws}　EXP +${a.reward.exp}`);
    if (st.act >= ACTS.length) G.announce(FINALE[0], FINALE[1]);
    return { text: a.report, buttons: back };
  }
  return {
    step(cmd, siteId) {
      if (cmd === 'st:accept') return accept(siteId);
      if (cmd === 'st:report') return report(siteId);
      return root(siteId);
    },
    kill(enemy) {
      const a = cur();
      if (!a || !st.accepted || a.goal.type !== 'kill') return;
      if (a.goal.types && !a.goal.types.includes(enemy.type)) return;
      if (st.p < a.goal.n) { st.p++; save(); if (st.p === a.goal.n) G.toast(`目標達成：${a.todo.split('、')[0]}`); }
    },
    text, state: () => ({ ...st }), done,
  };
}
