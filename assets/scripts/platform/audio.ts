/**
 * 平台音效：委托 AudioManager（resources + audioEngine / AudioSource）。
 */
import { AudioManager } from '../audio/AudioManager';
import { getSettings } from './settingsBridge';
import type { PlatformAudio } from './types';

export function createStubAudio(): PlatformAudio {
  return {
    play(id) {
      if (!getSettings().sfx) return;
      AudioManager.play(String(id));
    },
    stop(id) {
      void id;
      // 单次短音效无需按 id 停止；全停走 stopAll
    },
  };
}

export { AudioManager };
