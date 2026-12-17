import { PHOTO_SETS, PHOTO_SKY, FACADE_DETAIL, photoFile } from './tex/photo-manifest.js';
import { loadPhoto } from './tex/photo-loader.js';
import { SKY } from '../config/atmosphere.js';
import { TIERS } from './quality.js';

// 写真の質感を非同期に適用する（MID/HIGH のみ。LOW は従来のまま）。ゲームは待たず、読み込めたものから順に差し替える。
// 失敗しても手続き生成のまま動く（警告は 1 回だけ）。ティアの切替で適用/解除する
export function createPhotoApply({ world, dome, bus, getTier }) {
  let on = false, warned = false, token = 0;
  const warn = (e) => { if (!warned) { warned = true; console.warn('photo textures unavailable; using procedural', e?.message || e?.target?.src || e?.type || String(e)); } };

  async function apply() {
    const my = ++token, ph = world.photo;
    const ok = () => on && my === token;
    loadPhoto(PHOTO_SKY.file, { sky: true }).then(({ tex }) => { if (ok()) dome.setSky(tex, SKY.photo.sunDir, SKY.photo.tint); }).catch(warn);
    loadPhoto(photoFile('ground')).then(({ tex }) => { if (ok()) ph.setGround(tex, PHOTO_SETS.ground.tile); }).catch(warn);
    loadPhoto(photoFile('concrete')).then(({ tex }) => { if (ok()) ph.setRoof(tex); }).catch(warn);
    for (const [kind, [name, amt]] of Object.entries(FACADE_DETAIL)) loadPhoto(photoFile(name)).then(({ tex, mean }) => { if (ok()) ph.fb.setDetail(kind, tex, mean, amt); }).catch(warn);
  }
  function remove() { token++; const ph = world.photo; dome.setSky(null); ph.setGround(null); ph.setRoof(null); ph.fb.clearDetails(); }
  function setTier(name) { const want = !!TIERS[name]?.photo; if (want === on) return; on = want; if (on) apply(); else remove(); }
  setTier(getTier());
  bus.on('gfx:tier', ({ tier }) => setTier(tier));
}
