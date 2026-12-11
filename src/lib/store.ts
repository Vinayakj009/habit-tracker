import { createStore, del, entries, set, clear as idbClear } from 'idb-keyval';
import type { AppData, ImageRef, MonthData, StyleTemplate, Tracker } from '../types';
import { BUILT_IN_TEMPLATES, normalizeStyle } from './presets';

const KEY = 'habit-tracker:v1';
const imgStore = createStore('habit-tracker-images', 'images');

export const uid = (p = '') => p + Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);

export function defaultData(): AppData {
  return { trackers: [], templates: [], settings: { dateFormat: 'DD/MM/YYYY', weekStart: 1 } };
}

export function normalizeTracker(t: Partial<Tracker>): Tracker {
  const now = Date.now();
  const months: Record<string, MonthData> = {};
  for (const [k, v] of Object.entries(t.months ?? {})) {
    months[k] = { ticks: v?.ticks ?? {}, notes: v?.notes ?? '', dayBg: v?.dayBg ?? {}, bg: v?.bg, habits: v?.habits };
  }
  return {
    id: t.id ?? uid('t-'),
    kind: t.kind === 'year' ? 'year' : 'month',
    name: t.name ?? '',
    year: t.year ?? new Date().getFullYear(),
    month: t.month ?? new Date().getMonth(),
    habitCount: Math.max(1, Math.min(10, t.habitCount ?? 5)),
    habits: t.habits ?? [],
    months,
    style: normalizeStyle(t.style),
    templateName: t.templateName,
    orientation: t.orientation === 'landscape' ? 'landscape' : 'portrait',
    yearBg: t.yearBg,
    createdAt: t.createdAt ?? now,
    updatedAt: t.updatedAt ?? now,
  };
}

export function normalizeTemplate(t: Partial<StyleTemplate>): StyleTemplate {
  return { id: t.id ?? uid('tpl-'), name: t.name ?? 'Untitled template', style: normalizeStyle(t.style) };
}

export function loadData(): AppData {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return defaultData();
    const d = JSON.parse(raw) as Partial<AppData>;
    const base = defaultData();
    return {
      trackers: (d.trackers ?? []).map(normalizeTracker),
      templates: (d.templates ?? []).map(normalizeTemplate),
      settings: { ...base.settings, ...(d.settings ?? {}) },
    };
  } catch {
    return defaultData();
  }
}

export function saveData(d: AppData) {
  try {
    localStorage.setItem(KEY, JSON.stringify(d));
    return true;
  } catch {
    return false;
  }
}

export function clearAllStorage() {
  localStorage.removeItem(KEY);
  return idbClear(imgStore);
}

export async function loadImages(): Promise<Record<string, string>> {
  const out: Record<string, string> = {};
  try {
    for (const [k, v] of await entries(imgStore)) out[String(k)] = String(v);
  } catch {
    /* ignore */
  }
  return out;
}

export const putImage = (id: string, dataUrl: string) => set(id, dataUrl, imgStore);
export const deleteImage = (id: string) => del(id, imgStore);

export function allTemplates(d: AppData): StyleTemplate[] {
  return [...BUILT_IN_TEMPLATES, ...d.templates];
}

export function newTracker(kind: 'month' | 'year', year: number, month: number, tpl: StyleTemplate, habitCount = 5): Tracker {
  const now = Date.now();
  return normalizeTracker({
    id: uid('t-'),
    kind,
    name: '',
    year,
    month,
    habitCount,
    habits: [],
    months: {},
    style: structuredClone(tpl.style),
    templateName: tpl.name,
    orientation: 'portrait',
    createdAt: now,
    updatedAt: now,
  });
}

export function imageRefsOf(t: Tracker): ImageRef[] {
  const refs: ImageRef[] = [];
  if (t.yearBg) refs.push(t.yearBg);
  for (const m of Object.values(t.months)) {
    if (m.bg) refs.push(m.bg);
    refs.push(...Object.values(m.dayBg));
  }
  return refs;
}

export function referencedImageIds(trackers: Tracker[]) {
  const s = new Set<string>();
  for (const t of trackers) for (const r of imageRefsOf(t)) s.add(r.imageId);
  return s;
}

/** Downscale an uploaded image and return a PNG data URL. */
export function readImageFile(file: File, maxSide: number): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(reader.error);
    reader.onload = () => {
      const url = String(reader.result);
      const img = new Image();
      img.onerror = () => reject(new Error('Could not read that image'));
      img.onload = () => {
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        if (scale >= 1 && file.type === 'image/png') return resolve(url);
        const c = document.createElement('canvas');
        c.width = Math.round(img.width * scale);
        c.height = Math.round(img.height * scale);
        c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
        resolve(c.toDataURL('image/png'));
      };
      img.src = url;
    };
    reader.readAsDataURL(file);
  });
}
