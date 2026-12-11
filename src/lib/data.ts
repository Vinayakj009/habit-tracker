import type { AppData, MonthData, StyleTemplate, Tracker } from '../types';
import { normalizeTemplate, normalizeTracker, referencedImageIds } from './store';

export interface ExportFile {
  app: 'habit-tracker';
  kind: 'data';
  version: 1;
  exportedAt: string;
  data: AppData;
  images: Record<string, string>;
}

export interface TemplateFile {
  app: 'habit-tracker';
  kind: 'templates';
  version: 1;
  templates: StyleTemplate[];
}

export function buildExport(data: AppData, images: Record<string, string>, trackerIds?: string[]): ExportFile {
  const trackers = trackerIds ? data.trackers.filter((t) => trackerIds.includes(t.id)) : data.trackers;
  const ids = referencedImageIds(trackers);
  const imgs: Record<string, string> = {};
  for (const id of ids) if (images[id]) imgs[id] = images[id];
  return { app: 'habit-tracker', kind: 'data', version: 1, exportedAt: new Date().toISOString(), data: { ...data, trackers }, images: imgs };
}

export function parseExport(text: string): ExportFile {
  const j = JSON.parse(text);
  if (j?.app !== 'habit-tracker' || j?.kind !== 'data' || !j.data) throw new Error('This is not a Habit Tracker data file.');
  return {
    ...j,
    data: {
      trackers: (j.data.trackers ?? []).map(normalizeTracker),
      templates: (j.data.templates ?? []).map(normalizeTemplate),
      settings: j.data.settings ?? {},
    },
    images: j.images ?? {},
  };
}

export function parseTemplates(text: string): StyleTemplate[] {
  const j = JSON.parse(text);
  if (j?.app !== 'habit-tracker' || j?.kind !== 'templates' || !Array.isArray(j.templates)) throw new Error('This is not a Habit Tracker template file.');
  return j.templates.map(normalizeTemplate);
}

function mergeMonth(a: MonthData | undefined, b: MonthData | undefined): MonthData {
  if (!a) return structuredClone(b!);
  if (!b) return a;
  const ticks: Record<string, number[]> = { ...a.ticks };
  for (const [day, hs] of Object.entries(b.ticks)) {
    ticks[day] = Array.from(new Set([...(ticks[day] ?? []), ...hs])).sort((x, y) => x - y);
  }
  let notes = a.notes;
  if (b.notes && b.notes.trim() !== a.notes.trim()) notes = a.notes.trim() ? `${a.notes.trim()}\n${b.notes.trim()}` : b.notes;
  return {
    ticks,
    notes,
    habits: a.habits ?? b.habits,
    bg: a.bg ?? b.bg,
    dayBg: { ...b.dayBg, ...a.dayBg },
  };
}

export function mergeTracker(a: Tracker, b: Tracker): Tracker {
  const months: Record<string, MonthData> = { ...a.months };
  for (const k of Object.keys(b.months)) months[k] = mergeMonth(a.months[k], b.months[k]);
  const habits = Array.from({ length: Math.max(a.habits.length, b.habits.length) }, (_, i) => a.habits[i] || b.habits[i] || '');
  return { ...a, habits, habitCount: Math.max(a.habitCount, b.habitCount), months, yearBg: a.yearBg ?? b.yearBg, updatedAt: Date.now() };
}

/** Combine: union of ticks for matching trackers, add new trackers and templates. */
export function combineData(cur: AppData, inc: AppData): { data: AppData; merged: number; added: number } {
  let merged = 0, added = 0;
  const trackers = [...cur.trackers];
  for (const t of inc.trackers) {
    const i = trackers.findIndex((x) => x.id === t.id || (x.kind === t.kind && x.year === t.year && (x.kind === 'year' || x.month === t.month) && x.name === t.name));
    if (i >= 0) {
      trackers[i] = mergeTracker(trackers[i], t);
      merged++;
    } else {
      trackers.push(t);
      added++;
    }
  }
  const templates = [...cur.templates];
  for (const t of inc.templates) if (!templates.some((x) => x.id === t.id)) templates.push(t);
  return { data: { ...cur, trackers, templates }, merged, added };
}

export function downloadText(name: string, text: string, type = 'application/json') {
  const blob = new Blob([text], { type });
  downloadBlob(name, blob);
}

export function downloadBlob(name: string, blob: Blob) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}

export function pickFile(accept: string): Promise<File | null> {
  return new Promise((resolve) => {
    const inp = document.createElement('input');
    inp.type = 'file';
    inp.accept = accept;
    inp.onchange = () => resolve(inp.files?.[0] ?? null);
    inp.click();
  });
}
