/**
 * 页面尺寸工具：内容宽、正方形棋盘区、安全区内容壳。
 *
 * 安全区策略：不平移父节点（平移会导致微信端触摸与绘制错位），
 * 只把 insets 交给各场景做顶部/底部 padding；浏览器 insets=0。
 */
import type { Node } from 'cc';
import { view } from 'cc';
import { THEME } from '../theme/tokens';
import { getSafeInsetsDesign, type SafeInsets } from './safeArea';
import { makeNode, paintRect } from './UiKit';

export type ScreenSize = { width: number; height: number };

export type SafePage = {
  /** 全屏根（含铺满背景） */
  root: Node;
  /** 内容挂载点：与屏幕同坐标系，position=0（勿位移） */
  content: Node;
  /** 全屏可见尺寸 */
  screen: ScreenSize;
  /**
   * 布局可用尺寸（扣除安全区后的宽高）。
   * 注意：节点本身仍是全屏坐标系，用此尺寸算内部排版。
   */
  contentSize: ScreenSize;
  insets: SafeInsets;
};

export function getScreenSize(): ScreenSize {
  const s = view.getVisibleSize();
  return { width: s.width, height: s.height };
}

/**
 * 全屏背景 + 内容层。
 * - 背景铺满
 * - 内容节点不偏移，避免触摸转换与绘制错位
 * - 调用方用 insets.top / insets.bottom 做布局缩进
 */
export function createSafePage(bgColor: string): SafePage {
  const screen = getScreenSize();
  const insets = getSafeInsetsDesign();
  const contentW = Math.max(1, screen.width - insets.left - insets.right);
  const contentH = Math.max(1, screen.height - insets.top - insets.bottom);

  const root = makeNode('PageRoot', screen.width, screen.height);
  paintRect(root, bgColor);

  // 与 Canvas UI 坐标系对齐，禁止 setPosition 偏移
  const content = makeNode('SafeContent', screen.width, screen.height);
  content.setPosition(0, 0, 0);
  root.addChild(content);

  return {
    root,
    content,
    screen,
    contentSize: { width: contentW, height: contentH },
    insets,
  };
}

/** 对齐 H5：左右约 22px；仅当屏宽很大时才受 contentMaxWidth 限制 */
export function contentWidth(screenW = getScreenSize().width): number {
  const pad = pagePadX() * 2;
  return Math.min(THEME.layout.contentMaxWidth, Math.max(0, screenW - pad));
}

export function pagePadX(): number {
  // HomePage: max(22px, safe-area)；MapPage: max(20px, …)
  return 22;
}

/**
 * 对局棋盘宿主：强制正方形，避免拉伸/压扁。
 * 占屏比 ≈ 内容宽与（屏高 - 顶底预留）取较小边。
 */
export function resolveSquareBoardSize(screen?: ScreenSize): number {
  const s = screen ?? getScreenSize();
  const availW = contentWidth(s.width);
  const availH = Math.max(
    120,
    s.height - THEME.layout.matchTopReserve - THEME.layout.matchBottomReserve,
  );
  return Math.floor(Math.min(availW, availH));
}

/** 水平居中柱：返回内容区左右半宽 */
export function contentHalf(screenW = getScreenSize().width): number {
  return contentWidth(screenW) / 2;
}
