/**
 * 首页：结构 / 文案 / 间距对齐原版 H5 HomePage（Logo 块保持不动）。
 */
import {
  _decorator,
  Button,
  Color,
  Component,
  Graphics,
  Label,
  Mask,
  Node,
  Sprite,
  UITransform,
  view,
  Widget,
} from 'cc';
import { ensureAppBootstrapped, whenResourcesReady } from '../AppBootstrap';
import { LEVELS } from '../config/levels';
import { getPlatform, getSaveStore } from '../platform';
import {
  createProgressStore,
  resolveContinueLevelId,
} from '../progress/ProgressStore';
import { ResourceLoader } from '../resources/ResourceLoader';
import { THEME } from '../theme/tokens';
import { makeIcon, redrawIcon, type IconId } from '../ui/IconGfx';
import { createSafePage } from '../ui/layout';
import { syncViewportToVisibleSize } from '../ui/viewportSync';
import {
  makeLabel,
  makeNode,
  paintProgressFill,
  paintRect,
} from '../ui/UiKit';
import { MapScene } from './MapScene';
import { MatchScene } from './MatchScene';
import { goMap, goMatch, setNavHandler, type PageId } from './SceneNav';

const { ccclass } = _decorator;

@ccclass('HomeScene')
export class HomeScene extends Component {
  private countLabel: Label | null = null;
  private hintLabel: Label | null = null;
  private continueSub: Label | null = null;
  private fillNode: Node | null = null;
  private fillTrackW = 280;

  private isHost = false;
  private uiRoot: Node | null = null;
  private pageNode: Node | null = null;

  onLoad(): void {
    ensureAppBootstrapped();

    if (this.node.name === 'Canvas') {
      this.isHost = true;
      this.setupHost();
      return;
    }

    void this.buildWhenReady();
  }

  onDestroy(): void {
    if (this.isHost) {
      view.off('canvas-resize', syncViewportToVisibleSize);
      view.off('design-resolution-changed', syncViewportToVisibleSize);
      setNavHandler(null);
    }
  }

  private async buildWhenReady(): Promise<void> {
    await whenResourcesReady();
    if (!this.node?.isValid) return;
    this.buildUi();
    this.refresh();
  }

  private setupHost(): void {
    syncViewportToVisibleSize();
    let root = this.node.getChildByName('UIRoot');
    if (!root) {
      root = new Node('UIRoot');
      const size = view.getVisibleSize();
      const ui = root.addComponent(UITransform);
      ui.setContentSize(size.width, size.height);
      const widget = root.addComponent(Widget);
      widget.isAlignTop =
        widget.isAlignBottom =
        widget.isAlignLeft =
        widget.isAlignRight =
          true;
      widget.top = widget.bottom = widget.left = widget.right = 0;
      widget.alignMode = Widget.AlignMode.ON_WINDOW_RESIZE;
      this.node.addChild(root);
    }
    this.uiRoot = root;
    syncViewportToVisibleSize();
    view.on('canvas-resize', syncViewportToVisibleSize);
    view.on('design-resolution-changed', syncViewportToVisibleSize);
    setNavHandler((page) => {
      void this.openPage(page);
    });
    void this.openPage('home');
  }

  private async openPage(page: PageId): Promise<void> {
    const root = this.uiRoot;
    if (!root) return;

    await whenResourcesReady();
    if (!root.isValid) return;

    if (this.pageNode && this.pageNode.isValid) {
      this.pageNode.destroy();
      this.pageNode = null;
    }

    const size = view.getVisibleSize();
    const pageNode = new Node(`Page_${page}`);
    const ui = pageNode.addComponent(UITransform);
    ui.setContentSize(size.width, size.height);
    root.addChild(pageNode);
    this.pageNode = pageNode;

    try {
      if (page === 'home') {
        pageNode.addComponent(HomeScene);
      } else if (page === 'map') {
        pageNode.addComponent(MapScene);
      } else {
        pageNode.addComponent(MatchScene);
      }
      console.log(`[调试] 打开页面 ${page}`);
    } catch (err) {
      console.error('[错误] openPage failed:', page, err);
    }
  }

  private buildUi(): void {
    // 全屏背景；安全区用顶/底 padding，不平移节点
    const page = createSafePage(THEME.background);
    this.node.addChild(page.root);
    const size = page.screen;
    const root = page.content;
    const sidePad = 22;
    const topPad = 30 + page.insets.top;
    const bottomPad = 22 + page.insets.bottom;
    const colW = Math.min(
      THEME.layout.contentMaxWidth,
      size.width - sidePad * 2 - page.insets.left - page.insets.right,
    );

    // ——— Logo（对齐 H5：104px + border-radius:27 + 浅描边）———
    const logoSize = 104;
    const logoRadius = 27;
    const logoY = size.height / 2 - topPad - logoSize / 2;
    const logoNode = makeNode('Logo', logoSize, logoSize);
    // Mask 圆角裁切 JPG
    const logoMask = logoNode.addComponent(Mask);
    logoMask.type = Mask.Type.GRAPHICS_STENCIL;
    const logoMaskG =
      logoNode.getComponent(Graphics) ?? logoNode.addComponent(Graphics);
    logoMaskG.clear();
    logoMaskG.fillColor = Color.WHITE;
    logoMaskG.roundRect(
      -logoSize / 2,
      -logoSize / 2,
      logoSize,
      logoSize,
      logoRadius,
    );
    logoMaskG.fill();
    const logoSpNode = makeNode('LogoSprite', logoSize, logoSize);
    const logoSp = logoSpNode.addComponent(Sprite);
    logoSp.sizeMode = Sprite.SizeMode.CUSTOM;
    const logoSf = ResourceLoader.getSprite('logo');
    if (logoSf) logoSp.spriteFrame = logoSf;
    logoNode.addChild(logoSpNode);
    logoNode.setPosition(0, logoY, 0);
    root.addChild(logoNode);
    // 圆角描边（H5: 1px rgba(255,255,255,0.12)）
    const logoBorder = makeNode('LogoBorder', logoSize + 2, logoSize + 2);
    const borderG = logoBorder.addComponent(Graphics);
    borderG.strokeColor = new Color(255, 255, 255, 31);
    borderG.lineWidth = 1.5;
    borderG.roundRect(
      -logoSize / 2,
      -logoSize / 2,
      logoSize,
      logoSize,
      logoRadius,
    );
    borderG.stroke();
    logoBorder.setPosition(0, logoY, 0);
    root.addChild(logoBorder);

    // 品牌标题（紧贴 Logo 下方，对齐 H5：logo mb16 + h1 mb7）
    const brandH = 40;
    const tagH = 22;
    const brand = makeLabel('Brand', '一步到位', {
      size: 32,
      width: colW,
      height: brandH,
    });
    brand.setPosition(
      0,
      logoNode.position.y - logoSize / 2 - 16 - brandH / 2,
      0,
    );
    root.addChild(brand);

    const tag = makeLabel('Tag', '每一步，都要恰到好处', {
      size: 13,
      color: THEME.text.secondary,
      width: colW,
      height: tagH,
    });
    // 从标题下沿再空 7px（对齐 H5 h1 margin-bottom）
    tag.setPosition(0, brand.position.y - brandH / 2 - 7 - tagH / 2, 0);
    root.addChild(tag);

    // 进度卡：当前进度 | 0 / 55 关（H5 cardH≈101，padding17，margin 4 0 20）
    const cardH = 88;
    const card = makeNode('ProgressCard', colW, cardH);
    paintRect(card, THEME.color.card, 19);
    // brand 区结束后：header padding-bottom 已含在 tag 位置；再 +4 margin
    card.setPosition(0, tag.position.y - 26 - 4 - cardH / 2, 0);
    root.addChild(card);

    const progTitle = makeLabel('ProgTitle', '当前进度', {
      size: 15,
      width: colW * 0.45,
      height: 24,
      align: Label.HorizontalAlign.LEFT,
    });
    progTitle.getComponent(UITransform)!.setAnchorPoint(0, 0.5);
    progTitle.setPosition(-colW / 2 + 17, 26, 0);
    card.addChild(progTitle);

    const count = makeLabel('Count', '0 / 55 关', {
      size: 14,
      color: THEME.color.bright,
      width: colW * 0.45,
      height: 24,
      align: Label.HorizontalAlign.RIGHT,
    });
    count.getComponent(UITransform)!.setAnchorPoint(1, 0.5);
    count.setPosition(colW / 2 - 17, 26, 0);
    card.addChild(count);
    this.countLabel = count.getComponent(Label);

    // H5 track: height 7 · #485466 · 胶囊圆角 · margin 13px 0 8px
    this.fillTrackW = colW - 34;
    const track = makeNode('Track', this.fillTrackW, 7);
    paintRect(track, '#485466', 7 / 2);
    track.setPosition(0, 0, 0);
    card.addChild(track);
    const fill = makeNode('Fill', 0, 7);
    paintProgressFill(fill, 0, 7);
    fill.setPosition(-this.fillTrackW / 2, 0, 0);
    track.addChild(fill);
    this.fillNode = fill;

    const hint = makeLabel('HintLine', '从第 1 关开始挑战吧！', {
      size: 12,
      color: THEME.text.secondary,
      width: colW - 34,
      height: 20,
    });
    hint.setPosition(0, -28, 0);
    const hl = hint.getComponent(Label)!;
    hl.horizontalAlign = Label.HorizontalAlign.LEFT;
    card.addChild(hint);
    this.hintLabel = hl;

    // 继续游戏：橙底白字 + 副标题在按钮内（H5 margin-bottom via card 20）
    const contH = 62;
    const cont = makeNode('Continue', colW, contH);
    paintRect(cont, THEME.color.accent, 17);
    cont.setPosition(0, card.position.y - cardH / 2 - 20 - contH / 2, 0);
    root.addChild(cont);
    const contLabel = makeLabel('Label', '继续游戏', {
      size: 19,
      color: '#FFFFFF',
      width: colW,
      height: 28,
    });
    contLabel.setPosition(0, 8, 0);
    cont.addChild(contLabel);
    const contSub = makeLabel('Sub', '从第 1 关开始挑战', {
      size: 11,
      color: '#FFFFFF',
      width: colW,
      height: 18,
    });
    contSub.setPosition(0, -14, 0);
    cont.addChild(contSub);
    this.continueSub = contSub.getComponent(Label);
    const contBtn = cont.addComponent(Button);
    contBtn.transition = Button.Transition.SCALE;
    contBtn.zoomScale = THEME.hud.pressScale;
    cont.on(Button.EventType.CLICK, () => {
      getPlatform().audio.play('click');
      const progress = createProgressStore();
      goMatch(resolveContinueLevelId(progress));
    });

    // 选择关卡（H5 margin-top:12）
    const mapH = 54;
    const mapBtn = makeNode('OpenMap', colW, mapH);
    paintRect(mapBtn, THEME.color.card, 17);
    mapBtn.setPosition(0, cont.position.y - contH / 2 - 12 - mapH / 2, 0);
    root.addChild(mapBtn);
    const mapLabel = makeLabel('Label', '选择关卡　›', {
      size: 16,
      width: colW,
      height: mapH,
    });
    mapBtn.addChild(mapLabel);
    const mapB = mapBtn.addComponent(Button);
    mapB.transition = Button.Transition.SCALE;
    mapB.zoomScale = THEME.hud.pressScale;
    mapBtn.on(Button.EventType.CLICK, () => {
      getPlatform().audio.play('click');
      goMap();
    });

    // 设置区紧跟选择关卡（H5：margin 27 2 11），勿贴底留大空
    const tileH = 76;
    // H5: margin 27px 2px 11px · text-align start（相对内容柱居左）
    const settingsTitle = makeLabel('SettingsTitle', '游戏设置', {
      size: 12,
      color: '#8390a3',
      width: colW - 4,
      height: 20,
      align: Label.HorizontalAlign.LEFT,
    });
    const settingsTitleY =
      mapBtn.position.y - mapH / 2 - 27 - 10;
    settingsTitle.getComponent(UITransform)!.setAnchorPoint(0, 0.5);
    settingsTitle.setPosition(-colW / 2 + 2, settingsTitleY, 0);
    root.addChild(settingsTitle);

    const settingsCenterY = settingsTitleY - 11 - tileH / 2;
    this.buildSettingTiles(root, colW, settingsCenterY);

    // footer：H5 margin-top:auto + padding-top:30 → 有空则贴底，否则跟在设置后
    const settingsBottom = settingsCenterY - tileH / 2;
    const footerBottomY = -size.height / 2 + bottomPad;
    const footerFlowY = settingsBottom - 30 - 10;
    const footerY = Math.min(footerFlowY, footerBottomY);
    const footer = makeLabel('Footer', '一步一步，走到终点。', {
      size: 11,
      color: '#788497',
      width: colW,
      height: 20,
    });
    footer.setPosition(0, footerY, 0);
    root.addChild(footer);
  }

  private buildSettingTiles(root: Node, colW: number, centerY: number): void {
    const gap = 9;
    const tileW = (colW - gap * 3) / 4;
    const tileH = 76;
    const keys: Array<{
      key: 'sfx' | 'vibrate' | 'effects' | 'theme';
      label: string;
      icon: IconId;
    }> = [
      { key: 'sfx', label: '音效', icon: 'sfx' },
      { key: 'vibrate', label: '震动', icon: 'vibrate' },
      { key: 'effects', label: '特效', icon: 'effects' },
      { key: 'theme', label: '主题', icon: 'theme' },
    ];

    keys.forEach((item, i) => {
      const x = -colW / 2 + tileW / 2 + i * (tileW + gap);
      const tile = makeNode(`Setting_${item.key}`, tileW, tileH);
      paintRect(tile, THEME.color.card, 15);
      tile.setPosition(x, centerY, 0);
      root.addChild(tile);

      const on =
        item.key === 'theme'
          ? true
          : getSaveStore().data.settings[item.key] !== false;
      const iconColor = on ? THEME.color.bright : '#8c96a6';
      const icon = makeIcon('Icon', item.icon, 23, iconColor);
      icon.setPosition(0, 16, 0);
      tile.addChild(icon);

      const label = makeLabel('Label', item.label, {
        size: 12,
        width: tileW,
        height: 18,
      });
      label.setPosition(0, -6, 0);
      tile.addChild(label);

      const status = makeLabel(
        'Status',
        item.key === 'theme' ? '设置' : on ? '开启' : '关闭',
        {
          size: 10,
          color: on ? THEME.color.success : '#929cac',
          width: tileW,
          height: 16,
        },
      );
      status.setPosition(0, -24, 0);
      tile.addChild(status);

      const btn = tile.addComponent(Button);
      btn.transition = Button.Transition.SCALE;
      btn.zoomScale = THEME.hud.pressScale;
      tile.on(Button.EventType.CLICK, () => {
        getPlatform().audio.play('click');
        if (item.key === 'theme') {
          console.log('[调试] 主题设置即将开放');
          return;
        }
        const cur = getSaveStore().data.settings[item.key] !== false;
        getSaveStore().setSettings({ [item.key]: !cur });
        const next = !cur;
        const stLabel = status.getComponent(Label);
        if (stLabel) {
          stLabel.string = next ? '开启' : '关闭';
          stLabel.color = hexToColor(next ? THEME.color.success : '#929cac');
        }
        redrawIcon(
          icon,
          item.icon,
          23,
          next ? THEME.color.bright : '#8c96a6',
        );
      });
    });
  }

  private refresh(): void {
    const progress = createProgressStore();
    const cleared = LEVELS.filter((l) => progress.getStars(l.id) > 0).length;
    const total = LEVELS.length;
    const ratio = total > 0 ? cleared / total : 0;
    if (this.countLabel) {
      this.countLabel.string = `${cleared} / ${total} 关`;
    }
    if (this.hintLabel) {
      this.hintLabel.string =
        cleared <= 0
          ? '从第 1 关开始挑战吧！'
          : cleared >= total
            ? '全部通关，太厉害了！'
            : `已完成 ${cleared} 关，继续挑战吧！`;
    }
    const continueId = resolveContinueLevelId(progress);
    if (this.continueSub) {
      this.continueSub.string =
        cleared >= total
          ? '再玩一局回顾精彩'
          : `从第 ${continueId} 关开始挑战`;
    }
    if (this.fillNode) {
      const w = this.fillTrackW * ratio;
      paintProgressFill(this.fillNode, w, 7);
      this.fillNode.setPosition(
        w <= 0 ? -this.fillTrackW / 2 : -this.fillTrackW / 2 + w / 2,
        0,
        0,
      );
      this.fillNode.active = w > 0;
    }
  }
}

function hexToColor(c: string): Color {
  const h = c.replace('#', '');
  return new Color(
    parseInt(h.slice(0, 2), 16),
    parseInt(h.slice(2, 4), 16),
    parseInt(h.slice(4, 6), 16),
    255,
  );
}