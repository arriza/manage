import { useState } from 'react';
import { useNavigate } from 'react-router';
import type { Project, ProjectInput } from '@pixelops/shared';
import { api, useAction, useProjects } from '../api.ts';
import { Button, Card, LevelPips, Panel } from '../ui/Pixel.tsx';
import { ProjectFields, fmtDate, todayIso } from './ProjectFields.tsx';
import l from '../ui/layout.module.css';

export function ProjectsPage() {
  const projects = useProjects();
  const navigate = useNavigate();
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState<ProjectInput>({
    name: '',
    client: null,
    priority: 3,
    startDate: todayIso(),
  });
  const [error, setError] = useState<string | null>(null);
  const create = useAction((b: ProjectInput) => api.createProject(b));

  return (
    <>
      <div className={l.pageHeader}>
        <h1>Proyectos</h1>
        <Button onClick={() => setCreating(true)}>+ Nuevo proyecto</Button>
      </div>
      <div className={l.split}>
        <div className={l.cards}>
          {projects.data?.map((p) => (
            <Card key={p.id} onClick={() => navigate(`/proyectos/${p.id}`)}>
              <strong>{p.name}</strong>
              <span className={l.muted}>{p.client ?? 'Sin cliente'}</span>
              <span className={l.row}>
                <span className={l.small}>Prioridad</span>
                <LevelPips level={p.priority} label={`Prioridad ${p.priority} de 5`} />
              </span>
              <span className={l.muted}>Empieza el {fmtDate(p.startDate)}</span>
            </Card>
          ))}
          {projects.data?.length === 0 && <p className={l.muted}>Aún no hay proyectos.</p>}
        </div>
        {creating && (
          <Panel title="Nuevo proyecto">
            <div className={l.stack}>
              <ProjectFields value={form} onChange={setForm} />
              {error && <p className={l.error}>{error}</p>}
              <div className={l.row}>
                <Button
                  onClick={() =>
                    create.mutate(form, {
                      onSuccess: (p) => navigate(`/proyectos/${(p as Project).id}`),
                      onError: (e) => setError(e.message),
                    })
                  }
                >
                  Crear
                </Button>
                <Button variant="secondary" onClick={() => setCreating(false)}>
                  Cancelar
                </Button>
              </div>
            </div>
          </Panel>
        )}
      </div>
    </>
  );
}
