/**
 * Cocos 浏览器预览 / H5 平台实现。
 * 使用内存 + 可选 sys.localStorage；广告模拟回调；禁止依赖 document/window。
 */
import { screen, sys } from 'cc';
import type {
  RewardedAd,
  ShareOptions,
  SystemInfo,
  UnifiedPlatform,
} from './types';

const memoryStore = new Map<string, string>();

function readStorage(key: string): string | null {
  try {
    if (sys.localStorage) {
      const v = sys.localStorage.getItem(key);
      if (v !== null && v !== undefined) return String(v);
    }
  } catch {
    // fall through
  }
  return memoryStore.get(key) ?? null;
}

function writeStorage(key: string, value: string): void {
  try {
    if (sys.localStorage) {
      sys.localStorage.setItem(key, value);
      return;
    }
  } catch {
    // fall through
  }
  memoryStore.set(key, value);
}

function removeStorage(key: string): void {
  try {
    if (sys.localStorage) {
      sys.localStorage.removeItem(key);
    }
  } catch {
    // ignore
  }
  memoryStore.delete(key);
}

/** H5：模拟激励广告，约 600ms 后 completed */
function createSimulatedAd(): RewardedAd {
  const rewardListeners: Array<() => void> = [];
  const errorListeners: Array<(err?: unknown) => void> = [];
  return {
    async load() {
      // no-op
    },
    async show() {
      setTimeout(() => {
        for (const cb of rewardListeners) {
          try {
            cb();
          } catch {
            // ignore
          }
        }
      }, 600);
    },
    onReward(callback) {
      rewardListeners.push(callback);
    },
    onError(callback) {
      errorListeners.push(callback);
    },
  };
}

const adCache = new Map<string, RewardedAd>();

export function createH5Platform(): UnifiedPlatform {
  return {
    id: 'h5',

    setStorage(key, value) {
      writeStorage(key, value);
    },

    getStorage(key) {
      return readStorage(key);
    },

    removeStorage(key) {
      removeStorage(key);
    },

    vibrateShort() {
      // 浏览器预览无可靠震动 API：静默
    },

    createRewardedAd(adId) {
      const cached = adCache.get(adId);
      if (cached) return cached;
      const ad = createSimulatedAd();
      adCache.set(adId, ad);
      return ad;
    },

    shareGame(_options?: ShareOptions) {
      void _options;
    },

    onHide(_cb) {
      void _cb;
    },

    onShow(_cb) {
      void _cb;
    },

    getSystemInfo(): SystemInfo {
      const w = screen.windowSize?.width || 375;
      const h = screen.windowSize?.height || 667;
      return {
        platform: 'h5',
        windowWidth: w,
        windowHeight: h,
        pixelRatio: screen.devicePixelRatio || 2,
        brand: '',
        system: sys.os || '',
        statusBarHeight: 0,
        // 浏览器预览：满屏，无安全区缩进
        safeArea: {
          left: 0,
          right: w,
          top: 0,
          bottom: h,
          width: w,
          height: h,
        },
      };
    },

    normalizeTouch(clientX, clientY) {
      return { x: clientX, y: clientY };
    },
  };
}
