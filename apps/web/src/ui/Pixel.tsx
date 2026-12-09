import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode } from 'react';
import { useId } from 'react';
import s from './pixel.module.css';

export function Panel({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <section className={s.panel}>
      {title && <h2 className={s.panelTitle}>{title}</h2>}
      {children}
    </section>
  );
}

type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'success';

export function Button({
  variant = 'primary',
  className,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant }) {
  const variantClass = variant === 'primary' ? '' : s[variant];
  return (
    <button
      type="button"
      className={[s.button, variantClass, className].filter(Boolean).join(' ')}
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
