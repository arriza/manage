import { describe, expect, it } from 'vitest';
import { workingDays } from '../src/index.ts';

describe('workingDays', () => {
  it('salta fines de semana', () => {
    // 2026-12-11 is a Friday, 2026-12-14 a Monday
    expect(workingDays('2026-12-11', '2026-12-14')).toEqual(['2026-12-11', '2026-12-14']);
  });

  it('salta festivos', () => {
    expect(workingDays('2026-12-07', '2026-12-09', new Set(['2026-12-08']))).toEqual([
      '2026-12-07',
      '2026-12-09',
    ]);
  });

  it('devuelve vacío si el rango está invertido', () => {
    expect(workingDays('2026-12-10', '2026-12-09')).toEqual([]);
  });
});
