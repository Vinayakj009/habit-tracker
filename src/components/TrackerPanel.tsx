import type { ImageRef, MonthData, Tracker } from '../types';
import { MONTHS } from '../lib/dates';
import { emptyMonth, habitsFor } from '../render/pages';
import { ImagePicker } from './ImagePicker';
import { Num, Row, Section } from './ui';

interface Props {
  t: Tracker;
  editMonth: number;
  setEditMonth: (m: number) => void;
  selectedDay: { month: number; day: number } | null;
  images: Record<string, string>;
  update: (fn: (t: Tracker) => Tracker) => void;
  onAddImage: (id: string, url: string) => Promise<void>;
  onDuplicate: () => void;
  onDelete: () => void;
}

export function TrackerPanel({ t, editMonth, setEditMonth, selectedDay, images, update, onAddImage, onDuplicate, onDelete }: Props) {
  const m = t.kind === 'month' ? t.month : editMonth;
  const md = t.months[String(m)] ?? emptyMonth();
  const setMonth = (fn: (md: MonthData) => MonthData) =>
    update((t) => ({ ...t, months: { ...t.months, [String(m)]: fn(structuredClone(t.months[String(m)] ?? emptyMonth())) } }));
  const override = t.kind === 'year' && !!md.habits;
  const habits = habitsFor(t, m);
  const setHabit = (i: number, v: string) => {
    if (override) setMonth((md) => { const h = [...(md.habits ?? [])]; h[i] = v; return { ...md, habits: h }; });
    else update((t) => { const h = [...t.habits]; h[i] = v; return { ...t, habits: h }; });
  };
  const day = selectedDay && selectedDay.month === m ? selectedDay.day : null;
  const tickCount = Object.values(md.ticks).reduce((a, b) => a + b.length, 0);

  return (
    <div className="panel-scroll">
      <Section title="Tracker">
        <Row label="Title">
          <input type="text" value={t.name} placeholder={t.kind === 'year' ? `Habit Tracker ${t.year}` : 'Optional'} onChange={(e) => update((t) => ({ ...t, name: e.target.value }))} />
        </Row>
        <Row label="Year">
          <input type="number" value={t.year} min={1900} max={2200} onChange={(e) => update((t) => ({ ...t, year: Number(e.target.value) || t.year }))} />
        </Row>
        {t.kind === 'month' && (
          <Row label="Month">
            <select value={t.month} onChange={(e) => update((t) => ({ ...t, month: Number(e.target.value) }))}>
              {MONTHS.map((mn, i) => (
                <option key={mn} value={i}>{mn}</option>
              ))}
            </select>
          </Row>
        )}
        <Row label="Orientation">
          <select value={t.orientation} onChange={(e) => update((t) => ({ ...t, orientation: e.target.value as Tracker['orientation'] }))}>
            <option value="portrait">Portrait</option>
            <option value="landscape">Landscape</option>
          </select>
        </Row>
        <Row label="Habits (checkboxes per date)">
          <Num value={t.habitCount} min={1} max={10} onChange={(v) => update((t) => ({ ...t, habitCount: v }))} />
        </Row>
      </Section>

      {t.kind === 'year' && (
        <div className="month-tabs">
          {MONTHS.map((mn, i) => (
            <button key={mn} type="button" className={i === editMonth ? 'active' : ''} onClick={() => setEditMonth(i)}>
              {mn.slice(0, 3)}
            </button>
          ))}
        </div>
      )}

      <Section title={t.kind === 'year' ? `Habits · ${override ? MONTHS[m] + ' only' : 'all months'}` : 'Habits'}>
        {t.kind === 'year' && (
          <label className="check">
            <input
              type="checkbox"
              checked={override}
              onChange={(e) => setMonth((md) => ({ ...md, habits: e.target.checked ? [...t.habits] : undefined }))}
            />
            Different habits for {MONTHS[m]}
          </label>
        )}
        <p className="hint">Leave a line empty to handwrite it after printing.</p>
        {Array.from({ length: t.habitCount }, (_, i) => (
          <div className="habit-input" key={i}>
            <span className="habit-num">{i + 1}</span>
            <input type="text" value={habits[i] ?? ''} maxLength={60} placeholder={`Habit ${i + 1}`} onChange={(e) => setHabit(i, e.target.value)} />
          </div>
        ))}
      </Section>

      <Section title={`Achievements & learnings · ${MONTHS[m]}`}>
        <textarea rows={4} value={md.notes} placeholder="Optional. Typed notes are printed in the box at the bottom; leave empty to handwrite." onChange={(e) => setMonth((md) => ({ ...md, notes: e.target.value }))} />
        <div className="row-buttons">
          <span className="hint">{tickCount} ticks in {MONTHS[m]}</span>
          <button type="button" className="btn small ghost" disabled={!tickCount} onClick={() => confirm(`Clear all ticks for ${MONTHS[m]}?`) && setMonth((md) => ({ ...md, ticks: {} }))}>
            Clear ticks
          </button>
        </div>
      </Section>

      <Section title="Background images" defaultOpen={false}>
        {t.kind === 'year' && (
          <ImagePicker label="Whole year sheet" value={t.yearBg} images={images} maxSide={3000} onAddImage={onAddImage} onChange={(v) => update((t) => ({ ...t, yearBg: v }))} />
        )}
        <ImagePicker label={`Month · ${MONTHS[m]}`} value={md.bg} images={images} maxSide={2400} onAddImage={onAddImage} onChange={(v) => setMonth((md) => ({ ...md, bg: v }))} />
        {day ? (
          <ImagePicker
            label={`Date · ${day} ${MONTHS[m]}`}
            value={md.dayBg[String(day)]}
            images={images}
            maxSide={700}
            onAddImage={onAddImage}
            onChange={(v?: ImageRef) =>
              setMonth((md) => {
                const d = { ...md.dayBg };
                if (v) d[String(day)] = v;
                else delete d[String(day)];
                return { ...md, dayBg: d };
              })
            }
          />
        ) : (
          <p className="hint">To set an image for one date, click the date number on the tracker.</p>
        )}
      </Section>

      <Section title="Manage" defaultOpen={false}>
        <div className="row-buttons">
          <button type="button" className="btn" onClick={onDuplicate}>Duplicate</button>
          <button type="button" className="btn danger" onClick={onDelete}>Delete tracker</button>
        </div>
      </Section>
    </div>
  );
}
