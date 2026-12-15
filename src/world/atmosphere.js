import { Color, DirectionalLight, FogExp2, HemisphereLight, BufferGeometry, Float32BufferAttribute, Points, PointsMaterial } from 'three';
import { ATMO } from '../config/atmosphere.js';

// 昼夜の空・フォグ・ライト・星を nightFactor(0..1) で補間
export function createAtmosphere(scene) {
  const hemi = new HemisphereLight(0xffffff, 0x444444, 1), sun = new DirectionalLight(0xffffff, 1);
  sun.position.set(-30, 60, 20);
  scene.add(hemi, sun);
  scene.fog = new FogExp2(0x000000, 0.01);
  scene.background = new Color();
  const pos = [];
  for (let i = 0; i < 260; i++) { const a = Math.random() * 6.283, e = 0.15 + Math.random() * 1.2, r = 190; pos.push(Math.cos(a) * Math.cos(e) * r, Math.sin(e) * r, Math.sin(a) * Math.cos(e) * r); }
  const sg = new BufferGeometry(); sg.setAttribute('position', new Float32BufferAttribute(pos, 3));
  const sm = new PointsMaterial({ color: 0xffffff, size: 1.6, sizeAttenuation: false, transparent: true, opacity: 0, fog: false });
  const stars = new Points(sg, sm); stars.frustumCulled = false; scene.add(stars);
  const a = new Color(), b = new Color();
  const mix = (t, k, nf) => t.copy(a.setHex(ATMO[k].day)).lerp(b.setHex(ATMO[k].night), nf);
  const num = (k, nf) => ATMO[k].day + (ATMO[k].night - ATMO[k].day) * nf;
  return {
    update(nf) {
      mix(scene.background, 'sky', nf); mix(scene.fog.color, 'fog', nf);
      scene.fog.density = num('fogDensity', nf);
      mix(hemi.color, 'hemiSky', nf); mix(hemi.groundColor, 'hemiGround', nf); hemi.intensity = num('hemiI', nf);
      mix(sun.color, 'sunColor', nf); sun.intensity = num('sunI', nf);
      sm.opacity = Math.max(0, nf * 1.2 - 0.2);
    },
  };
}
