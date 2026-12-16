import type { DateFormat, ImageRef, MonthData, TrackerStyle } from '../types';
import { daysInMonth, firstColumn, isWeekend, MONTHS, monthRange, WEEKDAYS_MON, WEEKDAYS_SUN } from '../lib/dates';
import { fontFamilyAttr } from '../lib/fonts';
import { Box } from './shapes';

export const PT = 0.3528; // mm per point

export interface RenderCtx {
  images: Record<string, string>; // imageId -> data URL
  dateFormat: DateFormat;
  weekStart: 0 | 1;
  showTicks: boolean;
  interactive?: {
    onToggle: (month: number, day: number, habit: number) => void;
    onSelectDay?: (month: number, day: number) => void;
    selectedDay?: { month: number; day: number } | null;
    today?: { year: number; month: number; day: number };
  };
}

export function ImageLayer({ x, y, w, h, img, ctx, id, rx = 0 }: { x: number; y: number; w: number; h: number; img?: ImageRef; ctx: RenderCtx; id: string; rx?: number }) {
  if (!img) return null;
  const src = ctx.images[img.imageId];
  if (!src) return null;
  const par = img.fit === 'cover' ? 'xMidYMid slice' : img.fit === 'contain' ? 'xMidYMid meet' : 'none';
  return (
    <g>
      <defs>
        <clipPath id={id}>
          <rect x={x} y={y} width={w} height={h} rx={rx || undefined} />
        </clipPath>
      </defs>
      <g clipPath={`url(#${id})`}>
        <image href={src} x={x} y={y} width={w} height={h} preserveAspectRatio={par} opacity={img.opacity} />
      </g>
    </g>
  );
}

function dash(style: TrackerStyle) {
  const w = style.grid.lineWidth;
  if (style.grid.lineStyle === 'dashed') return `${(w * 6).toFixed(2)} ${(w * 4).toFixed(2)}`;
  if (style.grid.lineStyle === 'dotted') return `${(w * 0.1).toFixed(2)} ${(w * 2.5).toFixed(2)}`;
  return undefined;
}

function wrap(text: string, maxChars: number): string[] {
  const out: string[] = [];
  for (const para of text.split(/\r?\n/)) {
    const words = para.split(/\s+/).filter(Boolean);
    let line = '';
    for (const w of words) {
      if ((line + ' ' + w).trim().length > maxChars && line) {
        out.push(line);
        line = w;
      } else line = (line + ' ' + w).trim();
    }
    out.push(line);
  }
  return out;
}

interface Props {
  idPrefix: string;
  W: number; // nominal width (mm)
  H: number; // nominal height (mm)
  year: number;
  month: number;
  habitCount: number;
  habits: string[];
  data: MonthData;
  style: TrackerStyle;
  ctx: RenderCtx;
  /** draw month background image inside the block */
  drawMonthBg: boolean;
  compact?: boolean; // used inside the yearly sheet
}

function getDayOnCalendar(location: number, monthSize: number, startCol: number) {
  const wrapDates = monthSize + startCol - 35;
  if(location < wrapDates){ // month has to wrap
      return location + monthSize - wrapDates + 1;
  }
  return location - startCol + 1;
}

export function MonthBlock({ idPrefix, W, H, year, month, habitCount, habits, data, style, ctx, drawMonthBg, compact }: Props) {
  const c = style.colors;
  const f = style.fonts;
  const n = Math.max(1, Math.min(10, habitCount));
  const habitFs = f.habits.size * PT;
  const lineH = Math.max(habitFs * 1.9, 5);
  const titleFs = f.title.size * PT * (compact ? 0.85 : 1);
  const labelFs = f.labels.size * PT;
  const dayFs = f.days.size * PT;
  const rad = style.grid.cornerRadius;
  const gap = style.grid.cellGap;
  const weekdayH = style.grid.showWeekdayHeader ? labelFs * 2 : 0;
  const notesH = Math.max(12, (H * style.layout.notesHeight) / 100);
  const dim = daysInMonth(year, month);
  const startCol = firstColumn(year, month, ctx.weekStart);
  const rows = 5;
  const headerFor = (cols: number) => Math.max(titleFs * 2.2 + labelFs * 2, 8 + labelFs * 1.6 + Math.ceil(n / cols) * lineH);
  let habitCols = 1;
  if (n > 4) {
    const rowH1 = (H - headerFor(1) - 6 - weekdayH - notesH) / rows;
    if (W > 240 || rowH1 < Math.max(22, W * 0.12)) habitCols = 2;
  }
  const habitRows = Math.ceil(n / habitCols);
  const headerH = headerFor(habitCols);
  const gridTop = headerH + 3 + weekdayH;
  const gridH = H - gridTop - 3 - notesH;
  const cellW = (W - gap * 6) / 7;
  const cellH = (gridH - gap * (rows - 1)) / rows;
  const da = dash(style);
  const fam = (k: keyof TrackerStyle['fonts']) => fontFamilyAttr(f[k].family);
  const weight = (k: keyof TrackerStyle['fonts']) => (f[k].bold ? 'bold' : 'normal');
  const boxColor = (i: number) => (style.box.multiColor ? style.box.habitColors[i % style.box.habitColors.length] : c.boxFill);
  const ia = ctx.interactive;

  // checkbox layout inside a cell
  const areaTop = dayFs * 1.35 + 0.8;
  const areaW = cellW - 1.6;
  const areaH = cellH - areaTop - 0.8;
  let best = { cols: n, rowsB: 1, size: 0 };
  for (let cols = 1; cols <= n; cols++) {
    const r = Math.ceil(n / cols);
    const size = Math.min(areaW / cols, areaH / r);
    if (size > best.size) best = { cols, rowsB: r, size };
  }
  const boxSize = Math.min(best.size * 0.78 * style.box.scale, 8);
  const pitch = best.size;

  const cells: React.ReactNode[] = [];
  const totalCells = rows * 7;
  for (let i = 0; i < totalCells; i++) {
    const day = getDayOnCalendar(i, dim, startCol);
    const col = i % 7;
    const row = Math.floor(i / 7);
    const x = col * (cellW + gap);
    const y = gridTop + row * (cellH + gap);
    const inMonth = day >= 1 && day <= dim;
    if (!inMonth) {
      if (style.grid.showOutsideCells)
        cells.push(<rect key={`o${i}`} x={x} y={y} width={cellW} height={cellH} rx={rad || undefined} fill={c.outsideBg} stroke={c.gridLine} strokeWidth={style.grid.lineWidth} strokeDasharray={da} opacity={0.6} />);
      continue;
    }
    const weekend = style.grid.highlightWeekends && isWeekend(year, month, day);
    const ticks = data.ticks[String(day)] ?? [];
    const selected = ia?.selectedDay && ia.selectedDay.month === month && ia.selectedDay.day === day;
    const isToday = ia?.today && ia.today.year === year && ia.today.month === month && ia.today.day === day;
    const groupW = best.cols * pitch;
    const groupH = best.rowsB * pitch;
    const gx = x + 0.8 + (areaW - groupW) / 2;
    const gy = y + areaTop + (areaH - groupH) / 2;
    cells.push(
      <g key={`d${day}`}>
        <rect x={x} y={y} width={cellW} height={cellH} rx={rad || undefined} fill={weekend ? c.weekendBg : c.cellBg} />
        <ImageLayer x={x} y={y} w={cellW} h={cellH} rx={rad} img={data.dayBg[String(day)]} ctx={ctx} id={`${idPrefix}-d${day}`} />
        <rect x={x} y={y} width={cellW} height={cellH} rx={rad || undefined} fill="none" stroke={c.gridLine} strokeWidth={style.grid.lineWidth} strokeDasharray={da} />
        {(selected || isToday) && (
          <rect x={x + 0.3} y={y + 0.3} width={cellW - 0.6} height={cellH - 0.6} rx={rad || undefined} fill="none" stroke={selected ? '#ff3d7f' : c.accent} strokeWidth={0.6} strokeDasharray={isToday && !selected ? '1 0.8' : undefined} />
        )}
        <text
          x={x + 1.2}
          y={y + dayFs * 1.05 + 0.4}
          fontSize={dayFs}
          fontFamily={fam('days')}
          fontWeight={weight('days')}
          fill={f.days.color}
          onClick={ia?.onSelectDay ? () => ia.onSelectDay!(month, day) : undefined}
          style={ia?.onSelectDay ? { cursor: 'pointer' } : undefined}
        >
          {day}
        </text>
        {Array.from({ length: n }, (_, h) => {
          const bc = h % best.cols;
          const br = Math.floor(h / best.cols);
          return (
            <Box
              key={h}
              shape={style.box.shape}
              cx={gx + bc * pitch + pitch / 2}
              cy={gy + br * pitch + pitch / 2}
              size={boxSize}
              stroke={style.box.multiColor ? boxColor(h) : c.boxStroke}
              strokeWidth={style.box.strokeWidth}
              fill={c.boxBg}
              ticked={ctx.showTicks && ticks.includes(h)}
              tickStyle={style.box.tickStyle}
              tickFill={boxColor(h)}
              tickMark={c.tickMark}
              label={style.box.numbered ? String(h + 1) : undefined}
              labelFont={fam('labels')}
              labelColor={f.labels.color}
              onClick={ia ? () => ia.onToggle(month, day, h) : undefined}
            />
          );
        })}
      </g>,
    );
  }

  // header
  const leftW = W * 0.36;
  const habitsX = leftW + 4;
  const habitsW = W - habitsX - 4;
  const hTop = 4 + labelFs * 1.6;
  const legend = Math.min(lineH * 0.6, 4.2);

  // notes
  const notesY = H - notesH;
  const notesFs = habitFs;
  const notesLineH = Math.max(notesFs * 1.7, 5);
  const notesTextTop = notesY + labelFs * 2.2;
  const maxNotesLines = Math.max(0, Math.floor((H - notesTextTop - 1.5) / notesLineH));
  const notesText = data.notes ? wrap(data.notes, Math.floor((W - 6) / (notesFs * 0.5))).slice(0, maxNotesLines) : [];

  const weekdays = ctx.weekStart === 1 ? WEEKDAYS_MON : WEEKDAYS_SUN;

  return (
    <g>
      <rect x={0} y={0} width={W} height={H} fill="none" />
      {drawMonthBg && <ImageLayer x={0} y={0} w={W} h={H} img={data.bg} ctx={ctx} id={`${idPrefix}-mbg`} rx={rad} />}
      {/* header */}
      {style.layout.headerBand && <rect x={0} y={0} width={W} height={headerH} rx={rad * 1.5 || undefined} fill={c.headerBg} />}
      <text x={5} y={headerH / 2 - labelFs * 0.2} fontSize={titleFs} fontFamily={fam('title')} fontWeight={weight('title')} fill={f.title.color}>
        {MONTHS[month]}
      </text>
      <text x={5} y={headerH / 2 + labelFs * 1.6} fontSize={labelFs * 1.4} fontFamily={fam('labels')} fontWeight="bold" fill={f.title.color} opacity={0.85}>
        {year}
      </text>
      {style.layout.showDateRange && (
        <text x={5} y={headerH / 2 + labelFs * 3.3} fontSize={labelFs * 0.9} fontFamily={fam('labels')} fill={f.labels.color}>
          {monthRange(year, month, ctx.dateFormat)}
        </text>
      )}
      <text x={habitsX} y={4 + labelFs} fontSize={labelFs} fontFamily={fam('labels')} fontWeight="bold" fill={style.layout.headerBand ? f.habits.color : f.labels.color} opacity={0.8}>
        {style.layout.habitsTitle}
      </text>
      {Array.from({ length: n }, (_, i) => {
        const hc = Math.floor(i / habitRows);
        const yb = hTop + ((i % habitRows) + 1) * lineH;
        const colW = (habitsW - (habitCols - 1) * 5) / habitCols;
        const hx = habitsX + hc * (colW + 5);
        return (
          <g key={`h${i}`}>
            <Box
              shape={style.box.shape}
              cx={hx + legend / 2}
              cy={yb - lineH * 0.35}
              size={legend}
              stroke={style.box.multiColor ? boxColor(i) : c.boxStroke}
              strokeWidth={style.box.strokeWidth}
              fill={style.box.multiColor ? boxColor(i) : c.boxBg}
              ticked={false}
              tickStyle={style.box.tickStyle}
              tickFill={boxColor(i)}
              tickMark={c.tickMark}
              label={String(i + 1)}
              labelFont={fam('labels')}
              labelColor={style.box.multiColor ? '#ffffff' : f.labels.color}
            />
            <line x1={hx + legend + 2} y1={yb} x2={hx + colW} y2={yb} stroke={c.habitLine} strokeWidth={0.25} />
            {habits[i] && (
              <text x={hx + legend + 3} y={yb - 1.1} fontSize={habitFs} fontFamily={fam('habits')} fontWeight={weight('habits')} fill={f.habits.color}>
                {habits[i]}
              </text>
            )}
          </g>
        );
      })}
      {/* weekday header */}
      {style.grid.showWeekdayHeader &&
        weekdays.map((wd, i) => (
          <text key={wd} x={i * (cellW + gap) + cellW / 2} y={headerH + 3 + labelFs * 1.3} fontSize={labelFs} fontFamily={fam('labels')} fontWeight="bold" fill={f.labels.color} textAnchor="middle">
            {wd}
          </text>
        ))}
      {cells}
      {/* notes */}
      <rect x={0} y={notesY} width={W} height={notesH} rx={rad || undefined} fill={c.notesBg} stroke={c.notesStroke} strokeWidth={style.grid.lineWidth} strokeDasharray={da} />
      <text x={3} y={notesY + labelFs * 1.5} fontSize={labelFs} fontFamily={fam('labels')} fontWeight="bold" fill={f.labels.color}>
        {style.layout.notesTitle}
      </text>
      {style.layout.notesLines &&
        Array.from({ length: maxNotesLines }, (_, i) => {
          const yy = notesTextTop + (i + 1) * notesLineH - notesLineH * 0.25;
          return <line key={`nl${i}`} x1={3} y1={yy} x2={W - 3} y2={yy} stroke={c.habitLine} strokeWidth={0.2} opacity={0.8} />;
        })}
      {notesText.map((t, i) => (
        <text key={`nt${i}`} x={3.5} y={notesTextTop + (i + 1) * notesLineH - notesLineH * 0.25 - 0.9} fontSize={notesFs} fontFamily={fam('habits')} fill={f.habits.color === '#ffffff' ? f.labels.color : f.habits.color}>
          {t}
        </text>
      ))}
    </g>
  );
}
