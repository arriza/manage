import { useMutation, useQueries, useQuery, useQueryClient } from '@tanstack/react-query';
import type {
  MilestoneInput,
  PlanResult,
  Project,
  ProjectDetail,
  ProjectInput,
  Skill,
  SkillInput,
  TaskInput,
  Worker,
  WorkerInput,
} from '@pixelops/shared';

async function request<T>(method: string, url: string, body?: unknown): Promise<T> {
  const res = await fetch(url, {
    method,
    headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!res.ok) {
    const err = (await res.json().catch(() => null)) as { error?: string } | null;
    throw new Error(err?.error ?? `Error ${res.status}`);
  }
  return (res.status === 204 ? undefined : await res.json()) as T;
}

export const api = {
  skills: () => request<Skill[]>('GET', '/api/skills'),
  createSkill: (b: SkillInput) => request<Skill>('POST', '/api/skills', b),
  updateSkill: (id: number, b: SkillInput) => request<Skill>('PUT', `/api/skills/${id}`, b),
  deleteSkill: (id: number) => request<void>('DELETE', `/api/skills/${id}`),

  workers: () => request<Worker[]>('GET', '/api/workers'),
  createWorker: (b: WorkerInput) => request<Worker>('POST', '/api/workers', b),
  updateWorker: (id: number, b: WorkerInput) => request<Worker>('PUT', `/api/workers/${id}`, b),
  deleteWorker: (id: number) => request<void>('DELETE', `/api/workers/${id}`),

  projects: () => request<Project[]>('GET', '/api/projects'),
  project: (id: number) => request<ProjectDetail>('GET', `/api/projects/${id}`),
  createProject: (b: ProjectInput) => request<Project>('POST', '/api/projects', b),
  updateProject: (id: number, b: ProjectInput) => request<Project>('PUT', `/api/projects/${id}`, b),
  deleteProject: (id: number) => request<void>('DELETE', `/api/projects/${id}`),

  createTask: (projectId: number, b: TaskInput) =>
    request('POST', `/api/projects/${projectId}/tasks`, b),
  updateTask: (id: number, b: TaskInput) => request('PUT', `/api/tasks/${id}`, b),
  deleteTask: (id: number) => request<void>('DELETE', `/api/tasks/${id}`),

  createMilestone: (projectId: number, b: MilestoneInput) =>
    request('POST', `/api/projects/${projectId}/milestones`, b),
  updateMilestone: (id: number, b: MilestoneInput) => request('PUT', `/api/milestones/${id}`, b),
  deleteMilestone: (id: number) => request<void>('DELETE', `/api/milestones/${id}`),

  plan: () => request<PlanResult>('GET', '/api/plan'),
};

export const useSkills = () => useQuery({ queryKey: ['skills'], queryFn: api.skills });
export const useWorkers = () => useQuery({ queryKey: ['workers'], queryFn: api.workers });
export const useProjects = () => useQuery({ queryKey: ['projects'], queryFn: api.projects });
export const useProject = (id: number) =>
  useQuery({ queryKey: ['projects', id], queryFn: () => api.project(id) });
export const usePlan = () => useQuery({ queryKey: ['plan'], queryFn: api.plan });

/** Details of every project (tasks + milestones), for the Gantt. */
export function useAllProjectDetails() {
  const projects = useProjects();
  const details = useQueries({
    queries: (projects.data ?? []).map((p) => ({
      queryKey: ['projects', p.id],
      queryFn: () => api.project(p.id),
    })),
  });
  return {
    data: details.every((d) => d.data) ? details.map((d) => d.data!) : undefined,
    isLoading: projects.isLoading || details.some((d) => d.isLoading),
  };
}

/** Mutation that refreshes all cached data afterwards (data sets are small). */
export function useAction<A>(fn: (arg: A) => Promise<unknown>) {
  const qc = useQueryClient();
  return useMutation({ mutationFn: fn, onSuccess: () => qc.invalidateQueries() });
}
