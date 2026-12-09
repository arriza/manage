import type { ReactNode } from 'react';
import { addDays, differenceInCalendarDays, format, isWeekend, parseISO } from 'date-fns';
import { es } from 'date-fns/locale';
import s from './gantt.module.css';

export interface GanttBar {
  key: string;
  start: string;
  end: string;
  color: string;
  label: string;
  title: string;
}

export interface GanttMarker {
  key: string;
  date: string;
  label: string;
  state: 'ok' | 'late' | 'unknown';
  /** Expected date when late. */
  expected?: string | null;
}

export type GanttRow =
  | { kind: 'group'; key: string; label: string; sub?: string; markers: GanttMarker[] }
  | {
      kind: 'item';
      key: string;
      label: string;
      sub?: string;
      icon?: ReactNode;
      bars: GanttBar[];
      missing?: string;
    };

const DAY_W = 28;
const ROW_H = 34;
const BAR_H = 22;
const LANE_GAP = 4;
const HEADER_H = 46;

/** Assigns overlapping bars to separate lanes. */
function lanes(bars: GanttBar[]): { bar: GanttBar; lane: number }[] {
  const ends: string[] = [];
  return [...bars]
    .sort((a, b) => a.start.localeCompare(b.start))
    .map((bar) => {
      let lane = ends.findIndex((e) => e < bar.start);
      if (lane === -1) lane = ends.length;
      ends[lane] = bar.end;
      return { bar, lane };
    });
}

export function Gantt({
  from,
  rows,
  minDays = 30,
}: {
  from: string;
  rows: GanttRow[];
  minDays?: number;
}) {
  const start = parseISO(from);
  const dates = rows.flatMap((r) =>
    r.kind === 'group'
      ? r.markers.flatMap((m) => [m.date, m.expected ?? m.date])
      : r.bars.map((b) => b.end),
  );
  const last = dates.reduce((a, b) => (a > b ? a : b), from);
  const nDays = Math.max(minDays, differenceInCalendarDays(parseISO(last), start) + 4);
  const days = Array.from({ length: nDays }, (_, i) => addDays(start, i));
  const x = (iso: string) => differenceInCalendarDays(parseISO(iso), start) * DAY_W;

  const laid = rows.map((r) => {
    if (r.kind === 'group')
      return { row: r, height: ROW_H, placed: [] as ReturnType<typeof lanes> };
    const placed = lanes(r.bars);
    const nLanes = Math.max(1, ...placed.map((p) => p.lane + 1));
    return { row: r, height: Math.max(ROW_H, nLanes * (BAR_H + LANE_GAP) + 8), placed };
  });
  const width = nDays * DAY_W;
  const height = laid.reduce((a, r) => a + r.height, 0);

  const ys = laid.map((_, i) => laid.slice(0, i).reduce((a, r) => a + r.height, 0));

  return (
    <div className={s.gantt}>
      <div className={s.labels}>
        <div className={s.labelHeader} style={{ height: HEADER_H }} />
        {laid.map(({ row, height }) => (
          <div
            key={row.key}
            className={row.kind === 'group' ? s.groupLabel : s.itemLabel}
            style={{ height }}
            title={row.label}
          >
            {row.kind === 'item' && row.icon}
            <span className={s.labelText}>
              <span className={s.labelMain}>{row.label}</span>
              {row.sub && <span className={s.labelSub}>{row.sub}</span>}
            </span>
          </div>
        ))}
      </div>

      <div className={s.scroll}>
        <svg
          width={width}
          height={HEADER_H + height}
          className={s.svg}
          role="img"
          aria-label="Diagrama de Gantt"
        >
          {/* Header */}
          {days.map((d, i) => {
            const firstOfMonth = d.getDate() === 1 || i === 0;
            return (
              <g key={i}>
                {firstOfMonth && (
                  <text x={i * DAY_W + 4} y={16} className={s.month}>
                    {format(d, 'MMMM yyyy', { locale: es })}
                  </text>
                )}
                <text
                  x={i * DAY_W + DAY_W / 2}
                  y={38}
                  textAnchor="middle"
                  className={isWeekend(d) ? s.dayWeekend : s.day}
                >
                  {d.getDate()}
                </text>
              </g>
            );
          })}

          <g transform={`translate(0, ${HEADER_H})`}>
            {/* Weekends */}
            {days.map((d, i) =>
              isWeekend(d) ? (
                <rect
                  key={i}
                  x={i * DAY_W}
                  y={0}
                  width={DAY_W}
                  height={height}
                  className={s.weekend}
                />
              ) : null,
            )}
            {/* Row separators and group backgrounds */}
            {laid.map(({ row, height: h }, i) => (
              <g key={row.key}>
                {row.kind === 'group' && (
                  <rect x={0} y={ys[i]} width={width} height={h} className={s.groupBg} />
                )}
                <line x1={0} x2={width} y1={ys[i]! + h} y2={ys[i]! + h} className={s.rowLine} />
              </g>
            ))}
            {/* Week lines */}
            {days.map((d, i) =>
              d.getDay() === 1 ? (
                <line
                  key={i}
                  x1={i * DAY_W}
                  x2={i * DAY_W}
                  y1={0}
                  y2={height}
                  className={s.weekLine}
                />
              ) : null,
            )}
            {/* Today */}
            <line x1={1} x2={1} y1={0} y2={height} className={s.today} />

            {laid.map(({ row, placed }, i) => {
              const top = ys[i]!;
              if (row.kind === 'group') {
                return row.markers.map((m) => {
                  const cx = x(m.date) + DAY_W / 2;
                  const cy = top + ROW_H / 2;
                  const tone =
                    m.state === 'ok'
                      ? 'var(--c-gold)'
                      : m.state === 'late'
                        ? 'var(--c-red)'
                        : 'var(--c-mist)';
                  return (
                    <g key={m.key}>
                      {m.state === 'late' && m.expected && (
                        <>
                          <line
                            x1={cx}
                            x2={x(m.expected) + DAY_W / 2}
                            y1={cy}
                            y2={cy}
                            className={s.lateLine}
                          />
                          <rect
                            x={x(m.expected) + DAY_W / 2 - 3}
                            y={cy - 3}
                            width={6}
                            height={6}
                            style={{ fill: 'var(--c-red)' }}
                          />
                        </>
                      )}
                      <rect
                        x={cx - 7}
                        y={cy - 7}
                        width={14}
                        height={14}
                        transform={`rotate(45 ${cx} ${cy})`}
                        style={{ fill: tone, stroke: 'var(--c-ink)', strokeWidth: 2 }}
                      >
                        <title>
                          {m.label} · límite {m.date}
                          {m.state === 'late'
                            ? ` · previsto ${m.expected}`
                            : m.state === 'unknown'
                              ? ' · sin calcular'
                              : ' · a tiempo'}
                        </title>
                      </rect>
                      <text
                        x={m.state === 'late' ? cx - 12 : cx + 12}
                        y={cy + 4}
                        textAnchor={m.state === 'late' ? 'end' : 'start'}
                        className={s.markerText}
                        style={{ fill: tone }}
                      >
                        {m.label}
                      </text>
                    </g>
                  );
                });
              }
              if (row.missing) {
                return (
                  <text key={row.key} x={8} y={top + ROW_H / 2 + 4} className={s.missing}>
                    {row.missing}
                  </text>
                );
              }
              return placed.map(({ bar, lane }) => {
                const bx = x(bar.start) + 1;
                const bw = x(bar.end) - x(bar.start) + DAY_W - 2;
                const by = top + 4 + lane * (BAR_H + LANE_GAP);
                return (
                  <g key={bar.key}>
                    <title>{bar.title}</title>
                    <rect
                      x={bx}
                      y={by}
                      width={bw}
                      height={BAR_H}
                      style={{ fill: `var(--c-${bar.color})` }}
                    />
                    <rect x={bx} y={by + BAR_H - 4} width={bw} height={4} className={s.barShade} />
                    <rect x={bx} y={by} width={bw} height={2} className={s.barLight} />
                    {bw >= bar.label.length * 7 + 10 && (
                      <text x={bx + 6} y={by + 15} className={s.barText}>
                        {bar.label}
                      </text>
                    )}
                  </g>
                );
              });
            })}
          </g>
        </svg>
      </div>
    </div>
  );
}
