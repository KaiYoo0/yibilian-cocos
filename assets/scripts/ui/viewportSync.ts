/**
 * FIXED_WIDTH 下可见高度随屏比变化，但场景里 Canvas 仍停在设计坐标
 * (designW/2, designH/2)，Camera.orthoHeight 也常仍是 designH/2。
 *
 * 此时 getUILocation 以可见区左下为 (0,0)，而 UI 世界坐标以设计画布左下为 (0,0)，
 * 纵向差 (visH - designH) / 2 → 微信高屏「画在上面、点在下面」。
 *
 * 每次分辨率变化后：把 Canvas 移到可见中心、尺寸拉满可见区，并同步正交相机。
 */
import { Camera, Canvas, director, Node, UITransform, view } from 'cc';

function findCanvasNode(root: Node): Node | null {
  if (root.name === 'Canvas' || root.getComponent(Canvas)) return root;
  for (const child of root.children) {
    const found = findCanvasNode(child);
    if (found) return found;
  }
  return null;
}

/** 将 UI 相机与 Canvas 尺寸/位置对齐到当前可见分辨率 */
export function syncViewportToVisibleSize(): void {
  const vis = view.getVisibleSize();
  if (vis.width <= 0 || vis.height <= 0) return;

  const scene = director.getScene();
  if (!scene) return;

  const canvasNode = findCanvasNode(scene);
  if (!canvasNode) return;

  // 关键：可见区中心 = Canvas 世界坐标中心，左下角世界 (0,0) 对齐 getUILocation
  const cx = vis.width / 2;
  const cy = vis.height / 2;
  canvasNode.setPosition(cx, cy, 0);

  const canvasUI =
    canvasNode.getComponent(UITransform) ?? canvasNode.addComponent(UITransform);
  canvasUI.setContentSize(vis.width, vis.height);
  canvasUI.setAnchorPoint(0.5, 0.5);

  const canvas = canvasNode.getComponent(Canvas);
  let cam: Camera | null = canvas?.cameraComponent ?? null;
  if (!cam) {
    cam = canvasNode.getComponentInChildren(Camera);
  }
  if (cam) {
    cam.orthoHeight = vis.height / 2;
    // 与 Canvas._onResizeCamera 一致：相机跟 Canvas 世界位置
    const wp = canvasNode.worldPosition;
    cam.node.setWorldPosition(wp.x, wp.y, 1000);
  }

  const uiRoot = canvasNode.getChildByName('UIRoot');
  if (uiRoot) {
    const ui =
      uiRoot.getComponent(UITransform) ?? uiRoot.addComponent(UITransform);
    ui.setContentSize(vis.width, vis.height);
  }

  console.log(
    `[调试] 视口同步 · vis=${vis.width.toFixed(0)}×${vis.height.toFixed(0)} canvas@(${cx.toFixed(1)},${cy.toFixed(1)}) orthoH=${(vis.height / 2).toFixed(1)}`,
  );
}
