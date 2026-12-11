import type { ImageFit, ImageRef } from '../types';
import { pickFile } from '../lib/data';
import { readImageFile, uid } from '../lib/store';

interface Props {
  label: string;
  value?: ImageRef;
  images: Record<string, string>;
  maxSide: number;
  onAddImage: (id: string, dataUrl: string) => Promise<void>;
  onChange: (v: ImageRef | undefined) => void;
}

export function ImagePicker({ label, value, images, maxSide, onAddImage, onChange }: Props) {
  const upload = async () => {
    const f = await pickFile('image/png,image/jpeg,image/webp');
    if (!f) return;
    try {
      const url = await readImageFile(f, maxSide);
      const id = uid('img-');
      await onAddImage(id, url);
      onChange({ imageId: id, opacity: value?.opacity ?? 0.35, fit: value?.fit ?? 'cover' });
    } catch (e) {
      alert((e as Error).message);
    }
  };
  const src = value ? images[value.imageId] : undefined;
  return (
    <div className="image-picker">
      <div className="ip-head">
        <span className="row-label">{label}</span>
        <div className="ip-actions">
          <button type="button" className="btn small" onClick={upload}>
            {value ? 'Replace' : 'Add image'}
          </button>
          {value && (
            <button type="button" className="btn small ghost" onClick={() => onChange(undefined)}>
              Remove
            </button>
          )}
        </div>
      </div>
      {value && (
        <div className="ip-body">
          {src && <img src={src} alt="" className="ip-thumb" />}
          <div className="ip-ctl">
            <label>
              Opacity
              <input type="range" min={0.05} max={1} step={0.05} value={value.opacity} onChange={(e) => onChange({ ...value, opacity: Number(e.target.value) })} />
              <span>{Math.round(value.opacity * 100)}%</span>
            </label>
            <label>
              Fit
              <select value={value.fit} onChange={(e) => onChange({ ...value, fit: e.target.value as ImageFit })}>
                <option value="cover">Fill (crop)</option>
                <option value="contain">Fit inside</option>
                <option value="stretch">Stretch</option>
              </select>
            </label>
          </div>
        </div>
      )}
    </div>
  );
}
