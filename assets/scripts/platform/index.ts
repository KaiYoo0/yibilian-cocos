/**
 * 平台适配器层出口
 * 玩法 / 视图只从此处取适配器，禁止直接写 wx / tt。
 */
export type {
  AdScene,
  AdResult,
  ShareOptions,
  PlatformStorage,
  PlatformAudio,
  PlatformAdapter,
  PlatformId,
  SystemInfo,
  RewardedAd,
  UnifiedPlatform,
} from './types';

export {
  detectPlatform,
  createUnifiedPlatform,
  getPlatformRuntime,
  resetPlatformRuntimeForTest,
  createGameAdapter,
  createDetectedPlatform,
} from './adapter';

export { getSafeInsetsDesign, resetSafeInsetsCache } from '../ui/safeArea';
export type { SafeInsets } from '../ui/safeArea';

export { createStubAudio, AudioManager } from './audio';
export {
  SaveStore,
  initSaveStore,
  getSaveStore,
  resetSaveStoreForTest,
  createDefaultSave,
  parseSavePayload,
  SAVE_STORAGE_KEY,
} from './save/SaveStore';
export { setSettingsProvider, getSettings } from './settingsBridge';
export { PLATFORM_AD_IDS } from './adIds';

import { createDetectedPlatform } from './adapter';
import type { PlatformAdapter } from './types';

let current: PlatformAdapter | null = null;

/** 注入或替换平台实现 */
export function setPlatform(adapter: PlatformAdapter): void {
  current = adapter;
}

/** 获取当前平台适配器；未注入时按环境自动检测 */
export function getPlatform(): PlatformAdapter {
  if (!current) {
    current = createDetectedPlatform();
  }
  return current;
}
