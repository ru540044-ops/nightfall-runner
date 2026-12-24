// 日本の街の入口: 区画の作り方・形の表・初めの場所
import { createJpBuild } from './build.js';
import { SHAPES } from './fine.js';
import { LIT_UP, zoneAt } from './plan.js';
import { dome, jet, parasol } from '../us/shapes.js';
import { hoop } from '../hoop.js';

export function createJp() { const b = createJpBuild(); return { id: 'jp', chunk: b.chunk, shapes: { ...SHAPES, jet, hoop, dome, parasol }, lit: (x, z) => { const q = zoneAt(x, z); return !!q && LIT_UP.has(q.id); } }; }
