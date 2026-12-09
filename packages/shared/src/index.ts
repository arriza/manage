import { z } from 'zod';

export const APP_NAME = 'PixelOps';

/** Response of GET /api/health. */
export const HealthResponseSchema = z.object({
  status: z.literal('ok'),
  db: z.boolean(),
  version: z.string(),
});
export type HealthResponse = z.infer<typeof HealthResponseSchema>;

/** ISO date without time (YYYY-MM-DD). Used across the domain for working days. */
export const IsoDateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Fecha con formato AAAA-MM-DD');
export type IsoDate = z.infer<typeof IsoDateSchema>;

const Id = z.number().int().positive();
const Name = z.string().trim().min(1, 'El nombre es obligatorio').max(120);

// ---------- Skills ----------
export const SkillInputSchema = z.object({ name: Name });
export const SkillSchema = SkillInputSchema.extend({ id: Id });
export type SkillInput = z.infer<typeof SkillInputSchema>;
export type Skill = z.infer<typeof SkillSchema>;

// ---------- Avatars ----------
export const HAIR_STYLES = ['short', 'long', 'curly', 'bun', 'buzz', 'fringe', 'bald'] as const;
export const ACCESSORIES = ['none', 'glasses', 'beard', 'headphones', 'cap'] as const;
export const SKIN_TONE_COUNT = 5;
export const HAIR_COLOR_COUNT = 6;

export const AvatarSchema = z.object({
  skin: z
    .number()
    .int()
    .min(0)
    .max(SKIN_TONE_COUNT - 1),
  hair: z.enum(HAIR_STYLES),
  hairColor: z
    .number()
    .int()
    .min(0)
    .max(HAIR_COLOR_COUNT - 1),
  accessory: z.enum(ACCESSORIES),
});
export type Avatar = z.infer<typeof AvatarSchema>;

export const DEFAULT_AVATAR: Avatar = { skin: 1, hair: 'short', hairColor: 1, accessory: 'none' };

/** Deterministic avatar from any text (e.g. a name), for defaults and "random" buttons. */
export function avatarFromSeed(seed: string): Avatar {
  let h = 2166136261;
  for (const ch of seed) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
  const pick = (n: number) => {
    const v = h % n;
    h = Math.floor(h / n) ^ Math.imul(h, 2654435761);
    h >>>= 0;
    return v;
  };
  return {
    skin: pick(SKIN_TONE_COUNT),
    hair: HAIR_STYLES[pick(HAIR_STYLES.length)]!,
    hairColor: pick(HAIR_COLOR_COUNT),
    accessory: pick(3) === 0 ? ACCESSORIES[1 + pick(ACCESSORIES.length - 1)]! : 'none',
  };
}

// ---------- Workers ----------
export const LevelSchema = z.number().int().min(1).max(5);
export const WorkerSkillSchema = z.object({ skillId: Id, level: LevelSchema });
export type WorkerSkill = z.infer<typeof WorkerSkillSchema>;

/** Palette token names a worker can use as their colour (see tokens.css). */
export const WORKER_COLORS = [
  'sky',
  'lime',
  'gold',
  'orange',
  'ice',
  'red',
  'green',
  'plum',
  'deep',
  'teal',
] as const;
export const WorkerColorSchema = z.enum(WORKER_COLORS);
export type WorkerColor = z.infer<typeof WorkerColorSchema>;

export const WorkerInputSchema = z.object({
  name: Name,
  color: WorkerColorSchema,
  avatar: AvatarSchema,
  weeklyHours: z.number().min(1).max(60),
  focus: z.number().min(0.1).max(1),
  skills: z
    .array(WorkerSkillSchema)
    .refine(
      (s) => new Set(s.map((x) => x.skillId)).size === s.length,
      'Habilidad repetida en el mismo trabajador',
    ),
});
export const WorkerSchema = WorkerInputSchema.extend({ id: Id });
export type WorkerInput = z.infer<typeof WorkerInputSchema>;
export type Worker = z.infer<typeof WorkerSchema>;

// ---------- Projects ----------
export const ProjectInputSchema = z.object({
  name: Name,
  client: z.string().trim().max(120).nullable(),
  priority: z.number().int().min(1).max(5),
  startDate: IsoDateSchema,
});
export const ProjectSchema = ProjectInputSchema.extend({ id: Id });
export type ProjectInput = z.infer<typeof ProjectInputSchema>;
export type Project = z.infer<typeof ProjectSchema>;

export const TaskInputSchema = z.object({
  name: Name,
  effortHours: z.number().positive().max(2000),
  skillId: Id,
  minLevel: LevelSchema,
  dependsOn: z.array(Id),
});
export const TaskSchema = TaskInputSchema.extend({ id: Id, projectId: Id });
export type TaskInput = z.infer<typeof TaskInputSchema>;
export type Task = z.infer<typeof TaskSchema>;

export const MilestoneInputSchema = z.object({
  name: Name,
  dueDate: IsoDateSchema,
  taskIds: z.array(Id),
});
export const MilestoneSchema = MilestoneInputSchema.extend({ id: Id, projectId: Id });
export type MilestoneInput = z.infer<typeof MilestoneInputSchema>;
export type Milestone = z.infer<typeof MilestoneSchema>;

export const ProjectDetailSchema = ProjectSchema.extend({
  tasks: z.array(TaskSchema),
  milestones: z.array(MilestoneSchema),
});
export type ProjectDetail = z.infer<typeof ProjectDetailSchema>;

// ---------- Planning ----------
export interface ScheduledDay {
  date: IsoDate;
  hours: number;
}

export interface ScheduledTask {
  taskId: number;
  projectId: number;
  workerId: number;
  start: IsoDate;
  end: IsoDate;
  days: ScheduledDay[];
}

export type WarningKind =
  | 'milestone_late'
  | 'milestone_unknown'
  | 'no_candidate'
  | 'blocked'
  | 'dependency_cycle'
  | 'bottleneck';

export interface PlanWarning {
  kind: WarningKind;
  severity: 'error' | 'warning' | 'info';
  message: string;
  projectId?: number;
  taskId?: number;
  milestoneId?: number;
  skillId?: number;
  workerId?: number;
}

export interface MilestoneStatus {
  milestoneId: number;
  projectId: number;
  dueDate: IsoDate;
  /** Day the last required task ends, or null if some task couldn't be scheduled. */
  expectedDate: IsoDate | null;
  /** Working days of delay (0 if on time). */
  lateDays: number;
}

export interface PlanResult {
  from: IsoDate;
  schedule: ScheduledTask[];
  milestones: MilestoneStatus[];
  warnings: PlanWarning[];
}
