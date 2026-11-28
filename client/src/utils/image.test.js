// MapMyDay · client/src/utils/image.test.js
// Tests for the photo size maths. (The canvas part needs a real browser: see the Step 5.5 browser check.)
// Step 5.5 · Week 5 · docs/FILE-STRUCTURE.md

import { describe, expect, it } from 'vitest';
import { fitSize, formatKb } from './image';

describe('fitSize', () => {
  it('a big landscape photo: the width becomes 256, the shape stays', () => {
    expect(fitSize(4000, 3000)).toEqual({ width: 256, height: 192 });
  });

  it('a big portrait photo: the height becomes 256', () => {
    expect(fitSize(3000, 4000)).toEqual({ width: 192, height: 256 });
  });

  it('a square photo: 256 x 256', () => {
    expect(fitSize(1080, 1080)).toEqual({ width: 256, height: 256 });
  });

  it('a small photo is never made bigger', () => {
    expect(fitSize(120, 80)).toEqual({ width: 120, height: 80 });
  });

  it('a very thin image keeps at least 1 pixel', () => {
    expect(fitSize(10000, 5)).toEqual({ width: 256, height: 1 });
  });
});

describe('formatKb', () => {
  it('rounds to whole KB, at least 1', () => {
    expect(formatKb(18432)).toBe('18 KB');
    expect(formatKb(200)).toBe('1 KB');
  });
});
