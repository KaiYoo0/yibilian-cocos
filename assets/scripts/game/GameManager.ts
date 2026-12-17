/**
 * 对局主控：调用 core，不实现任何游戏规则。
 */
import { _decorator, Component, Node } from 'cc';
import { getLevel, getNextLevel, LEVELS } from '../config/levels';
import { RULESET } from '../config/ruleset';
import { createBoard, type Board } from '../core/board';
import { rateLevel } from '../core/rating';
import type { CellPos, LevelConfig, StarRating } from '../core/types';
import { pickClearPraise } from '../copy/clearPraise';
import { HintStock } from '../hint/HintStock';
import { getNextHintCell } from '../hint/nextHintCell';
import { getPlatform } from '../platform';
import {
  createProgressStore,
  type ProgressStore,
} from '../progress/ProgressStore';
import type { BoardChangeMeta } from './GameInput';
import { GameInput } from './GameInput';
import { BoardRenderer } from './BoardRenderer';

const { ccclass, property } = _decorator;

export type MatchHudState = {
  title: string;
  progressText: string;
  progressRatio: number;
  status: string;
  statusDanger: boolean;
  hintLabel: string;
  hintDisabled: boolean;
  resetDisabled: boolean;
  guideText: string | null;
};

export type MatchResultPayload = {
  levelName: string;
  stars: StarRating;
  steps: number;
  hintsUsed: number;
  hasNext: boolean;
  headline: string;
  elapsedSec: number;
};

@ccclass('GameManager')
export class GameManager extends Component {
  @property(BoardRenderer)
  renderer: BoardRenderer | null = null;

  @property(GameInput)
  input: GameInput | null = null;

  @property(Node)
  boardHost: Node | null = null;

  private _board: Board | null = null;
  private _level: LevelConfig = LEVELS[0];
  private _progress: ProgressStore | null = null;
  private _stock: HintStock | null = null;
  private _activeHint: CellPos | null = null;
  private _clearing = false;
  private _hintBusy = false;
  private _hintsUsedThisMatch = 0;
  private _status = '';
  private _statusDanger = false;
  private _levelStartedAt = 0;

  onResult: ((payload: MatchResultPayload) => void) | null = null;
  onHudChange: ((state: MatchHudState) => void) | null = null;
  onNeedAd: ((done: (ok: boolean) => void) => void) | null = null;
  onToast: ((msg: string) => void) | null = null;
  onConfirmReset: ((done: (ok: boolean) => void) => void) | null = null;

  get level(): LevelConfig {
    return this._level;
  }

  get board(): Board | null {
    return this._board;
  }

  startLevel(levelId: string): void {
    this._progress = createProgressStore();
    this._stock = new HintStock();
    const level = getLevel(levelId) ?? LEVELS[0];
    this._loadLevel(level);
  }

  private _loadLevel(level: LevelConfig): void {
    this._clearing = false;
    this._hintBusy = false;
    this._hintsUsedThisMatch = 0;
    this._clearHint();
    this._level = level;
    this._board = createBoard({
      cells: level.cells,
      start: level.start,
      end: level.end,
    });
    this._bindInput();
    this._syncView();
    this.renderer?.setEndpointPulse(false);
    this.input?.setEnabled(true);
    this._levelStartedAt = Date.now();
    this._setStatus('从绿点出发 · 拖拽连线，可沿原路拖回');
    this._emitHud();
    this._emitGuide();
    const snap = this._board.snapshot;
    console.log(
      `[调试] 棋盘快照 · L${level.id} cells=${snap.cells.length} start=[${snap.start}] path=${snap.path.length}`,
    );
  }

  private _bindInput(): void {
    if (!this._board || !this.renderer || !this.input) return;
    this.input.bind({
      board: this._board,
      renderer: this.renderer,
      solution: this._level.solution,
      onChanged: (meta) => this._onBoardChanged(meta),
    });
    this.input.setSolution(this._level.solution);
  }

  private _onBoardChanged(meta?: BoardChangeMeta): void {
    if (this._activeHint) this._clearHint();
    this._syncView();
    if (!this._board) return;

    if (this._board.isWin()) {
      this._enterCleared();
      return;
    }

    if (meta?.provisional) {
      this.renderer?.setEndpointPulse(false);
      this._setStatus('连线中');
      this._emitHud();
      return;
    }

    if (meta?.strokeReverted) {
      this.renderer?.setEndpointPulse(false);
      this._setStatus('走错了 · 本笔已清空，请重连', true);
      this._emitHud();
      return;
    }

    this.renderer?.setEndpointPulse(this._board.isDeadEnd());
    if (this._board.isDeadEnd()) {
      this._setStatus('路线已断 · 沿原路拖回或重置', true);
    } else {
      this._setStatus(
        this._activeHint ? '提示中 · 走向高亮格' : '连线中 · 拖回可撤销',
      );
    }
    this._emitHud();
  }

  private _enterCleared(): void {
    if (this._clearing) return;
    this.input?.setEnabled(false);
    this.renderer?.setEndpointPulse(false);
    this._clearHint();
    this._clearing = true;
    this._setStatus('过关演出中 · 点棋盘可跳过');
    this._emitHud();
    this.renderer?.playClearance(() => {
      this._clearing = false;
      this._showResult();
    });
  }

  /** 演出中跳过扫光并立即结算；返回是否处于通关演出 */
  skipClearanceIfNeeded(): boolean {
    if (!this._clearing) return false;
    this.renderer?.skipClearance();
    return true;
  }

  private _showResult(): void {
    if (!this._board || !this._progress) return;
    const stars = rateLevel(this._board.stats);
    this._progress.setStars(this._level.id, stars);
    this._progress.markGuideDone(this._level.id);
    this._progress.setCurrentLevelId(this._level.id);

    const praise = pickClearPraise(stars);
    this.onToast?.(praise);

    const next = getNextLevel(this._level.id);
    const nextUnlocked = next ? this._progress.isUnlocked(next.id) : false;
    const steps = Math.max(0, this._board.snapshot.path.length - 1);
    const elapsedSec =
      this._levelStartedAt > 0
        ? (Date.now() - this._levelStartedAt) / 1000
        : 0;

    console.log(
      `[调试] 通关判定 · L${this._level.id} win=true stars=${stars} steps=${steps} hints=${this._hintsUsedThisMatch} nextUnlocked=${nextUnlocked}`,
    );

    this.onResult?.({
      levelName: `第 ${this._level.id} 关 · ${this._level.name}`,
      stars,
      steps,
      hintsUsed: this._hintsUsedThisMatch,
      hasNext: Boolean(next) && nextUnlocked,
      headline: praise,
      elapsedSec,
    });
    this._emitHud();
  }

  goNextLevel(): void {
    const next = getNextLevel(this._level.id);
    if (next && this._progress?.isUnlocked(next.id)) {
      this._loadLevel(next);
    }
  }

  requestReset(): void {
    if (this.skipClearanceIfNeeded()) return;
    const pathLen = this._board?.snapshot.path.length ?? 1;
    if (pathLen <= 1) {
      this._doReset();
      return;
    }
    if (this.onConfirmReset) {
      this.onConfirmReset((ok) => {
        if (ok) this._doReset();
      });
      return;
    }
    this._doReset();
  }

  private _doReset(): void {
    this._clearing = false;
    this._hintsUsedThisMatch = 0;
    this._clearHint();
    this._board?.reset();
    this._syncView();
    this.renderer?.setEndpointPulse(false);
    this.input?.setEnabled(true);
    this._levelStartedAt = Date.now();
    this._setStatus('从绿点出发 · 拖拽连线，可沿原路拖回');
    this._emitHud();
    getPlatform().audio.play('reset');
  }

  requestHint(): void {
    if (!this._board || this._board.isWin() || this._hintBusy || !this._stock) {
      return;
    }
    const cost = this._level.hintCost || RULESET.hint.defaultCost;

    if (!this._stock.canAfford(cost)) {
      if (this._progress?.isTutorialLevel(this._level.id)) {
        this._setStatus('新手关暂无广告 · 攒提示再来');
        this._emitHud();
        return;
      }
      this._hintBusy = true;
      this._emitHud();
      const afterAd = (ok: boolean) => {
        this._hintBusy = false;
        if (ok) {
          this._stock!.grant(1);
          this._setStatus(`获得 1 次提示 · 当前 ${this._stock!.value}`);
        } else {
          this._setStatus('未获得提示');
        }
        this._emitHud();
      };
      if (this.onNeedAd) {
        this.onNeedAd(afterAd);
      } else {
        getPlatform().showRewardedAd('hint', (result) => {
          afterAd(result === 'completed');
        });
      }
      return;
    }

    const next = getNextHintCell(
      this._board.snapshot.path,
      this._level.solution,
    );
    if (!next) {
      this._setStatus('当前无需提示');
      this._emitHud();
      return;
    }

    if (!this._stock.consume(cost)) return;

    this._hintsUsedThisMatch += 1;
    this._board.markHintUsed();
    this._activeHint = next;
    this.renderer?.setHintHighlight(next, RULESET.hint.highlightMs);
    this._setStatus('提示中 · 走向高亮格');
    this._emitHud();
    getPlatform().audio.play('hint');
  }

  private _clearHint(): void {
    this._activeHint = null;
    this.renderer?.clearHintHighlight();
  }

  private _syncView(): void {
    if (!this._board || !this.renderer) return;
    this.renderer.render(this._board.snapshot, {
      cols: this._level.cols,
      rows: this._level.rows,
    });
  }

  private _setStatus(text: string, danger = false): void {
    this._status = text;
    this._statusDanger = danger;
  }

  private _emitGuide(): void {
    // guide 文本经 HUD 一并下发
    this._emitHud();
  }

  private _emitHud(): void {
    if (!this.onHudChange) return;
    const pathLen = this._board?.snapshot.path.length ?? 1;
    const total =
      this._board?.snapshot.cells.length ?? this._level.cells.length;
    const n = this._stock?.value ?? 0;
    const tutorial = this._progress?.isTutorialLevel(this._level.id) ?? false;
    let hintLabel = n > 0 ? `提示 ${n}` : '获取提示';
    let hintDisabled = this._hintBusy || this._board?.isWin() === true;
    if (tutorial && n <= 0) {
      hintDisabled = true;
      hintLabel = '获取提示';
    }
    if (this._hintBusy) hintLabel = '加载中…';

    this.onHudChange({
      title: `第 ${this._level.id} 关`,
      progressText: `${pathLen} / ${total} 格`,
      progressRatio: total > 0 ? Math.min(1, pathLen / total) : 0,
      status: this._status,
      statusDanger: this._statusDanger,
      hintLabel,
      hintDisabled,
      resetDisabled: false,
      guideText: this._progress?.guideText(this._level.id) ?? null,
    });
  }

  /** 布局变化时刷新棋盘尺寸 */
  resizeBoard(width: number, height: number): void {
    this.renderer?.setViewSize(width, height);
    this._syncView();
  }
}
