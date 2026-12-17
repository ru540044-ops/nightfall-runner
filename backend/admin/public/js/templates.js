// 返信テンプレート（この端末のブラウザ内に保存）
const KEY = 'nr-admin-templates';
export const DEFAULTS = [
  { id: 'd1', title: '受け付けました', body: 'ご連絡ありがとうございます。内容を確認して対応します。少しお待ちください。' },
  { id: 'd2', title: '再現できました', body: '報告いただいた不具合を再現できました。修正を進めます。ご協力ありがとうございました。' },
  { id: 'd3', title: '情報が足りません', body: '確認のため、いつ・どこで・何をしたら起きたか（機種とブラウザも）を、もう少し詳しく教えてください。' },
];
export function createTemplates(storage = globalThis.localStorage) {
  const read = () => { try { const v = JSON.parse(storage.getItem(KEY)); return Array.isArray(v) ? v : null; } catch { return null; } };
  const write = (v) => { try { storage.setItem(KEY, JSON.stringify(v)); } catch { /* 保存できなくても動く */ } };
  return {
    list: () => read() ?? DEFAULTS,
    add(title, body) { const t = String(title || '').trim().slice(0, 40), b = String(body || '').trim().slice(0, 2000); if (!t || !b) return false; write([...(read() ?? DEFAULTS), { id: 't' + Date.now().toString(36), title: t, body: b }].slice(-30)); return true; },
    remove(id) { write((read() ?? DEFAULTS).filter((x) => x.id !== id)); },
  };
}
