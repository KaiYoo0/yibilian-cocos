/**
 * 拖拽松手后的路径校验（自原 H5 迁移）。
 */
import { posEquals } from '../core/geometry';
import type { CellPos } from '../core/types';

export function isPathPrefixOfSolution(
  path: readonly CellPos[],
  solution: readonly CellPos[],
): boolean {
  if (path.length > solution.length) {
    return false;
  }
  for (let i = 0; i < path.length; i += 1) {
    if (!posEquals(path[i], solution[i])) {
      return false;
    }
  }
  return true;
}
