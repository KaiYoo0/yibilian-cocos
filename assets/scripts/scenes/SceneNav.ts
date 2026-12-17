/**
 * 页面跳转：由 AppRoot 注册处理器，避免 director.loadScene 丢脚本。
 */
export type PageId = 'home' | 'map' | 'match';

type NavHandler = (page: PageId, levelId?: string) => void;

let handler: NavHandler | null = null;
let pendingLevelId = '1';

export function setNavHandler(fn: NavHandler | null): void {
  handler = fn;
}

export function setPendingLevelId(id: string): void {
  pendingLevelId = id || '1';
}

export function takePendingLevelId(): string {
  return pendingLevelId;
}

export function goHome(): void {
  handler?.('home');
}

export function goMap(): void {
  handler?.('map');
}

export function goMatch(levelId: string): void {
  setPendingLevelId(levelId);
  handler?.('match', levelId);
}
