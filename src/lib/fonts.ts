export interface FontDef {
  id: string;
  label: string;
  category: 'Standard' | 'Sans' | 'Serif' | 'Handwriting' | 'Display';
  builtin?: boolean; // built into jsPDF
  css: string; // CSS fallback stack
  bold?: boolean; // has a separate bold file
}

export const FONTS: FontDef[] = [
  { id: 'helvetica', label: 'Helvetica', category: 'Standard', builtin: true, css: 'Helvetica, Arial, sans-serif' },
  { id: 'times', label: 'Times', category: 'Standard', builtin: true, css: '"Times New Roman", Times, serif' },
  { id: 'courier', label: 'Courier', category: 'Standard', builtin: true, css: '"Courier New", Courier, monospace' },
  { id: 'Poppins', label: 'Poppins', category: 'Sans', css: 'sans-serif', bold: true },
  { id: 'Montserrat', label: 'Montserrat', category: 'Sans', css: 'sans-serif', bold: true },
  { id: 'Nunito', label: 'Nunito', category: 'Sans', css: 'sans-serif', bold: true },
  { id: 'Quicksand', label: 'Quicksand', category: 'Sans', css: 'sans-serif', bold: true },
  { id: 'Comfortaa', label: 'Comfortaa', category: 'Sans', css: 'sans-serif', bold: true },
  { id: 'Lora', label: 'Lora', category: 'Serif', css: 'serif', bold: true },
  { id: 'PlayfairDisplay', label: 'Playfair Display', category: 'Serif', css: 'serif', bold: true },
  { id: 'RobotoSlab', label: 'Roboto Slab', category: 'Serif', css: 'serif', bold: true },
  { id: 'SpecialElite', label: 'Special Elite (typewriter)', category: 'Serif', css: 'monospace' },
  { id: 'PatrickHand', label: 'Patrick Hand', category: 'Handwriting', css: 'cursive' },
  { id: 'Kalam', label: 'Kalam', category: 'Handwriting', css: 'cursive', bold: true },
  { id: 'Caveat', label: 'Caveat', category: 'Handwriting', css: 'cursive', bold: true },
  { id: 'IndieFlower', label: 'Indie Flower', category: 'Handwriting', css: 'cursive' },
  { id: 'AmaticSC', label: 'Amatic SC', category: 'Display', css: 'cursive', bold: true },
  { id: 'DancingScript', label: 'Dancing Script', category: 'Display', css: 'cursive', bold: true },
  { id: 'Pacifico', label: 'Pacifico', category: 'Display', css: 'cursive' },
  { id: 'Sacramento', label: 'Sacramento', category: 'Display', css: 'cursive' },
];

export const fontById = (id: string) => FONTS.find((f) => f.id === id) ?? FONTS[0];

/** font-family attribute value. First family must match the jsPDF font name. */
export function fontFamilyAttr(id: string) {
  const f = fontById(id);
  return f.builtin ? `${f.id}, ${f.css}` : `${f.id}, ${f.css}`;
}

const fontUrl = (id: string, weight: number) => `${import.meta.env.BASE_URL}fonts/${id}-${weight}.ttf`;

let injected = false;
export function injectFontFaces() {
  if (injected) return;
  injected = true;
  const css = FONTS.filter((f) => !f.builtin)
    .map((f) => {
      let s = `@font-face{font-family:'${f.id}';src:url('${fontUrl(f.id, 400)}') format('truetype');font-weight:400;font-display:swap;}`;
      s += `@font-face{font-family:'${f.id}';src:url('${fontUrl(f.id, f.bold ? 700 : 400)}') format('truetype');font-weight:700;font-display:swap;}`;
      return s;
    })
    .join('\n');
  const el = document.createElement('style');
  el.textContent = css;
  document.head.appendChild(el);
}

/** Ask the browser to load fonts so the on-screen preview is right. */
export function preloadFonts(ids: string[]) {
  for (const id of new Set(ids)) {
    const f = fontById(id);
    if (f.builtin) continue;
    document.fonts.load(`16px '${f.id}'`).catch(() => {});
    document.fonts.load(`bold 16px '${f.id}'`).catch(() => {});
  }
}

const b64cache = new Map<string, string>();
async function fetchB64(url: string) {
  const hit = b64cache.get(url);
  if (hit) return hit;
  const buf = await (await fetch(url)).arrayBuffer();
  const bytes = new Uint8Array(buf);
  let bin = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) bin += String.fromCharCode(...bytes.subarray(i, i + chunk));
  const b64 = btoa(bin);
  b64cache.set(url, b64);
  return b64;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function registerPdfFonts(pdf: any, ids: string[]) {
  for (const id of new Set(ids)) {
    const f = fontById(id);
    if (f.builtin) continue;
    const reg = await fetchB64(fontUrl(f.id, 400));
    pdf.addFileToVFS(`${f.id}-400.ttf`, reg);
    pdf.addFont(`${f.id}-400.ttf`, f.id, 'normal');
    if (f.bold) {
      const bold = await fetchB64(fontUrl(f.id, 700));
      pdf.addFileToVFS(`${f.id}-700.ttf`, bold);
      pdf.addFont(`${f.id}-700.ttf`, f.id, 'bold');
    } else {
      pdf.addFont(`${f.id}-400.ttf`, f.id, 'bold');
    }
  }
}
