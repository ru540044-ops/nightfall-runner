// まん中に出る画面: 題・遊び方・敵将の処遇・切腹の場・勝ち負け
import { el, button } from './dom.js';
import { RECRUIT_RICE, SEPPUKU, WAVE } from '../core/config.js';
export function createScreens(root) {
  const veil = el('div', 'veil', null, root);
  veil.hidden = true;
  let kind = null;
  const show = (name, title, lines, actions, cls = '') => {
    kind = name; root.classList.toggle('title', name === 'title' || name === 'loading');
    veil.hidden = false; veil.className = `veil ${cls}`; veil.textContent = '';
    const card = el('div', 'card', null, veil);
    card.setAttribute('role', 'dialog'); card.setAttribute('aria-modal', 'true'); card.setAttribute('aria-label', title);
    el('h1', '', title, card);
    for (const t of lines) el('p', '', t, card);
    const row = el('div', 'row', null, card);
    for (const [label, fn, style, off] of actions) button(row, label, fn, style).disabled = !!off;
  };
  const hide = () => { kind = null; root.classList.remove('title'); veil.hidden = true; };
  return {
    hide,
    get kind() { return kind; },
    loading() { show('loading', '天下布武', ['城下を整えております…'], []); },
    failed(onRetry) { show('failed', '読み込めません', ['通信がとぎれたようです。電波のよい所で、もう一度ためしてください。'], [['もう一度', onRetry, 'gold']]); },
    title(hasSave, onNew, onContinue) {
      show('title', '天下布武', ['更地から城を建て、敵の総攻撃をしのげ。', '第一段: 天守を築き、総攻撃を退ける'],
        [...(hasSave ? [['つづきから', onContinue, 'gold']] : []), ['はじめから', onNew, hasSave ? '' : 'gold']], 'open');
    },
    help(onClose) {
      show('help', '遊び方', ['敵の陣が見えている。まもなく攻めて来る。',
        '部隊をタップして、行き先か敵をタップ。「総突撃」で全員が打って出る。',
        '森・岩山をタップすると、村人が木と石を運ぶ。敵を倒すか、敵の陣や荷車を襲うと、物資を奪える。',
        '石垣や堀で敵を足止めし、やぐらと弓で射る。味方は門を通る。',
        `${WAVE.totalEvery}回に 1 回は四方から総攻撃。本陣が落ちたら負け。`,
        '敵将を討つと、切腹か登用かを選べる。', '指 1 本で動かす・2 本で拡大と回転。'], [['いざ、出陣', onClose, 'gold']]);
    },
    captive(c, canRecruit, onPick) {
      show('captive', '敵将を捕らえた', [`${c.name} が引き出された。いかがする。`,
        `切腹させる: 威信 +${SEPPUKU.renown}（味方が強くなる）・金 +${SEPPUKU.gold}`, `家臣にする: 米 ${RECRUIT_RICE}。部隊の大将になり、その部隊が強くなる`],
      [['切腹させる', () => onPick('seppuku'), 'red'], ['家臣にする', () => onPick('recruit'), 'gold', !canRecruit]]);
    },
    scene(title, lines, onClose) { show('scene', title, lines, [['次へ', onClose, '']], 'dark'); },
    lost(onNew) { show('lost', '落城', ['本陣が落ちた。', 'もう一度、城を築き直せ。'], [['はじめから', onNew, 'gold']], 'dark'); },
    win(onGo) { show('win', '総攻撃を退けた！', ['天守は健在。第一段、成しとげた。', '次の版で、日本地図と天下統一が始まる。このまま守り続けることもできる。'], [['続ける', onGo, 'gold']]); },
  };
}
