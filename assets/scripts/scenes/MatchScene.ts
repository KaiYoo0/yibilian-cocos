/**
 * 对局页：对齐原版 H5 MatchPage 布局（顶栏 / 引导 / 棋盘 / 重置通栏）。
 */
import {
  _decorator,
  Button,
  Color,
  Component,
  Graphics,
  Label,
  Node,
  UITransform,
} from 'cc';
import { ensureAppBootstrapped, whenResourcesReady } from '../AppBootstrap';
import { BoardRenderer, GameInput, GameManager } from '../game';
import { createProgressStore } from '../progress/ProgressStore';
import { THEME } from '../theme/tokens';
import { AdModal } from '../ui/AdModal';
import { ConfirmModal } from '../ui/ConfirmModal';
import { makeIcon } from '../ui/IconGfx';
import { createSafePage } from '../ui/layout';
import { ResultModal } from '../ui/ResultModal';
import { Toast } from '../ui/Toast';
import { makeLabel, makeNode, paintRect } from '../ui/UiKit';
import { syncViewportToVisibleSize } from '../ui/viewportSync';
import { goMap, takePendingLevelId } from './SceneNav';

const { ccclass } = _decorator;

@ccclass('MatchScene')
export class MatchScene extends Component {
  private _manager: GameManager | null = null;
  private _titleLabel: Label | null = null;
  private _progressLabel: Label | null = null;
  private _statusLabel: Label | null = null;
  private _guideRoot: Node | null = null;
  private _guideLabel: Label | null = null;
  private _result: ResultModal | null = null;
  private _ad: AdModal | null = null;
  private _confirm: ConfirmModal | null = null;
  private _toast: Toast | null = null;
  private _progressFill: Node | null = null;
  private _progressTrackW = 280;
  private _resetBtn: Node | null = null;

  onLoad(): void {
    ensureAppBootstrapped();
    void this.buildWhenReady();
  }

  private async buildWhenReady(): Promise<void> {
    await whenResourcesReady();
    if (!this.node?.isValid) return;
    // 先把 Canvas 挪到可见中心，再按 vis 尺寸排版；否则高屏触摸偏下
    syncViewportToVisibleSize();
    this._build();
    // 排版后再同步一次，防止 build 期间 resize 把 Canvas 拉回设计坐标
    syncViewportToVisibleSize();
    const levelId = takePendingLevelId();
    console.log(`[调试] MatchScene 进入关卡 ${levelId}`);
    this._manager?.startLevel(levelId);
  }

  private _build(): void {
    const page = createSafePage(THEME.background);
    this.node.addChild(page.root);
    // 全屏坐标系排版；安全区只加进顶/底 padding，不平移节点（避免触摸错位）
    const size = page.screen;
    const root = page.content;
    const sidePad = 12;
    const topPad = sidePad + page.insets.top;
    const bottomPad = sidePad + page.insets.bottom;
    const colW = Math.min(
      THEME.layout.contentMaxWidth,
      size.width - sidePad * 2 - page.insets.left - page.insets.right,
    );
    const gap = THEME.space.xs;

    let cursorY = size.height / 2 - topPad;

    // —— HUD 面板（H5: panel + radius.panel + border）——
    const hudH = 110;
    const hud = makeNode('Hud', colW, hudH);
    paintRect(hud, THEME.color.panel, THEME.radius.panel);
    hud.setPosition(0, cursorY - hudH / 2, 0);
    root.addChild(hud);
    cursorY -= hudH + gap;

    // 对齐 H5：宽 72 · justify-content:flex-start · 贴 HUD 左内边距
    const backW = 72;
    const back = makeNode('Back', backW, 44);
    back.getComponent(UITransform)!.setAnchorPoint(0, 0.5);
    back.setPosition(-colW / 2 + THEME.space.md, 28, 0);
    hud.addChild(back);
    const backIcon = makeIcon('Icon', 'back', 16, THEME.text.primary);
    backIcon.getComponent(UITransform)!.setAnchorPoint(0, 0.5);
    backIcon.setPosition(0, 0, 0);
    back.addChild(backIcon);
    const backLabel = makeLabel('Label', '返回', {
      size: 14,
      color: THEME.text.primary,
      width: 44,
      height: 44,
      align: Label.HorizontalAlign.LEFT,
    });
    backLabel.getComponent(UITransform)!.setAnchorPoint(0, 0.5);
    backLabel.setPosition(16 + THEME.space.xxs, 0, 0);
    back.addChild(backLabel);
    const backBtn = back.addComponent(Button);
    backBtn.transition = Button.Transition.SCALE;
    backBtn.zoomScale = THEME.hud.pressScale;
    back.on(Button.EventType.CLICK, () => {
      if (this._manager?.skipClearanceIfNeeded()) return;
      goMap();
    });

    const title = makeLabel('Title', '第 1 关', {
      size: 18,
      width: colW - 160,
      height: 36,
    });
    title.setPosition(0, 28, 0);
    hud.addChild(title);
    this._titleLabel = title.getComponent(Label);

    this._progressTrackW = colW - THEME.space.md * 2;
    const track = makeNode('Track', this._progressTrackW, 6);
    paintRect(track, THEME.color.fill, 3);
    track.setPosition(0, -6, 0);
    hud.addChild(track);
    const fill = makeNode('Fill', 4, 6);
    paintRect(fill, THEME.color.accent, 3);
    fill.setPosition(-this._progressTrackW / 2 + 2, 0, 0);
    track.addChild(fill);
    this._progressFill = fill;

    const progress = makeLabel('Progress', '1 / 1 格', {
      size: 12,
      color: THEME.text.secondary,
      width: this._progressTrackW,
      height: 20,
    });
    progress.setPosition(0, -28, 0);
    hud.addChild(progress);
    this._progressLabel = progress.getComponent(Label);

    // —— 引导条（H5 GuideBanner：软橙底 + accent 描边，知道了为次级按钮）——
    const guideH = 56;
    const guide = makeNode('Guide', colW, guideH);
    paintRect(guide, THEME.color.fillAccentSoft, THEME.radius.md);
    const guideStroke = guide.addComponent(Graphics);
    guideStroke.strokeColor = new Color(241, 132, 44, 102);
    guideStroke.lineWidth = 1.5;
    guideStroke.roundRect(
      -colW / 2,
      -guideH / 2,
      colW,
      guideH,
      THEME.radius.md,
    );
    guideStroke.stroke();
    guide.setPosition(0, cursorY - guideH / 2, 0);
    root.addChild(guide);
    this._guideRoot = guide;
    cursorY -= guideH + gap;

    const guideText = makeLabel('GuideText', '', {
      size: 13,
      color: THEME.text.accent,
      width: colW - 110,
      height: guideH - 12,
    });
    guideText.setPosition(-36, 0, 0);
    const gt = guideText.getComponent(Label)!;
    gt.horizontalAlign = Label.HorizontalAlign.LEFT;
    gt.overflow = Label.Overflow.SHRINK;
    guide.addChild(guideText);
    this._guideLabel = gt;

    const gotIt = makeNode('GotIt', 72, 36);
    paintRect(gotIt, THEME.color.fillSecondary, THEME.radius.button);
    gotIt.setPosition(colW / 2 - 44, 0, 0);
    guide.addChild(gotIt);
    const gotLabel = makeLabel('Label', '知道了', {
      size: 12,
      color: THEME.text.primary,
      width: 72,
      height: 36,
    });
    gotIt.addChild(gotLabel);
    const gotBtn = gotIt.addComponent(Button);
    gotBtn.transition = Button.Transition.SCALE;
    gotBtn.zoomScale = THEME.hud.pressScale;
    gotIt.on(Button.EventType.CLICK, () => {
      if (this._guideRoot) this._guideRoot.active = false;
      if (this._manager) {
        createProgressStore().markGuideDone(this._manager.level.id);
      }
    });

    // —— 底栏预留后算正方形棋盘 ——
    const resetH = 48;
    const statusH = 28;
    const bottomReserve = resetH + statusH + gap * 2 + bottomPad;
    const boardAvailH = Math.max(
      120,
      cursorY - (-size.height / 2 + bottomReserve),
    );
    const boardSize = Math.floor(Math.min(colW, boardAvailH));
    const boardY = cursorY - boardSize / 2;
    // 棋盘外框（对齐 H5 boardHost 圆角面板）；渲染 Graphics 单独挂 BoardHost
    const boardFrame = makeNode('BoardFrame', boardSize, boardSize);
    paintRect(boardFrame, THEME.color.panel, THEME.radius.board);
    boardFrame.setPosition(0, boardY, 0);
    root.addChild(boardFrame);

    const boardHost = makeNode('BoardHost', boardSize, boardSize);
    boardHost.setPosition(0, boardY, 0);
    root.addChild(boardHost);
    cursorY = boardY - boardSize / 2 - gap;

    const graphics = boardHost.addComponent(Graphics);
    const renderer = boardHost.addComponent(BoardRenderer);
    renderer.graphics = graphics;

    const input = boardHost.addComponent(GameInput);
    input.boardNode = boardHost;

    const manager = this.node.addComponent(GameManager);
    manager.renderer = renderer;
    manager.input = input;
    manager.boardHost = boardHost;
    this._manager = manager;
    manager.resizeBoard(boardSize, boardSize);
    console.log(
      `[调试] 棋盘 ${boardSize}² · 内容宽 ${colW} · 屏 ${size.width}×${size.height}`,
    );

    // —— 状态文案（贴棋盘下方）——
    const status = makeLabel('Status', '', {
      size: 12,
      color: THEME.text.secondary,
      width: colW,
      height: statusH,
    });
    status.setPosition(0, cursorY - statusH / 2, 0);
    root.addChild(status);
    this._statusLabel = status.getComponent(Label);
    cursorY -= statusH + gap;

    // —— 重置通栏 ——
    const reset = makeNode('Reset', colW, resetH);
    paintRect(reset, THEME.color.fillSecondary, THEME.radius.button);
    // 贴底：与 H5 bottomBar 一致
    const resetY = Math.min(
      cursorY - resetH / 2,
      -size.height / 2 + bottomPad + resetH / 2,
    );
    reset.setPosition(0, resetY, 0);
    root.addChild(reset);
    const resetIcon = makeIcon('Icon', 'reset', 18, THEME.text.primary);
    resetIcon.setPosition(-36, 0, 0);
    reset.addChild(resetIcon);
    const resetLabel = makeLabel('Label', '重置', {
      size: 14,
      width: 80,
      height: resetH,
    });
    resetLabel.setPosition(8, 0, 0);
    reset.addChild(resetLabel);
    const resetBtn = reset.addComponent(Button);
    resetBtn.transition = Button.Transition.SCALE;
    resetBtn.zoomScale = THEME.hud.pressScale;
    reset.on(Button.EventType.CLICK, () => {
      if (manager.skipClearanceIfNeeded()) return;
      manager.requestReset();
    });
    this._resetBtn = reset;

    // 弹层挂全屏根节点：遮罩可盖住状态栏区域，内容仍在安全区内
    const modalLayer = makeNode(
      'ModalLayer',
      page.screen.width,
      page.screen.height,
    );
    page.root.addChild(modalLayer);

    const toastNode = Toast.create();
    toastNode.setPosition(
      0,
      page.screen.height / 2 - page.insets.top - 160,
      0,
    );
    modalLayer.addChild(toastNode);
    this._toast = toastNode.getComponent(Toast);

    const resultNode = ResultModal.create();
    modalLayer.addChild(resultNode);
    this._result = resultNode.getComponent(ResultModal);

    const adNode = AdModal.create();
    modalLayer.addChild(adNode);
    this._ad = adNode.getComponent(AdModal);

    const confirmNode = ConfirmModal.create();
    modalLayer.addChild(confirmNode);
    this._confirm = confirmNode.getComponent(ConfirmModal);

    manager.onToast = (msg) => this._toast?.show(msg, 2400);
    manager.onNeedAd = (done) => {
      this._ad?.show('观看短视频可获得 1 次提示', done);
    };
    manager.onConfirmReset = (done) => {
      void this._confirm
        ?.show({
          title: '重置本关？',
          message: '当前连线进度将清空，无法恢复。',
          confirmLabel: '重置',
          cancelLabel: '取消',
        })
        .then(done);
    };
    manager.onResult = (payload) => {
      this._result?.show(payload, {
        onNext: () => {
          this._result?.hide();
          manager.goNextLevel();
        },
        onReplay: () => {
          this._result?.hide();
          manager.requestReset();
        },
        onBackToMap: () => {
          this._result?.hide();
          goMap();
        },
      });
    };
    manager.onHudChange = (state) => {
      if (this._titleLabel) this._titleLabel.string = state.title;
      if (this._progressLabel) this._progressLabel.string = state.progressText;
      if (this._statusLabel) {
        this._statusLabel.string = state.status;
        this._statusLabel.color = state.statusDanger
          ? hexColor(THEME.color.danger)
          : hexColor(THEME.text.secondary);
      }
      if (this._guideLabel) {
        const text = state.guideText ?? '';
        this._guideLabel.string = text;
        if (this._guideRoot) {
          this._guideRoot.active = Boolean(text);
        }
      }
      if (this._resetBtn) {
        const btn = this._resetBtn.getComponent(Button);
        if (btn) btn.interactable = !state.resetDisabled;
      }
      if (this._progressFill) {
        const w = Math.max(4, this._progressTrackW * state.progressRatio);
        this._progressFill.getComponent(UITransform)!.setContentSize(w, 6);
        this._progressFill.setPosition(-this._progressTrackW / 2 + w / 2, 0, 0);
        paintRect(this._progressFill, THEME.color.accent, 3);
      }
    };
  }
}

function hexColor(c: string): Color {
  const h = c.replace('#', '');
  return new Color(
    parseInt(h.slice(0, 2), 16),
    parseInt(h.slice(2, 4), 16),
    parseInt(h.slice(4, 6), 16),
    255,
  );
}
