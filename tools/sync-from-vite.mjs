/**
 * 从旧 Vite 工程同步 core / config / tokens / SaveStore / types（原样覆盖）。
 *
 * 用法（在 yibilian-cocos 根目录）:
 *   node tools/sync-from-vite.mjs [vite根目录]
 * 默认 vite 根目录为 ../HaMiDun
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const cocosRoot = path.resolve(__dirname, '..');
const viteRoot = path.resolve(
  process.argv[2] || path.join(cocosRoot, '..', 'HaMiDun'),
);

function copyFile(src, dest) {
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.copyFileSync(src, dest);
  console.log('copy', path.relative(viteRoot, src), '->', path.relative(cocosRoot, dest));
}

function copyDir(srcDir, destDir) {
  fs.mkdirSync(destDir, { recursive: true });
  for (const name of fs.readdirSync(srcDir)) {
    const s = path.join(srcDir, name);
    const d = path.join(destDir, name);
    if (fs.statSync(s).isDirectory()) copyDir(s, d);
    else if (name.endsWith('.ts')) copyFile(s, d);
  }
}

if (!fs.existsSync(path.join(viteRoot, 'src/core'))) {
  console.error('找不到 Vite 工程:', viteRoot);
  process.exit(1);
}

copyDir(path.join(viteRoot, 'src/core'), path.join(cocosRoot, 'assets/scripts/core'));
copyDir(path.join(viteRoot, 'src/config'), path.join(cocosRoot, 'assets/scripts/config'));
copyFile(
  path.join(viteRoot, 'src/view/themeSystem/tokens.ts'),
  path.join(cocosRoot, 'assets/scripts/theme/tokens.ts'),
);
copyFile(
  path.join(viteRoot, 'src/platform/types.ts'),
  path.join(cocosRoot, 'assets/scripts/platform/types.ts'),
);
copyFile(
  path.join(viteRoot, 'src/platform/save/SaveStore.ts'),
  path.join(cocosRoot, 'assets/scripts/platform/save/SaveStore.ts'),
);

// 多端适配需要的最小改动：扩展 PlatformId（不改 PlatformAdapter 字段）
const typesPath = path.join(cocosRoot, 'assets/scripts/platform/types.ts');
let typesSrc = fs.readFileSync(typesPath, 'utf8');
typesSrc = typesSrc.replace(
  /export type PlatformId = 'h5';/,
  "export type PlatformId = 'h5' | 'wechat' | 'douyin';",
);
typesSrc = typesSrc.replace(
  /\/\*\* 运行时平台标识（本期仅 H5） \*\//,
  '/** 运行时平台标识：H5 预览 / 微信小游戏 / 抖音小游戏 */',
);
fs.writeFileSync(typesPath, typesSrc);

console.log('\n同步完成（已自动扩展 PlatformId）。');
console.log('关卡校验请在 Vite 工程执行: npm test / npm run validate:levels');
