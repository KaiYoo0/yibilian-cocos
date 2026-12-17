/**
 * 小游戏全局 API 类型声明（仅平台适配层使用，业务禁止直接调用）。
 */
interface MiniGameStorage {
  getStorageSync(key: string): string;
  setStorageSync(key: string, data: string): void;
  removeStorageSync(key: string): void;
}

interface MiniGameRewardedVideoAd {
  load(): Promise<void> | void;
  show(): Promise<void> | void;
  onLoad(cb: () => void): void;
  onError(cb: (err?: unknown) => void): void;
  onClose(cb: (res: { isEnded?: boolean }) => void): void;
  offLoad?(cb: () => void): void;
  offError?(cb: (err?: unknown) => void): void;
  offClose?(cb: (res: { isEnded?: boolean }) => void): void;
}

interface MiniGameAPI {
  getStorageSync(key: string): string;
  setStorageSync(key: string, data: string): void;
  removeStorageSync(key: string): void;
  vibrateShort?(options?: { type?: string; success?: () => void; fail?: () => void }): void;
  createRewardedVideoAd?(options: { adUnitId: string }): MiniGameRewardedVideoAd;
  shareAppMessage?(options?: { title?: string; imageUrl?: string; query?: string }): void;
  onHide?(cb: () => void): void;
  onShow?(cb: () => void): void;
  getSystemInfoSync?(): {
    windowWidth?: number;
    windowHeight?: number;
    pixelRatio?: number;
    brand?: string;
    system?: string;
    platform?: string;
    /** 微信/抖音安全区（窗口逻辑像素，原点左上） */
    safeArea?: {
      left?: number;
      right?: number;
      top?: number;
      bottom?: number;
      width?: number;
      height?: number;
    };
    statusBarHeight?: number;
  };
  /** 微信胶囊按钮矩形（避开顶部遮挡） */
  getMenuButtonBoundingClientRect?(): {
    width?: number;
    height?: number;
    top?: number;
    bottom?: number;
    left?: number;
    right?: number;
  };
  getLaunchOptionsSync?(): { query?: Record<string, string> };
}

declare const wx: MiniGameAPI | undefined;
declare const tt: MiniGameAPI | undefined;
