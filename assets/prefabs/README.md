# 弹窗 Prefab

对局场景 `MatchScene` 会在运行时通过下列工厂方法实例化弹窗节点（等价于动态加载 Prefab）：

| 工厂 | 脚本 | 用途 |
|------|------|------|
| `ResultModal.create()` | `ui/ResultModal.ts` | 通关结算 |
| `AdModal.create()` | `ui/AdModal.ts` | 激励广告确认 |
| `Toast.create()` | `ui/Toast.ts` | 轻提示 |
| `ConfirmModal.create()` | `ui/ConfirmModal.ts` | 确认框 |

## 可选：在编辑器固化为 Prefab

1. 浏览器预览进入 `MatchScene`（或临时在空场景调用 `ResultModal.create()` 挂到 Canvas）。
2. 在层级管理器选中对应节点 → 拖入 `assets/prefabs/` 生成 `.prefab`。
3. 之后可改为 `resources.load('prefabs/ResultModal', Prefab)` + `instantiate`。

当前工程默认走代码工厂，保证克隆仓库后无需手工做 Prefab 也能完整可玩。
