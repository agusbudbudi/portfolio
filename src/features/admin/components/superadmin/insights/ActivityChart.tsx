import React, { useEffect, useRef, useState } from 'react';
import { parseDateId } from '../../../../../lib/dates';
import type { AdminStatsDay } from '../../../../../types/adminStats';
import { niceAxis, smoothPath } from './chartPath';

type SeriesKey = 'signups' | 'activeLearners';

// `total`: false for learners: a learner active on several days would be counted once per day.
const SERIES: { key: SeriesKey; label: string; color: string; dashed?: boolean; total?: false }[] = [
  { key: 'signups', label: 'Signup', color: '#3b9eff' },
  { key: 'activeLearners', label: 'Learner aktif per hari', color: '#0f9d76', total: false },
];

const HEIGHT = 220;
const PADDING = { top: 16, right: 16, bottom: 26, left: 28 };
const FALLBACK_WIDTH = 720;

const shortDate = (id: string) => parseDateId(id).toLocaleDateString('id-ID', { day: '2-digit', month: 'short' });

// Daily signups and active learners on one axis. Each series can be
// hidden with its legend button (aria-pressed). Sized in real pixels like
// the old booking trend chart so strokes do not stretch.
const ActivityChart: React.FC<{ data: AdminStatsDay[] }> = ({ data }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(FALLBACK_WIDTH);
  const [hidden, setHidden] = useState<Partial<Record<SeriesKey, boolean>>>({});
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry.contentRect.width > 0) setWidth(entry.contentRect.width);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const visible = SERIES.filter((s) => !hidden[s.key]);
  const totals = Object.fromEntries(SERIES.map((s) => [s.key, data.reduce((sum, d) => sum + d[s.key], 0)])) as Record<SeriesKey, number>;
  const maxValue = Math.max(1, ...data.flatMap((d) => visible.map((s) => d[s.key])));
  const { max: yMax, ticks: yTicks } = niceAxis(maxValue);

  const plotWidth = Math.max(1, width - PADDING.left - PADDING.right);
  const plotHeight = HEIGHT - PADDING.top - PADDING.bottom;
  const xAt = (i: number) => PADDING.left + (data.length <= 1 ? plotWidth / 2 : (i / (data.length - 1)) * plotWidth);
  const yAt = (v: number) => PADDING.top + plotHeight - (v / yMax) * plotHeight;
  const pathFor = (key: SeriesKey) => smoothPath(data.map((d, i) => [xAt(i), yAt(d[key])] as const));

  const labelCount = width < 480 ? 3 : 5;
  const labelIndices = Array.from(new Set(
    Array.from({ length: labelCount }, (_, i) => Math.round((i / (labelCount - 1)) * (data.length - 1)))
  ));

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = (((e.clientX - rect.left) / rect.width) * width - PADDING.left) / plotWidth;
    setHoverIndex(Math.min(data.length - 1, Math.max(0, Math.round(ratio * (data.length - 1)))));
  };

  const hovered = hoverIndex !== null ? data[hoverIndex] : null;

  return (
    <div>
      <div role="group" aria-label="Seri grafik" className="flex flex-wrap gap-2 mb-3">
        {SERIES.map((s) => {
          const on = !hidden[s.key];
          return (
            <button
              key={s.key}
              type="button"
              aria-pressed={on}
              onClick={() => setHidden((h) => ({ ...h, [s.key]: !h[s.key] }))}
              className={`inline-flex items-center gap-2 h-8 px-2.5 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                on ? 'border border-ld-frost bg-white text-ld-onyx' : 'border border-dashed border-ld-frost bg-ld-cloud text-ld-slate line-through'
              }`}
            >
              <span aria-hidden="true" className="w-3.5 border-t-[3px]" style={{ borderColor: s.color, borderStyle: s.dashed ? 'dashed' : 'solid' }} />
              {s.label}{s.total !== false && <> · <span className="tabular-nums">{totals[s.key]}</span></>}
            </button>
          );
        })}
      </div>

      <div ref={containerRef} className="relative">
        <svg
          width={width}
          height={HEIGHT}
          role="img"
          aria-label="Grafik aktivitas harian: signup dan learner aktif"
          className="touch-none block"
          onPointerMove={handlePointerMove}
          onPointerLeave={() => setHoverIndex(null)}
        >
          {yTicks.map((tick) => (
            <g key={tick}>
              <line x1={PADDING.left} x2={width - PADDING.right} y1={yAt(tick)} y2={yAt(tick)} className="stroke-ld-frost" strokeWidth={1} />
              <text x={PADDING.left - 6} y={yAt(tick) + 3} textAnchor="end" className="fill-ld-slate" fontSize={10}>{tick}</text>
            </g>
          ))}
          {labelIndices.map((i) => (
            <text key={i} x={xAt(i)} y={HEIGHT - 6} textAnchor={i === 0 ? 'start' : i === data.length - 1 ? 'end' : 'middle'} className="fill-ld-slate" fontSize={10}>
              {shortDate(data[i].date)}
            </text>
          ))}
          {visible.map((s) => (
            <path
              key={s.key}
              d={pathFor(s.key)}
              fill="none"
              stroke={s.color}
              strokeWidth={2}
              strokeDasharray={s.dashed ? '5 4' : undefined}
              strokeLinejoin="round"
              strokeLinecap="round"
            />
          ))}
          {hovered && hoverIndex !== null && (
            <>
              <line x1={xAt(hoverIndex)} x2={xAt(hoverIndex)} y1={PADDING.top} y2={PADDING.top + plotHeight} className="stroke-ld-ash" strokeWidth={1} />
              {visible.map((s) => (
                <circle key={s.key} cx={xAt(hoverIndex)} cy={yAt(hovered[s.key])} r={3.5} fill={s.color} stroke="#fff" strokeWidth={2} />
              ))}
            </>
          )}
        </svg>

        {hovered && hoverIndex !== null && (
          <div
            className={`absolute top-1 px-2.5 py-1.5 rounded-lg bg-ld-onyx text-white text-[11px] shadow-lg pointer-events-none whitespace-nowrap z-10 ${
              hoverIndex < data.length / 3 ? '' : hoverIndex > (data.length * 2) / 3 ? '-translate-x-full' : '-translate-x-1/2'
            }`}
            style={{ left: `${xAt(hoverIndex)}px` }}
          >
            <p className="m-0 font-semibold">
              {parseDateId(hovered.date).toLocaleDateString('id-ID', { weekday: 'short', day: '2-digit', month: 'short' })}
            </p>
            {visible.map((s) => (
              <p key={s.key} className="m-0 text-white/80">{s.label}: <span className="text-white font-medium">{hovered[s.key]}</span></p>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default ActivityChart;
