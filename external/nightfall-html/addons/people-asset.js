// 住人の形と絵の置き場。街の住人（people-view.js）と兵隊（squad-view.js）で、同じ物を使い回す（姿ごとに 1 回だけ読む）。
import { decodePerson } from './people-shape.js';

/** 絵の色を、肌・髪・上着・ズボンの所だけ、その人の色に替える */
export const PEOPLE_FRAG = `{ float nrK = vK * 255.; vec3 c = diffuseColor.rgb; float l = dot(c, vec3(.3, .59, .11));
  if (nrK < 30.) diffuseColor.rgb = min(vec3(1.), c * 1.14 + .008);
  else if (nrK < 90.) diffuseColor.rgb = mix(c, vHc * clamp(l / uMean.z, .25, 2.4), .85);
  else if (nrK >= 90. && nrK < 150.) diffuseColor.rgb = mix(c, vTc * clamp(l / uMean.x, .12, 2.), .88);
  else if (nrK >= 150. && nrK < 210.) diffuseColor.rgb = mix(c, vBc * clamp(l / uMean.y, .12, 2.2), .8); }\n`;
export const PEOPLE_VARY = { vary: 'varying float vK; varying vec3 vTc; varying vec3 vBc; varying vec3 vHc;\n', varyMain: ' vK = aK.y; vTc = iT; vBc = iB; vHc = iH;\n', fragHead: 'uniform vec3 uMean;\n' };

export function createAssets({ X, data, doc }) {
  const all = new Map();
  return {
    /** → { d: 形, piv, map: 絵, on: 絵が読めたか, shared: 頂点の表, U: 関節の場所 } */
    get(kind) {
      let a = all.get(kind); if (a) return a; const kit = X.kit(), e = data[kind], win = doc.defaultView, d = decodePerson(e, (s) => win.atob(s)), V = (v) => ({ value: new kit.Vec3(...v) }), at = (v, n) => new kit.Attribute(v, n);
      const img = new win.Image(), t = new kit.Texture(img); t.version = 0; t.flipY = false; t.colorSpace = 'srgb'; t.anisotropy = 4;
      a = { d, piv: e.piv, map: t, on: false, shared: { position: at(d.pos, 3), normal: at(d.nor, 3), uv: at(d.uv, 2), aW: at(d.w, 4), aK: at(d.k, 2) }, U: { uHip: V(e.piv.hip), uKnee: V(e.piv.knee), uSh: V(e.piv.sh), uEl: V(e.piv.el), uNeck: V(e.piv.neck), uMean: V([e.mean.top, e.mean.bot, e.mean.hair]) } };
      img.onload = () => { t.needsUpdate = true; a.on = true; }; img.src = 'data:image/webp;base64,' + e.tex; all.set(kind, a); return a;
    },
  };
}
