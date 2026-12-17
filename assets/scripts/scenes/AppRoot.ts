/**
 * 唯一入口：挂在 Canvas 上，在子节点 UIRoot 间切换 Home / Map / Match。
 */
import { _decorator, Component, Node, UITransform, view, Widget } from 'cc';
import { ensureAppBootstrapped } from '../AppBootstrap';
import { syncViewportToVisibleSize } from '../ui/viewportSync';
import { HomeScene } from './HomeScene';
import { MapScene } from './MapScene';
import { MatchScene } from './MatchScene';
import { setNavHandler, type PageId } from './SceneNav';

const { ccclass } = _decorator;

@ccclass('AppRoot')
export class AppRoot extends Component {
  private uiRoot: Node | null = null;
  private pageComp: Component | null = null;

  onLoad(): void {
    ensureAppBootstrapped();
    syncViewportToVisibleSize();
    this.ensureUiRoot();
    // 再同步一次：UIRoot 已创建
    syncViewportToVisibleSize();
    setNavHandler((page) => this.openPage(page));
    this.openPage('home');
  }

  onEnable(): void {
    view.on('canvas-resize', this._onCanvasResize, this);
    view.on('design-resolution-changed', this._onCanvasResize, this);
  }

  onDisable(): void {
    view.off('canvas-resize', this._onCanvasResize, this);
    view.off('design-resolution-changed', this._onCanvasResize, this);
  }

  private _onCanvasResize = (): void => {
    syncViewportToVisibleSize();
  };

  onDestroy(): void {
    setNavHandler(null);
  }

  private ensureUiRoot(): void {
    let root = this.node.getChildByName('UIRoot');
    if (!root) {
      root = new Node('UIRoot');
      const size = view.getVisibleSize();
      const ui = root.addComponent(UITransform);
      ui.setContentSize(size.width, size.height);
      const widget = root.addComponent(Widget);
      widget.isAlignTop = widget.isAlignBottom = widget.isAlignLeft = widget.isAlignRight = true;
      widget.top = widget.bottom = widget.left = widget.right = 0;
      widget.alignMode = 2;
      this.node.addChild(root);
    }
    this.uiRoot = root;
  }

  private openPage(page: PageId): void {
    if (!this.uiRoot) this.ensureUiRoot();
    const root = this.uiRoot!;

    if (this.pageComp && this.pageComp.isValid) {
      this.pageComp.destroy();
      this.pageComp = null;
    }
    root.removeAllChildren();
    for (const comp of root.getComponents(Component)) {
      if (comp instanceof UITransform || comp instanceof Widget) continue;
      comp.destroy();
    }

    if (page === 'home') {
      this.pageComp = root.addComponent(HomeScene);
    } else if (page === 'map') {
      this.pageComp = root.addComponent(MapScene);
    } else {
      this.pageComp = root.addComponent(MatchScene);
    }
  }
}
