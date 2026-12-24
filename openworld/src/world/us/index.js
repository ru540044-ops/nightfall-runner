// アメリカの街の入口: 区画の作り方・形の表
import { SHAPES } from '../jp/fine.js';
import { createUsBuild } from './build.js';
import { BD, BW } from './plan.js';
import { US_SHAPES } from './shapes.js';
import { outer } from './wide.js';

export function createUs() { const b = createUsBuild(); return { id: 'us', chunk: b.chunk, shapes: { ...SHAPES, ...US_SHAPES }, /** 夜のライトアップ: カジノの大きなホテル */ lit: (x, z) => outer(Math.floor(x / BW), Math.floor(z / BD)) === 'casino' }; }
