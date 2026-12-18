/**
 * 简易音效管理器：play(name) / stopAll。
 * Cocos 3.8 优先走 audioEngine（若引擎导出），否则 AudioSource.playOneShot；
 * 带 pitch 时用临时 AudioSource（可叠音升调）；加载失败静默降级。
 */
import {
  AudioClip,
  AudioSource,
  Node,
  director,
  game,
  Game,
} from 'cc';
import { getSettings } from '../platform/settingsBridge';
import { ResourceLoader } from '../resources/ResourceLoader';

export type PlayOptions = {
  /** 相对音高，1 = 原速；充能扫光会升调 */
  pitch?: number;
  /** 0~1 */
  volume?: number;
};

type EngineApi = {
  playEffect?: (clip: AudioClip, loop?: boolean) => number;
  play?: (clip: AudioClip, loop?: boolean, volume?: number) => number;
  stopAll?: () => void;
  stopAllEffects?: () => void;
  pauseAll?: () => void;
  resumeAll?: () => void;
};

function resolveAudioEngine(): EngineApi | null {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const mod = require('cc') as { audioEngine?: EngineApi };
    if (mod?.audioEngine) return mod.audioEngine;
  } catch {
    // modular 构建可能无 require
  }
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const g = globalThis as any;
    if (g?.cc?.audioEngine) return g.cc.audioEngine as EngineApi;
  } catch {
    // ignore
  }
  return null;
}

class AudioManagerImpl {
  private _source: AudioSource | null = null;
  private _host: Node | null = null;
  private _engine = resolveAudioEngine();
  private _ready = false;
  private _ids: number[] = [];
  private _pitched: Node[] = [];

  async init(): Promise<void> {
    if (this._ready) return;
    await ResourceLoader.preloadAll();
    this._ensureSource();
    this._ready = true;

    game.on(Game.EVENT_HIDE, () => this.stopAll());
    console.log(
      `[音效] AudioManager 就绪 · engine=${Boolean(this._engine)} · source=${Boolean(this._source)}`,
    );
  }

  private _ensureSource(): void {
    if (this._source?.isValid) return;
    const scene = director.getScene();
    if (!scene) return;

    let host = scene.getChildByName('AudioManagerHost');
    if (!host) {
      host = new Node('AudioManagerHost');
      scene.addChild(host);
      director.addPersistRootNode(host);
    }
    this._host = host;
    this._source = host.getComponent(AudioSource) ?? host.addComponent(AudioSource);
    this._source.playOnAwake = false;
  }

  /** 按资源名播放（click / cell / hint …）；失败静默 */
  play(name: string, opts?: PlayOptions): void {
    try {
      if (!getSettings().sfx) return;
      const clip = ResourceLoader.getAudio(name);
      if (!clip) return;

      const pitch = opts?.pitch ?? 1;
      const volume = opts?.volume ?? 1;
      this._ensureSource();

      // 变调必须走独立 AudioSource；engine one-shot 无法按次设 pitch
      if (pitch !== 1) {
        this._playPitched(clip, pitch, volume);
        return;
      }

      const eng = this._engine;
      if (eng?.playEffect && volume >= 0.999) {
        const id = eng.playEffect(clip, false);
        if (typeof id === 'number') this._ids.push(id);
        return;
      }
      if (eng?.play) {
        const id = eng.play(clip, false, volume);
        if (typeof id === 'number') this._ids.push(id);
        return;
      }
      if (this._source) {
        this._source.playOneShot(clip, volume);
      }
    } catch (err) {
      console.warn('[音效] 播放失败（已降级）', name, err);
    }
  }

  private _playPitched(clip: AudioClip, pitch: number, volume: number): void {
    if (!this._host?.isValid) this._ensureSource();
    if (!this._host?.isValid) return;

    const node = new Node('SfxPitched');
    this._host.addChild(node);
    const src = node.addComponent(AudioSource);
    src.clip = clip;
    src.loop = false;
    src.playOnAwake = false;
    src.pitch = Math.min(2.5, Math.max(0.4, pitch));
    src.volume = Math.min(1, Math.max(0, volume));
    src.play();
    this._pitched.push(node);

    const dur = Math.max(0.05, (clip.getDuration?.() ?? 0.2) / src.pitch);
    const kill = () => {
      const idx = this._pitched.indexOf(node);
      if (idx >= 0) this._pitched.splice(idx, 1);
      if (node.isValid) node.destroy();
    };
    // 用引擎调度不方便跨组件；短延时销毁即可
    setTimeout(kill, dur * 1000 + 80);
  }

  stopAll(): void {
    try {
      const eng = this._engine;
      eng?.stopAllEffects?.();
      eng?.stopAll?.();
      eng?.pauseAll?.();
      this._ids = [];
      if (this._source) {
        this._source.stop();
      }
      for (const n of this._pitched) {
        if (n.isValid) n.destroy();
      }
      this._pitched = [];
    } catch {
      // ignore
    }
  }
}

export const AudioManager = new AudioManagerImpl();
