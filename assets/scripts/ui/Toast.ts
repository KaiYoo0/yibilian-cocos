/**
 * Toast 轻提示（Prefab 根脚本 / 运行时工厂）。
 */
import { _decorator, Component, Label, Node, UIOpacity, tween } from 'cc';
import { THEME } from '../theme/tokens';
import { makeLabel, makeNode, paintRect } from './UiKit';

const { ccclass, property } = _decorator;

@ccclass('Toast')
export class Toast extends Component {
  @property(Label)
  messageLabel: Label | null = null;

  show(message: string, durationMs = 2000): void {
    if (this.messageLabel) this.messageLabel.string = message;
    this.node.active = true;
    let opacity = this.node.getComponent(UIOpacity);
    if (!opacity) opacity = this.node.addComponent(UIOpacity);
    opacity.opacity = 255;
    this.unscheduleAllCallbacks();
    this.scheduleOnce(() => {
      tween(opacity!)
        .to(0.2, { opacity: 0 })
        .call(() => {
          this.node.active = false;
        })
        .start();
    }, durationMs / 1000);
  }

  /** 运行时创建一个 Toast 节点 */
  static create(): Node {
    const root = makeNode('Toast', 280, 48);
    paintRect(root, THEME.color.panel, THEME.radius.md);
    const labelNode = makeLabel('Message', '', {
      size: THEME.typography.caption.sizeMax,
      color: THEME.text.primary,
      width: 260,
      height: 40,
    });
    root.addChild(labelNode);
    const toast = root.addComponent(Toast);
    toast.messageLabel = labelNode.getComponent(Label);
    root.active = false;
    return root;
  }
}
