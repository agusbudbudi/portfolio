import { describe, expect, it } from 'vitest';
import { cropRect } from './imageCrop';

describe('cropRect', () => {
  it('takes the full height of a wide image and slides horizontally', () => {
    expect(cropRect(4000, 1000, 16 / 9, { zoom: 1, x: 0, y: 0.5 })).toMatchObject({ sx: 0, sy: 0, sh: 1000 });
    const r = cropRect(4000, 1000, 16 / 9, { zoom: 1, x: 1, y: 0.5 });
    expect(r.sx + r.sw).toBeCloseTo(4000);
  });
  it('takes the full width of a tall image, centred by default', () => {
    const r = cropRect(1000, 2000, 16 / 9, { zoom: 1, x: 0.5, y: 0.5 });
    expect(r.sw).toBe(1000);
    expect(r.sh).toBeCloseTo(562.5);
    expect(r.sy).toBeCloseTo((2000 - 562.5) / 2);
  });
  it('zooms in and keeps the crop inside the image', () => {
    const r = cropRect(1920, 1080, 16 / 9, { zoom: 2, x: 2, y: -1 });
    expect(r.sw).toBe(960);
    expect(r.sx + r.sw).toBeLessThanOrEqual(1920);
    expect(r.sy).toBe(0);
  });
});
