# 一步到位（yibilian）— Cocos Creator 3.8.8

哈密顿路径解谜，自 Vite+TS H5 迁移的 **Cocos 2D TypeScript** 工程。  
玩法核心 `assets/scripts/core`、关卡 `assets/scripts/config` **与旧工程保持原样**；单元测试仍在旧 Vite 仓库执行。

旧 Vite 工程路径（本机默认）：`../HaMiDun`

> 本机 Dashboard 已装 **Creator 3.8.8**（`package.json` 已对齐）。3.8.x 内可互通；若必须用 3.8.3，需在 Dashboard 安装该版本。

---

## 目录结构

```
yibilian-cocos/
├── assets/
│   ├── scenes/           # HomeScene / MapScene / MatchScene
│   ├── prefabs/          # 弹窗 Prefab 说明（默认可由代码工厂创建）
│   └── scripts/
│       ├── core/         # 【原样】玩法算法
│       ├── config/       # 【原样】55 关 + ruleset + ads
│       ├── theme/        # tokens.ts（视觉 Token）
│       ├── platform/     # H5 / 微信 / 抖音适配 + SaveStore
│       ├── game/         # GameManager / BoardRenderer / GameInput
│       ├── ui/           # ResultModal / AdModal / Toast / ConfirmModal
│       └── scenes/       # 场景控制器
├── build-templates/      # 微信 / 抖音 game.json 模板
├── tools/
│   ├── sync-from-vite.mjs
│   └── gen-scenes.mjs
└── docs/                 # 构建步骤与验收清单
```

---

## 1. 导入与预览

1. 确认已安装 **Cocos Creator 3.8.8**（与 `package.json` → `creator.version` 一致）。
2. 仪表盘 → **导入** → 选择本目录 `yibilian-cocos`。
3. 首次打开会生成 `library/`、`temp/`（已 gitignore）。
4. 确认启动场景为 **HomeScene**（项目设置 → 启动场景；UUID 已写入 `settings/v2/packages/project.json`）。
5. 点击编辑器上方 **预览（浏览器）**：应进入首页 → 选关 / 继续游戏 → 对局拖拽。

若场景脚本未挂上：打开对应 `.scene`，在 Canvas 上添加 `HomeScene` / `MapScene` / `MatchScene` 组件。

---

## 2. 构建小游戏

### 微信小游戏

1. 菜单 **项目 → 构建发布**。
2. 发布平台选 **微信小游戏**。
3. 构建路径建议：`build/wechatgame`。
4. 构建完成后，用**微信开发者工具**导入该目录（小游戏模式）。
5. 产物应含 `game.js`、`game.json`、`project.config.json`。

广告位：改 `assets/scripts/platform/adIds.ts` 中 `wechat.hint`。

### 字节跳动小游戏（抖音）

1. 构建发布 → 平台选 **字节跳动小游戏**（或 Byedance Mini Game）。
2. 构建路径建议：`build/bytedance-mini-game`。
3. 用**抖音开发者工具**导入该目录。
4. 广告位：改 `adIds.ts` 中 `douyin.hint`。

`build-templates/` 下模板会在对应平台构建时合并竖屏等配置。

---

## 3. 与旧 Vite 工程的协作

| 工作 | 在哪做 |
|------|--------|
| 改玩法算法、关卡数据、跑 `npm test` / `validate:levels` | **旧 Vite：`HaMiDun`** |
| 改 UI / 平台适配 / 场景 | **本 Cocos 工程** |

同步 core/config/tokens/SaveStore/types：

```bash
# 在 yibilian-cocos 根目录
node tools/sync-from-vite.mjs
# 或指定 Vite 路径
node tools/sync-from-vite.mjs "D:/skl/AI编程/HaMiDun"
```

同步脚本会原样覆盖上述文件，并**自动扩展** `PlatformId` 为 `'h5' | 'wechat' | 'douyin'`（不改 `PlatformAdapter` 字段）。

---

## 4. 平台能力

- 业务只 `import` `platform` 出口，禁止直接写 `wx` / `tt`。
- 识别顺序：`tt` → `wx` → H5。
- 存档键：`yibilian:save`（`SaveStore` 原样复用，含损坏恢复）。
- H5 预览：广告为模拟 `completed` 回调；微信/抖音走原生激励视频。

---

## 5. 更多文档

- [导入构建步骤（详细）](docs/build-guide.md)
- [真机验证检查清单](docs/device-checklist.md)
- [core/config 同步说明](docs/sync-core-config.md)
