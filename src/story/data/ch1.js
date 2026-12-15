export default {
  id: 1, title: '日没前',
  summary: '封鎖12日目。感染したレンは、無線の声カナに導かれて屋上でバッテリーを集め、UVゾーンで初めての夜を越える。',
  spawn: [12, 18, -30], mods: {},
  radio: { enter: 'ch1.enter', exit: 'ch1.exit' },
  objectives: () => [
    { id: 'bat', type: 'counter', counter: 'batteries', value: 3, text: '屋上のバッテリーを3個集める', radio: { done: 'ch1.bat.done' } },
    { id: 'zone', type: 'reachZone', zone: 'any', text: '紫のUVゾーンへ退避する', radio: { done: 'ch1.zone.done' } },
    { id: 'night', type: 'surviveNight', text: 'UVゾーンで夜を越える', radio: { done: 'ch1.night.done' } },
  ],
  next: () => 2,
};
