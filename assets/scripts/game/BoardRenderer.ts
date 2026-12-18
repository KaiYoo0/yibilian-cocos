/**
 * 棋盘绘制：Graphics 根据 BoardSnapshot 驱动渲染，不含玩法逻辑。
 * 含通关路径扫光（对齐 H5 BoardView.playClearance）。
 */
import {
  _decorator,
  Color,
  Component,
  Graphics,
  Node,
  UITransform,
  Vec2,
} from 'cc';
import { RULESET } from '../config/ruleset';
import { cellKey, posEquals } from '../core/geometry';
import type { BoardSnapshot, CellPos } from '../core/types';
import { resolveCellRadius, THEME } from '../theme/tokens';
import {
  buildCellCenters,
  computeBoardLayout,
  hitTestCell,
  type BoardLayout,
  type ScreenPoint,
} from './boardLayout';

const { ccclass, property } = _decorator;

type ClearAnim = {
  key: string;
  start: number;
  duration: number;
};

function parseHex(hex: string): Color {
  const h = hex.replace('#', '');
  if (h.length !== 6) return new Color(255, 255, 255, 255);
  return new Color(
    parseInt(h.slice(0, 2), 16),
    parseInt(h.slice(2, 4), 16),
    parseInt(h.slice(4, 6), 16),
    255,
  );
}

function parseRgba(input: string, fallbackAlpha = 255): Color {
  const m = input.match(
    /rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*([\d.]+))?\s*\)/,
  );
  if (!m) return parseHex(input);
  const a =
    m[4] !== undefined ? Math.round(Number(m[4]) * 255) : fallbackAlpha;
  return new Color(Number(m[1]), Number(m[2]), Number(m[3]), a);
}

function withAlpha(c: Color, alpha01: number): Color {
  return new Color(c.r, c.g, c.b, Math.round(Math.min(1, Math.max(0, alpha01)) * 255));
}

export interface BoardGridSize {
  cols: number;
  rows: number;
}

@ccclass('BoardRenderer')
export class BoardRenderer extends Component {
  @property(Graphics)
  graphics: Graphics | null = null;

  private _snapshot: BoardSnapshot | null = null;
  private _grid: BoardGridSize = { cols: 1, rows: 1 };
  private _layout: BoardLayout | null = null;
  private _centers = new Map<string, ScreenPoint>();
  private _hintKey: string | null = null;
  private _hintUntil = 0;
  private _endpointPulse = false;
  private _invalidKey: string | null = null;
  private _invalidUntil = 0;
  private _pressedKey: string | null = null;
  private _viewW = 0;
  private _viewH = 0;

  /** 通关扫光 */
  private _pathFlow: { start: number; duration: number } | null = null;
  private _clearAnims: ClearAnim[] = [];
  private _clearanceToken = 0;
  private _onClearanceDone: (() => void) | null = null;
  private _clearanceActive = false;

  onLoad(): void {
    if (!this.graphics) {
      this.graphics = this.getComponent(Graphics) ?? this.addComponent(Graphics);
    }
  }

  onDestroy(): void {
    this.node.off(Node.EventType.TOUCH_START, this._onClearanceTap, this);
  }

  /**
   * 过关演出：路径流光 + 格子依次点亮；点棋盘可跳过。
   * 时长 ≈ max(clearanceMs, (n-1)*clearanceStepMs) + durationStd
   */
  playClearance(onDone?: () => void): void {
    if (!this._snapshot) {
      onDone?.();
      return;
    }
    this._onClearanceDone = onDone ?? null;
    this._clearanceToken += 1;
    const token = this._clearanceToken;
    this._clearanceActive = true;

    const now = Date.now();
    const n = this._snapshot.path.length;

    const flowMs = Math.max(
      THEME.motion.clearanceMs,
      Math.max(0, n - 1) * THEME.motion.clearanceStepMs,
    );
    this._pathFlow = { start: now, duration: flowMs };
    this._clearAnims = this._snapshot.path.map((pos, i) => ({
      key: cellKey(pos),
      start: now + (n <= 1 ? 0 : (i / (n - 1)) * flowMs),
      duration: THEME.motion.durationStd,
    }));

    this.node.off(Node.EventType.TOUCH_START, this._onClearanceTap, this);
    this.node.on(Node.EventType.TOUCH_START, this._onClearanceTap, this);

    const total = flowMs + THEME.motion.durationStd;
    this.scheduleOnce(() => this._finishClearance(token), total / 1000);
    this.repaint();
  }

  skipClearance(): void {
    this._clearAnims = [];
    this._pathFlow = null;
    this.unscheduleAllCallbacks();
    this._finishClearance(this._clearanceToken);
    this.repaint();
  }

  get isClearancePlaying(): boolean {
    return this._clearanceActive;
  }

  private _onClearanceTap(): void {
    if (this._clearanceActive) this.skipClearance();
  }

  private _finishClearance(token: number): void {
    if (token !== this._clearanceToken) return;
    this._clearanceActive = false;
    this._pathFlow = null;
    this._clearAnims = [];
    this.node.off(Node.EventType.TOUCH_START, this._onClearanceTap, this);
    const cb = this._onClearanceDone;
    this._onClearanceDone = null;
    this.repaint();
    cb?.();
  }

  /** 容器像素尺寸变化时调用 */
  setViewSize(width: number, height: number): void {
    this._viewW = Math.max(1, width);
    this._viewH = Math.max(1, height);
    const ui = this.getComponent(UITransform) ?? this.addComponent(UITransform);
    ui.setContentSize(this._viewW, this._viewH);
    this._recomputeLayout();
    this.repaint();
  }

  render(snapshot: BoardSnapshot, grid: BoardGridSize): void {
    this._snapshot = {
      cells: snapshot.cells.map((c) => [c[0], c[1]] as CellPos),
      start: [snapshot.start[0], snapshot.start[1]],
      end: null,
      path: snapshot.path.map((c) => [c[0], c[1]] as CellPos),
    };
    this._grid = { cols: grid.cols, rows: grid.rows };
    this._recomputeLayout();
    this.repaint();
  }

  setHintHighlight(pos: CellPos | null, durationMs = RULESET.hint.highlightMs): void {
    if (!pos) {
      this._hintKey = null;
      this._hintUntil = 0;
      this.repaint();
      return;
    }
    this._hintKey = cellKey(pos);
    this._hintUntil = Date.now() + durationMs;
    this.repaint();
  }

  clearHintHighlight(): void {
    this.setHintHighlight(null);
  }

  setEndpointPulse(active: boolean): void {
    this._endpointPulse = active;
    this.repaint();
  }

  flashInvalid(pos: CellPos): void {
    this._invalidKey = cellKey(pos);
    this._invalidUntil = Date.now() + THEME.motion.invalidFlashMs;
    this.repaint();
  }

  setPressedCell(pos: CellPos | null): void {
    this._pressedKey = pos ? cellKey(pos) : null;
    this.repaint();
  }

  /** 本地 UI 坐标（锚点中心、Y 上）→ 布局坐标（左上原点、Y 下） */
  localToLayout(localX: number, localY: number): ScreenPoint {
    return {
      x: localX + this._viewW / 2,
      y: this._viewH / 2 - localY,
    };
  }

  screenToCell(point: ScreenPoint, minHitRadius = 0): CellPos | null {
    if (!this._layout || !this._snapshot) return null;
    return hitTestCell(
      point,
      this._snapshot.cells,
      this._centers,
      this._layout.cellSize,
      minHitRadius,
    );
  }

  /** 触摸本地坐标直接命中格子 */
  localToCell(localX: number, localY: number, minHitRadius = 0): CellPos | null {
    return this.screenToCell(this.localToLayout(localX, localY), minHitRadius);
  }

  update(): void {
    const now = Date.now();
    let dirty = false;
    if (this._hintKey && now >= this._hintUntil) {
      this._hintKey = null;
      dirty = true;
    }
    if (this._invalidKey && now >= this._invalidUntil) {
      this._invalidKey = null;
      dirty = true;
    }
    if (this._clearanceActive) {
      this._clearAnims = this._clearAnims.filter(
        (a) => now < a.start + a.duration,
      );
      dirty = true;
    }
    if (this._endpointPulse || dirty || this._pathFlow) {
      this.repaint();
    }
  }

  private _recomputeLayout(): void {
    if (this._viewW <= 0 || this._viewH <= 0) return;
    this._layout = computeBoardLayout({
      containerWidth: this._viewW,
      containerHeight: this._viewH,
      cols: this._grid.cols,
      rows: this._grid.rows,
      cells: this._snapshot?.cells,
    });
    this._centers = this._snapshot
      ? buildCellCenters(this._snapshot.cells, this._layout)
      : new Map();
  }

  /** 布局坐标 → Graphics 本地坐标 */
  private _toLocal(p: ScreenPoint): Vec2 {
    return new Vec2(p.x - this._viewW / 2, this._viewH / 2 - p.y);
  }

  repaint(): void {
    const g = this.graphics;
    if (!g) return;
    g.clear();

    // 背景 + 细网格（对齐 H5 atmosphere）
    g.fillColor = parseHex(THEME.background);
    g.rect(-this._viewW / 2, -this._viewH / 2, this._viewW, this._viewH);
    g.fill();
    if (THEME.atmosphere.gridEnabled) {
      const gs = THEME.atmosphere.gridSize;
      g.strokeColor = parseRgba(THEME.color.gridLine);
      g.lineWidth = 1;
      const left = -this._viewW / 2;
      const bottom = -this._viewH / 2;
      for (let x = 0; x <= this._viewW; x += gs) {
        g.moveTo(left + x, bottom);
        g.lineTo(left + x, bottom + this._viewH);
        g.stroke();
      }
      for (let y = 0; y <= this._viewH; y += gs) {
        g.moveTo(left, bottom + y);
        g.lineTo(left + this._viewW, bottom + y);
        g.stroke();
      }
    }

    if (!this._snapshot || !this._layout) return;

    const { cellSize } = this._layout;
    const path = this._snapshot.path;
    const start = this._snapshot.start;
    const endpoint = path[path.length - 1];
    const visited = new Set(path.map(cellKey));
    const baseRadius = resolveCellRadius(cellSize);
    const now = Date.now();

    for (const cell of this._snapshot.cells) {
      const center = this._centers.get(cellKey(cell));
      if (!center) continue;
      const key = cellKey(cell);
      const isStart = posEquals(cell, start);
      const isCurrent = posEquals(cell, endpoint);
      const isVisited = visited.has(key);
      const isPressed = this._pressedKey === key;
      const { scale: animScale, glow } = this._clearGlow(key, now);

      let endScale = isCurrent ? THEME.board.endpointScale : 1;
      if (isCurrent && !this._pathFlow) {
        const period = THEME.motion.pulsePeriodMs;
        const amp = this._endpointPulse
          ? THEME.motion.breathAmplitude * 2.2
          : THEME.motion.breathAmplitude;
        endScale *=
          1 + amp * (0.5 + 0.5 * Math.sin((now / period) * Math.PI * 2));
      }
      if (isPressed) endScale *= THEME.board.pressScale;

      const size = cellSize * animScale * endScale;
      const local = this._toLocal(center);
      const x = local.x - size / 2;
      const y = local.y - size / 2;
      const r = Math.min(baseRadius * animScale * endScale, size / 2);

      if (isCurrent) {
        g.fillColor = parseHex(
          isPressed ? THEME.cell.visitedPressed : THEME.cell.current,
        );
      } else if (isVisited) {
        g.fillColor = parseHex(
          isPressed ? THEME.cell.visitedPressed : THEME.cell.visited,
        );
      } else if (isPressed) {
        g.fillColor = parseHex(THEME.cell.pressed);
      } else {
        g.fillColor = parseHex(THEME.cell.unvisited);
      }

      this._roundRect(g, x, y, size, r);
      g.fill();

      if (isCurrent) {
        g.strokeColor = parseHex(THEME.cell.endpointStroke);
        g.lineWidth = Math.max(1.5, cellSize * THEME.board.endpointStrokeRatio);
        this._roundRect(g, x, y, size, r);
        g.stroke();
      } else if (!isVisited) {
        g.strokeColor = parseRgba(THEME.cell.strokeMuted);
        g.lineWidth = 1;
        this._roundRect(g, x, y, size, r);
        g.stroke();
      }

      if (
        this._invalidKey === key &&
        now < this._invalidUntil
      ) {
        g.strokeColor = parseHex(THEME.cell.invalid);
        g.lineWidth = Math.max(2.5, cellSize * 0.08);
        this._roundRect(g, x, y, size, r);
        g.stroke();
      }

      if (glow > 0) {
        g.strokeColor = parseRgba(THEME.path.clearanceGlowStrong);
        g.lineWidth = 2 + 4 * glow;
        this._roundRect(g, x, y, size, r);
        g.stroke();
      }

      if (isStart) {
        const mr = size * THEME.board.markerRatio;
        g.fillColor = parseHex(THEME.cell.startMarker);
        g.circle(local.x, local.y, mr);
        g.fill();
      }

      // 通关终格金色标记
      if (
        this._pathFlow &&
        isCurrent &&
        path.length >= this._snapshot.cells.length
      ) {
        const mr = size * THEME.board.markerRatio * 0.85;
        g.fillColor = parseHex(THEME.cell.goalMarker);
        g.circle(local.x, local.y, mr);
        g.fill();
      }

      if (this._hintKey === key && now < this._hintUntil) {
        const t = 1 - (this._hintUntil - now) / RULESET.hint.highlightMs;
        const period = THEME.motion.hintPeriodMs;
        const breath =
          0.45 + 0.55 * Math.abs(Math.sin((now / period) * Math.PI * 2));
        const fade = 1 - Math.min(1, Math.max(0, t));
        const a = Math.round((0.35 + 0.55 * breath * fade) * 255);
        g.strokeColor = new Color(255, 243, 224, a);
        g.lineWidth = Math.max(3, cellSize * 0.1) * (0.85 + 0.25 * breath);
        this._roundRect(g, x, y, size, r);
        g.stroke();
      }
    }

    // 日常不画连接线；仅过关演出沿路径扫光
    this._paintPathFlow(g, path, cellSize, now);
  }

  private _clearGlow(
    key: string,
    now: number,
  ): { scale: number; glow: number } {
    let scale = 1;
    let glow = 0;
    for (const a of this._clearAnims) {
      if (a.key !== key) continue;
      const t = (now - a.start) / a.duration;
      if (t < 0 || t > 1) continue;
      glow = Math.sin(t * Math.PI) * THEME.motion.clearanceGlowPeak;
      scale = 1 + 0.12 * glow;
    }
    return { scale, glow };
  }

  /** 过关时沿格子中心从起点扫到终点（多层半透明描边模拟光晕，避免实体线感） */
  private _paintPathFlow(
    g: Graphics,
    path: readonly CellPos[],
    cellSize: number,
    now: number,
  ): void {
    if (!this._pathFlow || path.length < 2) return;

    const flowT = Math.min(
      1,
      Math.max(0, (now - this._pathFlow.start) / this._pathFlow.duration),
    );
    const lw = cellSize * THEME.board.pathWidthRatio;
    const warm = parseRgba(THEME.path.clearanceGlow);
    const hot = parseRgba(THEME.path.clearanceGlowStrong);
    const core = parseHex(THEME.path.clearance);

    g.lineCap = Graphics.LineCap.ROUND;
    g.lineJoin = Graphics.LineJoin.ROUND;

    const strokeUpTo = (upto: number, color: Color, width: number) => {
      const maxI = Math.max(1, Math.floor((path.length - 1) * upto));
      g.strokeColor = color;
      g.lineWidth = width;
      let started = false;
      for (let i = 0; i <= maxI; i += 1) {
        const c = this._centers.get(cellKey(path[i]));
        if (!c) continue;
        const local = this._toLocal(c);
        if (!started) {
          g.moveTo(local.x, local.y);
          started = true;
        } else {
          g.lineTo(local.x, local.y);
        }
      }
      if (maxI < path.length - 1 && upto < 1) {
        const segT = (path.length - 1) * upto - maxI;
        const a = this._centers.get(cellKey(path[maxI]));
        const b = this._centers.get(cellKey(path[maxI + 1]));
        if (a && b) {
          const la = this._toLocal(a);
          const lb = this._toLocal(b);
          g.lineTo(la.x + (lb.x - la.x) * segT, la.y + (lb.y - la.y) * segT);
        }
      }
      if (started) g.stroke();
    };

    // 外 → 内：宽且淡 → 窄且亮，叠出柔和光晕（无深色描边实体线）
    const haloLayers: Array<{ mul: number; alpha: number; tint: Color }> = [
      { mul: 4.6, alpha: 0.05, tint: warm },
      { mul: 3.4, alpha: 0.08, tint: warm },
      { mul: 2.5, alpha: 0.12, tint: warm },
      { mul: 1.8, alpha: 0.2, tint: hot },
      { mul: 1.2, alpha: 0.32, tint: hot },
    ];
    for (const layer of haloLayers) {
      strokeUpTo(flowT, withAlpha(layer.tint, layer.alpha), lw * layer.mul);
    }
    // 极细高亮芯，保留方向感但不像实体线
    strokeUpTo(flowT, withAlpha(core, 0.55), Math.max(1.2, lw * 0.35));

    // 路径节点软光斑，增强弥散感
    const revealed = Math.max(1, Math.floor((path.length - 1) * flowT));
    for (let i = 0; i <= revealed; i += 1) {
      const c = this._centers.get(cellKey(path[i]));
      if (!c) continue;
      const local = this._toLocal(c);
      const fade = 0.35 + 0.65 * (i / Math.max(1, revealed));
      g.fillColor = withAlpha(warm, 0.08 * fade);
      g.circle(local.x, local.y, lw * 1.8);
      g.fill();
      g.fillColor = withAlpha(hot, 0.14 * fade);
      g.circle(local.x, local.y, lw * 0.85);
      g.fill();
    }

    // 流光头：多层同心柔光
    if (flowT < 1) {
      const headIdx = (path.length - 1) * flowT;
      const i0 = Math.floor(headIdx);
      const i1 = Math.min(path.length - 1, i0 + 1);
      const a = this._centers.get(cellKey(path[i0]));
      const b = this._centers.get(cellKey(path[i1]));
      if (a && b) {
        const t = headIdx - i0;
        const la = this._toLocal(a);
        const lb = this._toLocal(b);
        const hx = la.x + (lb.x - la.x) * t;
        const hy = la.y + (lb.y - la.y) * t;
        const blooms: Array<{ r: number; alpha: number; tint: Color }> = [
          { r: lw * 3.2, alpha: 0.08, tint: warm },
          { r: lw * 2.2, alpha: 0.14, tint: warm },
          { r: lw * 1.4, alpha: 0.28, tint: hot },
          { r: lw * 0.7, alpha: 0.55, tint: hot },
          { r: lw * 0.28, alpha: 0.9, tint: core },
        ];
        for (const bloom of blooms) {
          g.fillColor = withAlpha(bloom.tint, bloom.alpha);
          g.circle(hx, hy, bloom.r);
          g.fill();
        }
      }
    }
  }

  private _roundRect(g: Graphics, x: number, y: number, size: number, r: number): void {
    // 对齐 H5 Canvas roundRect；线宽/颜色由调用方设置
    const radius = Math.min(r, size / 2);
    g.roundRect(x, y, size, size, radius);
  }
}
