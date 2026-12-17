/**
 * resources 异步加载：图片 / 音效；缺失只警告，不阻断流程。
 */
import { Asset, AudioClip, SpriteFrame, resources } from 'cc';

const LOG_MISS = (path: string) => console.warn(`【资源缺失：${path}】`);
const LOG_OK = (path: string) => console.log(`[资源] 已加载 ${path}`);
const LOG_WARN = (...args: unknown[]) => console.warn('[资源]', ...args);

/** 图标 / 贴图路径（相对 resources，无扩展名） */
export const IMAGE_KEYS = {
  logo: 'images/logo',
  back: 'images/icons/back',
  next: 'images/icons/next',
  undo: 'images/icons/undo',
  reset: 'images/icons/reset',
  replay: 'images/icons/replay',
  hint: 'images/icons/hint',
  ad: 'images/icons/ad',
  lock: 'images/icons/lock',
  star: 'images/icons/star',
  starEmpty: 'images/icons/star_empty',
} as const;

/** 音效路径（相对 resources，无扩展名） */
export const AUDIO_KEYS = {
  click: 'audio/click',
  cell: 'audio/cell',
  hint: 'audio/hint',
  undo: 'audio/undo',
  reset: 'audio/reset',
  invalid: 'audio/invalid',
  star: 'audio/star',
  star1: 'audio/star1',
  star2: 'audio/star2',
  star3: 'audio/star3',
} as const;

export type ImageKey = keyof typeof IMAGE_KEYS;
export type AudioKey = keyof typeof AUDIO_KEYS;

const spriteCache = new Map<string, SpriteFrame>();
const audioCache = new Map<string, AudioClip>();
const missLogged = new Set<string>();
let preloadPromise: Promise<void> | null = null;

function missOnce(path: string): void {
  if (missLogged.has(path)) return;
  missLogged.add(path);
  LOG_MISS(path);
}

function loadOne<T extends Asset>(
  path: string,
  type: typeof Asset | typeof SpriteFrame | typeof AudioClip,
  opts?: { silent?: boolean },
): Promise<T | null> {
  return new Promise((resolve) => {
    resources.load(path, type as typeof Asset, (err, asset) => {
      if (err || !asset) {
        if (!opts?.silent) {
          missOnce(path);
          if (err) LOG_WARN(path, err.message ?? err);
        }
        resolve(null);
        return;
      }
      LOG_OK(path);
      resolve(asset as T);
    });
  });
}

/** 兼容 image 导入为 sprite-frame 或 texture 两种写法 */
async function loadSpriteFrame(path: string): Promise<SpriteFrame | null> {
  const cached = spriteCache.get(path);
  if (cached?.isValid) return cached;

  let sf = await loadOne<SpriteFrame>(path, SpriteFrame, { silent: true });
  if (!sf) {
    sf = await loadOne<SpriteFrame>(`${path}/spriteFrame`, SpriteFrame, {
      silent: true,
    });
  }
  if (sf) {
    spriteCache.set(path, sf);
  } else {
    missOnce(path);
  }
  return sf;
}

async function loadAudioClip(path: string): Promise<AudioClip | null> {
  const cached = audioCache.get(path);
  if (cached?.isValid) return cached;
  const clip = await loadOne<AudioClip>(path, AudioClip);
  if (clip) audioCache.set(path, clip);
  return clip;
}

export const ResourceLoader = {
  /** 进入场景 / 选关列表前调用；可重复调用，结果复用 */
  preloadAll(): Promise<void> {
    if (preloadPromise) return preloadPromise;
    preloadPromise = (async () => {
      const images = Object.values(IMAGE_KEYS).map((p) => loadSpriteFrame(p));
      const audios = Object.values(AUDIO_KEYS).map((p) => loadAudioClip(p));
      await Promise.all([...images, ...audios]);
      console.log(
        `[资源] 预加载完成 · 图 ${spriteCache.size}/${Object.keys(IMAGE_KEYS).length} · 音 ${audioCache.size}/${Object.keys(AUDIO_KEYS).length}`,
      );
    })();
    return preloadPromise;
  },

  getSprite(key: ImageKey | string): SpriteFrame | null {
    const path =
      key in IMAGE_KEYS ? IMAGE_KEYS[key as ImageKey] : String(key);
    const sf = spriteCache.get(path);
    if (!sf) {
      missOnce(path);
      return null;
    }
    return sf;
  },

  /** 异步取图；失败返回 null */
  async loadSprite(key: ImageKey | string): Promise<SpriteFrame | null> {
    const path =
      key in IMAGE_KEYS ? IMAGE_KEYS[key as ImageKey] : String(key);
    return loadSpriteFrame(path);
  },

  getAudio(name: AudioKey | string): AudioClip | null {
    const path =
      name in AUDIO_KEYS ? AUDIO_KEYS[name as AudioKey] : `audio/${name}`;
    const clip = audioCache.get(path);
    if (!clip) {
      missOnce(path);
      return null;
    }
    return clip;
  },

  async loadAudio(name: AudioKey | string): Promise<AudioClip | null> {
    const path =
      name in AUDIO_KEYS ? AUDIO_KEYS[name as AudioKey] : `audio/${name}`;
    return loadAudioClip(path);
  },

  /** 测试用 */
  resetForTest(): void {
    spriteCache.clear();
    audioCache.clear();
    missLogged.clear();
    preloadPromise = null;
  },
};
