import type { ProjectInput } from '@pixelops/shared';
import { LevelPicker, TextField } from '../ui/Pixel.tsx';
import l from '../ui/layout.module.css';

export const todayIso = () =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid' }).format(new Date());

/** YYYY-MM-DD → DD/MM/YYYY */
export const fmtDate = (iso: string) => iso.split('-').reverse().join('/');

export function ProjectFields({
  value,
  onChange,
}: {
  value: ProjectInput;
  onChange: (v: ProjectInput) => void;
}) {
  return (
    <div className={l.formGrid}>
      <div className={l.full}>
        <TextField
          label="Nombre"
          value={value.name}
          onChange={(e) => onChange({ ...value, name: e.target.value })}
        />
      </div>
      <TextField
        label="Cliente"
        value={value.client ?? ''}
        onChange={(e) => onChange({ ...value, client: e.target.value || null })}
      />
      <TextField
        label="Inicio"
        type="date"
        value={value.startDate}
        onChange={(e) => onChange({ ...value, startDate: e.target.value })}
      />
      <div className={`${l.full} ${l.row}`}>
        <span className={l.muted}>Prioridad</span>
        <LevelPicker
          label="Prioridad"
          value={value.priority}
          onChange={(priority) => onChange({ ...value, priority })}
        />
      </div>
    </div>
  );
}
