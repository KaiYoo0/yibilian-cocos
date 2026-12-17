/**
 * 应用启动：关卡校验、平台注入、存档初始化、资源/音效预加载。
 */
import {
  _decorator,
  Component,
  director,
  game,
  Game,
  ResolutionPolicy,
  view,
} from 'cc';
import { AudioManager } from './audio/AudioManager';
import { ensureLevelsReady } from './config/levels';
import {
  createDetectedPlatform,
  getPlatform,
  getSaveStore,
  initSaveStore,
  setPlatform,
  setSettingsProvider,
} from './platform';
import { ResourceLoader } from './resources/ResourceLoader';
import { THEME } from './theme/tokens';
import { resetSafeInsetsCache } from './ui/safeArea';
import { syncViewportToVisibleSize } from './ui/viewportSync';

const { ccclass } = _decorator;

/** 与 project.json / H5 CSS 像素一致；FIXED_WIDTH 下可见高度随屏比变化 */
const DESIGN_W = 375;
const DESIGN_H = 667;

let bootstrapped = false;
let readyPromise: Promise<void> | null = null;

/**
 * 适配策略（对齐 H5 index.html）：
 * - 设计分辨率固定 375×667 + FIXED_WIDTH，手机预览不再被裁成右侧黑条
 * - 仅桌面宽屏（≥900px）给 GameDiv 加 max-width:560 居中，与 H5 #app 一致
 * - 禁止再用壳宽去改 designResolution（会导致 canvas 与设备框错位）
 */
function applyH5AppShell(): void {
  if (typeof document !== 'undefined') {
    document.body.style.background = THEME.background;

    const wide =
      typeof window !== 'undefined' && window.innerWidth >= 900;
    const maxW = THEME.layout.contentMaxWidth;

    const gameDiv = document.getElementById('GameDiv');
    if (gameDiv) {
      if (wide) {
        gameDiv.style.maxWidth = `${maxW}px`;
        gameDiv.style.marginLeft = 'auto';
        gameDiv.style.marginRight = 'auto';
      } else {
        gameDiv.style.maxWidth = 'none';
        gameDiv.style.marginLeft = '0';
        gameDiv.style.marginRight = '0';
      }
      gameDiv.style.width = '100%';
      gameDiv.style.height = '100%';
      gameDiv.style.boxSizing = 'border-box';
    }

    const container = document.getElementById('Cocos3dGameContainer');
    if (container) {
      container.style.width = '100%';
      container.style.height = '100%';
    }

    const canvas = document.getElementById('GameCanvas');
    if (canvas) {
      canvas.style.width = '100%';
      canvas.style.height = '100%';
      canvas.style.display = 'block';
    }
  }

  view.setDesignResolutionSize(DESIGN_W, DESIGN_H, ResolutionPolicy.FIXED_WIDTH);
  view.resizeWithBrowserSize(true);
  // 3.8.x：Canvas._onResizeCamera 只改 ortho/相机位，不改 Canvas 节点坐标；
  // 必须在 resize 后再把 Canvas 挪到可见中心，否则微信高屏触摸纵向错位。
  try {
    view.emit('canvas-resize');
  } catch {
    // ignore
  }
  if (director.getScene()) {
    syncViewportToVisibleSize();
  }
}

export function ensureAppBootstrapped(): void {
  if (bootstrapped) return;
  bootstrapped = true;

  applyH5AppShell();
  if (typeof window !== 'undefined') {
    window.addEventListener('resize', () => {
      resetSafeInsetsCache();
      applyH5AppShell();
    });
  }

  ensureLevelsReady();
  setPlatform(createDetectedPlatform());
  const platform = getPlatform();
  const save = initSaveStore(platform.storage);
  setSettingsProvider(() => getSaveStore().data.settings);

  game.on(Game.EVENT_HIDE, () => {
    try {
      getSaveStore().persist();
    } catch {
      // ignore
    }
  });

  readyPromise = (async () => {
    try {
      await ResourceLoader.preloadAll();
      await AudioManager.init();
    } catch (err) {
      console.error('[错误] 资源预加载异常（已继续）', err);
    }
  })();

  void save;
}

/** 进入场景 / 选关前等待依赖资源 */
export function whenResourcesReady(): Promise<void> {
  ensureAppBootstrapped();
  return readyPromise ?? Promise.resolve();
}

@ccclass('AppBootstrap')
export class AppBootstrap extends Component {
  onLoad(): void {
    ensureAppBootstrapped();
  }
}
