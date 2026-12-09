import { describe, expect, it } from 'vitest';
import { ACCESSORY, BASE, HAIR } from '../src/ui/PixelAvatar.tsx';

describe('mapas del avatar', () => {
  it('todas las filas miden 16 píxeles y hay como mucho 16 filas', () => {
    const maps = [BASE, ...Object.values(HAIR), ...Object.values(ACCESSORY)];
    for (const m of maps) {
      expect(m.length).toBeLessThanOrEqual(16);
      for (const row of m) expect(row).toHaveLength(16);
    }
  });
});
