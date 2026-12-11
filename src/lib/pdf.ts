import { renderToStaticMarkup } from 'react-dom/server';
import { createElement } from 'react';
import { TrackerPage, pageSize, type PageSpec } from '../render/pages';
import type { RenderCtx } from '../render/MonthBlock';
import { registerPdfFonts } from './fonts';

export async function buildPdf(pages: PageSpec[], ctx: Omit<RenderCtx, 'interactive'>, onProgress?: (done: number, total: number) => void): Promise<Blob> {
  const [{ jsPDF }, { svg2pdf }] = await Promise.all([import('jspdf'), import('svg2pdf.js')]);
  if (!pages.length) throw new Error('Nothing selected to export');
  const first = pageSize(pages[0]);
  const pdf = new jsPDF({ unit: 'mm', format: first.format, orientation: first.orientation, compress: true });
  const fonts = new Set<string>();
  for (const p of pages) for (const f of Object.values(p.tracker.style.fonts)) fonts.add(f.family);
  await registerPdfFonts(pdf, [...fonts]);

  const host = document.createElement('div');
  host.style.cssText = 'position:fixed;left:-99999px;top:0;width:10px;height:10px;overflow:hidden;';
  document.body.appendChild(host);
  try {
    for (let i = 0; i < pages.length; i++) {
      const spec = pages[i];
      const sz = pageSize(spec);
      if (i > 0) pdf.addPage(sz.format, sz.orientation);
      const markup = renderToStaticMarkup(createElement(TrackerPage, { spec, ctx, idPrefix: `p${i}` }));
      host.innerHTML = markup;
      const svg = host.querySelector('svg')!;
      await svg2pdf(svg, pdf, { x: 0, y: 0, width: sz.w, height: sz.h });
      onProgress?.(i + 1, pages.length);
      await new Promise((r) => setTimeout(r, 0));
    }
  } finally {
    host.remove();
  }
  return pdf.output('blob');
}
