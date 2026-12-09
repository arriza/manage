import {
  DEFAULT_AVATAR,
  type Milestone,
  type Project,
  type Skill,
  type Task,
  type Worker,
} from '@pixelops/shared';
import type { PlanInput } from '../../src/index.ts';

/** 2027-01-04 is a Monday. */
export const MONDAY = '2027-01-04';

export const skills: Skill[] = [
  { id: 1, name: 'Backend' },
  { id: 2, name: 'Frontend' },
  { id: 3, name: 'Diseño' },
];

/** Worker with 8 productive hours per day (40 h, focus 1) unless overridden. */
export function worker(
  id: number,
  name: string,
  sk: Record<number, number>,
  extra: Partial<Worker> = {},
): Worker {
  return {
    id,
    name,
    color: 'sky',
    avatar: DEFAULT_AVATAR,
    weeklyHours: 40,
    focus: 1,
    skills: Object.entries(sk).map(([skillId, level]) => ({ skillId: Number(skillId), level })),
    ...extra,
  };
}

export function project(id: number, extra: Partial<Project> = {}): Project {
  return { id, name: `Proyecto ${id}`, client: null, priority: 3, startDate: MONDAY, ...extra };
}

export function task(
  id: number,
  projectId: number,
  effortHours: number,
  skillId: number,
  extra: Partial<Task> = {},
): Task {
  return {
    id,
    projectId,
    name: `Tarea ${id}`,
    effortHours,
    skillId,
    minLevel: 1,
    dependsOn: [],
    ...extra,
  };
}

export function milestone(
  id: number,
  projectId: number,
  dueDate: string,
  taskIds: number[],
): Milestone {
  return { id, projectId, name: `Hito ${id}`, dueDate, taskIds };
}

export function input(parts: Partial<PlanInput>): PlanInput {
  return { from: MONDAY, skills, workers: [], projects: [], tasks: [], milestones: [], ...parts };
}
