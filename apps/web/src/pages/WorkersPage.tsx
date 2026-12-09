import { useState } from 'react';
import {
  WORKER_COLORS,
  avatarFromSeed,
  type Skill,
  type Worker,
  type WorkerInput,
} from '@pixelops/shared';
import { api, useAction, useSkills, useWorkers } from '../api.ts';
import {
  Button,
  Card,
  LevelPicker,
  LevelPips,
  Panel,
  SelectField,
  TextField,
} from '../ui/Pixel.tsx';
import { AvatarEditor } from '../ui/AvatarEditor.tsx';
import { PixelAvatar } from '../ui/PixelAvatar.tsx';
import l from '../ui/layout.module.css';

const COLOR_NAMES: Record<string, string> = {
  sky: 'Cielo',
  lime: 'Lima',
  gold: 'Oro',
  orange: 'Naranja',
  ice: 'Hielo',
  red: 'Rubí',
  green: 'Esmeralda',
  plum: 'Ciruela',
  deep: 'Zafiro',
  teal: 'Turquesa',
};

const emptyWorker = (): WorkerInput => ({
  name: '',
  color: 'sky',
  avatar: avatarFromSeed(String(Date.now())),
  weeklyHours: 40,
  focus: 0.8,
  skills: [],
});

export function WorkersPage() {
  const workers = useWorkers();
  const skills = useSkills();
  const [selected, setSelected] = useState<number | 'new' | null>(null);

  const editing =
    selected === 'new' ? null : (workers.data?.find((w) => w.id === selected) ?? null);
  const skillName = (id: number) => skills.data?.find((s) => s.id === id)?.name ?? '?';

  return (
    <>
      <div className={l.pageHeader}>
        <h1>Equipo</h1>
        <Button onClick={() => setSelected('new')}>+ Nuevo trabajador</Button>
      </div>

      <div className={l.split}>
        <div className={l.cards}>
          {workers.data?.map((w) => (
            <Card key={w.id} selected={w.id === selected} onClick={() => setSelected(w.id)}>
              <div className={l.row}>
                <PixelAvatar avatar={w.avatar} color={w.color} size={56} />
                <div>
                  <strong>{w.name}</strong>
                  <p className={l.muted}>
                    {w.weeklyHours} h/sem · foco {Math.round(w.focus * 100)} %
                  </p>
                </div>
              </div>
              <ul className={l.list}>
                {w.skills.map((s) => (
                  <li key={s.skillId} className={l.listItem}>
                    <span className={l.small}>{skillName(s.skillId)}</span>
                    <LevelPips level={s.level} />
                  </li>
                ))}
                {w.skills.length === 0 && <li className={l.muted}>Sin habilidades</li>}
              </ul>
            </Card>
          ))}
          {workers.data?.length === 0 && <p className={l.muted}>Aún no hay trabajadores.</p>}
        </div>

        <div className={l.stack}>
          {selected !== null && (
            <WorkerForm
              key={selected}
              worker={editing}
              skills={skills.data ?? []}
              onDone={(id) => setSelected(id)}
            />
          )}
          <SkillsCatalog skills={skills.data ?? []} />
        </div>
      </div>
    </>
  );
}

function WorkerForm({
  worker,
  skills,
  onDone,
}: {
  worker: Worker | null;
  skills: Skill[];
  onDone: (id: number | null) => void;
}) {
  const [form, setForm] = useState<WorkerInput>(worker ?? emptyWorker);
  const [error, setError] = useState<string | null>(null);
  const save = useAction((b: WorkerInput) =>
    worker ? api.updateWorker(worker.id, b) : api.createWorker(b),
  );
  const remove = useAction(() => api.deleteWorker(worker!.id));

  const unused = skills.filter((s) => !form.skills.some((x) => x.skillId === s.id));
  const set = <K extends keyof WorkerInput>(k: K, v: WorkerInput[K]) =>
    setForm((f) => ({ ...f, [k]: v }));

  const submit = () => {
    setError(null);
    save.mutate(form, {
      onSuccess: (w) => onDone((w as Worker).id),
      onError: (e) => setError(e.message),
    });
  };

  return (
    <Panel title={worker ? `Editar a ${worker.name}` : 'Nuevo trabajador'}>
      <div className={l.stack}>
        <TextField
          label="Nombre"
          value={form.name}
          onChange={(e) => set('name', e.target.value)}
          autoFocus={!worker}
        />
        <AvatarEditor
          avatar={form.avatar}
          color={form.color}
          onChange={(avatar) => set('avatar', avatar)}
        />
        <div className={l.formGrid}>
          <SelectField
            label="Color"
            value={form.color}
            onChange={(e) => set('color', e.target.value as WorkerInput['color'])}
          >
            {WORKER_COLORS.map((c) => (
              <option key={c} value={c}>
                {COLOR_NAMES[c]}
              </option>
            ))}
          </SelectField>
          <TextField
            label="Horas por semana"
            type="number"
            min={1}
            max={60}
            value={form.weeklyHours}
            onChange={(e) => set('weeklyHours', Number(e.target.value))}
          />
          <div className={l.full}>
            <TextField
              label={`Foco: ${Math.round(form.focus * 100)} % del tiempo es productivo`}
              type="range"
              min={10}
              max={100}
              step={5}
              value={Math.round(form.focus * 100)}
              onChange={(e) => set('focus', Number(e.target.value) / 100)}
            />
          </div>
        </div>

        <div className={l.stack}>
          <span className={l.muted}>Habilidades (nivel 1–5)</span>
          <ul className={l.list}>
            {form.skills.map((ws) => (
              <li key={ws.skillId} className={l.listItem}>
                <span>{skills.find((s) => s.id === ws.skillId)?.name}</span>
                <span className={l.row}>
                  <LevelPicker
                    label={`Nivel de ${skills.find((s) => s.id === ws.skillId)?.name}`}
                    value={ws.level}
                    onChange={(level) =>
                      set(
                        'skills',
                        form.skills.map((x) => (x.skillId === ws.skillId ? { ...x, level } : x)),
                      )
                    }
                  />
                  <Button
                    size="small"
                    variant="secondary"
                    aria-label="Quitar habilidad"
                    onClick={() =>
                      set(
                        'skills',
                        form.skills.filter((x) => x.skillId !== ws.skillId),
                      )
                    }
                  >
                    ✕
                  </Button>
                </span>
              </li>
            ))}
          </ul>
          {unused.length > 0 && (
            <SelectField
              label="Añadir habilidad"
              value=""
              onChange={(e) =>
                set('skills', [...form.skills, { skillId: Number(e.target.value), level: 3 }])
              }
            >
              <option value="" disabled>
                Elige una…
              </option>
              {unused.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </SelectField>
          )}
        </div>

        {error && <p className={l.error}>{error}</p>}
        <div className={l.row}>
          <Button onClick={submit} disabled={save.isPending}>
            Guardar
          </Button>
          <Button variant="secondary" onClick={() => onDone(null)}>
            Cerrar
          </Button>
          {worker && (
            <Button
              variant="danger"
              onClick={() => {
                if (confirm(`¿Borrar a ${worker.name}?`))
                  remove.mutate(undefined, { onSuccess: () => onDone(null) });
              }}
            >
              Borrar
            </Button>
          )}
        </div>
      </div>
    </Panel>
  );
}

function SkillsCatalog({ skills }: { skills: Skill[] }) {
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const create = useAction((n: string) => api.createSkill({ name: n }));
  const rename = useAction(({ id, n }: { id: number; n: string }) =>
    api.updateSkill(id, { name: n }),
  );
  const remove = useAction((id: number) => api.deleteSkill(id));
  const onError = (e: Error) => setError(e.message);

  return (
    <Panel title="Habilidades">
      <div className={l.stack}>
        <ul className={l.list}>
          {skills.map((s) => (
            <li key={s.id} className={l.listItem}>
              <span>{s.name}</span>
              <span className={l.row}>
                <Button
                  size="small"
                  variant="secondary"
                  onClick={() => {
                    const n = prompt('Nuevo nombre', s.name);
                    if (n && n !== s.name) rename.mutate({ id: s.id, n }, { onError });
                  }}
                >
                  Renombrar
                </Button>
                <Button
                  size="small"
                  variant="danger"
                  onClick={() => {
                    setError(null);
                    remove.mutate(s.id, { onError });
                  }}
                >
                  ✕
                </Button>
              </span>
            </li>
          ))}
        </ul>
        <form
          className={l.row}
          onSubmit={(e) => {
            e.preventDefault();
            setError(null);
            create.mutate(name, { onSuccess: () => setName(''), onError });
          }}
        >
          <div style={{ flex: 1 }}>
            <TextField
              label="Nueva habilidad"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
          <Button type="submit" variant="success" style={{ alignSelf: 'flex-end' }}>
            Añadir
          </Button>
        </form>
        {error && <p className={l.error}>{error}</p>}
      </div>
    </Panel>
  );
}
