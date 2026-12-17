/**
 * 各端激励广告位 ID（不进 config，避免改动原 ads.ts）。
 * 上线前请替换为真实广告位。
 */
export const PLATFORM_AD_IDS = {
  wechat: {
    hint: 'adunit-wechat-hint-placeholder',
  },
  douyin: {
    hint: 'adunit-douyin-hint-placeholder',
  },
  h5: {
    hint: 'placeholder',
  },
} as const;
