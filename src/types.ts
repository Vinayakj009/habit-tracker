export type BoxShape = 'square' | 'rounded' | 'circle' | 'diamond' | 'heart' | 'star' | 'hexagon';
export type TickStyle = 'fill' | 'check' | 'cross' | 'dot';
export type LineStyle = 'solid' | 'dashed' | 'dotted';
export type ImageFit = 'cover' | 'contain' | 'stretch';
export type Orientation = 'portrait' | 'landscape';

export interface FontSpec {
  family: string; // font id from FONTS
  size: number; // points
  bold: boolean;
  color: string;
}

export interface TrackerStyle {
  colors: {
    pageBg: string;
    headerBg: string;
    gridLine: string;
    cellBg: string;
    weekendBg: string;
    outsideBg: string;
    boxStroke: string;
    boxBg: string;
    boxFill: string;
    tickMark: string;
    habitLine: string;
    notesBg: string;
    notesStroke: string;
    accent: string;
  };
  fonts: {
    title: FontSpec;
    habits: FontSpec;
    days: FontSpec;
    labels: FontSpec;
  };
  box: {
    shape: BoxShape;
    tickStyle: TickStyle;
    scale: number; // 0.4 - 1.2
    strokeWidth: number; // mm
    numbered: boolean;
    multiColor: boolean; // each habit gets its own colour
    habitColors: string[];
  };
  grid: {
    lineWidth: number; // mm
    lineStyle: LineStyle;
    cellGap: number; // mm
    cornerRadius: number; // mm
    highlightWeekends: boolean;
    showOutsideCells: boolean;
    showWeekdayHeader: boolean;
  };
  layout: {
    pageMargin: number; // mm
    headerBand: boolean;
    showDateRange: boolean;
    notesHeight: number; // percent of block height
    notesLines: boolean;
    notesTitle: string;
    habitsTitle: string;
  };
}

export interface StyleTemplate {
  id: string;
  name: string;
  builtIn?: boolean;
  style: TrackerStyle;
}

export interface ImageRef {
  imageId: string;
  opacity: number; // 0..1
  fit: ImageFit;
}

export interface MonthData {
  habits?: string[]; // per-month override (yearly trackers)
  ticks: Record<string, number[]>; // day-of-month -> habit indexes ticked
  notes: string;
  bg?: ImageRef;
  dayBg: Record<string, ImageRef>;
}

export interface Tracker {
  id: string;
  kind: 'month' | 'year';
  name: string;
  year: number;
  month: number; // 0-11, used by monthly trackers
  habitCount: number; // checkboxes per date, 1..10
  habits: string[];
  months: Record<string, MonthData>;
  style: TrackerStyle;
  templateName?: string;
  orientation: Orientation;
  yearBg?: ImageRef;
  createdAt: number;
  updatedAt: number;
}

export type DateFormat =
  | 'DD/MM/YYYY'
  | 'DD-MM-YYYY'
  | 'DD.MM.YYYY'
  | 'MM/DD/YYYY'
  | 'YYYY-MM-DD'
  | 'D MMM YYYY'
  | 'MMM D, YYYY';

export interface Settings {
  dateFormat: DateFormat;
  weekStart: 1 | 0; // 1 = Monday
  activeTrackerId?: string;
}

export interface AppData {
  trackers: Tracker[];
  templates: StyleTemplate[];
  settings: Settings;
}

export const MAX_HABITS = 10;
