import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import type {
  Milestone,
  MilestoneInput,
  ProjectDetail,
  ProjectInput,
  Skill,
  Task,
  TaskInput,
} from '@pixelops/shared';
import { api, useAction, useProject, useSkills } from '../api.ts';
import { Button, ChipSelect, LevelPicker, Panel, SelectField, TextField } from '../ui/Pixel.tsx';
import { ProjectFields, fmtDate } from './ProjectFields.tsx';
import l from '../ui/layout.module.css';

export function ProjectDetailPage() {
  const id = Number(useParams().id);
  const project = useProject(id);
  const skills = useSkills();

  if (project.isLoading) return <p className={l.muted}>Cargando…</p>;
  if (!project.data) return <p className={l.error}>Proyecto no encontrado.</p>;
  return <Detail key={project.data.id} project={project.data} skills={skills.data ?? []} />;
}

function Detail({ project, skills }: { project: ProjectDetail; skills: Skill[] }) {
  const navigate = useNavigate();
  const [form, setForm] = useState<ProjectInput>({
    name: project.name,
    client: project.client,
    priority: project.priority,
    startDate: project.startDate,
  });
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const save = useAction((b: ProjectInput) => api.updateProject(project.id, b));
  const remove = useAction(() => api.deleteProject(project.id));
  const [taskEditing, setTaskEditing] = useState<number | 'new' | null>(null);
  const [msEditing, setMsEditing] = useState<number | 'new' | null>(null);

  const taskName = (tid: number) => project.tasks.find((t) => t.id === tid)?.name ?? '?';
  const skillName = (sid: number) => skills.find((s) => s.id === sid)?.name ?? '?';

  return (
    <>
      <div className={l.pageHeader}>
        <h1>{project.name}</h1>
        <div className={l.row}>
          <Link to="/proyectos" className={l.muted}>
            ← Proyectos
          </Link>
          <Button variant="success" onClick={() => navigate('/planificacion')}>
            Ver planificación
          </Button>
        </div>
      </div>

      <div className={l.split}>
        <div className={l.stack}>
          <Panel
            title="Tareas"
            actions={
              <Button size="small" onClick={() => setTaskEditing('new')}>
                + Tarea
              </Button>
            }
          >
            <ul className={l.list}>
              {taskEditing === 'new' && (
                <li>
                  <TaskForm
                    projectId={project.id}
                    task={null}
                    tasks={project.tasks}
                    skills={skills}
                    onDone={() => setTaskEditing(null)}
                  />
                </li>
              )}
              {project.tasks.map((t) =>
                taskEditing === t.id ? (
                  <li key={t.id}>
                    <TaskForm
                      projectId={project.id}
                      task={t}
                      tasks={project.tasks}
                      skills={skills}
                      onDone={() => setTaskEditing(null)}
                    />
                  </li>
                ) : (
                  <li key={t.id} className={l.listItem}>
                    <div>
                      <strong>{t.name}</strong>
                      <p className={l.muted}>
                        {t.effortHours} h · {skillName(t.skillId)} nivel {t.minLevel}+
                        {t.dependsOn.length > 0 &&
                          ` · después de ${t.dependsOn.map(taskName).join(', ')}`}
                      </p>
                    </div>
                    <Button size="small" variant="secondary" onClick={() => setTaskEditing(t.id)}>
                      Editar
                    </Button>
                  </li>
                ),
              )}
              {project.tasks.length === 0 && taskEditing !== 'new' && (
                <li className={l.muted}>Añade la primera tarea del proyecto.</li>
              )}
            </ul>
          </Panel>

          <Panel
            title="Hitos"
            actions={
              <Button size="small" onClick={() => setMsEditing('new')}>
                + Hito
              </Button>
            }
          >
            <ul className={l.list}>
              {msEditing === 'new' && (
                <li>
                  <MilestoneForm
                    projectId={project.id}
                    milestone={null}
                    tasks={project.tasks}
                    onDone={() => setMsEditing(null)}
                  />
                </li>
              )}
              {project.milestones.map((m) =>
                msEditing === m.id ? (
                  <li key={m.id}>
                    <MilestoneForm
                      projectId={project.id}
                      milestone={m}
                      tasks={project.tasks}
                      onDone={() => setMsEditing(null)}
                    />
                  </li>
                ) : (
                  <li key={m.id} className={l.listItem}>
                    <div>
                      <strong>◆ {m.name}</strong>
                      <p className={l.muted}>
                        Límite {fmtDate(m.dueDate)}
                        {m.taskIds.length > 0
                          ? ` · requiere ${m.taskIds.map(taskName).join(', ')}`
                          : ' · sin tareas asociadas'}
                      </p>
                    </div>
                    <Button size="small" variant="secondary" onClick={() => setMsEditing(m.id)}>
                      Editar
                    </Button>
                  </li>
                ),
              )}
              {project.milestones.length === 0 && msEditing !== 'new' && (
                <li className={l.muted}>Sin hitos. Un hito es una fecha que hay que cumplir.</li>
              )}
            </ul>
          </Panel>
        </div>

        <Panel title="Datos del proyecto">
          <div className={l.stack}>
            <ProjectFields
              value={form}
              onChange={(v) => {
                setForm(v);
                setSaved(false);
              }}
            />
            {error && <p className={l.error}>{error}</p>}
            {saved && <p className={l.muted}>Guardado.</p>}
            <div className={l.row}>
              <Button
                onClick={() =>
                  save.mutate(form, {
                    onSuccess: () => {
                      setError(null);
                      setSaved(true);
                    },
                    onError: (e) => setError(e.message),
                  })
                }
              >
                Guardar
              </Button>
              <Button
                variant="danger"
                onClick={() => {
                  if (confirm(`¿Borrar el proyecto «${project.name}» con todas sus tareas?`)) {
                    remove.mutate(undefined, { onSuccess: () => navigate('/proyectos') });
                  }
                }}
              >
                Borrar proyecto
              </Button>
            </div>
          </div>
        </Panel>
      </div>
    </>
  );
}

function TaskForm({
  projectId,
  task,
  tasks,
  skills,
  onDone,
}: {
  projectId: number;
  task: Task | null;
  tasks: Task[];
  skills: Skill[];
  onDone: () => void;
}) {
  const [form, setForm] = useState<TaskInput>(
    task ?? { name: '', effortHours: 8, skillId: skills[0]?.id ?? 0, minLevel: 2, dependsOn: [] },
  );
  const [error, setError] = useState<string | null>(null);
  const save = useAction((b: TaskInput) =>
    task ? api.updateTask(task.id, b) : api.createTask(projectId, b),
  );
  const remove = useAction(() => api.deleteTask(task!.id));
  const onError = (e: Error) => setError(e.message);

  return (
    <Panel title={task ? 'Editar tarea' : 'Nueva tarea'}>
      <div className={l.stack}>
        <div className={l.formGrid}>
          <div className={l.full}>
            <TextField
              label="Nombre"
              value={form.name}
              autoFocus
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </div>
          <TextField
            label="Esfuerzo (horas)"
            type="number"
            min={1}
            value={form.effortHours}
            onChange={(e) => setForm({ ...form, effortHours: Number(e.target.value) })}
          />
          <SelectField
            label="Habilidad"
            value={form.skillId}
            onChange={(e) => setForm({ ...form, skillId: Number(e.target.value) })}
          >
            {skills.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </SelectField>
          <div className={`${l.full} ${l.row}`}>
            <span className={l.muted}>Nivel mínimo</span>
            <LevelPicker
              label="Nivel mínimo"
              value={form.minLevel}
              onChange={(minLevel) => setForm({ ...form, minLevel })}
            />
          </div>
          <div className={l.full}>
            <ChipSelect
              label="Empieza después de"
              options={tasks
                .filter((t) => t.id !== task?.id)
                .map((t) => ({ value: t.id, label: t.name }))}
              value={form.dependsOn}
              onChange={(dependsOn) => setForm({ ...form, dependsOn })}
              empty="No hay otras tareas"
            />
          </div>
        </div>
        {error && <p className={l.error}>{error}</p>}
        <div className={l.row}>
          <Button onClick={() => save.mutate(form, { onSuccess: onDone, onError })}>Guardar</Button>
          <Button variant="secondary" onClick={onDone}>
            Cancelar
          </Button>
          {task && (
            <Button
              variant="danger"
              onClick={() => remove.mutate(undefined, { onSuccess: onDone, onError })}
            >
              Borrar
            </Button>
          )}
        </div>
      </div>
    </Panel>
  );
}

function MilestoneForm({
  projectId,
  milestone,
  tasks,
  onDone,
}: {
  projectId: number;
  milestone: Milestone | null;
  tasks: Task[];
  onDone: () => void;
}) {
  const [form, setForm] = useState<MilestoneInput>(
    milestone ?? { name: '', dueDate: '', taskIds: [] },
  );
  const [error, setError] = useState<string | null>(null);
  const save = useAction((b: MilestoneInput) =>
    milestone ? api.updateMilestone(milestone.id, b) : api.createMilestone(projectId, b),
  );
  const remove = useAction(() => api.deleteMilestone(milestone!.id));
  const onError = (e: Error) => setError(e.message);

  return (
    <Panel title={milestone ? 'Editar hito' : 'Nuevo hito'}>
      <div className={l.stack}>
        <div className={l.formGrid}>
          <TextField
            label="Nombre"
            value={form.name}
            autoFocus
            onChange={(e) => setForm({ ...form, name: e.target.value })}
          />
          <TextField
            label="Fecha límite"
            type="date"
            value={form.dueDate}
            onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
          />
          <div className={l.full}>
            <ChipSelect
              label="Tareas que deben estar terminadas"
              options={tasks.map((t) => ({ value: t.id, label: t.name }))}
              value={form.taskIds}
              onChange={(taskIds) => setForm({ ...form, taskIds })}
              empty="Primero añade tareas"
            />
          </div>
        </div>
        {error && <p className={l.error}>{error}</p>}
        <div className={l.row}>
          <Button onClick={() => save.mutate(form, { onSuccess: onDone, onError })}>Guardar</Button>
          <Button variant="secondary" onClick={onDone}>
            Cancelar
          </Button>
          {milestone && (
            <Button
              variant="danger"
              onClick={() => remove.mutate(undefined, { onSuccess: onDone, onError })}
            >
              Borrar
            </Button>
          )}
        </div>
      </div>
    </Panel>
  );
}
