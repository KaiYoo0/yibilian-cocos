# 导入、构建操作步骤

## 环境

- Cocos Creator **3.8.8**（与 `package.json` → `creator.version` 对齐；本机已装此版本）
- 微信开发者工具（构建微信包后使用）
- 抖音开发者工具（构建字节包后使用）

## 导入工程

1. 打开 Cocos Dashboard → **添加** / **导入项目**。
2. 选择目录：`yibilian-cocos`（与旧 Vite 工程 `HaMiDun` 并列）。
3. 用 3.8.3 打开；等待 `library` 编译完成。
4. **项目 → 项目设置 → 通用**：
   - 设计分辨率：720 × 1280（竖屏，适配宽度）
   - 启动场景：`HomeScene`
5. 资源管理器确认存在：
   - `assets/scenes/HomeScene.scene`
   - `assets/scenes/MapScene.scene`
   - `assets/scenes/MatchScene.scene`
   - `assets/scripts/core`、`config`、`platform`、`game`、`ui`、`scenes`

## 浏览器预览

1. 工具栏选择预览平台为浏览器，点击 **预览**。
2. 预期流程：
   - Home：进度、继续游戏、设置、选择关卡
   - Map：滚动浏览 55 关，锁定/星级正确
   - Match：拖拽连线、沿路回退、重置、提示、通关评星与存档

## 构建微信小游戏

1. **项目 → 构建发布**。
2. 发布平台：**微信小游戏**。
3. 构建路径：`build/wechatgame`（可自定义，验收按此路径）。
4. 勾选生成 Source Map（可选，便于调试）。
5. 点击 **构建**。
6. 用微信开发者工具 → 导入 → 目录选 `build/wechatgame` → 模式选小游戏。
7. 确认目录内有：`game.js`、`game.json`、`project.config.json`。
8. 模拟器运行，控制台应无红色报错。

替换广告位：`assets/scripts/platform/adIds.ts` → `PLATFORM_AD_IDS.wechat.hint`。

## 构建字节跳动小游戏

1. 构建发布 → 平台：**字节跳动小游戏**。
2. 构建路径：`build/bytedance-mini-game`。
3. 构建完成后，抖音开发者工具导入该目录。
4. 模拟器运行，控制台应无红色报错。

替换广告位：`adIds.ts` → `PLATFORM_AD_IDS.douyin.hint`。

## 常见问题

| 现象 | 处理 |
|------|------|
| 场景空白 | 检查 Canvas 是否挂载对应 Scene 脚本 |
| 找不到模块 | 菜单 **开发者 → 重新编译脚本** |
| 存档丢失 | 确认键名 `yibilian:save`；清缓存会重置进度 |
| 广告无效 | H5 为模拟；真机需配置真实 adUnitId |
