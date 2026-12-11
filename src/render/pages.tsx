import type { MonthData, Tracker } from '../types';
import { fontFamilyAttr } from '../lib/fonts';
import { ImageLayer, MonthBlock, PT, type RenderCtx } from './MonthBlock';

export interface PageSpec {
  tracker: Tracker;
  kind: 'month' | 'year';
  month: number;
}

export const emptyMonth = (): MonthData => ({ ticks: {}, notes: '', dayBg: {} });

export function monthData(t: Tracker, month: number): MonthData {
  return t.months[String(month)] ?? emptyMonth();
}

export function habitsFor(t: Tracker, month: number): string[] {
  const md = t.months[String(month)];
  if (t.kind === 'year' && md?.habits) return md.habits;
  return t.habits;
}

export function pageSize(spec: PageSpec): { w: number; h: number; format: 'a4' | 'a2'; orientation: 'portrait' | 'landscape' } {
  const o = spec.tracker.orientation;
  if (spec.kind === 'month') return o === 'portrait' ? { w: 210, h: 297, format: 'a4', orientation: o } : { w: 297, h: 210, format: 'a4', orientation: o };
  return o === 'portrait' ? { w: 420, h: 594, format: 'a2', orientation: o } : { w: 594, h: 420, format: 'a2', orientation: o };
}

export function pageLabel(spec: PageSpec) {
  return spec.kind === 'year' ? 'A2 yearly sheet' : 'A4 monthly page';
}

export function TrackerPage({ spec, ctx, idPrefix, className }: { spec: PageSpec; ctx: RenderCtx; idPrefix: string; className?: string }) {
  const { w, h } = pageSize(spec);
  const t = spec.tracker;
  const s = t.style;
  const m = s.layout.pageMargin;
  let body: React.ReactNode;
  if (spec.kind === 'month') {
    const iw = w - 2 * m, ih = h - 2 * m;
    const k = Math.min(iw, ih) / 190;
    body = (
      <g transform={`translate(${m} ${m}) scale(${k})`}>
        <MonthBlock idPrefix={idPrefix} W={iw / k} H={ih / k} year={t.year} month={spec.month} habitCount={t.habitCount} habits={habitsFor(t, spec.month)} data={monthData(t, spec.month)} style={s} ctx={ctx} drawMonthBg={false} />
      </g>
    );
  } else {
    const mm = m * 1.5;
    const landscape = t.orientation === 'landscape';
    const cols = landscape ? 4 : 3;
    const rows = landscape ? 3 : 4;
    const titleFs = s.fonts.title.size * PT * 2.2;
    const titleH = titleFs * 1.5;
    const gap = 8;
    const bw = (w - 2 * mm - gap * (cols - 1)) / cols;
    const bh = (h - 2 * mm - titleH - gap * (rows - 1)) / rows;
    const k = Math.min(bw / 190, bh / 200);
    const title = t.name?.trim() ? t.name : `Habit Tracker ${t.year}`;
    body = (
      <g>
        <text x={w / 2} y={mm + titleFs * 0.95} fontSize={titleFs} textAnchor="middle" fontFamily={fontFamilyAttr(s.fonts.title.family)} fontWeight={s.fonts.title.bold ? 'bold' : 'normal'} fill={isLight(s.fonts.title.color) === isLight(s.colors.pageBg) ? s.colors.accent : s.fonts.title.color}>
          {title}
        </text>
        {Array.from({ length: 12 }, (_, i) => {
          const c = i % cols, r = Math.floor(i / cols);
          const x = mm + c * (bw + gap);
          const y = mm + titleH + r * (bh + gap);
          const md = monthData(t, i);
          return (
            <g key={i}>
              <ImageLayer x={x} y={y} w={bw} h={bh} img={md.bg} ctx={ctx} id={`${idPrefix}-ybg${i}`} rx={s.grid.cornerRadius * k} />
              <g transform={`translate(${x} ${y}) scale(${k})`}>
                <MonthBlock idPrefix={`${idPrefix}-m${i}`} W={bw / k} H={bh / k} year={t.year} month={i} habitCount={t.habitCount} habits={habitsFor(t, i)} data={md} style={s} ctx={ctx} drawMonthBg={false} compact />
              </g>
            </g>
          );
        })}
      </g>
    );
  }
  const bgImg = spec.kind === 'year' ? t.yearBg : monthData(t, spec.month).bg;
  return (
    <svg xmlns="http://www.w3.org/2000/svg" className={className} viewBox={`0 0 ${w} ${h}`} width={`${w}mm`} height={`${h}mm`}>
      <rect x={0} y={0} width={w} height={h} fill={s.colors.pageBg} />
      <ImageLayer x={0} y={0} w={w} h={h} img={bgImg} ctx={ctx} id={`${idPrefix}-pbg`} />
      {body}
    </svg>
  );
}

function isLight(hex: string) {
  const v = hex.replace('#', '');
  if (v.length < 6) return true;
  const r = parseInt(v.slice(0, 2), 16), g = parseInt(v.slice(2, 4), 16), b = parseInt(v.slice(4, 6), 16);
  return (r * 299 + g * 587 + b * 114) / 1000 > 140;
}
