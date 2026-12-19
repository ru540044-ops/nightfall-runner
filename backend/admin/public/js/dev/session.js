// ゲームを画面の中に入れてつなぐ共通部品（コマンドセンター用）。つなぎ方は開発ツールと同じ:
// 送り先 URL と相手（iframe）を厳密に確かめ、1 秒おきに「こんにちは」を送って待つ
import { el } from '../ui.js';
import { createBridge, DEFAULT_GAME, originOf } from './bridge.js';

export function createSession({ storeKey, alive, onHello = () => {}, onState = () => {}, say = () => {} }) {
  const urlIn = el('input', { value: localStorage.getItem(storeKey) || DEFAULT_GAME, 'aria-label': 'ゲームの URL', spellcheck: 'false', autocapitalize: 'off', inputmode: 'url' });
  const status = el('span', { class: 'tag', text: '接続待ち' }), frameBox = el('div', { class: 'dv-frame' });
  let bridge = null, hello = null, watch = null;
  const setStatus = (t, cls = '') => { status.textContent = t; status.className = `tag ${cls}`; };
  const hail = () => bridge && bridge.send({ cmd: 'snapshot' });
  const stop = () => { clearInterval(watch); bridge && bridge.dispose(); bridge = null; window.removeEventListener('hashchange', stop); };
  function connect() {
    stop(); frameBox.replaceChildren(); hello = null; window.addEventListener('hashchange', stop, { once: true });
    const url = urlIn.value.trim();
    if (!originOf(url)) { setStatus('URL が不正', 'bug'); say('https:// から始まる URL を入れてください', true); return; }
    localStorage.setItem(storeKey, url);
    const frame = el('iframe', { src: url, title: 'ゲーム', allow: 'fullscreen; autoplay', referrerpolicy: 'no-referrer' }); frameBox.append(frame);
    bridge = createBridge({ frame, gameUrl: url, on: {
      hello: (h) => { hello = h; setStatus('接続中', 'resolved'); onHello(h); },
      state: (s) => { if (!hello) hail(); setStatus('接続中', 'resolved'); onState(s); },
    } });
    setStatus('接続待ち', 'new'); let tries = 0;
    watch = setInterval(() => { if (!alive() || !frameBox.isConnected) return stop(); if (hello) return; if (++tries > 90) { setStatus('応答なし', 'bug'); clearInterval(watch); return; } hail(); }, 1000);
  }
  return { urlIn, status, frameBox, connect, stop, resetUrl: () => { urlIn.value = DEFAULT_GAME; connect(); },
    send: (cmd) => (bridge ? bridge.send(cmd) : Promise.resolve({ ok: false, msg: 'ゲームにつながっていません' })) };
}
