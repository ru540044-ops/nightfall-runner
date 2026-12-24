// カメラの画面（DOM）: 枠・ズーム・自撮り・シャッター。撮った後は、ひとことを付けて投稿・保存できる
import { createEditor } from './photo-edit.js';
const btn = (cls, text, f, label) => { const b = document.createElement('button'); b.type = 'button'; b.className = cls; b.textContent = text; if (label) b.setAttribute('aria-label', label); b.addEventListener('pointerdown', (e) => e.stopPropagation()); b.addEventListener('click', f); return b; }, div = (cls) => { const e = document.createElement('div'); e.className = cls; return e; };

export function createViewfinder(root) {
  const box = document.createElement('section'); box.className = 'finder'; box.hidden = true; box.setAttribute('aria-label', 'カメラ'); root.append(box); let o = null, busy = false;
  const F = {
    get open() { return !box.hidden; },
    /** opt = { zoom [倍率], self 自撮りできるか, name 機種, onLens(lens), onShot() → Promise<{url, small}>, onClose(), tags [], ready 投稿の文字, onPost(shot, text), onStory(shot, text), onSave(url), onRec() → Promise<絵の並び | null>, onClip(絵の並び, text) } */
    show(opt) { o = opt; busy = false; root.dataset.cam = 1; box.hidden = false; if (document.pointerLockElement) document.exitPointerLock(); view(); },
    close() { if (box.hidden) return; box.hidden = true; box.replaceChildren(); delete root.dataset.cam; const q = o; o = null; q?.onClose(); },
  }; let lens = null, video = false;
  function view() {
    lens = { zoom: 1, self: false }; o.onLens(lens); const frame = div('frame'), zooms = div('zooms'), row = div('row'), name = document.createElement('span'); name.className = 'dev'; name.textContent = o.name; frame.append(div('grid'));
    const kind = div('kinds'), pickKind = () => { box.classList.toggle('rec', video); kind.replaceChildren(...[['写真', false], ['動画', true]].map(([t, v]) => { const b = btn('pill' + (video === v ? ' on' : ''), t, () => { if (busy) return; video = v; pickKind(); }); b.setAttribute('aria-pressed', video === v); return b; })); }; pickKind();
    const draw = () => { zooms.replaceChildren(...(lens.self ? [btn('pill on', 'ポーズ', () => o.onPose())] : o.zoom.map((z) => { const b = btn('pill' + (lens.zoom === z ? ' on' : ''), z + '×', () => { lens.zoom = z; o.onLens(lens); draw(); }); b.setAttribute('aria-pressed', lens.zoom === z); return b; }))); };
    row.append(btn('side', '✕', () => F.close(), '閉じる'), btn('shutter', '', shoot, 'シャッター'), o.self ? btn('side', '⟲', () => { lens.self = !lens.self; lens.zoom = 1; o.onLens(lens); draw(); }, '自撮りに切り替え') : div('side')); draw(); box.replaceChildren(frame, name, zooms, kind, row);
  }
  async function shoot() { if (busy || !o) return; if (video) return film(); busy = true; const q = o, flash = div('flash'); const s = await q.onShot(); box.append(flash); setTimeout(() => flash.remove(), 260); busy = false; if (o === q) done(s); }
  /** 3 秒の動画。撮っている間は、ボタンのまわりに赤い輪 */
  async function film() { busy = true; const q = o, dot = div('recing'); dot.textContent = '録画中'; box.append(dot); box.classList.add('now'); const L = await q.onRec(); box.classList.remove('now'); dot.remove(); busy = false; if (o !== q) return; if (!L) { q.onFail?.(); return; } doneClip(L); }
  function doneClip(L) {
    const img = document.createElement('img'), side = div('after'), text = document.createElement('input'), q = o; img.src = L[0]; img.alt = '撮った動画'; let i = 0; const iv = setInterval(() => { if (!img.isConnected) return clearInterval(iv); img.src = L[(i = (i + 1) % L.length)]; }, 130); text.type = 'text'; text.maxLength = 120; text.placeholder = 'ひとこと'; text.setAttribute('aria-label', 'ひとこと'); text.addEventListener('pointerdown', (e) => e.stopPropagation());
    side.append(text, btn('main', 'ショート動画をのせる', () => { q.onClip(L, text.value); F.close(); }), btn('', '撮り直す', view), btn('', '閉じる', () => F.close())); box.replaceChildren(img, side);
  }
  function done(s, was = '') {
    const img = document.createElement('img'), side = div('after'), text = document.createElement('input'), tags = div('tags'); img.src = s.url; img.alt = '撮った写真'; text.type = 'text'; text.maxLength = 120; text.placeholder = 'ひとこと（書かなくても投稿できます）'; text.setAttribute('aria-label', 'ひとこと'); text.value = was; text.addEventListener('pointerdown', (e) => e.stopPropagation());
    for (const t of o.tags()) tags.append(btn('tag', t, () => { text.value = (text.value + ' ' + t).trim(); })); const q = o; side.append(text, tags, btn('main', '投稿する', () => { q.onPost(s, text.value); F.close(); }), btn('', '加工する', () => { const t = text.value; box.replaceChildren(...createEditor(s, (n) => { if (o === q) done(n || s, t); })); }), btn('', 'ストーリーにのせる', () => { q.onStory(s, text.value); F.close(); }), btn('', '端末に保存', () => q.onSave(s.url)), btn('', '撮り直す', view), btn('wide', '閉じる', () => F.close())); box.replaceChildren(img, side);
  }
  addEventListener('keydown', (e) => { if (box.hidden || e.repeat) return; if (e.target instanceof HTMLInputElement) { if (e.code === 'Escape') F.close(); else return; } if (e.code === 'Escape' || e.code === 'KeyC') F.close(); else if ((e.code === 'Space' || e.code === 'Enter') && box.querySelector('.shutter')) { e.preventDefault(); shoot(); } else return; e.stopImmediatePropagation(); }, true); return F;
}
