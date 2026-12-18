// 受信箱・お問い合わせ・プレゼント・コード入力の画面。ポーズ/タイトルの #options にボタンを足して開く
// ユーザー入力や運営メッセージは textContent だけで表示する（innerHTML は使わない）
import { el, isolate } from './dev-ui.js';
import { errorText, normalizeCode } from './online-core.js';

const UI_CSS = `
#nr-on-btn,#nr-code-btn{position:relative}
#nr-on-btn i{position:absolute;top:-6px;right:-6px;min-width:20px;height:20px;border-radius:10px;background:#e53935;color:#fff;font:700 12px/20px system-ui;text-align:center;font-style:normal;padding:0 4px}
#nr-on{position:fixed;inset:0;z-index:2147482000;background:#05090fee;color:#e8f1f8;font:14px/1.5 system-ui,-apple-system,sans-serif;display:flex;flex-direction:column;padding:max(8px,env(safe-area-inset-top)) max(8px,env(safe-area-inset-right)) max(8px,env(safe-area-inset-bottom)) max(8px,env(safe-area-inset-left));touch-action:pan-y}
#nr-on[hidden]{display:none}
#nr-on .top{display:flex;gap:6px;align-items:center;flex:0 0 auto}
#nr-on .top b{flex:1;font-size:16px}
#nr-on button,#nr-on select,#nr-on input[type=text],#nr-on textarea{min-height:44px;border-radius:10px;border:1px solid #4a6b86;background:#0f1d2b;color:#e8f1f8;font:inherit;padding:6px 10px}
#nr-on button{cursor:pointer;touch-action:manipulation}
#nr-on button.pri{background:#1b5e8f;border-color:#6fc3ff;font-weight:700}
#nr-on .tabs{display:flex;gap:6px;margin:8px 0;flex:0 0 auto;overflow-x:auto}
#nr-on .tabs button{flex:1 0 auto}
#nr-on .tabs button[aria-selected=true]{background:#1b5e8f;border-color:#6fc3ff}
#nr-on .pane{flex:1;overflow-y:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain}
#nr-on .card{background:#0d1824;border:1px solid #27425a;border-radius:10px;padding:10px;margin:0 0 8px}
#nr-on .card h4{margin:0 0 4px;font-size:14px}
#nr-on .card p{margin:0;white-space:pre-wrap;word-break:break-word}
#nr-on .card small{color:#8da0b3}
#nr-on label{display:block;margin:8px 0 2px;color:#a9bccd}
#nr-on input[type=text],#nr-on textarea,#nr-on select{width:100%;box-sizing:border-box}
#nr-on textarea{min-height:120px;resize:vertical}
#nr-on .hp{position:absolute;left:-9999px;width:1px;height:1px;overflow:hidden}
#nr-on .chk{display:flex;gap:8px;align-items:flex-start;margin:10px 0}
#nr-on .chk input{width:24px;height:24px;flex:0 0 auto}
#nr-on .msg{margin:8px 0;min-height:1.4em}
#nr-on .msg.err{color:#ff8a80}#nr-on .msg.ok{color:#9be29b}
`;
const TABS = [['inbox', '受信箱'], ['report', 'お問い合わせ'], ['gifts', 'プレゼント'], ['code', 'コード']];
const KINDS = [['bug', 'バグの報告'], ['inquiry', 'お問い合わせ']];
const when = (t) => { const d = new Date(t); const p = (n) => String(n).padStart(2, '0'); return `${d.getMonth() + 1}/${d.getDate()} ${p(d.getHours())}:${p(d.getMinutes())}`; };

// deps: { doc, online, claimGift(item)->{ok,error}, diagnostics()->object, history:{list,add} }
export function createOnlineUi({ doc, online, claimGift, diagnostics, history }) {
  const st = doc.createElement('style'); st.textContent = UI_CSS; doc.head.append(st);
  const root = isolate(el(doc, 'div', { id: 'nr-on', role: 'dialog', 'aria-modal': 'true', 'aria-label': '運営との連絡', hidden: '' }));
  const pane = el(doc, 'div', { class: 'pane' });
  const tabsBox = el(doc, 'div', { class: 'tabs', role: 'tablist' });
  const closeBtn = el(doc, 'button', { type: 'button', text: '閉じる', 'aria-label': '閉じる' });
  root.append(el(doc, 'div', { class: 'top' }, el(doc, 'b', { text: '運営との連絡' }), closeBtn), tabsBox, pane);
  doc.body.append(root);
  let state = { messages: [], gifts: [] }, tab = 'inbox', badgeEl = null, openBtn = null, codeBtn = null;

  const note = (cls, text) => { const n = el(doc, 'div', { class: `msg ${cls}`, role: 'status', text }); return n; };
  const card = (title, body, sub) => el(doc, 'div', { class: 'card' }, el(doc, 'h4', { text: title }), el(doc, 'p', { text: body }), sub ? el(doc, 'small', { text: sub }) : '');
  const count = () => state.messages.length + state.gifts.length;
  function updateBadge() { if (!badgeEl) return; const n = count(); badgeEl.textContent = String(n); badgeEl.hidden = !n; }

  const views = {
    inbox() {
      const box = el(doc, 'div');
      const items = [...state.messages.map((m) => ({ ...m, fresh: true })), ...history.list().filter((h) => !state.messages.some((m) => m.id === h.id))];
      if (!items.length) box.append(card('メッセージはありません', '運営からのお知らせが届くと、ここに表示されます。'));
      for (const m of items) box.append(card(m.title + (m.fresh ? '（新着）' : ''), m.body, when(m.created_at)));
      if (state.messages.length) {   // 表示したものは既読にして、端末に控えを残す
        const ids = state.messages.map((m) => m.id);
        state.messages.forEach((m) => history.add({ id: m.id, title: m.title, body: m.body, created_at: m.created_at }));
        online.markRead(ids); state = { ...state, messages: [] }; updateBadge();
      }
      return box;
    },
    report() {
      const kind = el(doc, 'select', { 'aria-label': '種類' }, ...KINDS.map(([v, t]) => el(doc, 'option', { value: v, text: t })));
      const subject = el(doc, 'input', { type: 'text', maxlength: '80', 'aria-label': '件名', placeholder: '件名（2 文字以上）' });
      const body = el(doc, 'textarea', { maxlength: '2000', 'aria-label': '内容', placeholder: 'いつ・どこで・何をしたら起きたかを書いてください' });
      const hp = el(doc, 'input', { type: 'text', name: 'website', tabindex: '-1', autocomplete: 'off', 'aria-hidden': 'true' });   // ハニーポット（人間には見えない）
      const consent = el(doc, 'input', { type: 'checkbox', id: 'nr-on-consent' });
      const out = note('', '');
      const send = el(doc, 'button', { type: 'button', class: 'pri', text: '送信する' });
      send.addEventListener('click', async () => {
        send.disabled = true; out.className = 'msg'; out.textContent = '送信中…';
        const r = await online.report({ kind: kind.value, subject: subject.value, body: body.value, website: hp.value, consent: consent.checked, diag: consent.checked ? diagnostics() : undefined });
        send.disabled = false;
        if (r.ok) { out.className = 'msg ok'; out.textContent = 'ありがとうございます。送信しました。返信は「受信箱」に届きます。'; subject.value = ''; body.value = ''; }
        else { out.className = 'msg err'; out.textContent = errorText(r.error); }
      });
      return el(doc, 'div', {},
        el(doc, 'div', { class: 'card' }, el(doc, 'p', { text: '個人情報（名前・住所・連絡先など）は書かないでください。バグを見つけて報告してくれた方には、お礼のプレゼントを送ることがあります。' })),
        el(doc, 'label', { text: '種類' }), kind, el(doc, 'label', { text: '件名' }), subject, el(doc, 'label', { text: '内容' }), body,
        el(doc, 'div', { class: 'hp' }, hp),
        el(doc, 'label', { class: 'chk', for: 'nr-on-consent' }, consent, el(doc, 'span', { text: '診断情報（画面の大きさ・ブラウザの種類・ゲームのバージョン）を一緒に送る' })),
        send, out);
    },
    gifts() {
      const box = el(doc, 'div'); const out = note('', '');
      if (!state.gifts.length) box.append(card('受け取れるプレゼントはありません', 'バグ報告のお礼などが届くと、ここに表示されます。'));
      for (const g of state.gifts) {
        const it = g.item || {};
        const b = el(doc, 'button', { type: 'button', class: 'pri', text: '受け取る' });
        b.addEventListener('click', async () => {
          b.disabled = true; out.className = 'msg'; out.textContent = '';
          const r = await claimGift(g);
          if (r.ok) { out.className = 'msg ok'; out.textContent = `${r.name || it.name || '武器'} を持ち物に入れました。`; state = { ...state, gifts: state.gifts.filter((x) => x.id !== g.id) }; updateBadge(); show('gifts', out.textContent); }
          else { b.disabled = false; out.className = 'msg err'; out.textContent = r.error === 'bag_full' ? '持ち物がいっぱいです。武器を捨ててからもう一度押してください。' : (r.error === 'unknown_weapon' ? '受け取りました。ただし、いま開いているゲームは古い版のため、このアイテムをまだ入れられません。ページを再読み込み（更新）すると、持ち物に入ります。' : errorText(r.error)); if (r.error === 'unknown_weapon') { state = { ...state, gifts: state.gifts.filter((x) => x.id !== g.id) }; updateBadge(); } }
        });
        box.append(el(doc, 'div', { class: 'card' }, el(doc, 'h4', { text: `${it.name || '武器'}（${it.tierName || ''}）` }), el(doc, 'p', { text: g.reason || '' }), b));
      }
      box.append(out); return box;
    },
    code() {
      const input = el(doc, 'input', { type: 'text', maxlength: '14', autocapitalize: 'characters', autocomplete: 'off', 'aria-label': '引換コード', placeholder: 'XXXX-XXXX-XXXX' });
      const out = note('', ''); const b = el(doc, 'button', { type: 'button', class: 'pri', text: '引き換える' });
      // ワンタップ貼り付け: クリップボードのコードを入力欄へ。読み取りが許可されない端末では、長押しで貼り付けてもらう
      const paste = el(doc, 'button', { type: 'button', text: '📋 貼り付け' });
      paste.addEventListener('click', async () => {
        let t = ''; try { t = await navigator.clipboard.readText(); } catch { t = ''; }
        const c = normalizeCode(t);
        if (c) { input.value = c; out.className = 'msg ok'; out.textContent = 'コードを貼り付けました。「引き換える」を押してください。'; }
        else { input.focus(); out.className = 'msg err'; out.textContent = t ? 'クリップボードにコードが見つかりません。' : '読み取れませんでした。入力欄を長押しして「ペースト」してください。'; }
      });
      input.addEventListener('input', () => { const c = normalizeCode(input.value); if (c && c !== input.value) input.value = c; });   // 手で貼り付けた文字も整える
      b.addEventListener('click', async () => {
        b.disabled = true; out.className = 'msg'; out.textContent = '確認中…';
        const r = await online.redeem(input.value.trim().toUpperCase());
        if (!r.ok) { b.disabled = false; out.className = 'msg err'; out.textContent = errorText(r.error); return; }
        const g = await claimGift({ id: null, item: r.item, local: true });   // コードは受け取り済みになるので、そのまま持ち物へ（入れられなければ後でやり直す）
        b.disabled = false;
        out.className = g.ok ? 'msg ok' : 'msg err';
        out.textContent = g.ok ? `${r.item.name} を持ち物に入れました。` : (g.error === 'bag_full' ? '持ち物がいっぱいでした。空きを作ると、次にゲームを開いたとき自動で受け取れます。' : (g.error === 'unknown_weapon' ? '受け取りました。ただし、いま開いているゲームは古い版のため、このアイテムをまだ入れられません。ページを再読み込み（更新）すると、持ち物に入ります。' : errorText(g.error)));
        if (g.ok) input.value = '';
      });
      return el(doc, 'div', {}, el(doc, 'div', { class: 'card' }, el(doc, 'p', { text: '運営から受け取った引換コードを入力してください。' })), el(doc, 'label', { text: 'コード' }), input, el(doc, 'div', { style: 'display:flex;gap:8px;margin-top:8px' }, paste, b), out);
    },
  };

  function show(name, msg) {
    tab = name; pane.replaceChildren(views[name]());
    if (msg && name === 'gifts') pane.append(note('ok', msg));
    for (const b of tabsBox.children) b.setAttribute('aria-selected', String(b.dataset.tab === name));
  }
  for (const [id, label] of TABS) {
    const b = el(doc, 'button', { type: 'button', role: 'tab', text: label, 'data-tab': id }); b.addEventListener('click', () => show(id)); tabsBox.append(b);
  }
  const open = (name) => { root.hidden = false; show(name || (state.gifts.length && !state.messages.length ? 'gifts' : 'inbox')); closeBtn.focus(); };
  const close = () => { root.hidden = true; };
  closeBtn.addEventListener('click', close);
  root.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });

  return {
    open, close, isOpen: () => !root.hidden,
    setState(next) { state = { messages: next.messages || [], gifts: next.gifts || [] }; updateBadge(); if (!root.hidden && tab !== 'code' && tab !== 'report') show(tab); },   // 入力中の画面（コード・お問い合わせ）は、定期更新で作り直さない（入力が消えるため）
    // ポーズ/タイトルのメニューにボタンを足す（複数回呼ばれても 1 つだけ）
    mountButton(host) {
      if (!host || host.querySelector('#nr-on-btn')) return;
      openBtn = el(doc, 'button', { id: 'nr-on-btn', type: 'button', text: '✉ 運営へ連絡' });
      badgeEl = el(doc, 'i', { hidden: '', text: '0' }); openBtn.append(badgeEl);
      openBtn.addEventListener('click', () => open()); host.append(openBtn); updateBadge();
    },
    // 「🔑 コード」ボタン: 押すと引換コードの入力へ直接入る
    mountCodeButton(host) {
      if (!host || host.querySelector('#nr-code-btn')) return;
      codeBtn = el(doc, 'button', { id: 'nr-code-btn', type: 'button', text: '🔑 コード' });
      codeBtn.addEventListener('click', () => open('code')); host.append(codeBtn);
    },
    unmountButton() { if (openBtn) openBtn.remove(); if (codeBtn) codeBtn.remove(); openBtn = null; codeBtn = null; badgeEl = null; },
  };
}
