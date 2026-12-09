import type {
  ButtonHTMLAttributes,
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
} from 'react';
import { useId } from 'react';
import s from './pixel.module.css';

export function Panel({
  title,
  actions,
  children,
}: {
  title?: string;
  actions?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className={s.panel}>
      {(title || actions) && (
        <div className={s.panelHeader}>
          {title && <h2 className={s.panelTitle}>{title}</h2>}
          {actions}
        </div>
      )}
      {children}
    </section>
  );
}

type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'success';

export function Button({
  variant = 'primary',
  size,
  className,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant; size?: 'small' }) {
  const variantClass = variant === 'primary' ? '' : s[variant];
  return (
    <button
      type="button"
      className={[s.button, variantClass, size && s.small, className].filter(Boolean).join(' ')}
      {...props}
    />
  );
}

export function TextField({
  label,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & { label: string }) {
  const id = useId();
  return (
    <div className={s.field}>
      <label className={s.label} htmlFor={id}>
        {label}
      </label>
      <input id={id} className={s.input} {...props} />
    </div>
  );
}

export function SelectField({
  label,
  children,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement> & { label: string }) {
  const id = useId();
  return (
    <div className={s.field}>
      <label className={s.label} htmlFor={id}>
        {label}
      </label>
      <select id={id} className={s.select} {...props}>
        {children}
      </select>
    </div>
  );
}

/** Read-only level 1–5 as pixel pips. */
export function LevelPips({ level, label }: { level: number; label?: string }) {
  return (
    <span className={s.pips} role="img" aria-label={label ?? `Nivel ${level} de 5`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <span key={n} className={n <= level ? `${s.pip} ${s.pipOn}` : s.pip} />
      ))}
    </span>
  );
}

/** Editable level 1–5. */
export function LevelPicker({
  value,
  onChange,
  label,
}: {
  value: number;
  onChange: (n: number) => void;
  label: string;
}) {
  return (
    <span className={`${s.pips} ${s.pickable}`} role="radiogroup" aria-label={label}>
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          role="radio"
          aria-checked={n === value}
          aria-label={`Nivel ${n}`}
          title={`Nivel ${n}`}
          className={n <= value ? `${s.pip} ${s.pipOn}` : s.pip}
          onClick={() => onChange(n)}
        />
      ))}
    </span>
  );
}

export function Avatar({ name, color, size = 40 }: { name: string; color: string; size?: number }) {
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join('');
  return (
    <span
      className={s.avatar}
      aria-hidden="true"
      style={{
        width: size,
        height: size,
        background: `var(--c-${color})`,
        fontSize: Math.round(size / 3.4),
      }}
    >
      {initials}
    </span>
  );
}

/** Multi-select as toggle chips. */
export function ChipSelect<T extends number>({
  label,
  options,
  value,
  onChange,
  empty,
}: {
  label: string;
  options: { value: T; label: string }[];
  value: T[];
  onChange: (v: T[]) => void;
  empty?: string;
}) {
  return (
    <div className={s.field}>
      <span className={s.label}>{label}</span>
      {options.length === 0 ? (
        <span style={{ color: 'var(--text-muted)', fontSize: 13 }}>{empty ?? '—'}</span>
      ) : (
        <div className={s.chips}>
          {options.map((o) => {
            const on = value.includes(o.value);
            return (
              <button
                key={o.value}
                type="button"
                aria-pressed={on}
                className={on ? `${s.chip} ${s.chipOn}` : s.chip}
                onClick={() =>
                  onChange(on ? value.filter((v) => v !== o.value) : [...value, o.value])
                }
              >
                {o.label}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function Card({
  selected,
  children,
  onClick,
}: {
  selected?: boolean;
  children: ReactNode;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      className={selected ? `${s.card} ${s.cardSelected}` : s.card}
      onClick={onClick}
    >
      {children}
    </button>
  );
}

const TONES = {
  error: { tone: 'var(--c-red)', icon: '!!' },
  warning: { tone: 'var(--c-orange)', icon: '!' },
  info: { tone: 'var(--c-sky)', icon: 'i' },
  ok: { tone: 'var(--c-green)', icon: '✓' },
} as const;

export function Notice({
  severity,
  children,
}: {
  severity: keyof typeof TONES;
  children: ReactNode;
}) {
  const t = TONES[severity];
  return (
    <div className={s.notice} style={{ ['--tone' as string]: t.tone }}>
      <span className={s.noticeIcon}>{t.icon}</span>
      <div>{children}</div>
    </div>
  );
}

/**
 * "Barra de energía": carga de un trabajador. value en 0..1 (puede superar 1 = sobrecarga).
 * El color cambia por tramos: verde (<80 %), oro (80–100 %), rojo (>100 %).
 */
export function EnergyBar({ value, label }: { value: number; label: string }) {
  const pct = Math.round(value * 100);
  const fill = value > 1 ? 'var(--danger)' : value >= 0.8 ? 'var(--c-gold)' : 'var(--ok)';
  // Snap width to 5 % steps so the bar moves in visible "pixels"
  const width = Math.min(100, Math.round(pct / 5) * 5);
  return (
    <div className={s.barRow}>
      <div
        className={s.bar}
        role="meter"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={pct}
      >
        <div className={s.barFill} style={{ width: `${width}%`, ['--fill' as string]: fill }} />
      </div>
      <span className={s.barValue}>{pct} %</span>
    </div>
  );
}
