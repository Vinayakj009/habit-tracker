import type { StyleTemplate, TrackerStyle } from '../types';

const RAINBOW = ['#e76f51','#f4a261','#e9c46a','#8ab17d','#2a9d8f','#4ea8de','#5e60ce','#9d4edd','#d65db1','#ff6f91'];

export const BASE_STYLE: TrackerStyle = {
  colors: {
    pageBg: '#ffffff',
    headerBg: '#eef2f7',
    gridLine: '#9aa5b1',
    cellBg: '#ffffff',
    weekendBg: '#f5f7fa',
    outsideBg: '#fafafa',
    boxStroke: '#52606d',
    boxBg: '#ffffff',
    boxFill: '#3e7cb1',
    tickMark: '#ffffff',
    habitLine: '#9aa5b1',
    notesBg: '#ffffff',
    notesStroke: '#9aa5b1',
    accent: '#3e7cb1',
  },
  fonts: {
    title: { family: 'Poppins', size: 30, bold: true, color: '#1f2933' },
    habits: { family: 'Poppins', size: 11, bold: false, color: '#323f4b' },
    days: { family: 'Poppins', size: 9, bold: true, color: '#323f4b' },
    labels: { family: 'Poppins', size: 9, bold: false, color: '#616e7c' },
  },
  box: { shape: 'rounded', tickStyle: 'fill', scale: 0.85, strokeWidth: 0.3, numbered: false, multiColor: false, habitColors: RAINBOW },
  grid: { lineWidth: 0.3, lineStyle: 'solid', cellGap: 1.5, cornerRadius: 1.5, highlightWeekends: true, showOutsideCells: true, showWeekdayHeader: true },
  layout: { pageMargin: 10, headerBand: true, showDateRange: true, notesHeight: 16, notesLines: true, notesTitle: 'Achievements & learnings', habitsTitle: 'Habits' },
};

type DeepPartial<T> = { [K in keyof T]?: T[K] extends object ? (T[K] extends unknown[] ? T[K] : DeepPartial<T[K]>) : T[K] };

function make(over: DeepPartial<TrackerStyle>): TrackerStyle {
  const s = structuredClone(BASE_STYLE);
  for (const k of Object.keys(over) as (keyof TrackerStyle)[]) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const src = (over as any)[k];
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const dst = (s as any)[k];
    for (const kk of Object.keys(src)) {
      if (src[kk] && typeof src[kk] === 'object' && !Array.isArray(src[kk])) dst[kk] = { ...dst[kk], ...src[kk] };
      else dst[kk] = src[kk];
    }
  }
  return s;
}

export const BUILT_IN_TEMPLATES: StyleTemplate[] = [
  { id: 'tpl-classic', name: 'Classic Blue', builtIn: true, style: BASE_STYLE },
  {
    id: 'tpl-pastel', name: 'Pastel Rainbow', builtIn: true,
    style: make({
      colors: { headerBg: '#fdf0f5', gridLine: '#e3c4d3', weekendBg: '#fff7fb', boxStroke: '#c58aa5', boxFill: '#f497b6', habitLine: '#e3c4d3', notesStroke: '#e3c4d3', accent: '#d6719a', outsideBg: '#fffafc' },
      fonts: { title: { family: 'Comfortaa', size: 30, bold: true, color: '#8a3b5f' }, habits: { family: 'Comfortaa', size: 9.5, bold: false, color: '#6b3a52' }, days: { family: 'Comfortaa', size: 9, bold: true, color: '#8a3b5f' }, labels: { family: 'Comfortaa', size: 8.5, bold: false, color: '#a0668a' } },
      box: { shape: 'circle', multiColor: true, habitColors: ['#f497b6','#f9b384','#f7d774','#a8d5a2','#86c5d8','#9fb4f2','#c3a6f2','#e7a6e0','#f2a6a6','#a6e3d0'] },
      grid: { cornerRadius: 3, cellGap: 2 },
    }),
  },
  {
    id: 'tpl-notebook', name: 'Handwritten Notebook', builtIn: true,
    style: make({
      colors: { pageBg: '#fffdf5', headerBg: '#fff6d6', gridLine: '#8fa9c4', cellBg: '#fffdf5', weekendBg: '#fbf6e6', boxStroke: '#3b4a5a', boxBg: '#fffdf5', boxFill: '#2f5d8a', habitLine: '#8fa9c4', notesBg: '#fffdf5', notesStroke: '#8fa9c4', accent: '#c0392b', outsideBg: '#fffdf5' },
      fonts: { title: { family: 'Kalam', size: 32, bold: true, color: '#2f3b4a' }, habits: { family: 'PatrickHand', size: 12, bold: false, color: '#2f3b4a' }, days: { family: 'PatrickHand', size: 11, bold: false, color: '#c0392b' }, labels: { family: 'PatrickHand', size: 11, bold: false, color: '#4a5a6a' } },
      box: { shape: 'square', tickStyle: 'check', strokeWidth: 0.35 },
      grid: { lineStyle: 'dashed', cellGap: 0, cornerRadius: 0 },
    }),
  },
  {
    id: 'tpl-forest', name: 'Forest', builtIn: true,
    style: make({
      colors: { headerBg: '#2d5a3d', gridLine: '#88a68f', weekendBg: '#eef5ef', boxStroke: '#2d5a3d', boxFill: '#4f8a5b', habitLine: '#cfe3d3', notesStroke: '#88a68f', accent: '#2d5a3d', outsideBg: '#f6faf6' },
      fonts: { title: { family: 'PlayfairDisplay', size: 32, bold: true, color: '#ffffff' }, habits: { family: 'Lora', size: 10, bold: false, color: '#ffffff' }, days: { family: 'Lora', size: 9, bold: true, color: '#2d5a3d' }, labels: { family: 'Lora', size: 9, bold: false, color: '#4d6b55' } },
      box: { shape: 'hexagon' },
    }),
  },
  {
    id: 'tpl-sunset', name: 'Sunset', builtIn: true,
    style: make({
      colors: { pageBg: '#fffaf5', headerBg: '#ffe3cc', gridLine: '#f0b98d', cellBg: '#ffffff', weekendBg: '#fff1e5', boxStroke: '#c8553d', boxFill: '#f28f3b', habitLine: '#f0b98d', notesStroke: '#f0b98d', accent: '#c8553d', outsideBg: '#fffaf5' },
      fonts: { title: { family: 'DancingScript', size: 36, bold: true, color: '#9c3d2a' }, habits: { family: 'Nunito', size: 10, bold: false, color: '#5a2e22' }, days: { family: 'Nunito', size: 9, bold: true, color: '#9c3d2a' }, labels: { family: 'Nunito', size: 9, bold: false, color: '#8a5a4a' } },
      box: { shape: 'heart', scale: 0.95 },
      grid: { cornerRadius: 2.5 },
    }),
  },
  {
    id: 'tpl-starry', name: 'Starry Night', builtIn: true,
    style: make({
      colors: { pageBg: '#1b2440', headerBg: '#273359', gridLine: '#4a5a8a', cellBg: '#212c4d', weekendBg: '#2a3760', outsideBg: '#1b2440', boxStroke: '#c9d3f5', boxBg: '#2a3760', boxFill: '#ffd166', tickMark: '#1b2440', habitLine: '#4a5a8a', notesBg: '#212c4d', notesStroke: '#4a5a8a', accent: '#ffd166' },
      fonts: { title: { family: 'Montserrat', size: 30, bold: true, color: '#ffd166' }, habits: { family: 'Montserrat', size: 9.5, bold: false, color: '#e6ebff' }, days: { family: 'Montserrat', size: 9, bold: true, color: '#c9d3f5' }, labels: { family: 'Montserrat', size: 8.5, bold: false, color: '#a8b3dd' } },
      box: { shape: 'star', scale: 1 },
    }),
  },
  {
    id: 'tpl-minimal', name: 'Minimal Mono', builtIn: true,
    style: make({
      colors: { headerBg: '#ffffff', gridLine: '#333333', weekendBg: '#ffffff', boxStroke: '#222222', boxFill: '#222222', habitLine: '#999999', notesStroke: '#333333', accent: '#222222', outsideBg: '#ffffff' },
      fonts: { title: { family: 'helvetica', size: 30, bold: true, color: '#111111' }, habits: { family: 'helvetica', size: 10, bold: false, color: '#222222' }, days: { family: 'helvetica', size: 8.5, bold: true, color: '#222222' }, labels: { family: 'helvetica', size: 8.5, bold: false, color: '#555555' } },
      box: { shape: 'square', tickStyle: 'cross' },
      grid: { cellGap: 0, cornerRadius: 0, highlightWeekends: false, showOutsideCells: false },
      layout: { headerBand: false, notesLines: false },
    }),
  },
  {
    id: 'tpl-typewriter', name: 'Typewriter', builtIn: true,
    style: make({
      colors: { pageBg: '#f7f3ea', headerBg: '#ebe3d0', gridLine: '#6b5e4a', cellBg: '#f7f3ea', weekendBg: '#efe8d8', boxStroke: '#3d342a', boxBg: '#fbf8f1', boxFill: '#7a2e2e', habitLine: '#a3957c', notesBg: '#f7f3ea', notesStroke: '#6b5e4a', accent: '#7a2e2e', outsideBg: '#f7f3ea' },
      fonts: { title: { family: 'SpecialElite', size: 30, bold: false, color: '#3d342a' }, habits: { family: 'SpecialElite', size: 9.5, bold: false, color: '#3d342a' }, days: { family: 'SpecialElite', size: 9, bold: false, color: '#3d342a' }, labels: { family: 'SpecialElite', size: 8.5, bold: false, color: '#6b5e4a' } },
      box: { shape: 'diamond', tickStyle: 'dot' },
      grid: { lineStyle: 'dotted', cornerRadius: 0 },
    }),
  },
];

/** Fill in any missing keys from the base style (for imported or old data). */
export function normalizeStyle(s: Partial<TrackerStyle> | undefined): TrackerStyle {
  const out = structuredClone(BASE_STYLE);
  if (!s) return out;
  for (const k of Object.keys(out) as (keyof TrackerStyle)[]) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const src = (s as any)[k];
    if (src && typeof src === 'object') {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const dst = (out as any)[k];
      for (const kk of Object.keys(dst)) {
        if (src[kk] === undefined) continue;
        if (dst[kk] && typeof dst[kk] === 'object' && !Array.isArray(dst[kk])) dst[kk] = { ...dst[kk], ...src[kk] };
        else dst[kk] = src[kk];
      }
    }
  }
  return out;
}
