// 昼夜の見た目（色は THREE.Color に渡す 16進）
export const ATMO = {
  sky:  { day: 0x8fa5b3, night: 0x04060b },
  fog:  { day: 0x9fb2bd, night: 0x0a0818 },
  fogDensity: { day: 0.0075, night: 0.026 },
  hemiSky: { day: 0xcfe0ee, night: 0x3a4f86 }, hemiGround: { day: 0x4a4a48, night: 0x07080c },
  hemiI: { day: 2.0, night: 1.0 },
  sunColor: { day: 0xfff0d8, night: 0x5f7cc0 }, sunI: { day: 2.4, night: 0.9 },
  flashlight: { intensity: 650, angle: 0.36, penumbra: 0.55, distance: 48 },
};
// Bloom: 昼は強い光だけ、夜はネオン・窓・UV・目が滲む。値は 1 か所で調整する（初期案）
export const BLOOM = { radius: 0.4, day: { strength: 0.14, threshold: 2.6 }, night: { strength: 0.55, threshold: 0.95 } };
// 空ドーム（昼夜兼用）。夕方(nf=0.5 付近)は地平線とフォグが橙に寄る。露出は昼を少し持ち上げて Neutral の暗さを補う
export const SKY = {
  zenith: { day: 0x5d85b8, night: 0x05060f }, horizon: { day: 0xb4c8d8, night: 0x1a1030 },
  glow: { day: 0x000000, night: 0x3a1c4e },        // 光害（夜の地平線上の紫の帯）
  dusk: { horizon: 0xff8a50, fog: 0xc98a70 },
  exposure: { day: 1.55, night: 1.2 },
  sunDir: [-30, 60, 20], moonDir: [25, 45, -30],
  // 夕焼けの写真（P1）。sunDir は写真の太陽の方向（scripts/fetch-polyhaven.py が出力）。lightLift は光源の仰角の持ち上げ（地面と屋根にも日が当たるように）
  photo: { sunDir: [0.792, 0.037, 0.61], tint: 0xffe6c8, lightLift: 0.24 },
};

// 雨（見た目のみ）。夜(nf > minNf)に、夜ごとの確率で降る。wet は路面の濡れ具合(0..1)で、上り/下りの速さ(1/秒)が違う
export const RAIN = { minNf: 0.8, chance: 0.6, riseRate: 0.2, fallRate: 0.06, count: { mid: 800, high: 1600 }, wetReflect: 0.55, baseReflect: 0.1 };
