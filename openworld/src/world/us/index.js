// アメリカの街の入口: 区画の作り方・形の表
import { SHAPES } from '../jp/fine.js';
import { createUsBuild } from './build.js';
import { US_SHAPES } from './shapes.js';

export function createUs() { const b = createUsBuild(); return { id: 'us', chunk: b.chunk, shapes: { ...SHAPES, ...US_SHAPES }, lit: () => false }; }
