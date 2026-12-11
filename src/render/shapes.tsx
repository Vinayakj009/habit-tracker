import type { BoxShape, TickStyle } from '../types';

export function shapePath(shape: BoxShape, cx: number, cy: number, s: number): { d?: string; rect?: { x: number; y: number; w: number; h: number; rx: number }; circle?: number } {
  const h = s / 2;
  switch (shape) {
    case 'square':
      return { rect: { x: cx - h, y: cy - h, w: s, h: s, rx: 0 } };
    case 'rounded':
      return { rect: { x: cx - h, y: cy - h, w: s, h: s, rx: s * 0.25 } };
    case 'circle':
      return { circle: h };
    case 'diamond':
      return { d: `M${cx} ${cy - h * 1.1}L${cx + h * 1.1} ${cy}L${cx} ${cy + h * 1.1}L${cx - h * 1.1} ${cy}Z` };
    case 'hexagon': {
      const pts = [0, 1, 2, 3, 4, 5].map((i) => {
        const a = (Math.PI / 3) * i + Math.PI / 6;
        return `${(cx + h * 1.05 * Math.cos(a)).toFixed(3)} ${(cy + h * 1.05 * Math.sin(a)).toFixed(3)}`;
      });
      return { d: `M${pts.join('L')}Z` };
    }
    case 'star': {
      const pts: string[] = [];
      for (let i = 0; i < 10; i++) {
        const r = i % 2 === 0 ? h * 1.15 : h * 0.5;
        const a = -Math.PI / 2 + (Math.PI / 5) * i;
        pts.push(`${(cx + r * Math.cos(a)).toFixed(3)} ${(cy + r * Math.sin(a) + h * 0.08).toFixed(3)}`);
      }
      return { d: `M${pts.join('L')}Z` };
    }
    case 'heart': {
      const w = s * 1.05;
      const x = cx - w / 2, y = cy - w * 0.42;
      const f = (n: number) => n.toFixed(3);
      return {
        d: `M${f(cx)} ${f(y + w * 0.92)}C${f(x - w * 0.05)} ${f(y + w * 0.55)} ${f(x)} ${f(y + w * 0.05)} ${f(x + w * 0.27)} ${f(y + w * 0.02)}C${f(x + w * 0.42)} ${f(y)} ${f(cx)} ${f(y + w * 0.12)} ${f(cx)} ${f(y + w * 0.25)}C${f(cx)} ${f(y + w * 0.12)} ${f(x + w * 0.58)} ${f(y)} ${f(x + w * 0.73)} ${f(y + w * 0.02)}C${f(x + w)} ${f(y + w * 0.05)} ${f(x + w * 1.05)} ${f(y + w * 0.55)} ${f(cx)} ${f(y + w * 0.92)}Z`,
      };
    }
  }
}

interface BoxProps {
  shape: BoxShape;
  cx: number;
  cy: number;
  size: number;
  stroke: string;
  strokeWidth: number;
  fill: string; // background fill when empty
  ticked: boolean;
  tickStyle: TickStyle;
  tickFill: string;
  tickMark: string;
  label?: string;
  labelFont?: string;
  labelColor?: string;
  onClick?: () => void;
}

export function Box(p: BoxProps) {
  const g = shapePath(p.shape, p.cx, p.cy, p.size);
  const fillColor = p.ticked && p.tickStyle === 'fill' ? p.tickFill : p.fill;
  const common = { fill: fillColor, stroke: p.stroke, strokeWidth: p.strokeWidth, strokeLinejoin: 'round' as const };
  const shapeEl = g.rect ? (
    <rect x={g.rect.x} y={g.rect.y} width={g.rect.w} height={g.rect.h} rx={g.rect.rx || undefined} {...common} />
  ) : g.circle ? (
    <circle cx={p.cx} cy={p.cy} r={g.circle} {...common} />
  ) : (
    <path d={g.d} {...common} />
  );
  const s = p.size;
  let mark: React.ReactNode = null;
  if (p.ticked) {
    const sw = Math.max(p.strokeWidth * 1.8, s * 0.13);
    if (p.tickStyle === 'fill' && p.shape !== 'star' && p.shape !== 'heart') {
      mark = <path d={`M${p.cx - s * 0.24} ${p.cy + s * 0.02}L${p.cx - s * 0.06} ${p.cy + s * 0.2}L${p.cx + s * 0.26} ${p.cy - s * 0.18}`} fill="none" stroke={p.tickMark} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" />;
    } else if (p.tickStyle === 'check') {
      mark = <path d={`M${p.cx - s * 0.3} ${p.cy - s * 0.02}L${p.cx - s * 0.06} ${p.cy + s * 0.26}L${p.cx + s * 0.42} ${p.cy - s * 0.4}`} fill="none" stroke={p.tickFill} strokeWidth={sw * 1.15} strokeLinecap="round" strokeLinejoin="round" />;
    } else if (p.tickStyle === 'cross') {
      const d = s * 0.3;
      mark = <path d={`M${p.cx - d} ${p.cy - d}L${p.cx + d} ${p.cy + d}M${p.cx + d} ${p.cy - d}L${p.cx - d} ${p.cy + d}`} fill="none" stroke={p.tickFill} strokeWidth={sw} strokeLinecap="round" />;
    } else if (p.tickStyle === 'dot') {
      mark = <circle cx={p.cx} cy={p.cy} r={s * 0.24} fill={p.tickFill} />;
    }
  }
  const showLabel = p.label && !(p.ticked && (p.tickStyle === 'fill' || p.tickStyle === 'dot'));
  return (
    <g onClick={p.onClick} style={p.onClick ? { cursor: 'pointer' } : undefined}>
      {shapeEl}
      {showLabel && (
        <text x={p.cx} y={p.cy + s * 0.18} fontSize={s * 0.5} textAnchor="middle" fontFamily={p.labelFont} fill={p.labelColor} opacity={0.55}>
          {p.label}
        </text>
      )}
      {mark}
      {p.onClick && <rect x={p.cx - s * 0.6} y={p.cy - s * 0.6} width={s * 1.2} height={s * 1.2} fill="transparent" />}
    </g>
  );
}
