/**
 * 设计系统 Token（视觉唯一真值源）
 * 「一步到位」深蓝 + 橙色商业化质感；组件禁止散落魔法数。
 */

/** 4dp 网格步进 */
const S = 4;

const COLOR = {
  bg: '#1D2431',
  bgDeep: '#171C26',
  panel: '#293241',
  card: '#303A4A',
  /** 未访问：柔和橙底（对比度 ≥ 7） */
  unvisited: '#E8A868',
  accent: '#F1842C',
  visited: '#D97A2E',
  bright: '#FFA34D',
  /** 已访问略压暗 */
  visitedDim: '#C86A24',
  success: '#54C98A',
  goal: '#FFD166',
  danger: '#E05A5A',
  dangerSoft: 'rgba(224, 90, 90, 0.12)',
  text: '#F5F7FA',
  textSecondary: '#A5AFBF',
  textMuted: '#7A8496',
  textAccent: '#FFF3E0',
  glowOrange: 'rgba(241, 132, 44, 0.08)',
  pathGlow: 'rgba(255, 163, 77, 0.55)',
  pathGlowStrong: 'rgba(255, 163, 77, 0.75)',
  pathClearance: '#FFF8F0',
  pathClearanceGlow: 'rgba(255, 243, 224, 0.85)',
  pathClearanceGlowStrong: 'rgba(255, 255, 255, 1)',
  stroke: '#FFF3E0',
  strokeMuted: 'rgba(255, 255, 255, 0.28)',
  strokeHover: 'rgba(255, 243, 224, 0.75)',
  overlay: 'rgba(0, 0, 0, 0.6)',
  overlayHeavy: 'rgba(0, 0, 0, 0.6)',
  starEmpty: 'rgba(245, 247, 250, 0.28)',
  border: 'rgba(255, 255, 255, 0.08)',
  borderStrong: 'rgba(255, 255, 255, 0.14)',
  borderSubtle: 'rgba(255, 255, 255, 0.06)',
  fill: 'rgba(255, 255, 255, 0.08)',
  fillHover: 'rgba(255, 255, 255, 0.12)',
  fillDisabled: 'rgba(255, 255, 255, 0.04)',
  fillAccent: 'rgba(241, 132, 44, 0.22)',
  fillAccentSoft: 'rgba(241, 132, 44, 0.12)',
  borderAccent: 'rgba(241, 132, 44, 0.4)',
  /** 次级操作按钮 */
  fillSecondary: 'rgba(165, 175, 191, 0.14)',
  gridLine: 'rgba(255, 255, 255, 0.08)',
  hintRgb: '255, 243, 224',
} as const;

const SHADOW_CELL = { offsetY: 2, blur: 5, alpha: 0.18 } as const;
const SHADOW_PANEL = { offsetY: 4, blur: 14, alpha: 0.28 } as const;

export const THEME = {
  background: COLOR.bg,
  backgroundDeep: COLOR.bgDeep,
  backgroundGlow: COLOR.glowOrange,

  color: COLOR,

  cell: {
    unvisited: COLOR.unvisited,
    unvisitedHover: '#E8A86A',
    unvisitedHighlight: 'rgba(255, 255, 255, 0.35)',
    unvisitedInset: 'rgba(0, 0, 0, 0.14)',
    visited: COLOR.visited,
    visitedLight: COLOR.bright,
    visitedDeep: COLOR.visitedDim,
    visitedPressed: '#B86220',
    /** 当前端点 */
    current: COLOR.bright,
    currentGlow: 'rgba(255, 163, 77, 0.7)',
    start: COLOR.accent,
    startGlow: 'rgba(241, 132, 44, 0.5)',
    startMarker: COLOR.success,
    goalMarker: COLOR.goal,
    pressed: '#C88850',
    invalid: COLOR.danger,
    endpointStroke: '#FFFFFF',
    stroke: COLOR.stroke,
    strokeMuted: COLOR.strokeMuted,
    strokeHover: COLOR.strokeHover,
    hint: 'rgba(255, 243, 224, 0.9)',
  },

  path: {
    stroke: COLOR.visited,
    outline: 'rgba(29, 36, 49, 0.55)',
    glow: COLOR.pathGlow,
    glowStrong: COLOR.pathGlowStrong,
    clearance: COLOR.pathClearance,
    clearanceOutline: 'rgba(29, 36, 49, 0.4)',
    clearanceGlow: COLOR.pathClearanceGlow,
    clearanceGlowStrong: COLOR.pathClearanceGlowStrong,
  },

  text: {
    primary: COLOR.text,
    secondary: COLOR.textSecondary,
    muted: COLOR.textMuted,
    accent: COLOR.textAccent,
  },

  space: {
    xxs: S * 1,
    xs: S * 2,
    sm: S * 3,
    md: S * 4,
    lg: S * 5,
    xl: S * 6,
    xxl: S * 8,
  },

  radius: {
    button: 12,
    cellMin: 12,
    cellMax: 16,
    panel: 20,
    md: 12,
    board: 16,
  },

  typography: {
    fontFamily:
      '"Trebuchet MS","PingFang SC","Hiragino Sans GB",sans-serif',
    title: { sizeMin: 18, sizeMax: 22, weight: 600 },
    body: { sizeMin: 14, sizeMax: 16, weight: 400 },
    caption: { sizeMin: 11, sizeMax: 12, weight: 400 },
    brand: { sizeMin: 28, sizeMax: 36, weight: 600 },
    button: { size: 14, weight: 600 },
  },

  shadow: {
    cell: SHADOW_CELL,
    panel: SHADOW_PANEL,
    cellCss: `0 ${SHADOW_CELL.offsetY}px ${SHADOW_CELL.blur}px rgba(0,0,0,${SHADOW_CELL.alpha})`,
    panelCss: `0 ${SHADOW_PANEL.offsetY}px ${SHADOW_PANEL.blur}px rgba(0,0,0,${SHADOW_PANEL.alpha})`,
    boardHostCss: `0 ${SHADOW_PANEL.offsetY}px ${SHADOW_PANEL.blur}px rgba(0,0,0,${SHADOW_PANEL.alpha})`,
  },

  motion: {
    easeOut: 'cubic-bezier(0.22, 1, 0.36, 1)',
    backOut: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
    durationFast: 120,
    durationStd: 180,
    enterCellMs: 120,
    enterFromScale: 0.92,
    pageFadeMs: 180,
    /** 通关路径扫光最短时长 */
    clearanceMs: 1100,
    /** 每多一格追加时长，便于看清走法 */
    clearanceStepMs: 85,
    invalidFlashMs: 200,
    deadEndShakeMs: 200,
    deadEndShakeWaves: 2,
    pulsePeriodMs: 1000,
    /** 当前格呼吸缩放幅度（相对 cell）；过小预览几乎看不出 */
    breathAmplitude: 0.1,
    hintPeriodMs: 560,
    clearanceGlowPeak: 1.35,
    invalidShakePx: 3,
    pressMs: 100,
    /** 通关亮星间隔（需能听清逐星音效） */
    starStaggerMs: 280,
  },

  atmosphere: {
    glowEnabled: true,
    gridEnabled: true,
    glowCenterY: '28%',
    glowRadius: '70%',
    gridSize: 24,
  },

  hud: {
    topBarMinHeight: 48,
    topBarMaxHeight: 56,
    pressScale: 0.96,
    disabledOpacity: 0.4,
    /** 主按钮字色：深色以保证落在主橙上的对比度 */
    primaryText: '#1D2431',
  },

  map: {
    nodeSize: 56,
    nodeGap: 12,
    currentRing: 'rgba(255, 163, 77, 0.55)',
    enterOffsetY: 12,
  },

  board: {
    gapRatio: 0.14,
    radiusRatio: 0.22,
    pathWidthRatio: 0.16,
    endpointScale: 1.12,
    pressScale: 0.94,
    hoverScale: 1.03,
    safePadding: 14,
    tabletPadMax: 48,
    startStrokeRatio: 0.05,
    endpointStrokeRatio: 0.07,
    startGlowPadRatio: 0.1,
    startGlowBlurRatio: 0.22,
    markerRatio: 0.18,
  },

  chrome: {
    radiusLg: 16,
    radiusMd: 12,
    radiusSm: 12,
    gap: S * 2,
    gapLg: S * 3,
    shadowSoft: `0 ${SHADOW_PANEL.offsetY}px ${SHADOW_PANEL.blur}px rgba(0,0,0,${SHADOW_PANEL.alpha})`,
    shadowPanel: `0 ${SHADOW_PANEL.offsetY}px ${SHADOW_PANEL.blur}px rgba(0,0,0,${SHADOW_PANEL.alpha})`,
    border: COLOR.border,
    borderStrong: COLOR.borderStrong,
    fill: COLOR.fill,
    fillHover: COLOR.fillHover,
    fillAccent: COLOR.fillAccent,
    fillAccentSoft: COLOR.fillAccentSoft,
    borderAccent: COLOR.borderAccent,
  },

  /** 画布 / 内容区：设计分辨率 375×667（FIXED_WIDTH）；宽屏壳 max-width=560 对齐 H5 */
  layout: {
    designWidth: 375,
    designHeight: 667,
    /** 对齐 H5 index.html：仅 ≥900px 时 #app max-width:560px */
    contentMaxWidth: 560,
    /** 对局顶栏+引导预留（H5 逻辑像素） */
    matchTopReserve: 120,
    /** 对局底栏状态+按钮预留 */
    matchBottomReserve: 120,
    /** 通用图标边长 */
    iconSize: 18,
    iconSizeSm: 14,
    iconSizeLg: 22,
    starSize: 12,
    starSizeLg: 28,
  },
} as const;

export type Theme = typeof THEME;

export function resolveCellRadius(cellSize: number): number {
  const ratio = cellSize * THEME.board.radiusRatio;
  return Math.min(
    THEME.radius.cellMax,
    Math.max(THEME.radius.cellMin, ratio),
  );
}

export function titleFontCss(): string {
  const t = THEME.typography.title;
  return `font-size:clamp(${t.sizeMin}px, 5vw, ${t.sizeMax}px);font-weight:${t.weight}`;
}

export function bodyFontCss(): string {
  const t = THEME.typography.body;
  return `font-size:clamp(${t.sizeMin}px, 2.6vw, ${t.sizeMax}px);font-weight:${t.weight}`;
}

export function captionFontCss(): string {
  const t = THEME.typography.caption;
  return `font-size:clamp(${t.sizeMin}px, 3vw, ${t.sizeMax}px);font-weight:${t.weight}`;
}

export function brandFontCss(): string {
  const t = THEME.typography.brand;
  return `font-size:clamp(${t.sizeMin}px, 8vw, ${t.sizeMax}px);font-weight:${t.weight};letter-spacing:0.14em`;
}
