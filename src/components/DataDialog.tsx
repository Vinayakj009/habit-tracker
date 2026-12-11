import type { DateFormat, Settings } from '../types';
import { DATE_FORMATS, formatDate } from '../lib/dates';
import { Modal, Row } from './ui';

interface Props {
  settings: Settings;
  trackerCount: number;
  onSettings: (s: Partial<Settings>) => void;
  onExport: () => void;
  onImport: (mode: 'replace' | 'combine') => void;
  onClearAll: () => void;
  onClose: () => void;
}

export function DataDialog({ settings, trackerCount, onSettings, onExport, onImport, onClearAll, onClose }: Props) {
  const sample = new Date(2026, 7, 15);
  return (
    <Modal title="Settings & data" onClose={onClose}>
      <h3>Preferences</h3>
      <Row label="Date format">
        <select value={settings.dateFormat} onChange={(e) => onSettings({ dateFormat: e.target.value as DateFormat })}>
          {DATE_FORMATS.map((f) => (
            <option key={f} value={f}>{f} ({formatDate(sample, f)})</option>
          ))}
        </select>
      </Row>
      <Row label="Week starts on">
        <select value={settings.weekStart} onChange={(e) => onSettings({ weekStart: Number(e.target.value) as 0 | 1 })}>
          <option value={1}>Monday</option>
          <option value={0}>Sunday</option>
        </select>
      </Row>

      <h3>Your data</h3>
      <p className="hint">Everything is stored only in this browser. Export a backup file to move it to another device or browser.</p>
      <div className="data-actions">
        <button type="button" className="btn" onClick={onExport} disabled={!trackerCount}>
          <b>Export backup</b>
          <span>Save all trackers, ticks, styles and images to a .json file</span>
        </button>
        <button type="button" className="btn" onClick={() => onImport('combine')}>
          <b>Combine from file</b>
          <span>Merge a backup into your data: ticks are added together, new trackers are added</span>
        </button>
        <button type="button" className="btn" onClick={() => onImport('replace')}>
          <b>Import and replace</b>
          <span>Replace everything here with the contents of a backup file</span>
        </button>
        <button type="button" className="btn danger" onClick={onClearAll}>
          <b>Clear all data</b>
          <span>Delete every tracker, template and image from this browser</span>
        </button>
      </div>
    </Modal>
  );
}
