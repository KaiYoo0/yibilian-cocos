/**
 * 安全区：微信/抖音动态读取；浏览器预览强制 0，保持原布局。
 * 返回值为设计分辨率（view.getVisibleSize）坐标系下的边距。
 */
import { view } from 'cc';
import { getPlatformRuntime } from '../platform/adapter';

export type SafeInsets = {
  top: number;
  bottom: number;
  left: number;
  right: number;
};

const ZERO: SafeInsets = { top: 0, bottom: 0, left: 0, right: 0 };

let cached: SafeInsets | null = null;

function readMiniGameSafeRaw(): {
  winW: number;
  winH: number;
  top: number;
  bottom: number;
  left: number;
  right: number;
  menuBottom: number;
} | null {
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const g = globalThis as any;
    const api = g.wx ?? g.tt;
    if (!api?.getSystemInfoSync) return null;
    const info = api.getSystemInfoSync();
    const winW = Number(info.windowWidth) || 375;
    const winH = Number(info.windowHeight) || 667;
    const safe = info.safeArea as
      | { top?: number; bottom?: number; left?: number; right?: number }
      | undefined;
    let top = Math.max(0, Number(safe?.top) || 0);
    const bottom = Math.max(0, winH - (Number(safe?.bottom) || winH));
    const left = Math.max(0, Number(safe?.left) || 0);
    const right = Math.max(0, winW - (Number(safe?.right) || winW));

    let menuBottom = 0;
    try {
      const rect = api.getMenuButtonBoundingClientRect?.();
      if (rect && typeof rect.bottom === 'number') {
        menuBottom = rect.bottom;
        // 胶囊下沿再留 4px，避免贴边
        top = Math.max(top, menuBottom + 4);
      }
    } catch {
      // ignore
    }

    return { winW, winH, top, bottom, left, right, menuBottom };
  } catch {
    return null;
  }
}

/**
 * 设计分辨率下的安全区边距。
 * H5 / 浏览器预览：恒为 0。
 * 微信 / 抖音：由 getSystemInfo.safeArea（及胶囊）换算。
 */
export function getSafeInsetsDesign(): SafeInsets {
  if (cached) return cached;

  const runtime = getPlatformRuntime();
  if (runtime.id === 'h5') {
    cached = { ...ZERO };
    return cached;
  }

  const raw = readMiniGameSafeRaw();
  if (!raw) {
    cached = { ...ZERO };
    return cached;
  }

  const vis = view.getVisibleSize();
  // FIXED_WIDTH：按宽度比换算到设计坐标，保证与布局一致
  const scale = vis.width / Math.max(1, raw.winW);
  cached = {
    top: Math.round(raw.top * scale),
    bottom: Math.round(raw.bottom * scale),
    left: Math.round(raw.left * scale),
    right: Math.round(raw.right * scale),
  };

  console.log(
    `[调试] 安全区 · platform=${runtime.id} win=${raw.winW}x${raw.winH} vis=${vis.width.toFixed(0)}x${vis.height.toFixed(0)} rawTop=${raw.top} menuBottom=${raw.menuBottom} → insets=`,
    cached,
  );
  return cached;
}

/** 窗口变化后可清缓存重新读取 */
export function resetSafeInsetsCache(): void {
  cached = null;
}
