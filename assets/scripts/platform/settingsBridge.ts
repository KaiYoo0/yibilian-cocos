/**
 * 设置桥：适配器读取音效/震动开关。
 * effects 恒为开启（首页不再提供开关）。
 */
import type { SaveData } from '../core/types';

type Settings = SaveData['settings'];

let provider: (() => Settings) | null = null;

export function setSettingsProvider(fn: (() => Settings) | null): void {
  provider = fn;
}

export function getSettings(): Settings {
  const base = provider?.() ?? { sfx: true, vibrate: true, effects: true };
  return { ...base, effects: true };
}
