/**
 * 触摸输入：屏幕坐标 → [row,col]，复现拖拽延伸 / 沿路撤销。
 *
 * 命中链路对齐引擎 UITransform.hitTest：
 * EventTouch.getLocation（屏幕坐标）
 * → Camera.screenToWorld（UI 世界坐标）
 * → UITransform.convertToNodeSpaceAR（棋盘局部）
 * → BoardRenderer.localToCell
 *
 * 不用裸 getUILocation：高屏下若 Canvas 仍停在设计坐标，会与世界坐标差 (visH-designH)/2。
 */
import {
  _decorator,
  Camera,
  Canvas,
  Component,
  EventTouch,
  Node,
  UITransform,
  Vec2,
  Vec3,
} from 'cc';
import { RULESET } from '../config/ruleset';
import type { Board } from '../core/board';
import { posEquals } from '../core/geometry';
import type { CellPos } from '../core/types';
import { getPlatform } from '../platform';
import type { BoardRenderer } from './BoardRenderer';
import { orthogonalSteps } from './pathExtend';
import { isPathPrefixOfSolution } from './pathValidate';

const { ccclass, property } = _decorator;

export type BoardChangeMeta = {
  provisional?: boolean;
  strokeReverted?: boolean;
};

const _win = new Vec2();
const _uiLoc = new Vec2();
const _screen3 = new Vec3();
const _world3 = new Vec3();
const _local3 = new Vec3();

@ccclass('GameInput')
export class GameInput extends Component {
  @property(Node)
  boardNode: Node | null = null;

  private _board: Board | null = null;
  private _renderer: BoardRenderer | null = null;
  private _solution: readonly CellPos[] = [];
  private _onChanged: ((meta?: BoardChangeMeta) => void) | null = null;
  private _dragging = false;
  private _enabled = true;
  private _strokeStartLen = 1;
  private _uiCamera: Camera | null = null;

  bind(input: {
    board: Board;
    renderer: BoardRenderer;
    solution: readonly CellPos[];
    onChanged: (meta?: BoardChangeMeta) => void;
  }): void {
    this._board = input.board;
    this._renderer = input.renderer;
    this._solution = input.solution;
    this._onChanged = input.onChanged;
  }

  setSolution(solution: readonly CellPos[]): void {
    this._solution = solution;
  }

  setEnabled(enabled: boolean): void {
    this._enabled = enabled;
    if (!enabled) this._dragging = false;
  }

  onEnable(): void {
    const target = this.boardNode ?? this.node;
    target.on(Node.EventType.TOUCH_START, this._onTouchStart, this);
    target.on(Node.EventType.TOUCH_MOVE, this._onTouchMove, this);
    target.on(Node.EventType.TOUCH_END, this._onTouchEnd, this);
    target.on(Node.EventType.TOUCH_CANCEL, this._onTouchCancel, this);
  }

  onDisable(): void {
    const target = this.boardNode ?? this.node;
    target.off(Node.EventType.TOUCH_START, this._onTouchStart, this);
    target.off(Node.EventType.TOUCH_MOVE, this._onTouchMove, this);
    target.off(Node.EventType.TOUCH_END, this._onTouchEnd, this);
    target.off(Node.EventType.TOUCH_CANCEL, this._onTouchCancel, this);
  }

  private _resolveUICamera(from: Node): Camera | null {
    if (this._uiCamera?.isValid) return this._uiCamera;
    let n: Node | null = from;
    while (n) {
      const canvas = n.getComponent(Canvas);
      if (canvas?.cameraComponent) {
        this._uiCamera = canvas.cameraComponent;
        return this._uiCamera;
      }
      n = n.parent;
    }
    this._uiCamera = from.scene?.getComponentInChildren(Camera) ?? null;
    return this._uiCamera;
  }

  /** 局部坐标是否落在棋盘 UITransform 矩形内 */
  private _inBoardBounds(ui: UITransform, lx: number, ly: number): boolean {
    const w = ui.width;
    const h = ui.height;
    const ax = ui.anchorX;
    const ay = ui.anchorY;
    const minX = -w * ax;
    const maxX = w * (1 - ax);
    const minY = -h * ay;
    const maxY = h * (1 - ay);
    return lx >= minX && lx <= maxX && ly >= minY && ly <= maxY;
  }

  /**
   * 触摸 → 棋盘局部 → 格子。
   * 出界返回 null（不产生无效输入）。
   */
  private _hitCell(event: EventTouch, dragging: boolean): CellPos | null {
    if (!this._renderer) return null;
    const target = this.boardNode ?? this.node;
    const ui = target.getComponent(UITransform);
    if (!ui) return null;

    event.getLocation(_win);
    event.getUILocation(_uiLoc);

    const cam = this._resolveUICamera(target);
    if (cam) {
      // 与引擎 hitTest 一致：屏幕 → 世界 → 节点局部
      _screen3.set(_win.x, _win.y, 0);
      cam.screenToWorld(_screen3, _world3);
      ui.convertToNodeSpaceAR(_world3, _local3);
    } else {
      _world3.set(_uiLoc.x, _uiLoc.y, 0);
      ui.convertToNodeSpaceAR(_world3, _local3);
    }

    if (!this._inBoardBounds(ui, _local3.x, _local3.y)) {
      if (!dragging) {
        console.log(
          `[调试] 触摸出界 · win=(${_win.x.toFixed(1)},${_win.y.toFixed(1)}) ui=(${_uiLoc.x.toFixed(1)},${_uiLoc.y.toFixed(1)}) world=(${_world3.x.toFixed(1)},${_world3.y.toFixed(1)}) local=(${_local3.x.toFixed(1)},${_local3.y.toFixed(1)}) board=${ui.width.toFixed(0)}x${ui.height.toFixed(0)}`,
        );
      }
      return null;
    }

    const base = RULESET.ui.minTouchTargetPx / 2;
    const radius = dragging ? Math.max(base * 1.75, 28) : base;
    const cell = this._renderer.localToCell(_local3.x, _local3.y, radius);

    if (!dragging) {
      console.log(
        `[调试] 触摸转换 · win=(${_win.x.toFixed(1)},${_win.y.toFixed(1)}) ui=(${_uiLoc.x.toFixed(1)},${_uiLoc.y.toFixed(1)}) world=(${_world3.x.toFixed(1)},${_world3.y.toFixed(1)}) local=(${_local3.x.toFixed(1)},${_local3.y.toFixed(1)}) cell=${cell ? `[${cell[0]},${cell[1]}]` : 'null'}`,
      );
    }
    return cell;
  }

  private _endpoint(): CellPos {
    const path = this._board!.snapshot.path;
    return path[path.length - 1];
  }

  private _beginStroke(): void {
    this._strokeStartLen = this._board!.snapshot.path.length;
    this._dragging = true;
    this._renderer?.setPressedCell(this._endpoint());
  }

  private _endStrokeVisual(): void {
    this._renderer?.setPressedCell(null);
  }

  private _onTouchStart(event: EventTouch): void {
    if (!this._enabled || !this._board || this._board.isWin()) return;
    const pos = this._hitCell(event, false);
    if (!pos) return;

    const endpoint = this._endpoint();
    if (posEquals(pos, endpoint)) {
      this._beginStroke();
      return;
    }
    this._beginStroke();
    this._extendToward(pos, { silent: false });
  }

  private _onTouchMove(event: EventTouch): void {
    if (!this._enabled || !this._board || this._board.isWin()) return;
    if (!this._dragging) return;
    const pos = this._hitCell(event, true);
    if (!pos) return;
    this._extendToward(pos, { silent: true });
  }

  private _onTouchEnd(): void {
    this._finalizeStroke();
  }

  private _onTouchCancel(): void {
    if (
      this._dragging &&
      this._board &&
      this._board.snapshot.path.length > this._strokeStartLen
    ) {
      this._board.revertToLength(this._strokeStartLen);
      this._onChanged?.({ strokeReverted: true });
    }
    this._dragging = false;
    this._endStrokeVisual();
  }

  private _finalizeStroke(): void {
    if (!this._dragging || !this._board) return;

    const startLen = this._strokeStartLen;
    const path = this._board.snapshot.path;
    const extended = path.length > startLen;

    let wrong = false;
    if (extended) {
      if (this._board.isDeadEnd()) {
        wrong = true;
      } else if (
        this._solution.length > 0 &&
        !isPathPrefixOfSolution(path, this._solution)
      ) {
        wrong = true;
      }
    }

    this._dragging = false;
    this._endStrokeVisual();

    const platform = getPlatform();
    if (wrong) {
      this._board.revertToLength(startLen);
      platform.vibrate(10);
      platform.audio.play('invalid');
      this._onChanged?.({ strokeReverted: true });
      return;
    }

    if (extended) {
      this._onChanged?.();
    }
  }

  private _extendToward(target: CellPos, options: { silent: boolean }): void {
    if (!this._board) return;
    const from = this._endpoint();
    if (posEquals(from, target)) return;

    const platform = getPlatform();

    if (this._backtrackToward(target)) {
      this._renderer?.setPressedCell(this._endpoint());
      this._onChanged?.({ provisional: true });
      if (options.silent) platform.vibrate(8);
      return;
    }

    const steps = orthogonalSteps(from, target);
    if (!steps) {
      if (!options.silent) this._reject(target);
      return;
    }
    if (steps.length === 0) return;

    let moved = 0;
    for (const step of steps) {
      if (this._isImmediatePrev(step)) {
        if (this._board.undo()) {
          moved += 1;
          platform.audio.play('undo');
        }
        break;
      }
      const result = this._board.move(step);
      if (!result.ok) {
        if (!options.silent) this._reject(step);
        break;
      }
      moved += 1;
      platform.audio.play('cell');
    }

    if (moved > 0) {
      this._renderer?.setPressedCell(this._endpoint());
      this._onChanged?.({ provisional: true });
      if (options.silent) platform.vibrate(8);
    }
  }

  private _isImmediatePrev(pos: CellPos): boolean {
    const path = this._board!.snapshot.path;
    if (path.length < 2) return false;
    return posEquals(path[path.length - 2], pos);
  }

  private _backtrackToward(target: CellPos): boolean {
    if (!this._isImmediatePrev(target)) return false;
    const ok = this._board!.undo();
    if (ok) getPlatform().audio.play('undo');
    return ok;
  }

  private _reject(pos: CellPos): void {
    this._renderer?.flashInvalid(pos);
    getPlatform().vibrate(12);
    getPlatform().audio.play('invalid');
  }
}
