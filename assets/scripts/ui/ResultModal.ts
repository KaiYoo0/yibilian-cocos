/**
 * 通关结算弹窗 — 对齐 H5 ResultModal 布局与样式。
 */
import {
  _decorator,
  BlockInputEvents,
  Button,
  Component,
  Label,
  Node,
  tween,
  UIOpacity,
  UITransform,
  Vec3,
} from 'cc';
import type { StarRating } from '../core/types';
import { getPlatform } from '../platform';
import { THEME } from '../theme/tokens';
import { contentWidth, getScreenSize } from './layout';
import {
  fillParent,
  makeButton,
  makeLabel,
  makeNode,
  makeOverlay,
  paintRect,
} from './UiKit';

const { ccclass, property } = _decorator;

export type ResultModalActions = {
  onNext?: () => void;
  onReplay?: () => void;
  onBackToMap?: () => void;
};

function formatElapsed(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return m > 0 ? `${m}分${r}秒` : `${r}秒`;
}

@ccclass('ResultModal')
export class ResultModal extends Component {
  @property(Label)
  headlineLabel: Label | null = null;

  @property(Label)
  nameLabel: Label | null = null;

  @property(Label)
  metaLabel: Label | null = null;

  @property(Node)
  starsHost: Node | null = null;

  @property(Node)
  nextBtn: Node | null = null;

  @property(Node)
  panel: Node | null = null;

  private _actions: ResultModalActions = {};

  show(
    data: {
      levelName: string;
      stars: StarRating;
      steps: number;
      hintsUsed: number;
      hasNext: boolean;
      headline: string;
      elapsedSec?: number;
    },
    actions: ResultModalActions,
  ): void {
    this.hide();
    this._actions = actions;

    const headline =
      data.headline ||
      (data.stars >= 3 ? '完美通关' : '挑战成功');
    if (this.headlineLabel) this.headlineLabel.string = headline;
    if (this.nameLabel) this.nameLabel.string = data.levelName;
    if (this.metaLabel) {
      const elapsed = formatElapsed(data.elapsedSec ?? 0);
      this.metaLabel.string = `耗时 ${elapsed} · 步数 ${data.steps} · 提示 ${data.hintsUsed}`;
    }

    this.node.active = true;
    this._rebuildStars(data.stars);
    this._setNextEnabled(data.hasNext);
    this._playEnter();

    console.log(
      `[调试] 通关结算 · ${data.levelName} · ★${data.stars} · steps=${data.steps}`,
    );
  }

  hide(): void {
    this.unscheduleAllCallbacks();
    if (this.panel) tween(this.panel).stop();
    const overlayOp = this.node.getComponent(UIOpacity);
    if (overlayOp) tween(overlayOp).stop();
    this.node.active = false;
  }

  onNext(): void {
    this._actions.onNext?.();
  }

  onReplay(): void {
    this._actions.onReplay?.();
  }

  onBack(): void {
    this._actions.onBackToMap?.();
  }

  private _setNextEnabled(hasNext: boolean): void {
    const btn = this.nextBtn;
    if (!btn) return;
    btn.active = true;
    const button = btn.getComponent(Button);
    if (button) button.interactable = hasNext;
    let op = btn.getComponent(UIOpacity);
    if (!op) op = btn.addComponent(UIOpacity);
    op.opacity = hasNext
      ? 255
      : Math.round(THEME.hud.disabledOpacity * 255);
  }

  private _rebuildStars(stars: StarRating): void {
    if (!this.starsHost) return;
    this.starsHost.removeAllChildren();
    const starPx = THEME.space.xl + 8;
    const gap = THEME.space.sm;
    const count = Math.max(0, stars);
    const width = count > 0 ? count * starPx + (count - 1) * gap : starPx;
    const hostUi =
      this.starsHost.getComponent(UITransform) ??
      this.starsHost.addComponent(UITransform);
    hostUi.setContentSize(width, starPx);

    const platform = getPlatform();
    for (let i = 1; i <= count; i += 1) {
      const star = makeLabel(`Star_${i}`, '★', {
        size: starPx,
        color: THEME.color.goal,
        width: starPx,
        height: starPx,
      });
      star.setPosition(
        -width / 2 + starPx / 2 + (i - 1) * (starPx + gap),
        0,
        0,
      );
      star.setScale(0.2, 0.2, 1);
      const op = star.addComponent(UIOpacity);
      op.opacity = 0;
      this.starsHost.addChild(star);

      const delay = (THEME.motion.starStaggerMs * i) / 1000;
      this.scheduleOnce(() => {
        tween(star)
          .to(
            (THEME.motion.durationStd + 40) / 1000,
            { scale: new Vec3(1, 1, 1) },
            { easing: 'backOut' },
          )
          .start();
        tween(op)
          .to(THEME.motion.durationFast / 1000, { opacity: 255 })
          .start();
        platform.audio.play(`star${i}`);
      }, delay);
    }
  }

  private _playEnter(): void {
    const overlayOp = this.node.getComponent(UIOpacity);
    if (overlayOp) {
      overlayOp.opacity = 0;
      tween(overlayOp)
        .to(THEME.motion.pageFadeMs / 1000, { opacity: 255 })
        .start();
    }
    const panel = this.panel;
    if (!panel) return;
    const op = panel.getComponent(UIOpacity) ?? panel.addComponent(UIOpacity);
    op.opacity = 0;
    panel.setPosition(0, -THEME.map.enterOffsetY, 0);
    tween(panel)
      .to(
        THEME.motion.pageFadeMs / 1000,
        { position: new Vec3(0, 0, 0) },
        { easing: 'sineOut' },
      )
      .start();
    tween(op)
      .to(THEME.motion.pageFadeMs / 1000, { opacity: 255 })
      .start();
  }

  static create(): Node {
    const screen = getScreenSize();
    const colW = contentWidth(screen.width);
    const panelW = Math.min(420, colW);
    const padX = THEME.space.md + 2;
    const padTop = THEME.space.lg;
    const padBottom = THEME.space.md;
    const btnH = THEME.space.xl + THEME.space.sm;
    const btnGap = THEME.space.sm;
    const btnW = panelW - padX * 2;
    const starPx = THEME.space.xl + 8;

    const titleH = 36;
    const nameH = 24;
    const metaH = 22;
    const starsBlock = THEME.space.md + starPx + THEME.space.xs;
    const buttonsBlock = btnH * 3 + btnGap * 2;
    const panelH =
      padTop +
      titleH +
      THEME.space.xxs +
      2 +
      nameH +
      starsBlock +
      metaH +
      THEME.space.md +
      buttonsBlock +
      padBottom;

    const root = makeOverlay('ResultModal');

    // 独立遮罩层接收点击；panel 在上层，避免按钮冒泡误触返回
    const dim = makeNode('Dim', 10, 10);
    fillParent(dim);
    root.addChild(dim);
    const dimBtn = dim.addComponent(Button);
    dimBtn.transition = Button.Transition.NONE;

    const panel = makeNode('Panel', panelW, panelH);
    paintRect(panel, THEME.color.card, THEME.radius.panel);
    panel.addComponent(BlockInputEvents);
    root.addChild(panel);

    let y = panelH / 2 - padTop;

    const headline = makeLabel('Headline', '', {
      size: THEME.typography.title.sizeMax,
      color: THEME.color.bright,
      width: btnW,
      height: titleH,
      overflow: Label.Overflow.SHRINK,
    });
    headline.setPosition(0, y - titleH / 2, 0);
    panel.addChild(headline);
    y -= titleH + THEME.space.xxs + 2;

    const name = makeLabel('Name', '', {
      size: THEME.typography.body.sizeMin,
      color: THEME.text.secondary,
      width: btnW,
      height: nameH,
    });
    name.setPosition(0, y - nameH / 2, 0);
    panel.addChild(name);
    y -= nameH;

    y -= THEME.space.md;
    const starsHost = makeNode('StarsHost', starPx * 3, starPx);
    starsHost.setPosition(0, y - starPx / 2, 0);
    panel.addChild(starsHost);
    y -= starPx + THEME.space.xs;

    const meta = makeLabel('Meta', '', {
      size: THEME.typography.caption.sizeMax,
      color: THEME.text.secondary,
      width: btnW,
      height: metaH,
    });
    meta.setPosition(0, y - metaH / 2, 0);
    panel.addChild(meta);
    y -= metaH + THEME.space.md;

    const modal = root.addComponent(ResultModal);
    modal.headlineLabel = headline.getComponent(Label);
    modal.nameLabel = name.getComponent(Label);
    modal.metaLabel = meta.getComponent(Label);
    modal.starsHost = starsHost;
    modal.panel = panel;

    const next = makeButton('Next', '下一关', {
      width: btnW,
      height: btnH,
      primary: true,
      color: '#FFFFFF',
      onClick: () => modal.onNext(),
    });
    next.setPosition(0, y - btnH / 2, 0);
    panel.addChild(next);
    modal.nextBtn = next;
    y -= btnH + btnGap;

    const replay = makeButton('Replay', '重玩', {
      width: btnW,
      height: btnH,
      bg: '#3E4F66',
      color: THEME.text.primary,
      onClick: () => modal.onReplay(),
    });
    replay.setPosition(0, y - btnH / 2, 0);
    panel.addChild(replay);
    y -= btnH + btnGap;

    const back = makeButton('Back', '返回', {
      width: btnW,
      height: btnH,
      bg: THEME.color.panel,
      color: THEME.text.primary,
      onClick: () => modal.onBack(),
    });
    back.setPosition(0, y - btnH / 2, 0);
    panel.addChild(back);

    dim.on(Button.EventType.CLICK, () => {
      modal.onBack();
    });

    root.active = false;
    return root;
  }
}
