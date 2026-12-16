// 昼夜の見た目（色は THREE.Color に渡す 16進）
export const ATMO = {
  sky:  { day: 0x8fa5b3, night: 0x04060b },
  fog:  { day: 0x9fb2bd, night: 0x04060b },
  fogDensity: { day: 0.0075, night: 0.026 },
  hemiSky: { day: 0xcfe0ee, night: 0x1a2440 }, hemiGround: { day: 0x4a4a48, night: 0x07080c },
  hemiI: { day: 1.7, night: 0.5 },
  sunColor: { day: 0xfff0d8, night: 0x5f7cc0 }, sunI: { day: 2.2, night: 0.35 },
  flashlight: { intensity: 650, angle: 0.36, penumbra: 0.55, distance: 48 },
};
// Bloom: 昼は強い光だけ、夜はネオン・窓・UV・目が滲む。値は 1 か所で調整する（初期案）
export const BLOOM = { radius: 0.4, day: { strength: 0.14, threshold: 2.6 }, night: { strength: 0.55, threshold: 0.95 } };
