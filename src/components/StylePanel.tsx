import { useState } from 'react';
import type { BoxShape, FontSpec, LineStyle, StyleTemplate, TickStyle, TrackerStyle } from '../types';
import { FONTS } from '../lib/fonts';
import { Box } from '../render/shapes';
import { ColorInput, Num, Row, Section } from './ui';

interface Props {
  style: TrackerStyle;
  templateName?: string;
  templates: StyleTemplate[];
  onChange: (s: TrackerStyle, templateName?: string) => void;
  onSaveTemplate: (name: string) => void;
  onDeleteTemplate: (id: string) => void;
  onRenameTemplate: (id: string, name: string) => void;
  onUpdateTemplate: (id: string) => void;
  onExportTemplates: () => void;
  onImportTemplates: () => void;
}

const SHAPES: BoxShape[] = ['square', 'rounded', 'circle', 'diamond', 'hexagon', 'heart', 'star'];
const TICKS: { v: TickStyle; l: string }[] = [
  { v: 'fill', l: 'Fill' },
  { v: 'check', l: 'Check ✓' },
  { v: 'cross', l: 'Cross ✕' },
  { v: 'dot', l: 'Dot ●' },
];
const COLOR_LABELS: [keyof TrackerStyle['colors'], string][] = [
  ['pageBg', 'Page background'],
  ['headerBg', 'Header band'],
  ['cellBg', 'Date cell'],
  ['weekendBg', 'Weekend cell'],
  ['outsideBg', 'Empty cell'],
  ['gridLine', 'Grid lines'],
  ['boxStroke', 'Checkbox border'],
  ['boxBg', 'Empty checkbox'],
  ['boxFill', 'Tick colour'],
  ['tickMark', 'Check mark on fill'],
  ['habitLine', 'Writing lines'],
  ['notesBg', 'Notes box'],
  ['notesStroke', 'Notes border'],
  ['accent', 'Accent / today'],
];
const FONT_LABELS: [keyof TrackerStyle['fonts'], string][] = [
  ['title', 'Month title'],
  ['habits', 'Habits & notes'],
  ['days', 'Date numbers'],
  ['labels', 'Labels'],
];

export function StylePanel(p: Props) {
  const s = p.style;
  const [tplId, setTplId] = useState(p.templates[0]?.id ?? '');
  const [newName, setNewName] = useState('');
  const set = <K extends keyof TrackerStyle>(k: K, v: Partial<TrackerStyle[K]>) => p.onChange({ ...s, [k]: { ...s[k], ...v } }, p.templateName);
  const setFont = (k: keyof TrackerStyle['fonts'], v: Partial<FontSpec>) => set('fonts', { [k]: { ...s.fonts[k], ...v } } as Partial<TrackerStyle['fonts']>);
  const sel = p.templates.find((t) => t.id === tplId);
  const custom = p.templates.filter((t) => !t.builtIn);

  return (
    <div className="panel-scroll">
      <Section title="Templates">
        <div className="tpl-grid">
          {p.templates.map((t) => (
            <button key={t.id} type="button" className={`tpl ${t.id === tplId ? 'sel' : ''}`} onClick={() => setTplId(t.id)} onDoubleClick={() => p.onChange(structuredClone(t.style), t.name)} title="Double-click to apply">
              <span className="tpl-swatch" style={{ background: t.style.colors.pageBg }}>
                <span style={{ background: t.style.colors.headerBg }} />
                <span style={{ background: t.style.box.multiColor ? t.style.box.habitColors[2] : t.style.colors.boxFill }} />
                <span style={{ background: t.style.colors.accent }} />
              </span>
              <span className="tpl-name">{t.name}</span>
              {!t.builtIn && <span className="tpl-badge">mine</span>}
            </button>
          ))}
        </div>
        <div className="row-buttons">
          <button type="button" className="btn primary" disabled={!sel} onClick={() => sel && p.onChange(structuredClone(sel.style), sel.name)}>
            Apply “{sel?.name}”
          </button>
          {sel && !sel.builtIn && (
            <>
              <button type="button" className="btn small" onClick={() => p.onUpdateTemplate(sel.id)} title="Overwrite this template with the current style">Update</button>
              <button type="button" className="btn small" onClick={() => { const n = prompt('Rename template', sel.name); if (n) p.onRenameTemplate(sel.id, n); }}>Rename</button>
              <button type="button" className="btn small danger" onClick={() => confirm(`Delete template “${sel.name}”?`) && p.onDeleteTemplate(sel.id)}>Delete</button>
            </>
          )}
        </div>
        <div className="save-tpl">
          <input type="text" placeholder="Name for current style" value={newName} onChange={(e) => setNewName(e.target.value)} />
          <button type="button" className="btn" disabled={!newName.trim()} onClick={() => { p.onSaveTemplate(newName.trim()); setNewName(''); }}>
            Save as template
          </button>
        </div>
        <div className="row-buttons">
          <button type="button" className="btn small ghost" onClick={p.onImportTemplates}>Import templates</button>
          <button type="button" className="btn small ghost" disabled={!custom.length} onClick={p.onExportTemplates}>Export my templates ({custom.length})</button>
        </div>
      </Section>

      <Section title="Checkboxes">
        <div className="shape-picker">
          {SHAPES.map((sh) => (
            <button key={sh} type="button" className={s.box.shape === sh ? 'sel' : ''} onClick={() => set('box', { shape: sh })} title={sh}>
              <svg viewBox="0 0 10 10" width="26" height="26">
                <Box shape={sh} cx={5} cy={5} size={6.5} stroke="#334" strokeWidth={0.6} fill="#fff" ticked={false} tickStyle="fill" tickFill="#000" tickMark="#fff" />
              </svg>
            </button>
          ))}
        </div>
        <Row label="Tick style">
          <select value={s.box.tickStyle} onChange={(e) => set('box', { tickStyle: e.target.value as TickStyle })}>
            {TICKS.map((t) => <option key={t.v} value={t.v}>{t.l}</option>)}
          </select>
        </Row>
        <Row label="Size"><Num value={s.box.scale} min={0.4} max={1.2} step={0.05} onChange={(v) => set('box', { scale: v })} /></Row>
        <Row label="Border width (mm)"><Num value={s.box.strokeWidth} min={0.1} max={1} step={0.05} onChange={(v) => set('box', { strokeWidth: v })} /></Row>
        <label className="check"><input type="checkbox" checked={s.box.numbered} onChange={(e) => set('box', { numbered: e.target.checked })} /> Show habit number in each box</label>
        <label className="check"><input type="checkbox" checked={s.box.multiColor} onChange={(e) => set('box', { multiColor: e.target.checked })} /> A different colour for each habit</label>
        {s.box.multiColor && (
          <div className="habit-colors">
            {s.box.habitColors.map((c, i) => (
              <label key={i} title={`Habit ${i + 1}`}>
                <span>{i + 1}</span>
                <input type="color" value={c} onChange={(e) => { const hc = [...s.box.habitColors]; hc[i] = e.target.value; set('box', { habitColors: hc }); }} />
              </label>
            ))}
          </div>
        )}
      </Section>

      <Section title="Colours">
        {COLOR_LABELS.map(([k, l]) => (
          <Row key={k} label={l}><ColorInput value={s.colors[k]} onChange={(v) => set('colors', { [k]: v })} /></Row>
        ))}
      </Section>

      <Section title="Fonts">
        {FONT_LABELS.map(([k, l]) => (
          <div className="font-row" key={k}>
            <div className="font-row-title">{l}</div>
            <div className="font-row-ctl">
              <select value={s.fonts[k].family} onChange={(e) => setFont(k, { family: e.target.value })} style={{ fontFamily: FONTS.find((f) => f.id === s.fonts[k].family)?.builtin ? undefined : s.fonts[k].family }}>
                {(['Standard', 'Sans', 'Serif', 'Handwriting', 'Display'] as const).map((cat) => (
                  <optgroup key={cat} label={cat}>
                    {FONTS.filter((f) => f.category === cat).map((f) => <option key={f.id} value={f.id}>{f.label}</option>)}
                  </optgroup>
                ))}
              </select>
              <input type="number" min={4} max={72} step={0.5} value={s.fonts[k].size} onChange={(e) => setFont(k, { size: Number(e.target.value) || 8 })} title="Size (pt)" />
              <button type="button" className={`btn small toggle ${s.fonts[k].bold ? 'on' : ''}`} onClick={() => setFont(k, { bold: !s.fonts[k].bold })} title="Bold"><b>B</b></button>
              <input type="color" value={s.fonts[k].color} onChange={(e) => setFont(k, { color: e.target.value })} title="Colour" />
            </div>
          </div>
        ))}
      </Section>

      <Section title="Grid" defaultOpen={false}>
        <Row label="Line width (mm)"><Num value={s.grid.lineWidth} min={0} max={1.5} step={0.05} onChange={(v) => set('grid', { lineWidth: v })} /></Row>
        <Row label="Line style">
          <select value={s.grid.lineStyle} onChange={(e) => set('grid', { lineStyle: e.target.value as LineStyle })}>
            <option value="solid">Solid</option><option value="dashed">Dashed</option><option value="dotted">Dotted</option>
          </select>
        </Row>
        <Row label="Gap between dates (mm)"><Num value={s.grid.cellGap} min={0} max={6} step={0.25} onChange={(v) => set('grid', { cellGap: v })} /></Row>
        <Row label="Corner radius (mm)"><Num value={s.grid.cornerRadius} min={0} max={6} step={0.25} onChange={(v) => set('grid', { cornerRadius: v })} /></Row>
        <label className="check"><input type="checkbox" checked={s.grid.highlightWeekends} onChange={(e) => set('grid', { highlightWeekends: e.target.checked })} /> Highlight weekends</label>
        <label className="check"><input type="checkbox" checked={s.grid.showOutsideCells} onChange={(e) => set('grid', { showOutsideCells: e.target.checked })} /> Draw empty cells before/after the month</label>
        <label className="check"><input type="checkbox" checked={s.grid.showWeekdayHeader} onChange={(e) => set('grid', { showWeekdayHeader: e.target.checked })} /> Weekday names row</label>
      </Section>

      <Section title="Layout & text" defaultOpen={false}>
        <Row label="Page margin (mm)"><Num value={s.layout.pageMargin} min={3} max={30} step={1} onChange={(v) => set('layout', { pageMargin: v })} /></Row>
        <Row label="Notes box height (%)"><Num value={s.layout.notesHeight} min={5} max={40} step={1} onChange={(v) => set('layout', { notesHeight: v })} /></Row>
        <Row label="Notes title"><input type="text" value={s.layout.notesTitle} onChange={(e) => set('layout', { notesTitle: e.target.value })} /></Row>
        <Row label="Habits title"><input type="text" value={s.layout.habitsTitle} onChange={(e) => set('layout', { habitsTitle: e.target.value })} /></Row>
        <label className="check"><input type="checkbox" checked={s.layout.headerBand} onChange={(e) => set('layout', { headerBand: e.target.checked })} /> Coloured header band</label>
        <label className="check"><input type="checkbox" checked={s.layout.showDateRange} onChange={(e) => set('layout', { showDateRange: e.target.checked })} /> Show date range under the month</label>
        <label className="check"><input type="checkbox" checked={s.layout.notesLines} onChange={(e) => set('layout', { notesLines: e.target.checked })} /> Writing lines in notes box</label>
      </Section>
    </div>
  );
}
