/**
 * SVG 降级占位：用 Graphics 画基础几何图标（不解析 SVG）。
 */
import { Color, Graphics, Node, UITransform } from 'cc';
import { THEME } from '../theme/tokens';

export type IconId =
  | 'back'
  | 'next'
  | 'undo'
  | 'reset'
  | 'replay'
  | 'hint'
  | 'ad'
  | 'lock'
  | 'star'
  | 'starEmpty'
  | 'sfx'
  | 'vibrate'
  | 'effects'
  | 'theme';

function hex(c: string): Color {
  const h = c.replace('#', '');
  if (h.length !== 6) return Color.WHITE;
  return new Color(
    parseInt(h.slice(0, 2), 16),
    parseInt(h.slice(2, 4), 16),
    parseInt(h.slice(4, 6), 16),
    255,
  );
}

function rgba(input: string, fallback = Color.WHITE): Color {
  const m = input.match(
    /rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*([\d.]+))?\s*\)/,
  );
  if (!m) {
    if (input.startsWith('#')) return hex(input);
    return fallback;
  }
  const a = m[4] !== undefined ? Math.round(Number(m[4]) * 255) : 255;
  return new Color(Number(m[1]), Number(m[2]), Number(m[3]), a);
}

function strokePoly(
  g: Graphics,
  pts: Array<[number, number]>,
  close = false,
): void {
  if (pts.length < 2) return;
  g.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i += 1) {
    g.lineTo(pts[i][0], pts[i][1]);
  }
  if (close) g.close();
  g.stroke();
}

function fillPoly(g: Graphics, pts: Array<[number, number]>): void {
  if (pts.length < 3) return;
  g.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i += 1) {
    g.lineTo(pts[i][0], pts[i][1]);
  }
  g.close();
  g.fill();
}

function map(size: number, x: number, y: number): [number, number] {
  const s = size / 24;
  return [(x - 12) * s, (12 - y) * s];
}

function drawIcon(
  g: Graphics,
  id: IconId,
  size: number,
  color: Color,
): void {
  g.clear();
  const lw = Math.max(1.6, size * 0.09);
  g.lineWidth = lw;
  g.strokeColor = color;
  g.fillColor = color;
  const M = (x: number, y: number) => map(size, x, y);

  switch (id) {
    case 'back':
      strokePoly(g, [M(15, 6), M(9, 12), M(15, 18)]);
      break;
    case 'next':
      strokePoly(g, [M(9, 6), M(15, 12), M(9, 18)]);
      break;
    case 'undo':
      strokePoly(g, [M(9, 14), M(4, 9), M(9, 4)]);
      strokePoly(g, [M(4, 9), M(14, 9), M(18, 12), M(16, 18), M(11, 20)]);
      break;
    case 'reset':
    case 'replay':
      strokePoly(g, [
        M(20, 12),
        M(18, 17),
        M(12, 20),
        M(6, 17),
        M(4, 12),
        M(6, 7),
        M(11, 4),
      ]);
      strokePoly(g, [M(12, 3), M(19, 6), M(16, 10)]);
      break;
    case 'hint':
    case 'ad': {
      const c = M(12, 11);
      g.circle(c[0], c[1], size * 0.22);
      g.stroke();
      strokePoly(g, [M(9, 17), M(15, 17)]);
      strokePoly(g, [M(10, 20), M(14, 20)]);
      strokePoly(g, [M(12, 3), M(12, 5)]);
      break;
    }
    case 'lock': {
      // 对齐 H5 MapPage：rect 5,10 14×11 + 环 M8 10V7a4 0 1 8 0v3
      g.strokeColor = color;
      g.lineWidth = Math.max(1.8, size * 0.1);
      const s = size / 24;
      g.roundRect((5 - 12) * s, (12 - 21) * s, 14 * s, 11 * s, 2 * s);
      g.stroke();
      strokePoly(g, [M(8, 10), M(8, 7), M(12, 5), M(16, 7), M(16, 10)]);
      break;
    }
    case 'star': {
      const pts: Array<[number, number]> = [
        M(12, 3),
        M(14.2, 9),
        M(20.5, 9.2),
        M(15.5, 13.2),
        M(17.2, 19.5),
        M(12, 15.8),
        M(6.8, 19.5),
        M(8.5, 13.2),
        M(3.5, 9.2),
        M(9.8, 9),
      ];
      g.fillColor = hex(THEME.color.goal);
      fillPoly(g, pts);
      break;
    }
    case 'starEmpty': {
      const pts: Array<[number, number]> = [
        M(12, 3),
        M(14.2, 9),
        M(20.5, 9.2),
        M(15.5, 13.2),
        M(17.2, 19.5),
        M(12, 15.8),
        M(6.8, 19.5),
        M(8.5, 13.2),
        M(3.5, 9.2),
        M(9.8, 9),
      ];
      g.strokeColor = rgba(THEME.color.starEmpty, color);
      g.lineWidth = Math.max(1.2, size * 0.08);
      strokePoly(g, pts, true);
      break;
    }
    case 'sfx': {
      // 喇叭 + 声波
      strokePoly(g, [M(11, 5), M(6, 9), M(3, 9), M(3, 15), M(6, 15), M(11, 19)], true);
      strokePoly(g, [M(15, 9), M(17, 12), M(15, 15)]);
      strokePoly(g, [M(18, 7), M(21, 12), M(18, 17)]);
      break;
    }
    case 'vibrate': {
      strokePoly(g, [M(6, 8), M(6, 16)]);
      strokePoly(g, [M(10, 5), M(10, 19)]);
      strokePoly(g, [M(14, 8), M(14, 16)]);
      strokePoly(g, [M(18, 6), M(18, 18)]);
      break;
    }
    case 'effects': {
      // 四角星
      strokePoly(g, [M(12, 3), M(13.5, 9.5), M(20, 10), M(14.5, 13.5), M(16, 20), M(12, 16), M(8, 20), M(9.5, 13.5), M(4, 10), M(10.5, 9.5)], true);
      const d = M(19, 16);
      g.circle(d[0], d[1], size * 0.06);
      g.stroke();
      break;
    }
    case 'theme': {
      const c = M(12, 12);
      g.circle(c[0], c[1], size * 0.12);
      g.stroke();
      // 外环齿
      for (let i = 0; i < 8; i += 1) {
        const a0 = (i / 8) * Math.PI * 2;
        const a1 = a0 + 0.15;
        const r0 = size * 0.28;
        const r1 = size * 0.38;
        g.moveTo(Math.cos(a0) * r0, Math.sin(a0) * r0);
        g.lineTo(Math.cos(a0) * r1, Math.sin(a0) * r1);
        g.stroke();
        void a1;
      }
      break;
    }
    default:
      g.circle(0, 0, size * 0.2);
      g.fill();
      break;
  }
}

export function makeIcon(
  name: string,
  id: IconId,
  size: number,
  colorHex?: string,
): Node {
  const n = new Node(name);
  const ui = n.addComponent(UITransform);
  ui.setContentSize(size, size);
  const g = n.addComponent(Graphics);
  const color = colorHex ? hex(colorHex) : hex(THEME.text.primary);
  drawIcon(g, id, size, color);
  return n;
}

export function redrawIcon(
  node: Node,
  id: IconId,
  size: number,
  colorHex?: string,
): void {
  const ui = node.getComponent(UITransform) ?? node.addComponent(UITransform);
  ui.setContentSize(size, size);
  const g = node.getComponent(Graphics) ?? node.addComponent(Graphics);
  drawIcon(g, id, size, colorHex ? hex(colorHex) : hex(THEME.text.primary));
}
