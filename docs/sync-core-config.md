# core / config 修改与同步说明

## 原则

- **禁止**在 Cocos 工程内直接改 `assets/scripts/core/**`、`assets/scripts/config/**` 的算法与关卡数据。
- 玩法、关卡、单测一律在旧 Vite 工程 `HaMiDun` 完成。
- 验证通过后再同步到本工程。

## 推荐流程

1. 在 `HaMiDun` 修改 `src/core` 或 `src/config`（含新增关卡）。
2. 执行：

```bash
cd HaMiDun
npm test
npm run validate:levels
```

3. 同步到 Cocos：

```bash
cd ../yibilian-cocos
node tools/sync-from-vite.mjs
```

4. 在 Cocos 浏览器预览冒烟：进新关、通关、存档。

## 同步覆盖范围

| 源（Vite） | 目标（Cocos） |
|------------|----------------|
| `src/core/**` | `assets/scripts/core/**` |
| `src/config/**` | `assets/scripts/config/**` |
| `src/view/themeSystem/tokens.ts` | `assets/scripts/theme/tokens.ts` |
| `src/platform/types.ts` | `assets/scripts/platform/types.ts` |
| `src/platform/save/SaveStore.ts` | `assets/scripts/platform/save/SaveStore.ts` |

同步后脚本会把 `PlatformId` 自动扩展为 `'h5' | 'wechat' | 'douyin'`，**不修改** `PlatformAdapter` 接口字段。

## 不要同步的内容

- `src/view/pages/**`、`BoardView`、DOM 输入、`index.html`、`main.ts` 等 H5 UI（已由 Cocos 场景替代）。
- Vitest 测试目录（留在 Vite 工程）。
