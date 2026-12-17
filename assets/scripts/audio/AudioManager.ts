/**
 * 简易音效管理器：play(name) / stopAll。
 * Cocos 3.8 优先走 audioEngine（若引擎导出），否则 AudioSource.playOneShot；
 * 加载失败静默降级，不阻断游戏。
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
  play(name: string): void {
    try {
      if (!getSettings().sfx) return;
      const clip = ResourceLoader.getAudio(name);
      if (!clip) return;

      this._ensureSource();
      const eng = this._engine;
      if (eng?.playEffect) {
        const id = eng.playEffect(clip, false);
        if (typeof id === 'number') this._ids.push(id);
        return;
      }
      if (eng?.play) {
        const id = eng.play(clip, false, 1);
        if (typeof id === 'number') this._ids.push(id);
        return;
      }
      if (this._source) {
        this._source.playOneShot(clip, 1);
      }
    } catch (err) {
      console.warn('[音效] 播放失败（已降级）', name, err);
    }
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
    } catch {
      // ignore
    }
  }
}

export const AudioManager = new AudioManagerImpl();
