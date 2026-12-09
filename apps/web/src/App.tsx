import { useQuery } from '@tanstack/react-query';
import { APP_NAME, HealthResponseSchema } from '@pixelops/shared';
import { Button, EnergyBar, Panel, TextField } from './ui/Pixel.tsx';
import s from './App.module.css';

const PALETTE = [
  'ink',
  'plum',
  'red',
  'orange',
  'gold',
  'lime',
  'green',
  'teal',
  'night',
  'deep',
  'sky',
  'ice',
  'paper',
  'mist',
  'slate',
  'stone',
];

async function fetchHealth() {
  const res = await fetch('/api/health');
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return HealthResponseSchema.parse(await res.json());
}

function ApiStatus() {
  const { data, isError, isLoading } = useQuery({
    queryKey: ['health'],
    queryFn: fetchHealth,
    retry: false,
  });
  if (isLoading) return <span className={s.status}>Conectando…</span>;
  if (isError || !data) return <span className={`${s.status} ${s.ko}`}>API: sin conexión</span>;
  return (
    <span className={`${s.status} ${data.db ? s.ok : s.ko}`}>
      API: OK · BD: {data.db ? 'OK' : 'ERROR'}
    </span>
  );
}

export function App() {
  return (
    <main className={s.shell}>
      <header className={s.header}>
        <div>
          <h1>{APP_NAME}</h1>
          <p className={s.subtitle}>Sala de pruebas del sistema visual · Fase 0</p>
        </div>
        <ApiStatus />
      </header>

      <div className={s.grid}>
        <Panel title="Botones">
          <div className={s.row}>
            <Button>Nueva misión</Button>
            <Button variant="secondary">Cancelar</Button>
            <Button variant="success">Planificar</Button>
            <Button variant="danger">Eliminar</Button>
            <Button disabled>Bloqueado</Button>
          </div>
        </Panel>

        <Panel title="Formulario">
          <div className={s.stack}>
            <TextField label="Nombre del personaje" placeholder="Ana García" />
            <TextField label="Horas semanales" type="number" defaultValue={40} />
          </div>
        </Panel>

        <Panel title="Barras de energía">
          <div className={s.stack}>
            <EnergyBar label="Carga de Ana" value={0.45} />
            <EnergyBar label="Carga de Luis" value={0.9} />
            <EnergyBar label="Carga de Marta" value={1.25} />
            <p className={s.muted}>Verde &lt; 80 % · oro 80–100 % · rojo = sobrecarga</p>
          </div>
        </Panel>

        <Panel title="Paleta">
          <div className={s.swatches}>
            {PALETTE.map((c) => (
              <div key={c} className={s.swatch} title={c} style={{ background: `var(--c-${c})` }} />
            ))}
          </div>
        </Panel>
      </div>
    </main>
  );
}
