/**
 * 微信小游戏平台实现（wx API）。
 * 不支持的能力静默降级；广告实例缓存。
 */
import type {
  RewardedAd,
  ShareOptions,
  SystemInfo,
  UnifiedPlatform,
} from './types';

function getWx(): MiniGameAPI | null {
  try {
    return typeof wx !== 'undefined' && wx ? wx : null;
  } catch {
    return null;
  }
}

function createWxRewardedAd(adUnitId: string): RewardedAd {
  const api = getWx();
  const rewardListeners: Array<() => void> = [];
  const errorListeners: Array<(err?: unknown) => void> = [];

  if (!api?.createRewardedVideoAd) {
    return {
      async load() {
        errorListeners.forEach((cb) => cb(new Error('[wx] rewarded ad unsupported')));
      },
      async show() {
        errorListeners.forEach((cb) => cb(new Error('[wx] rewarded ad unsupported')));
      },
      onReward(cb) {
        rewardListeners.push(cb);
      },
      onError(cb) {
        errorListeners.push(cb);
      },
    };
  }

  let video: MiniGameRewardedVideoAd | null = null;
  try {
    video = api.createRewardedVideoAd({ adUnitId });
    video.onClose((res) => {
      if (res?.isEnded) {
        rewardListeners.forEach((cb) => {
          try {
            cb();
          } catch {
            // ignore
          }
        });
      } else {
        errorListeners.forEach((cb) => {
          try {
            cb({ reason: 'skipped' });
          } catch {
            // ignore
          }
        });
      }
    });
    video.onError((err) => {
      errorListeners.forEach((cb) => {
        try {
          cb(err);
        } catch {
          // ignore
        }
      });
    });
  } catch (err) {
    errorListeners.forEach((cb) => cb(err));
  }

  return {
    async load() {
      try {
        await video?.load();
      } catch (err) {
        errorListeners.forEach((cb) => cb(err));
      }
    },
    async show() {
      try {
        await video?.show();
      } catch {
        try {
          await video?.load();
          await video?.show();
        } catch (err) {
          errorListeners.forEach((cb) => cb(err));
        }
      }
    },
    onReward(cb) {
      rewardListeners.push(cb);
    },
    onError(cb) {
      errorListeners.push(cb);
    },
  };
}

const adCache = new Map<string, RewardedAd>();

export function createWechatPlatform(): UnifiedPlatform {
  return {
    id: 'wechat',

    setStorage(key, value) {
      try {
        getWx()?.setStorageSync(key, value);
      } catch {
        // silent
      }
    },

    getStorage(key) {
      try {
        const v = getWx()?.getStorageSync(key);
        if (v === undefined || v === null || v === '') return null;
        return String(v);
      } catch {
        return null;
      }
    },

    removeStorage(key) {
      try {
        getWx()?.removeStorageSync(key);
      } catch {
        // silent
      }
    },

    vibrateShort() {
      try {
        getWx()?.vibrateShort?.({ type: 'heavy' });
      } catch {
        // silent
      }
    },

    createRewardedAd(adId) {
      const cached = adCache.get(adId);
      if (cached) return cached;
      const ad = createWxRewardedAd(adId);
      adCache.set(adId, ad);
      return ad;
    },

    shareGame(options?: ShareOptions) {
      try {
        getWx()?.shareAppMessage?.({
          title: options?.title,
          imageUrl: options?.imageUrl,
          query: options?.query,
        });
      } catch {
        // silent
      }
    },

    onHide(cb) {
      try {
        getWx()?.onHide?.(cb);
      } catch {
        // silent
      }
    },

    onShow(cb) {
      try {
        getWx()?.onShow?.(cb);
      } catch {
        // silent
      }
    },

    getSystemInfo(): SystemInfo {
      try {
        const info = getWx()?.getSystemInfoSync?.();
        const winW = info?.windowWidth ?? 375;
        const winH = info?.windowHeight ?? 667;
        const sa = info?.safeArea;
        return {
          platform: 'wechat',
          windowWidth: winW,
          windowHeight: winH,
          pixelRatio: info?.pixelRatio ?? 2,
          brand: info?.brand ?? '',
          system: info?.system ?? '',
          statusBarHeight: info?.statusBarHeight ?? 0,
          safeArea: {
            left: sa?.left ?? 0,
            right: sa?.right ?? winW,
            top: sa?.top ?? 0,
            bottom: sa?.bottom ?? winH,
            width: sa?.width ?? winW,
            height: sa?.height ?? winH,
          },
        };
      } catch {
        return {
          platform: 'wechat',
          windowWidth: 375,
          windowHeight: 667,
          pixelRatio: 2,
          brand: '',
          system: '',
          statusBarHeight: 0,
          safeArea: {
            left: 0,
            right: 375,
            top: 0,
            bottom: 667,
            width: 375,
            height: 667,
          },
        };
      }
    },

    normalizeTouch(clientX, clientY) {
      return { x: clientX, y: clientY };
    },
  };
}

/** 启动参数 query */
export function readWechatLaunchQuery(): Record<string, string> {
  try {
    return getWx()?.getLaunchOptionsSync?.()?.query ?? {};
  } catch {
    return {};
  }
}
