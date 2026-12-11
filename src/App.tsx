import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { AppData, Settings, StyleTemplate, Tracker, TrackerStyle } from './types';
import { MONTHS } from './lib/dates';
import { injectFontFaces, preloadFonts } from './lib/fonts';
import { BUILT_IN_TEMPLATES } from './lib/presets';
import { allTemplates, clearAllStorage, deleteImage, loadData, loadImages, newTracker, putImage, referencedImageIds, saveData, uid } from './lib/store';
import { buildExport, combineData, downloadText, parseExport, parseTemplates, pickFile } from './lib/data';
import { TrackerPage, emptyMonth, pageSize, type PageSpec } from './render/pages';
import type { RenderCtx } from './render/MonthBlock';
import { TrackerPanel } from './components/TrackerPanel';
import { StylePanel } from './components/StylePanel';
import { ExportDialog, trackerTitle } from './components/ExportDialog';
import { DataDialog } from './components/DataDialog';
import { Modal } from './components/ui';
import './app.css';

injectFontFaces();

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type InstallEvent = any;

export default function App() {
  const [data, setData] = useState<AppData>(loadData);
  const [images, setImages] = useState<Record<string, string>>({});
  const [tab, setTab] = useState<'tracker' | 'style'>('tracker');
  const [modal, setModal] = useState<null | 'export' | 'data' | 'new'>(null);
  const [view, setView] = useState<'sheet' | number>('sheet');
  const [editMonth, setEditMonth] = useState(new Date().getMonth());
  const [selectedDay, setSelectedDay] = useState<{ month: number; day: number } | null>(null);
  const [zoom, setZoom] = useState<number | 'fit'>('fit');
  const [toast, setToast] = useState<string | null>(null);
  const [installEvt, setInstallEvt] = useState<InstallEvent>(null);
  const [saveFailed, setSaveFailed] = useState(false);
  const previewRef = useRef<HTMLDivElement>(null);
  const [previewW, setPreviewW] = useState(800);
  const [previewH, setPreviewH] = useState(800);

  useEffect(() => {
    loadImages().then(setImages);
    const h = (e: Event) => { e.preventDefault(); setInstallEvt(e); };
    window.addEventListener('beforeinstallprompt', h);
    return () => window.removeEventListener('beforeinstallprompt', h);
  }, []);

  useEffect(() => {
    const id = setTimeout(() => setSaveFailed(!saveData(data)), 250);
    return () => clearTimeout(id);
  }, [data]);

  useEffect(() => {
    const el = previewRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => { setPreviewW(el.clientWidth); setPreviewH(el.clientHeight); });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const flash = (m: string) => { setToast(m); setTimeout(() => setToast(null), 3500); };

  const templates = useMemo(() => allTemplates(data), [data]);
  const active = data.trackers.find((t) => t.id === data.settings.activeTrackerId) ?? data.trackers[0];

  useEffect(() => {
    if (active) preloadFonts(Object.values(active.style.fonts).map((f) => f.family));
  }, [active]);

  const setSettings = (s: Partial<Settings>) => setData((d) => ({ ...d, settings: { ...d.settings, ...s } }));
  const select = (id: string) => {
    setSettings({ activeTrackerId: id });
    setSelectedDay(null);
    setView('sheet');
  };
  const updateActive = useCallback(
    (fn: (t: Tracker) => Tracker) =>
      setData((d) => {
        const id = d.settings.activeTrackerId ?? d.trackers[0]?.id;
        return { ...d, trackers: d.trackers.map((t) => (t.id === id ? { ...fn(t), updatedAt: Date.now() } : t)) };
      }),
    [],
  );

  const addImage = async (id: string, url: string) => {
    await putImage(id, url);
    setImages((im) => ({ ...im, [id]: url }));
  };

  // garbage-collect images no longer referenced
  useEffect(() => {
    const id = setTimeout(() => {
      const used = referencedImageIds(data.trackers);
      for (const k of Object.keys(images)) {
        if (!used.has(k)) {
          deleteImage(k);
          setImages((im) => { const n = { ...im }; delete n[k]; return n; });
        }
      }
    }, 4000);
    return () => clearTimeout(id);
  }, [data.trackers, images]);

  const create = (kind: 'month' | 'year', year: number, month: number, tplId: string, habitCount: number) => {
    const tpl = templates.find((t) => t.id === tplId) ?? BUILT_IN_TEMPLATES[0];
    const t = newTracker(kind, year, month, tpl, habitCount);
    setData((d) => ({ ...d, trackers: [...d.trackers, t], settings: { ...d.settings, activeTrackerId: t.id } }));
    setView('sheet');
    setEditMonth(kind === 'year' ? new Date().getMonth() : month);
    setModal(null);
  };

  const toggle = useCallback(
    (month: number, day: number, habit: number) =>
      updateActive((t) => {
        const key = String(month);
        const md = structuredClone(t.months[key] ?? emptyMonth());
        const cur = md.ticks[String(day)] ?? [];
        const next = cur.includes(habit) ? cur.filter((h) => h !== habit) : [...cur, habit].sort((a, b) => a - b);
        if (next.length) md.ticks[String(day)] = next;
        else delete md.ticks[String(day)];
        return { ...t, months: { ...t.months, [key]: md } };
      }),
    [updateActive],
  );

  const now = new Date();
  const spec: PageSpec | null = active
    ? active.kind === 'year' && view !== 'sheet'
      ? { tracker: active, kind: 'month', month: view }
      : { tracker: active, kind: active.kind, month: active.month }
    : null;

  const ctx: RenderCtx = {
    images,
    dateFormat: data.settings.dateFormat,
    weekStart: data.settings.weekStart,
    showTicks: true,
    interactive: {
      onToggle: toggle,
      onSelectDay: (month, day) => {
        setSelectedDay((s) => (s && s.month === month && s.day === day ? null : { month, day }));
        if (active?.kind === 'year') setEditMonth(month);
        setTab('tracker');
      },
      selectedDay,
      today: { year: now.getFullYear(), month: now.getMonth(), day: now.getDate() },
    },
  };

  const size = spec ? pageSize(spec) : { w: 210, h: 297 };
  const fitScale = Math.min((previewW - 48) / size.w, (previewH - 48) / size.h);
  const scale = zoom === 'fit' ? fitScale : zoom;

  // ---- data actions
  const exportAll = () => {
    const f = buildExport(data, images);
    downloadText(`habit-tracker-backup-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(f));
  };
  const importFile = async (mode: 'replace' | 'combine') => {
    const file = await pickFile('application/json,.json');
    if (!file) return;
    try {
      const f = parseExport(await file.text());
      if (mode === 'replace' && !confirm('Replace all trackers, templates and images in this browser with the file contents?')) return;
      for (const [id, url] of Object.entries(f.images)) await putImage(id, url);
      setImages((im) => ({ ...im, ...f.images }));
      if (mode === 'replace') {
        setData({ ...f.data, settings: { ...data.settings, ...f.data.settings, activeTrackerId: f.data.trackers[0]?.id } });
        flash(`Imported ${f.data.trackers.length} trackers`);
      } else {
        const r = combineData(data, f.data);
        setData(r.data);
        flash(`Combined: ${r.merged} merged, ${r.added} added`);
      }
      setModal(null);
    } catch (e) {
      alert((e as Error).message);
    }
  };
  const clearAll = async () => {
    if (!confirm('Delete ALL trackers, templates and images from this browser? This cannot be undone. Consider exporting a backup first.')) return;
    await clearAllStorage();
    setImages({});
    setData({ trackers: [], templates: [], settings: { dateFormat: data.settings.dateFormat, weekStart: data.settings.weekStart } });
    setModal(null);
    flash('All data cleared');
  };

  // ---- templates
  const saveTemplate = (name: string) => {
    if (!active) return;
    const tpl: StyleTemplate = { id: uid('tpl-'), name, style: structuredClone(active.style) };
    setData((d) => ({ ...d, templates: [...d.templates, tpl] }));
    updateActive((t) => ({ ...t, templateName: name }));
    flash(`Saved template “${name}”`);
  };
  const exportTemplates = () => {
    downloadText('habit-tracker-templates.json', JSON.stringify({ app: 'habit-tracker', kind: 'templates', version: 1, templates: data.templates }, null, 1));
  };
  const importTemplates = async () => {
    const file = await pickFile('application/json,.json');
    if (!file) return;
    try {
      const list = parseTemplates(await file.text());
      setData((d) => {
        const ids = new Set(d.templates.map((t) => t.id));
        return { ...d, templates: [...d.templates, ...list.map((t) => (ids.has(t.id) ? { ...t, id: uid('tpl-') } : t))] };
      });
      flash(`Imported ${list.length} template${list.length === 1 ? '' : 's'}`);
    } catch (e) {
      alert((e as Error).message);
    }
  };

  const install = async () => {
    if (!installEvt) return;
    installEvt.prompt();
    await installEvt.userChoice;
    setInstallEvt(null);
  };

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <img src={`${import.meta.env.BASE_URL}icon.svg`} alt="" width={28} height={28} />
          <span>Habit Tracker Studio</span>
        </div>
        <div className="top-actions">
          {saveFailed && <span className="warn">Browser storage is full; export a backup.</span>}
          {installEvt && <button className="btn" onClick={install}>Install app</button>}
          <button className="btn" onClick={() => setModal('data')}>Settings & data</button>
          <button className="btn primary" disabled={!data.trackers.length} onClick={() => setModal('export')}>Export PDF</button>
        </div>
      </header>

      <aside className="sidebar">
        <button className="btn primary block" onClick={() => setModal('new')}>+ New tracker</button>
        <div className="tracker-list">
          {data.trackers.map((t) => (
            <button key={t.id} className={`tracker-item ${t.id === active?.id ? 'active' : ''}`} onClick={() => select(t.id)}>
              <span className={`kind ${t.kind}`}>{t.kind === 'year' ? 'A2' : 'A4'}</span>
              <span className="ti-text">
                <span className="ti-title">{trackerTitle(t)}</span>
                <span className="ti-sub">{t.kind === 'year' ? `Yearly · ${t.year}` : `Monthly · ${MONTHS[t.month].slice(0, 3)} ${t.year}`} · {t.habitCount} habits</span>
              </span>
            </button>
          ))}
          {!data.trackers.length && <p className="hint">No trackers yet.</p>}
        </div>
        <div className="sidebar-foot">
          <p className="hint">Saved in this browser only. Free and open, no sign-in.</p>
        </div>
      </aside>

      <main className="preview-wrap">
        {active && (
          <div className="preview-bar">
            {active.kind === 'year' && (
              <div className="seg">
                <button className={view === 'sheet' ? 'on' : ''} onClick={() => setView('sheet')}>Whole year (A2)</button>
                <select value={view === 'sheet' ? '' : view} onChange={(e) => { const m = Number(e.target.value); setView(m); setEditMonth(m); }} className={view !== 'sheet' ? 'on' : ''}>
                  <option value="" disabled>Single month…</option>
                  {MONTHS.map((m, i) => <option key={m} value={i}>{m}</option>)}
                </select>
              </div>
            )}
            <span className="muted">{spec?.kind === 'year' ? 'A2' : 'A4'} {active.orientation} · click boxes to tick, click a date number to select it</span>
            <div className="zoom">
              <button className="btn small ghost" onClick={() => setZoom(Math.max(0.5, (zoom === 'fit' ? fitScale : zoom) / 1.25))}>−</button>
              <button className="btn small ghost" onClick={() => setZoom('fit')}>{zoom === 'fit' ? 'Fit' : `${Math.round((scale / 3.78) * 100)}%`}</button>
              <button className="btn small ghost" onClick={() => setZoom(Math.min(12, (zoom === 'fit' ? fitScale : zoom) * 1.25))}>+</button>
            </div>
          </div>
        )}
        <div className="preview" ref={previewRef}>
          {spec ? (
            <div className="paper" style={{ width: size.w * scale, height: size.h * scale }}>
              <TrackerPage spec={spec} ctx={ctx} idPrefix="pv" className="paper-svg" />
            </div>
          ) : (
            <Welcome onNew={() => setModal('new')} onImport={() => importFile('replace')} />
          )}
        </div>
      </main>

      <aside className="panel">
        {active ? (
          <>
            <div className="tabs">
              <button className={tab === 'tracker' ? 'on' : ''} onClick={() => setTab('tracker')}>Habits & content</button>
              <button className={tab === 'style' ? 'on' : ''} onClick={() => setTab('style')}>Style</button>
            </div>
            {tab === 'tracker' ? (
              <TrackerPanel
                t={active}
                editMonth={active.kind === 'year' ? editMonth : active.month}
                setEditMonth={(m) => { setEditMonth(m); if (view !== 'sheet') setView(m); }}
                selectedDay={selectedDay}
                images={images}
                update={updateActive}
                onAddImage={addImage}
                onDuplicate={() => {
                  const c = { ...structuredClone(active), id: uid('t-'), name: (trackerTitle(active) + ' copy').trim(), createdAt: Date.now() };
                  setData((d) => ({ ...d, trackers: [...d.trackers, c], settings: { ...d.settings, activeTrackerId: c.id } }));
                }}
                onDelete={() => {
                  if (!confirm(`Delete “${trackerTitle(active)}” and all its ticks?`)) return;
                  setData((d) => ({ ...d, trackers: d.trackers.filter((t) => t.id !== active.id), settings: { ...d.settings, activeTrackerId: undefined } }));
                }}
              />
            ) : (
              <StylePanel
                style={active.style}
                templateName={active.templateName}
                templates={templates}
                onChange={(s: TrackerStyle, name?: string) => updateActive((t) => ({ ...t, style: s, templateName: name }))}
                onSaveTemplate={saveTemplate}
                onDeleteTemplate={(id) => setData((d) => ({ ...d, templates: d.templates.filter((t) => t.id !== id) }))}
                onRenameTemplate={(id, name) => setData((d) => ({ ...d, templates: d.templates.map((t) => (t.id === id ? { ...t, name } : t)) }))}
                onUpdateTemplate={(id) => { setData((d) => ({ ...d, templates: d.templates.map((t) => (t.id === id ? { ...t, style: structuredClone(active.style) } : t)) })); flash('Template updated'); }}
                onExportTemplates={exportTemplates}
                onImportTemplates={importTemplates}
              />
            )}
          </>
        ) : (
          <div className="panel-empty">
            <p className="hint">Create a tracker to start designing.</p>
          </div>
        )}
      </aside>

      {modal === 'new' && <NewTrackerDialog templates={templates} onCreate={create} onClose={() => setModal(null)} />}
      {modal === 'export' && <ExportDialog trackers={data.trackers} activeId={active?.id} images={images} settings={data.settings} onClose={() => setModal(null)} />}
      {modal === 'data' && (
        <DataDialog settings={data.settings} trackerCount={data.trackers.length} onSettings={setSettings} onExport={exportAll} onImport={importFile} onClearAll={clearAll} onClose={() => setModal(null)} />
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}

function Welcome({ onNew, onImport }: { onNew: () => void; onImport: () => void }) {
  return (
    <div className="welcome">
      <img src={`${import.meta.env.BASE_URL}icon.svg`} alt="" width={72} height={72} />
      <h1>Design printable habit trackers</h1>
      <p>Make A4 monthly pages and A2 yearly sheets, tick habits off here or on paper, and export print-ready colour PDFs, blank or ticked.</p>
      <div className="row-buttons center">
        <button className="btn primary big" onClick={onNew}>Create your first tracker</button>
        <button className="btn big" onClick={onImport}>Import a backup</button>
      </div>
      <ul className="features">
        <li>Up to 10 habits with a checkbox for each, every date</li>
        <li>8 style templates, fonts, colours, shapes and background images</li>
        <li>Works offline and installs like an app. Your data never leaves this browser.</li>
      </ul>
    </div>
  );
}

function NewTrackerDialog({ templates, onCreate, onClose }: { templates: StyleTemplate[]; onCreate: (k: 'month' | 'year', y: number, m: number, tpl: string, n: number) => void; onClose: () => void }) {
  const d = new Date();
  const [kind, setKind] = useState<'month' | 'year'>('month');
  const [year, setYear] = useState(d.getFullYear());
  const [month, setMonth] = useState(d.getMonth());
  const [tpl, setTpl] = useState(templates[0].id);
  const [n, setN] = useState(5);
  return (
    <Modal title="New tracker" onClose={onClose}>
      <div className="kind-pick">
        <button type="button" className={kind === 'month' ? 'sel' : ''} onClick={() => setKind('month')}>
          <b>Monthly</b>
          <span>One A4 page for a single month</span>
        </button>
        <button type="button" className={kind === 'year' ? 'sel' : ''} onClick={() => setKind('year')}>
          <b>Yearly</b>
          <span>One A2 sheet with all 12 months (can also print each month on A4)</span>
        </button>
      </div>
      <div className="form-grid">
        <label>Year<input type="number" value={year} onChange={(e) => setYear(Number(e.target.value) || year)} /></label>
        {kind === 'month' && (
          <label>Month
            <select value={month} onChange={(e) => setMonth(Number(e.target.value))}>
              {MONTHS.map((m, i) => <option key={m} value={i}>{m}</option>)}
            </select>
          </label>
        )}
        <label>Habits (1–10)<input type="number" min={1} max={10} value={n} onChange={(e) => setN(Math.max(1, Math.min(10, Number(e.target.value) || 1)))} /></label>
        <label>Style template
          <select value={tpl} onChange={(e) => setTpl(e.target.value)}>
            {templates.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
        </label>
      </div>
      <div className="modal-foot">
        <button className="btn" onClick={onClose}>Cancel</button>
        <button className="btn primary" onClick={() => onCreate(kind, year, month, tpl, n)}>Create</button>
      </div>
    </Modal>
  );
}
