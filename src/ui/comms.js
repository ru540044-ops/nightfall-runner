import { bus } from '../core/events.js';

// 無線ウィンドウ: 新しいメッセージは即座に割り込み（古い通信は切れる）。タイプ表示 → 一定時間後に閉じる
export function createComms() {
  const win = document.getElementById('comms'), txt = document.getElementById('comms-t'), name = document.getElementById('comms-n');
  let iv = 0, to = 0;
  return {
    show(text, who = 'KANA', key) {
      clearInterval(iv); clearTimeout(to);
      if (name) name.textContent = 'RADIO // ' + who;
      win.classList.add('is-open'); txt.textContent = ''; bus.emit('radio', { text, who, key });
      let i = 0;
      iv = setInterval(() => {
        txt.textContent = text.slice(0, ++i);
        if (i >= text.length) { clearInterval(iv); to = setTimeout(() => win.classList.remove('is-open'), 4000 + text.length * 30); }
      }, 28);
    },
  };
}
