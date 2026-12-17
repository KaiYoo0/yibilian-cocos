/**
 * 平台适配器入口：tt → wx → H5。
 * 业务请通过 getPlatform() / index 出口取能力，禁止直接写 wx / tt。
 */
import { PLATFORM_AD_IDS } from './adIds';
import { createStubAudio } from './audio';
import { createDouyinPlatform, readDouyinLaunchQuery } from './impl-douyin';
import { createH5Platform } from './impl-h5';
import { createWechatPlatform, readWechatLaunchQuery } from './impl-wechat';
import { getSettings } from './settingsBridge';
import type {
  AdResult,
  AdScene,
  PlatformAdapter,
  PlatformId,
  PlatformStorage,
  ShareOptions,
  UnifiedPlatform,
} from './types';

function hasGlobal(name: 'tt' | 'wx'): boolean {
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const g = globalThis as any;
    return typeof g[name] !== 'undefined' && g[name] != null;
  } catch {
    return false;
  }
}

/** 识别顺序：字节小游戏(tt) → 微信小游戏(wx) → H5 */
export function detectPlatform(): PlatformId {
  if (hasGlobal('tt')) return 'douyin';
  if (hasGlobal('wx')) return 'wechat';
  return 'h5';
}

export function createUnifiedPlatform(id: PlatformId = detectPlatform()): UnifiedPlatform {
  if (id === 'douyin') return createDouyinPlatform();
  if (id === 'wechat') return createWechatPlatform();
  return createH5Platform();
}

let runtimeSingleton: UnifiedPlatform | null = null;
let loggedPlatform = false;

/** 获取统一平台能力（单例） */
export function getPlatformRuntime(): UnifiedPlatform {
  if (!runtimeSingleton) {
    runtimeSingleton = createUnifiedPlatform(detectPlatform());
    if (!loggedPlatform) {
      loggedPlatform = true;
      console.log(`[platform] 当前运行平台: ${runtimeSingleton.id}`);
    }
  }
  return runtimeSingleton;
}

/** 测试：重置统一平台单例 */
export function resetPlatformRuntimeForTest(): void {
  runtimeSingleton = null;
  loggedPlatform = false;
}

function storageFromRuntime(runtime: UnifiedPlatform): PlatformStorage {
  return {
    get: (key) => runtime.getStorage(key),
    set: (key, value) => runtime.setStorage(key, value),
    remove: (key) => runtime.removeStorage(key),
  };
}

function resolveAdUnitId(runtime: UnifiedPlatform, scene: AdScene): string {
  if (runtime.id === 'wechat') {
    return PLATFORM_AD_IDS.wechat.hint;
  }
  if (runtime.id === 'douyin') {
    return PLATFORM_AD_IDS.douyin.hint;
  }
  void scene;
  return PLATFORM_AD_IDS.h5.hint;
}

/**
 * 激励广告：H5 模拟 completed；小游戏走原生 SDK。
 * skipped / failed 静默回调，不抛异常。
 */
function showRewardedViaRuntime(
  runtime: UnifiedPlatform,
  scene: AdScene,
  cb: (result: AdResult) => void,
): void {
  const unitId = resolveAdUnitId(runtime, scene);
  const ad = runtime.createRewardedAd(unitId);
  let settled = false;
  const finish = (result: AdResult) => {
    if (settled) return;
    settled = true;
    try {
      cb(result);
    } catch {
      // ignore
    }
  };

  ad.onReward(() => finish('completed'));
  ad.onError((err) => {
    const reason =
      err && typeof err === 'object' && 'reason' in err
        ? String((err as { reason?: string }).reason)
        : '';
    finish(reason === 'skipped' ? 'skipped' : 'failed');
  });

  void (async () => {
    try {
      await ad.load();
      await ad.show();
      // H5 模拟：show 内异步触发 onReward；小游戏等 onClose
      if (runtime.id === 'h5') {
        // simulated ad fires onReward; if nothing after 2s → failed
        setTimeout(() => finish('failed'), 2000);
      }
    } catch {
      finish('failed');
    }
  })();
}

function readLaunchQuery(runtime: UnifiedPlatform): Record<string, string> {
  if (runtime.id === 'wechat') return readWechatLaunchQuery();
  if (runtime.id === 'douyin') return readDouyinLaunchQuery();
  return {};
}

/**
 * 将统一平台能力桥接为游戏侧 PlatformAdapter。
 */
export function createGameAdapter(
  runtime: UnifiedPlatform = getPlatformRuntime(),
): PlatformAdapter {
  return {
    storage: storageFromRuntime(runtime),
    showRewardedAd(scene, cb) {
      showRewardedViaRuntime(runtime, scene, cb);
    },
    share(options?: ShareOptions) {
      runtime.shareGame(options);
      return Promise.resolve(false);
    },
    vibrate(_pattern?: number | number[]) {
      void _pattern;
      if (!getSettings().vibrate) return;
      runtime.vibrateShort();
    },
    audio: createStubAudio(),
    getLaunchQuery() {
      return readLaunchQuery(runtime);
    },
  };
}

/** 按环境自动创建游戏侧适配器 */
export function createDetectedPlatform(): PlatformAdapter {
  return createGameAdapter(getPlatformRuntime());
}

export type { UnifiedPlatform, PlatformId };
