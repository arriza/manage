import { integer, real, sqliteTable, text } from 'drizzle-orm/sqlite-core';
import { DEFAULT_AVATAR, type Avatar, type WorkerColor, type WorkerSkill } from '@pixelops/shared';

export const skills = sqliteTable('skills', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  name: text('name').notNull().unique(),
});

export const workers = sqliteTable('workers', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  name: text('name').notNull(),
  color: text('color').$type<WorkerColor>().notNull(),
  avatar: text('avatar', { mode: 'json' }).$type<Avatar>().notNull().default(DEFAULT_AVATAR),
  weeklyHours: real('weekly_hours').notNull(),
  focus: real('focus').notNull(),
  skills: text('skills', { mode: 'json' }).$type<WorkerSkill[]>().notNull(),
});

export const projects = sqliteTable('projects', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  name: text('name').notNull(),
  client: text('client'),
  priority: integer('priority').notNull(),
  startDate: text('start_date').notNull(),
});

export const tasks = sqliteTable('tasks', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  projectId: integer('project_id')
    .notNull()
    .references(() => projects.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  effortHours: real('effort_hours').notNull(),
  skillId: integer('skill_id')
    .notNull()
    .references(() => skills.id),
  minLevel: integer('min_level').notNull(),
  dependsOn: text('depends_on', { mode: 'json' }).$type<number[]>().notNull(),
});

export const milestones = sqliteTable('milestones', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  projectId: integer('project_id')
    .notNull()
    .references(() => projects.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  dueDate: text('due_date').notNull(),
  taskIds: text('task_ids', { mode: 'json' }).$type<number[]>().notNull(),
});
