/**
 * Planning engine. Pure and deterministic: no I/O, no React, no database.
 * Full implementation arrives in phase 3 (see CLAUDE.md). For now it only
 * exposes the contract and the working-day calendar helper.
 */
import { addDays, format, isWeekend, parseISO } from 'date-fns';
import type { IsoDate } from '@pixelops/shared';

export interface PlanInput {
  tasks: readonly unknown[];
}

export interface PlanOutput {
  schedule: unknown[];
  warnings: unknown[];
}

export function plan(input: PlanInput): PlanOutput {
  if (input.tasks.length === 0) return { schedule: [], warnings: [] };
  throw new Error('El motor de planificación se implementa en la fase 3');
}

/** Working days (Mon–Fri) between two dates, inclusive, skipping the given holidays. */
export function workingDays(
  from: IsoDate,
  to: IsoDate,
  holidays: ReadonlySet<IsoDate> = new Set(),
): IsoDate[] {
  const result: IsoDate[] = [];
  const end = parseISO(to);
  for (let d = parseISO(from); d <= end; d = addDays(d, 1)) {
    const iso = format(d, 'yyyy-MM-dd');
    if (!isWeekend(d) && !holidays.has(iso)) result.push(iso);
  }
  return result;
}
