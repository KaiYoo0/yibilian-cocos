/**
 * 选关页：对齐 H5 MapPage（顶栏 / 进度卡 / 5 列关卡格）。
 */
import {
  _decorator,
  Button,
  Color,
  Component,
  Graphics,
  Label,
  Mask,
  ScrollView,
  UITransform,
} from 'cc';
import { ensureAppBootstrapped, whenResourcesReady } from '../AppBootstrap';
import { LEVELS } from '../config/levels';
import {
  createProgressStore,
  resolveContinueLevelId,
} from '../progress/ProgressStore';
import { THEME } from '../theme/tokens';
import { makeIcon } from '../ui/IconGfx';
import { createSafePage } from '../ui/layout';
import { makeLabel, makeNode, paintProgressFill, paintRect } from '../ui/UiKit';
import { syncViewportToVisibleSize } from '../ui/viewportSync';
import { goHome, goMatch } from './SceneNav';

const { ccclass } = _decorator;

@ccclass('MapScene')
export class MapScene extends Component {
  onLoad(): void {
    ensureAppBootstrapped();
    void this.buildWhenReady();
  }

  private async buildWhenReady(): Promise<void> {
    await whenResourcesReady();
    if (!this.node?.isValid) return;
    syncViewportToVisibleSize();
    this.buildUi();
    syncViewportToVisibleSize();
  }

  private buildUi(): void {
    const page = createSafePage(THEME.background);
    this.node.addChild(page.root);
    const size = page.screen;
    const root = page.content;
    const sidePad = 20;
    const topPad = THEME.space.xl + page.insets.top;
    const bottomPad = 40 + page.insets.bottom;
    const colW = Math.min(
      THEME.layout.contentMaxWidth,
      size.width - sidePad * 2 - page.insets.left - page.insets.right,
    );

    const topY = size.height / 2 - topPad;
    const progress = createProgressStore();
    const cleared = LEVELS.filter((l) => progress.getStars(l.id) > 0).length;
    const unlocked = LEVELS.filter((l) => progress.isUnlocked(l.id)).length;
    const focusId = resolveContinueLevelId(progress);

    // 顶栏（H5: grid 1fr auto 1fr · 返回 justify-self:start）
    const backW = 110;
    const back = makeNode('Back', backW, 44);
    back.getComponent(UITransform)!.setAnchorPoint(0, 0.5);
    back.setPosition(-colW / 2, topY, 0);
    root.addChild(back);
    const backIcon = makeIcon('Icon', 'back', 16, '#dce3ed');
    backIcon.setPosition(8, 0, 0);
    back.addChild(backIcon);
    const backLabel = makeLabel('Label', '返回首页', {
      size: 14,
      color: '#dce3ed',
      width: 80,
      height: 44,
      align: Label.HorizontalAlign.LEFT,
    });
    backLabel.getComponent(UITransform)!.setAnchorPoint(0, 0.5);
    backLabel.setPosition(8 + 16 + 4, 0, 0);
    back.addChild(backLabel);
    const backBtn = back.addComponent(Button);
    backBtn.transition = Button.Transition.SCALE;
    backBtn.zoomScale = THEME.hud.pressScale;
    back.on(Button.EventType.CLICK, () => goHome());

    const title = makeLabel('Title', '选择关卡', {
      size: 20,
      width: 160,
      height: 40,
    });
    title.setPosition(0, topY, 0);
    root.addChild(title);

    const totalEl = makeLabel('Total', `${cleared} / ${LEVELS.length} 已通关`, {
      size: 12,
      color: THEME.text.secondary,
      width: Math.min(160, colW * 0.34),
      height: 24,
      align: Label.HorizontalAlign.RIGHT,
    });
    totalEl.getComponent(UITransform)!.setAnchorPoint(1, 0.5);
    totalEl.setPosition(colW / 2, topY, 0);
    root.addChild(totalEl);

    // 进度摘要卡（H5: padding 15 16 · track h6 · gradient fill）
    const sumH = 64;
    const summary = makeNode('Summary', colW, sumH);
    paintRect(summary, THEME.color.card, 17);
    summary.setPosition(0, topY - 50 - sumH / 2, 0);
    root.addChild(summary);

    const sumLabel = makeLabel('SumLabel', '闯关进度', {
      size: 14,
      width: colW * 0.4,
      height: 24,
      align: Label.HorizontalAlign.LEFT,
    });
    sumLabel.getComponent(UITransform)!.setAnchorPoint(0, 0.5);
    sumLabel.setPosition(-colW / 2 + 16, 12, 0);
    summary.addChild(sumLabel);

    const unlockedEl = makeLabel(
      'Unlocked',
      `已解锁 ${unlocked} / ${LEVELS.length}`,
      {
        size: 12,
        color: THEME.color.bright,
        width: colW * 0.45,
        height: 24,
        align: Label.HorizontalAlign.RIGHT,
      },
    );
    unlockedEl.getComponent(UITransform)!.setAnchorPoint(1, 0.5);
    unlockedEl.setPosition(colW / 2 - 16, 12, 0);
    summary.addChild(unlockedEl);

    // H5: padding 16 → track 宽 = colW - 32；height 6 · 胶囊圆角 · overflow:hidden
    const trackW = colW - 32;
    const trackH = 6;
    const trackR = trackH / 2;
    const track = makeNode('Track', trackW, trackH);
    paintRect(track, '#485466', trackR);
    track.setPosition(0, -14, 0);
    summary.addChild(track);

    // 圆角裁切，避免填充右端超出轨道（对齐 H5 overflow:hidden）
    const clip = makeNode('Clip', trackW, trackH);
    const clipMask = clip.addComponent(Mask);
    clipMask.type = Mask.Type.GRAPHICS_STENCIL;
    const clipG =
      clip.getComponent(Graphics) ?? clip.addComponent(Graphics);
    clipG.clear();
    clipG.fillColor = Color.WHITE;
    clipG.roundRect(-trackW / 2, -trackH / 2, trackW, trackH, trackR);
    clipG.fill();
    track.addChild(clip);

    const pct = LEVELS.length > 0 ? cleared / LEVELS.length : 0;
    const fillW = Math.max(0, trackW * pct);
    const fill = makeNode('Fill', Math.max(fillW, 0.01), trackH);
    paintProgressFill(fill, fillW, trackH);
    fill.setPosition(
      fillW <= 0 ? -trackW / 2 : -trackW / 2 + fillW / 2,
      0,
      0,
    );
    fill.active = fillW > 0;
    clip.addChild(fill);

    // 章节标题（H5: margin 0 2px · 居左）
    const chapterY = summary.position.y - sumH / 2 - 28;
    const chapter = makeLabel('Chapter', '全部关卡', {
      size: 15,
      width: colW - 4,
      height: 24,
      align: Label.HorizontalAlign.LEFT,
    });
    chapter.getComponent(UITransform)!.setAnchorPoint(0, 0.5);
    chapter.setPosition(-colW / 2 + 2, chapterY, 0);
    root.addChild(chapter);
    const chapterSub = makeLabel(
      'ChapterSub',
      '按编号顺序闯关 · 通关解锁下一关',
      {
        size: 11,
        color: THEME.text.secondary,
        width: colW - 4,
        height: 18,
        align: Label.HorizontalAlign.LEFT,
      },
    );
    chapterSub.getComponent(UITransform)!.setAnchorPoint(0, 0.5);
    chapterSub.setPosition(-colW / 2 + 2, chapterY - 18, 0);
    root.addChild(chapterSub);

    // 5 列网格
    const cols = 5;
    const gap = 12;
    const cell = Math.floor((colW - gap * (cols - 1)) / cols);
    const rows = Math.ceil(LEVELS.length / cols);
    const contentH = rows * cell + (rows - 1) * gap + 40;
    const viewTop = chapterSub.position.y - 20;
    const viewH = viewTop - (-size.height / 2 + bottomPad);
    const viewW = colW;

    const scrollNode = makeNode('LevelScroll', viewW, viewH);
    scrollNode.setPosition(0, viewTop - viewH / 2, 0);
    root.addChild(scrollNode);

    const viewNode = makeNode('view', viewW, viewH);
    scrollNode.addChild(viewNode);
    const mask = viewNode.addComponent(Mask);
    mask.type = Mask.Type.GRAPHICS_RECT;

    const content = makeNode('content', viewW, Math.max(contentH, viewH));
    content.setPosition(0, (viewH - Math.max(contentH, viewH)) / 2, 0);
    viewNode.addChild(content);

    const scroll = scrollNode.addComponent(ScrollView);
    scroll.horizontal = false;
    scroll.vertical = true;
    scroll.content = content;
    scroll.brake = 0.75;
    scroll.elastic = true;

    const startX = -((cols - 1) * (cell + gap)) / 2;
    const topCellY =
      Math.max(contentH, viewH) / 2 - cell / 2 - THEME.space.sm;

    LEVELS.forEach((level, index) => {
      const col = index % cols;
      const row = Math.floor(index / cols);
      const unlockedLv = progress.isUnlocked(level.id);
      const stars = progress.getStars(level.id);
      const clearedLv = stars > 0;
      const isCurrent = level.id === focusId;
      const x = startX + col * (cell + gap);
      const y = topCellY - row * (cell + gap);

      const node = makeNode(`Level_${level.id}`, cell, cell);
      let bg = '#252d3b';
      if (clearedLv) bg = THEME.color.bright;
      else if (unlockedLv) bg = isCurrent ? THEME.color.card : THEME.color.panel;
      paintRect(node, bg, 17);
      node.setPosition(x, y, 0);
      content.addChild(node);

      if (!unlockedLv) {
        // H5 SVG 锁 18×18；略放大并加宽描边，避免「偏窄」
        const lock = makeIcon('Lock', 'lock', 22, '#aeb8c8');
        lock.setPosition(0, 8, 0);
        node.addChild(lock);
        const idMuted = makeLabel('Id', level.id, {
          size: 12,
          color: '#8792a3',
          width: cell,
          height: 16,
        });
        idMuted.setPosition(0, -14, 0);
        node.addChild(idMuted);
        return;
      }

      // 当前关描边高亮（对齐 H5 accent ring）
      if (isCurrent && !clearedLv) {
        const ring = makeNode('Ring', cell, cell);
        const g = ring.addComponent(Graphics);
        const accent = THEME.color.accent.replace('#', '');
        g.strokeColor = new Color(
          parseInt(accent.slice(0, 2), 16),
          parseInt(accent.slice(2, 4), 16),
          parseInt(accent.slice(4, 6), 16),
          255,
        );
        g.lineWidth = 2;
        g.roundRect(-cell / 2 + 1, -cell / 2 + 1, cell - 2, cell - 2, 17);
        g.stroke();
        node.addChild(ring);
      }

      const idLabel = makeLabel('Id', level.id, {
        size: 19,
        color: clearedLv ? '#FFFFFF' : THEME.text.primary,
        width: cell,
        height: 24,
      });
      idLabel.setPosition(0, clearedLv || isCurrent ? 8 : 4, 0);
      node.addChild(idLabel);

      if (clearedLv) {
        const starText = '★'.repeat(Math.max(1, stars));
        const starsRow = makeLabel('Stars', starText, {
          size: 12,
          color: THEME.color.goal,
          width: cell,
          height: 16,
        });
        starsRow.setPosition(0, -12, 0);
        node.addChild(starsRow);
      } else {
        const tag = makeLabel('Tag', isCurrent ? '继续' : '可玩', {
          size: 10,
          color: THEME.color.bright,
          width: cell,
          height: 16,
        });
        tag.setPosition(0, -14, 0);
        node.addChild(tag);
      }

      const btn = node.addComponent(Button);
      btn.transition = Button.Transition.SCALE;
      btn.zoomScale = THEME.hud.pressScale;
      node.on(Button.EventType.CLICK, () => goMatch(level.id));
    });

    content.getComponent(UITransform)!.setContentSize(
      viewW,
      Math.max(contentH, viewH),
    );

    console.log(
      `[调试] MapScene 5列 · levels=${LEVELS.length} unlocked=${unlocked} cell=${cell}`,
    );
  }
}


