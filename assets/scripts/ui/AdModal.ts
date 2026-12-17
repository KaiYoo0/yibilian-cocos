/**
 * 激励广告弹窗：确认后走 platform 适配器。
 */
import { _decorator, Component, Label, Node } from 'cc';
import { getPlatform } from '../platform';
import { THEME } from '../theme/tokens';
import {
  makeButton,
  makeLabel,
  makeNode,
  makeOverlay,
  paintRect,
} from './UiKit';

const { ccclass, property } = _decorator;

@ccclass('AdModal')
export class AdModal extends Component {
  @property(Label)
  messageLabel: Label | null = null;

  private _cb: ((ok: boolean) => void) | null = null;
  private _busy = false;

  show(message: string, cb: (ok: boolean) => void): void {
    if (this.messageLabel) this.messageLabel.string = message;
    this._cb = cb;
    this._busy = false;
    this.node.active = true;
  }

  onWatch(): void {
    if (this._busy) return;
    this._busy = true;
    getPlatform().showRewardedAd('hint', (result) => {
      this._busy = false;
      this.node.active = false;
      const cb = this._cb;
      this._cb = null;
      cb?.(result === 'completed');
    });
  }

  onClose(): void {
    if (this._busy) return;
    this.node.active = false;
    const cb = this._cb;
    this._cb = null;
    cb?.(false);
  }

  static create(): Node {
    const root = makeOverlay('AdModal');
    const panel = makeNode('Panel', 300, 210);
    paintRect(panel, THEME.color.card, THEME.radius.panel);
    root.addChild(panel);

    const title = makeLabel('Title', '获取提示', {
      size: THEME.typography.title.sizeMax,
      width: 260,
      height: 36,
    });
    title.setPosition(0, 60, 0);
    panel.addChild(title);

    const msg = makeLabel('Message', '观看短视频可获得 1 次提示', {
      size: THEME.typography.body.sizeMax,
      color: THEME.text.secondary,
      width: 260,
      height: 60,
    });
    msg.setPosition(0, 10, 0);
    panel.addChild(msg);

    const modal = root.addComponent(AdModal);
    modal.messageLabel = msg.getComponent(Label);

    const close = makeButton('Close', '取消', {
      width: 120,
      height: 44,
      onClick: () => modal.onClose(),
    });
    close.setPosition(-70, -60, 0);
    panel.addChild(close);

    const watch = makeButton('Watch', '去观看', {
      width: 120,
      height: 44,
      primary: true,
      icon: 'ad',
      iconSize: THEME.layout.iconSizeSm,
      onClick: () => modal.onWatch(),
    });
    watch.setPosition(70, -60, 0);
    panel.addChild(watch);

    root.active = false;
    return root;
  }
}
