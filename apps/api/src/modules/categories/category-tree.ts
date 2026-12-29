import type { CategoryRow } from './category.repository.js';

export interface CategoryNode {
  id: string;
  name: string;
  /** Names from the top level down to this category. */
  path: string[];
  children: CategoryNode[];
}

/** Builds the whole tree from one flat list, to any depth. */
export function buildCategoryTree(rows: CategoryRow[]): {
  roots: CategoryNode[];
  byId: Map<string, CategoryNode>;
} {
  const childrenOf = new Map<string | null, CategoryRow[]>();
  for (const row of rows) {
    const siblings = childrenOf.get(row.parentId);
    if (siblings) siblings.push(row);
    else childrenOf.set(row.parentId, [row]);
  }

  const byId = new Map<string, CategoryNode>();
  const toNode = (row: CategoryRow, parentPath: string[]): CategoryNode => {
    const node: CategoryNode = {
      id: row.id,
      name: row.name,
      path: [...parentPath, row.name],
      children: [],
    };
    byId.set(node.id, node);
    return node;
  };

  // A work list instead of recursion, so very deep trees cannot overflow the call stack.
  const roots = (childrenOf.get(null) ?? []).map((row) => toNode(row, []));
  const pending = [...roots];
  for (let node = pending.pop(); node; node = pending.pop()) {
    const { path } = node;
    node.children = (childrenOf.get(node.id) ?? []).map((row) => toNode(row, path));
    pending.push(...node.children);
  }
  return { roots, byId };
}
