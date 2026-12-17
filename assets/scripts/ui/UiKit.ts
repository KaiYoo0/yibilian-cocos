/**
 * 轻量 UI 节点工厂（颜色/字号/尺寸取自 theme tokens）。
 * 图标：Graphics 占位（不解析 SVG）；Logo 等静态图仍可由调用方用 Sprite。
 */
import {
  BlockInputEvents,
  Button,
  Color,
  Graphics,
  Label,
  Node,
  UIOpacity,
  UITransform,
  Widget,
} from 'cc';
import { getPlatform } from '../platform';
import { THEME } from '../theme/tokens';
import { makeIcon, type IconId } from './IconGfx';

function hex(c: string): Color {
  const h = c.replace('#', '');
  if (h.length !== 6) return Color.WHITE;
  return new Color(
    parseInt(h.slice(0, 2), 16),
    parseInt(h.slice(2, 4), 16),
    parseInt(h.slice(4, 6), 16),
    255,
  );
}

function rgba(input: string): Color {
  const m = input.match(
    /rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*([\d.]+))?\s*\)/,
  );
  if (!m) return hex(input);
  const a = m[4] !== undefined ? Math.round(Number(m[4]) * 255) : 255;
  return new Color(Number(m[1]), Number(m[2]), Number(m[3]), a);
}

export function makeNode(name: string, w = 0, h = 0): Node {
  const n = new Node(name);
  const ui = n.addComponent(UITransform);
  if (w > 0 || h > 0) ui.setContentSize(w, h);
  return n;
}

export function fillParent(node: Node): void {
  const w = node.getComponent(Widget) ?? node.addComponent(Widget);
  w.isAlignTop = w.isAlignBottom = w.isAlignLeft = w.isAlignRight = true;
  w.top = w.bottom = w.left = w.right = 0;
  w.alignMode = 2;
}

export function paintRect(node: Node, color: string, radius = 0): Graphics {
  const ui = node.getComponent(UITransform)!;
  const g = node.getComponent(Graphics) ?? node.addComponent(Graphics);
  g.clear();
  g.fillColor =
    color.startsWith('rgba') || color.startsWith('rgb') ? rgba(color) : hex(color);
  const w = ui.width;
  const h = ui.height;
  if (radius > 0) g.roundRect(-w / 2, -h / 2, w, h, radius);
  else g.rect(-w / 2, -h / 2, w, h);
  g.fill();
  return g;
}

export function makeLabel(
  name: string,
  text: string,
  opts?: {
    size?: number;
    color?: string;
    bold?: boolean;
    width?: number;
    height?: number;
    overflow?: number;
    /** 水平对齐；默认居中 */
    align?: number;
  },
): Node {
  const w = opts?.width ?? 200;
  const h = opts?.height ?? 40;
  const n = makeNode(name, w, h);
  const label = n.addComponent(Label);
  label.string = text;
  label.fontSize = opts?.size ?? THEME.typography.body.sizeMax;
  label.lineHeight = Math.round(label.fontSize * 1.35);
  label.color = hex(opts?.color ?? THEME.text.primary);
  label.horizontalAlign =
    opts?.align ?? Label.HorizontalAlign.CENTER;
  label.verticalAlign = Label.VerticalAlign.CENTER;
  // 指定宽度时锁定框宽，避免 NONE 把 UITransform 收成文字宽导致「居左」失效
  label.overflow =
    opts?.overflow !== undefined
      ? opts.overflow
      : opts?.width !== undefined
        ? Label.Overflow.CLAMP
        : Label.Overflow.NONE;
  const ui = n.getComponent(UITransform)!;
  ui.setContentSize(w, h);
  return n;
}

/**
 * 进度条填充：对齐 H5 linear-gradient(90deg, accent → bright) + 胶囊圆角。
 * 亮色只铺右侧且左端齐平，避免再画一颗「小胶囊」导致右侧发糊/错位。
 */
export function paintProgressFill(
  node: Node,
  width: number,
  height = 7,
): Graphics {
  const ui = node.getComponent(UITransform) ?? node.addComponent(UITransform);
  const w = Math.max(0, width);
  ui.setContentSize(w, height);
  const g = node.getComponent(Graphics) ?? node.addComponent(Graphics);
  g.clear();
  if (w <= 0) return g;
  const c0 = hex(THEME.color.accent);
  const c1 = hex(THEME.color.bright);
  const r = Math.min(height / 2, w / 2);

  // 整条橙底胶囊
  g.fillColor = c0;
  g.roundRect(-w / 2, -height / 2, w, height, r);
  g.fill();

  // 右侧亮色过渡：左直角贴合、右端随胶囊收圆
  if (w > r * 2) {
    const brightW = Math.min(w * 0.55, w - r);
    const x0 = w / 2 - brightW;
    g.fillColor = c1;
    if (brightW > r) {
      g.rect(x0, -height / 2, brightW - r, height);
      g.fill();
    }
    g.roundRect(w / 2 - height, -height / 2, height, height, r);
    g.fill();
  }
  return g;
}

export function makeButton(
  name: string,
  text: string,
  opts?: {
    width?: number;
    height?: number;
    primary?: boolean;
    /** 自定义底色（覆盖 primary / 默认次级底） */
    bg?: string;
    /** 自定义文字色 */
    color?: string;
    disabled?: boolean;
    icon?: IconId;
    iconSize?: number;
    onClick?: () => void;
    playClick?: boolean;
  },
): Node {
  const w = opts?.width ?? 200;
  const h = opts?.height ?? Math.max(RULESET_MIN_TOUCH, THEME.hud.topBarMinHeight);
  const n = makeNode(name, w, h);
  const bg =
    opts?.bg ??
    (opts?.primary ? THEME.color.accent : THEME.color.fillSecondary);
  paintRect(n, bg, THEME.radius.button);

  const textColor =
    opts?.color ??
    (opts?.primary ? THEME.hud.primaryText : THEME.text.primary);
  if (opts?.icon) {
    const iconSize = opts.iconSize ?? THEME.layout.iconSize;
    const row = makeNode('Row', w, h);
    n.addChild(row);
    const icon = makeIcon('Icon', opts.icon, iconSize, textColor);
    icon.setPosition(-(iconSize + THEME.space.xs), 0, 0);
    row.addChild(icon);
    const label = makeLabel('Label', text, {
      size: THEME.typography.button.size,
      color: textColor,
      width: w - iconSize - THEME.space.md,
      height: h,
    });
    label.setPosition(iconSize * 0.35, 0, 0);
    row.addChild(label);
  } else {
    const label = makeLabel('Label', text, {
      size: THEME.typography.button.size,
      color: textColor,
      width: w,
      height: h,
    });
    n.addChild(label);
  }

  const btn = n.addComponent(Button);
  btn.transition = Button.Transition.SCALE;
  btn.zoomScale = THEME.hud.pressScale;
  btn.interactable = opts?.disabled !== true;
  if (opts?.disabled) {
    const op = n.addComponent(UIOpacity);
    op.opacity = Math.round(THEME.hud.disabledOpacity * 255);
  }
  if (opts?.onClick && !opts?.disabled) {
    n.on(Button.EventType.CLICK, () => {
      if (opts.playClick !== false) getPlatform().audio.play('click');
      opts.onClick?.();
    });
  }
  return n;
}

/** 星级行：Graphics 星形占位 */
export function makeStarRow(
  name: string,
  filled: number,
  total = 3,
  starSize = THEME.layout.starSize,
): Node {
  const gap = THEME.space.xxs;
  const width = total * starSize + (total - 1) * gap;
  const row = makeNode(name, width, starSize);
  for (let i = 0; i < total; i += 1) {
    const id: IconId = i < filled ? 'star' : 'starEmpty';
    const s = makeIcon(`Star_${i}`, id, starSize);
    s.setPosition(-width / 2 + starSize / 2 + i * (starSize + gap), 0, 0);
    row.addChild(s);
  }
  return row;
}

const RULESET_MIN_TOUCH = 44;

export function makeOverlay(name = 'Overlay'): Node {
  const n = makeNode(name, 10, 10);
  fillParent(n);
  n.addComponent(BlockInputEvents);
  const g = n.addComponent(Graphics);
  g.fillColor = rgba(THEME.color.overlay);
  g.rect(-2000, -2000, 4000, 4000);
  g.fill();
  const opacity = n.addComponent(UIOpacity);
  opacity.opacity = 255;
  return n;
}

export { hex as colorFromHex, rgba as colorFromRgba };
export type { IconId };
export { makeIcon };
