// Isometric math utilities
// World grid (col, row) → screen (x, y)
// Standard 2:1 isometric projection

export const TILE_W = 64;   // tile width in pixels (full diamond width)
export const TILE_H = 32;   // tile height in pixels (half of width)

/** Convert grid coordinates to screen position (top of tile) */
export function toScreen(col: number, row: number): { x: number; y: number } {
  return {
    x: (col - row) * (TILE_W / 2),
    y: (col + row) * (TILE_H / 2),
  };
}

/** Convert screen position to nearest grid cell */
export function toGrid(sx: number, sy: number): { col: number; row: number } {
  const col = Math.round(sx / TILE_W + sy / TILE_H) / 1;
  const row = Math.round(sy / TILE_H - sx / TILE_W) / 1;
  // more precise formula:
  const c = (sx / (TILE_W / 2) + sy / (TILE_H / 2)) / 2;
  const r = (sy / (TILE_H / 2) - sx / (TILE_W / 2)) / 2;
  return { col: Math.round(c), row: Math.round(r) };
}

/** Manhattan distance on grid */
export function gridDist(
  ax: number, ay: number,
  bx: number, by: number,
): number {
  return Math.abs(ax - bx) + Math.abs(ay - by);
}

/** Simple A* path on a walkability grid.
 *  Returns array of [col, row] steps including start and end.
 */
export function findPath(
  startCol: number, startRow: number,
  endCol: number, endRow: number,
  walkable: (col: number, row: number) => boolean,
  maxSteps = 60,
): Array<[number, number]> {
  type Node = { col: number; row: number; g: number; f: number; parent: Node | null };

  const key = (c: number, r: number) => `${c},${r}`;
  const open: Map<string, Node> = new Map();
  const closed = new Set<string>();

  const h = (c: number, r: number) => gridDist(c, r, endCol, endRow);
  const start: Node = { col: startCol, row: startRow, g: 0, f: h(startCol, startRow), parent: null };
  open.set(key(startCol, startRow), start);

  const dirs = [[0, 1], [1, 0], [0, -1], [-1, 0], [1, 1], [-1, -1], [1, -1], [-1, 1]];

  let steps = 0;
  while (open.size > 0 && steps++ < maxSteps) {
    // pick lowest f
    let current: Node | null = null;
    for (const n of open.values()) {
      if (!current || n.f < current.f) current = n;
    }
    if (!current) break;

    if (current.col === endCol && current.row === endRow) {
      const path: Array<[number, number]> = [];
      let n: Node | null = current;
      while (n) { path.unshift([n.col, n.row]); n = n.parent; }
      return path;
    }

    open.delete(key(current.col, current.row));
    closed.add(key(current.col, current.row));

    for (const [dc, dr] of dirs) {
      const nc = current.col + dc;
      const nr = current.row + dr;
      const k = key(nc, nr);
      if (closed.has(k)) continue;
      if (!walkable(nc, nr) && !(nc === endCol && nr === endRow)) continue;
      const g = current.g + 1;
      const existing = open.get(k);
      if (!existing || g < existing.g) {
        const node: Node = { col: nc, row: nr, g, f: g + h(nc, nr), parent: current };
        open.set(k, node);
      }
    }
  }

  // fallback: straight line
  return [[startCol, startRow], [endCol, endRow]];
}
