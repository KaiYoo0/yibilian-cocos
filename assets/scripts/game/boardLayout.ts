/**
 * 棋盘布局纯函数（自原 H5 boardLayout 迁移，无 DOM）。
 */
import { cellKey } from '../core/geometry';
import type { CellPos } from '../core/types';
import { THEME } from '../theme/tokens';

export interface ScreenPoint {
  x: number;
  y: number;
}

export interface BoardLayout {
  originX: number;
  originY: number;
  cellSize: number;
  gap: number;
  cols: number;
  rows: number;
  width: number;
  height: number;
  minRow: number;
  minCol: number;
}

export function resolveBoardPadding(
  containerWidth: number,
  containerHeight: number,
): number {
  const base = THEME.board.safePadding;
  const short = Math.min(containerWidth, containerHeight);
  if (short >= 600) {
    return Math.min(THEME.board.tabletPadMax, base + Math.floor(short * 0.02));
  }
  return base;
}

export function resolveCellBounds(
  cells: readonly CellPos[] | undefined,
  cols: number,
  rows: number,
): { minRow: number; maxRow: number; minCol: number; maxCol: number } {
  if (!cells || cells.length === 0) {
    return {
      minRow: 0,
      maxRow: Math.max(0, rows - 1),
      minCol: 0,
      maxCol: Math.max(0, cols - 1),
    };
  }
  let minRow = Infinity;
  let maxRow = -Infinity;
  let minCol = Infinity;
  let maxCol = -Infinity;
  for (const [r, c] of cells) {
    minRow = Math.min(minRow, r);
    maxRow = Math.max(maxRow, r);
    minCol = Math.min(minCol, c);
    maxCol = Math.max(maxCol, c);
  }
  return { minRow, maxRow, minCol, maxCol };
}

export function computeBoardLayout(input: {
  containerWidth: number;
  containerHeight: number;
  cols: number;
  rows: number;
  cells?: readonly CellPos[];
  padding?: number;
}): BoardLayout {
  const pad =
    input.padding ??
    resolveBoardPadding(input.containerWidth, input.containerHeight);
  const availW = Math.max(0, input.containerWidth - pad * 2);
  const availH = Math.max(0, input.containerHeight - pad * 2);
  const gapRatio = THEME.board.gapRatio;

  const { minRow, maxRow, minCol, maxCol } = resolveCellBounds(
    input.cells,
    input.cols,
    input.rows,
  );
  const usedCols = Math.max(1, maxCol - minCol + 1);
  const usedRows = Math.max(1, maxRow - minRow + 1);

  const factorW = usedCols + gapRatio * Math.max(0, usedCols - 1);
  const factorH = usedRows + gapRatio * Math.max(0, usedRows - 1);
  const cellSize = Math.max(8, Math.min(availW / factorW, availH / factorH));
  const gap = cellSize * gapRatio;
  const width = cellSize * usedCols + gap * Math.max(0, usedCols - 1);
  const height = cellSize * usedRows + gap * Math.max(0, usedRows - 1);

  return {
    originX: pad + (availW - width) / 2,
    originY: pad + (availH - height) / 2,
    cellSize,
    gap,
    cols: input.cols,
    rows: input.rows,
    width,
    height,
    minRow,
    minCol,
  };
}

export function buildCellCenters(
  cells: readonly CellPos[],
  layout: BoardLayout,
): Map<string, ScreenPoint> {
  const centers = new Map<string, ScreenPoint>();
  const stride = layout.cellSize + layout.gap;
  for (const [row, col] of cells) {
    const x =
      layout.originX + (col - layout.minCol) * stride + layout.cellSize / 2;
    const y =
      layout.originY + (row - layout.minRow) * stride + layout.cellSize / 2;
    centers.set(cellKey([row, col]), { x, y });
  }
  return centers;
}

export function hitTestCell(
  point: ScreenPoint,
  cells: readonly CellPos[],
  centers: Map<string, ScreenPoint>,
  cellSize: number,
  minHitRadius = 0,
): CellPos | null {
  const radius = Math.max(cellSize / 2, minHitRadius);
  let best: CellPos | null = null;
  let bestDist = Infinity;
  for (const cell of cells) {
    const c = centers.get(cellKey(cell));
    if (!c) continue;
    const dist = Math.hypot(point.x - c.x, point.y - c.y);
    if (dist <= radius && dist < bestDist) {
      bestDist = dist;
      best = cell;
    }
  }
  return best;
}
