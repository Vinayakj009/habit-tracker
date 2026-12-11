import { useState } from 'react';
import type { Settings, Tracker } from '../types';
import { MONTHS } from '../lib/dates';
import { buildPdf } from '../lib/pdf';
import { downloadBlob } from '../lib/data';
import type { PageSpec } from '../render/pages';
import { Modal } from './ui';

interface Props {
  trackers: Tracker[];
  activeId?: string;
  images: Record<string, string>;
  settings: Settings;
  onClose: () => void;
}

interface Choice {
  sheet: boolean; // monthly page or A2 sheet
  months: boolean; // yearly trackers: 12 A4 pages
}

export const trackerTitle = (t: Tracker) =>
  t.name?.trim() || (t.kind === 'year' ? `Yearly ${t.year}` : `${MONTHS[t.month]} ${t.year}`);

export function ExportDialog({ trackers, activeId, images, settings, onClose }: Props) {
  const [choice, setChoice] = useState<Record<string, Choice>>(() =>
    Object.fromEntries(trackers.map((t) => [t.id, { sheet: t.id === activeId, months: false }])),
  );
  const [ticked, setTicked] = useState(true);
  const [withHabits, setWithHabits] = useState(true);
  const [withNotes, setWithNotes] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const pages: PageSpec[] = [];
  for (const t of trackers) {
    const c = choice[t.id];
    if (!c) continue;
    let tt = t;
    if (!withHabits || !withNotes) {
      tt = structuredClone(t);
      if (!withHabits) {
        tt.habits = [];
        for (const m of Object.values(tt.months)) if (m.habits) m.habits = [];
      }
      if (!withNotes) for (const m of Object.values(tt.months)) m.notes = '';
    }
    if (c.sheet) pages.push({ tracker: tt, kind: t.kind === 'year' ? 'year' : 'month', month: t.month });
    if (t.kind === 'year' && c.months) for (let m = 0; m < 12; m++) pages.push({ tracker: tt, kind: 'month', month: m });
  }

  const run = async (mode: 'download' | 'open') => {
    setErr(null);
    setBusy('Preparing fonts…');
    try {
      const blob = await buildPdf(pages, { images, dateFormat: settings.dateFormat, weekStart: settings.weekStart, showTicks: ticked }, (d, n) => setBusy(`Drawing page ${d} of ${n}…`));
      const sel = trackers.filter((t) => choice[t.id]?.sheet || choice[t.id]?.months);
      const base = sel.length === 1 ? trackerTitle(sel[0]) : `habit-trackers-${sel.length}`;
      const name = `${base.replace(/[^\w\- ]+/g, '').trim().replace(/\s+/g, '-').toLowerCase()}${ticked ? '' : '-blank'}.pdf`;
      if (mode === 'download') downloadBlob(name, blob);
      else window.open(URL.createObjectURL(blob), '_blank');
      setBusy(null);
    } catch (e) {
      console.error(e);
      setErr((e as Error).message || String(e));
      setBusy(null);
    }
  };

  const setC = (id: string, v: Partial<Choice>) => setChoice((c) => ({ ...c, [id]: { ...c[id], ...v } }));
  const all = trackers.every((t) => choice[t.id]?.sheet);

  return (
    <Modal title="Export PDF" onClose={onClose} wide>
      <p className="hint">Pick one or more trackers to bundle into a single PDF. Monthly pages are A4, yearly sheets are A2. Print at 100% / “actual size”.</p>
      <div className="export-list">
        <label className="check all">
          <input type="checkbox" checked={all} onChange={(e) => setChoice(Object.fromEntries(trackers.map((t) => [t.id, { sheet: e.target.checked, months: choice[t.id]?.months ?? false }])))} />
          Select all
        </label>
        {trackers.map((t) => (
          <div key={t.id} className="export-item">
            <label className="check">
              <input type="checkbox" checked={choice[t.id]?.sheet ?? false} onChange={(e) => setC(t.id, { sheet: e.target.checked })} />
              <span className={`kind ${t.kind}`}>{t.kind === 'year' ? 'A2' : 'A4'}</span>
              {trackerTitle(t)}
              <span className="muted">{t.kind === 'year' ? ' · yearly sheet' : ' · monthly page'}</span>
            </label>
            {t.kind === 'year' && (
              <label className="check sub">
                <input type="checkbox" checked={choice[t.id]?.months ?? false} onChange={(e) => setC(t.id, { months: e.target.checked })} />
                also each month as its own A4 page (12 pages)
              </label>
            )}
          </div>
        ))}
      </div>
      <div className="export-opts">
        <div className="seg">
          <button type="button" className={ticked ? 'on' : ''} onClick={() => setTicked(true)}>With my ticks</button>
          <button type="button" className={!ticked ? 'on' : ''} onClick={() => setTicked(false)}>Blank copy</button>
        </div>
        <label className="check"><input type="checkbox" checked={withHabits} onChange={(e) => setWithHabits(e.target.checked)} /> Print typed habit names</label>
        <label className="check"><input type="checkbox" checked={withNotes} onChange={(e) => setWithNotes(e.target.checked)} /> Print typed notes</label>
      </div>
      {err && <p className="error">PDF export failed: {err}</p>}
      <div className="modal-foot">
        <span className="muted">{pages.length} page{pages.length === 1 ? '' : 's'}</span>
        <button type="button" className="btn" disabled={!pages.length || !!busy} onClick={() => run('open')}>Open to print</button>
        <button type="button" className="btn primary" disabled={!pages.length || !!busy} onClick={() => run('download')}>
          {busy ?? 'Download PDF'}
        </button>
      </div>
    </Modal>
  );
}
