// メインクエストの現在の目標を、画面上部中央の小さな帯に出す（値が変わったときだけ DOM を更新）
const CSS = '#nrquest{position:fixed;left:50%;top:max(8px,env(safe-area-inset-top));transform:translateX(-50%);z-index:6;'
  + 'max-width:min(44vw,420px);padding:5px 12px;border-radius:10px;background:#091320d0;border-left:3px solid #ffb340;'
  + 'color:#ffe9c2;font:700 12px/1.3 system-ui,sans-serif;pointer-events:none;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
  + 'body.talking #nrquest,body.bagged #nrquest{display:none}#nrquest[hidden]{display:none}';

export function createHud({ story, doc = document }) {
  const st = doc.createElement('style'); st.textContent = CSS; doc.head.appendChild(st);
  const el = doc.createElement('div'); el.id = 'nrquest'; el.hidden = true; doc.body.appendChild(el);
  let last = null;
  return {
    tick() {
      const t = story.text();
      if (t === last) return;
      last = t; el.textContent = t; el.hidden = !t;
    },
  };
}
