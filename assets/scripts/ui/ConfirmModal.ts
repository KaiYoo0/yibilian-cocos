/**
 * 确认弹窗 Prefab 根脚本。
 */
import { _decorator, Component, Label, Node } from 'cc';
import { THEME } from '../theme/tokens';
import { makeButton, makeLabel, makeNode, makeOverlay, paintRect } from './UiKit';

const { ccclass, property } = _decorator;

@ccclass('ConfirmModal')
export class ConfirmModal extends Component {
  @property(Label)
  titleLabel: Label | null = null;

  @property(Label)
  messageLabel: Label | null = null;

  @property(Label)
  confirmBtnLabel: Label | null = null;

  @property(Label)
  cancelBtnLabel: Label | null = null;

  private _resolve: ((ok: boolean) => void) | null = null;

  show(input: {
    title: string;
    message: string;
    confirmLabel?: string;
    cancelLabel?: string;
  }): Promise<boolean> {
    if (this.titleLabel) this.titleLabel.string = input.title;
    if (this.messageLabel) this.messageLabel.string = input.message;
    if (this.confirmBtnLabel && input.confirmLabel) {
      this.confirmBtnLabel.string = input.confirmLabel;
    }
    if (this.cancelBtnLabel && input.cancelLabel) {
      this.cancelBtnLabel.string = input.cancelLabel;
    }
    this.node.active = true;
    return new Promise((resolve) => {
      this._resolve = resolve;
    });
  }

  onConfirm(): void {
    this._finish(true);
  }

  onCancel(): void {
    this._finish(false);
  }

  private _finish(ok: boolean): void {
    this.node.active = false;
    const r = this._resolve;
    this._resolve = null;
    r?.(ok);
  }

  static create(): Node {
    const root = makeOverlay('ConfirmModal');
    const panel = makeNode('Panel', 300, 200);
    paintRect(panel, THEME.color.card, THEME.radius.panel);
    root.addChild(panel);

    const title = makeLabel('Title', '确认', {
      size: THEME.typography.title.sizeMax,
      width: 260,
      height: 36,
    });
    title.setPosition(0, 60, 0);
    panel.addChild(title);

    const msg = makeLabel('Message', '', {
      size: THEME.typography.body.sizeMax,
      color: THEME.text.secondary,
      width: 260,
      height: 60,
    });
    msg.setPosition(0, 10, 0);
    panel.addChild(msg);

    const modal = root.addComponent(ConfirmModal);
    modal.titleLabel = title.getComponent(Label);
    modal.messageLabel = msg.getComponent(Label);

    const cancel = makeButton('Cancel', '取消', {
      width: 120,
      height: 44,
      onClick: () => modal.onCancel(),
    });
    cancel.setPosition(-70, -60, 0);
    panel.addChild(cancel);

    const ok = makeButton('Confirm', '确定', {
      width: 120,
      height: 44,
      primary: true,
      onClick: () => modal.onConfirm(),
    });
    ok.setPosition(70, -60, 0);
    panel.addChild(ok);

    modal.cancelBtnLabel = cancel.getChildByName('Label')?.getComponent(Label) ?? null;
    modal.confirmBtnLabel = ok.getChildByName('Label')?.getComponent(Label) ?? null;

    root.active = false;
    return root;
  }
}
