import * as PIXI from 'pixi.js';
import { TILE_W, TILE_H, toScreen } from './isoMath';

// ─── Color palette ───────────────────────────────────────────────────────────
const C = {
  floorBase:   0x0d1a2e,
  floorLine:   0x1a2840,
  floorAccent: 0x0f2040,
  wall:        0x0a1628,
  wallTop:     0x132038,
  wallEdge:    0x1e3050,
  deskTop:     0x12304a,
  deskFront:   0x0d2035,
  deskEdge:    0x1a4060,
  deskScreen:  0x00d4ff,
  chairSeat:   0x1a2840,
  chairBack:   0x0f2030,
  chairLeg:    0x0a1828,
  windowGlass: 0x003366,
  windowFrame: 0x1a3050,
  doorFrame:   0x1a3050,
  doorWood:    0x0a1f35,
  plantBody:   0x003322,
  plantLeaf:   0x00ff88,
  signBg:      0x001433,
  signText:    0x00d4ff,
  meeting:     0x060d1f,
  meetTable:   0x0f2540,
  rug:         0x0a1833,
  rugLine:     0x0d2040,
  lamp:        0x00d4ff,
  neon:        0x00ff88,
};

// ─── Helpers ─────────────────────────────────────────────────────────────────

function isoTile(g: PIXI.Graphics, col: number, row: number, fillColor: number, alpha = 1) {
  const { x, y } = toScreen(col, row);
  const hw = TILE_W / 2;
  const hh = TILE_H / 2;
  g.beginFill(fillColor, alpha);
  g.moveTo(x, y - hh);
  g.lineTo(x + hw, y);
  g.lineTo(x, y + hh);
  g.lineTo(x - hw, y);
  g.closePath();
  g.endFill();
}

function isoBlock(
  g: PIXI.Graphics,
  col: number, row: number,
  height: number,           // in pixels
  topColor: number,
  leftColor: number,
  rightColor: number,
) {
  const { x, y } = toScreen(col, row);
  const hw = TILE_W / 2;
  const hh = TILE_H / 2;
  const h = height;

  // Top face
  g.beginFill(topColor);
  g.moveTo(x,      y - h - hh);
  g.lineTo(x + hw, y - h);
  g.lineTo(x,      y - h + hh);
  g.lineTo(x - hw, y - h);
  g.closePath();
  g.endFill();

  // Left face
  g.beginFill(leftColor);
  g.moveTo(x - hw, y - h);
  g.lineTo(x,      y - h + hh);
  g.lineTo(x,      y + hh);
  g.lineTo(x - hw, y);
  g.closePath();
  g.endFill();

  // Right face
  g.beginFill(rightColor);
  g.moveTo(x + hw, y - h);
  g.lineTo(x,      y - h + hh);
  g.lineTo(x,      y + hh);
  g.lineTo(x + hw, y);
  g.closePath();
  g.endFill();
}

// ─── Floor ───────────────────────────────────────────────────────────────────

export function drawFloor(layer: PIXI.Container, cols: number, rows: number) {
  const g = new PIXI.Graphics();

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const even = (c + r) % 2 === 0;
      isoTile(g, c, r, even ? C.floorBase : C.floorAccent);
    }
  }

  // Grid lines
  g.lineStyle(0.5, C.floorLine, 0.4);
  for (let r = 0; r <= rows; r++) {
    const a = toScreen(0, r);
    const b = toScreen(cols, r);
    g.moveTo(a.x, a.y);
    g.lineTo(b.x, b.y);
  }
  for (let c = 0; c <= cols; c++) {
    const a = toScreen(c, 0);
    const b = toScreen(c, rows);
    g.moveTo(a.x, a.y);
    g.lineTo(b.x, b.y);
  }

  layer.addChild(g);
}

// ─── Rug / zone marker ───────────────────────────────────────────────────────

export function drawRug(layer: PIXI.Container, col: number, row: number, w: number, h: number) {
  const g = new PIXI.Graphics();
  for (let r = row; r < row + h; r++) {
    for (let c = col; c < col + w; c++) {
      isoTile(g, c, r, C.rug, 0.85);
    }
  }
  // Border lines
  g.lineStyle(1, C.rugLine, 0.8);
  const tl = toScreen(col, row);
  const tr = toScreen(col + w, row);
  const br = toScreen(col + w, row + h);
  const bl = toScreen(col, row + h);
  g.moveTo(tl.x, tl.y - TILE_H / 2);
  g.lineTo(tr.x, tr.y - TILE_H / 2);
  g.lineTo(br.x, br.y - TILE_H / 2);
  g.lineTo(bl.x, bl.y - TILE_H / 2);
  g.closePath();
  layer.addChild(g);
}

// ─── Wall ────────────────────────────────────────────────────────────────────

export function drawWall(layer: PIXI.Container, col: number, row: number, side: 'left' | 'right' | 'both' = 'both') {
  const g = new PIXI.Graphics();
  const wallH = 48;
  const rightCol = C.wall + 0x050a10;
  isoBlock(g, col, row, wallH, C.wallTop, C.wall, rightCol);

  // Neon edge glow
  const { x, y } = toScreen(col, row);
  const hw = TILE_W / 2;
  const hh = TILE_H / 2;
  g.lineStyle(1, C.wallEdge, 0.6);
  // top edge
  g.moveTo(x, y - wallH - hh);
  g.lineTo(x + hw, y - wallH);
  g.moveTo(x, y - wallH - hh);
  g.lineTo(x - hw, y - wallH);

  layer.addChild(g);
}

// ─── Low partition / divider ─────────────────────────────────────────────────

export function drawPartition(layer: PIXI.Container, col: number, row: number, dir: 'h' | 'v' = 'h') {
  const g = new PIXI.Graphics();
  const partH = 24;
  isoBlock(g, col, row, partH, C.wallTop, 0x0c1e30, 0x0a1828);
  layer.addChild(g);
}

// ─── Door opening ────────────────────────────────────────────────────────────

export function drawDoor(layer: PIXI.Container, col: number, row: number) {
  const g = new PIXI.Graphics();
  const { x, y } = toScreen(col, row);
  const hw = TILE_W / 2;
  const hh = TILE_H / 2;
  const dH = 40;

  // Frame left side
  g.beginFill(C.doorFrame);
  g.drawRect(x - hw, y - dH, 4, dH);
  g.endFill();

  // Frame right side
  g.beginFill(C.doorFrame);
  g.drawRect(x + hw - 4, y - dH, 4, dH);
  g.endFill();

  // Door panel (slightly open)
  g.beginFill(C.doorWood, 0.7);
  g.moveTo(x - hw + 4, y - dH);
  g.lineTo(x - hw + 4 + 24, y - dH - 4);
  g.lineTo(x - hw + 4 + 24, y - 4);
  g.lineTo(x - hw + 4, y);
  g.closePath();
  g.endFill();

  // Neon strip above door
  g.lineStyle(1, C.neon, 0.7);
  g.moveTo(x - hw + 4, y - dH);
  g.lineTo(x + hw - 4, y - dH);

  layer.addChild(g);
}

// ─── Desk ────────────────────────────────────────────────────────────────────

export function drawDesk(layer: PIXI.Container, col: number, row: number, facing: 'left' | 'right' = 'right') {
  const g = new PIXI.Graphics();
  const { x, y } = toScreen(col, row);
  const hw = TILE_W / 2;
  const hh = TILE_H / 2;
  const deskH = 14;

  // Desk surface
  isoBlock(g, col, row, deskH, C.deskTop, C.deskFront, C.deskEdge);

  // Monitor on desk
  const mx = facing === 'right' ? x + 6 : x - 6;
  const myBase = y - deskH - hh / 2;

  // Monitor stand
  g.beginFill(0x0a1828);
  g.drawRect(mx - 2, myBase - 16, 4, 14);
  g.endFill();

  // Monitor base
  g.beginFill(0x0a1828);
  g.drawRect(mx - 6, myBase - 2, 12, 3);
  g.endFill();

  // Monitor screen
  g.beginFill(C.deskScreen, 0.15);
  g.lineStyle(1, C.deskScreen, 0.9);
  g.drawRoundedRect(mx - 11, myBase - 28, 22, 15, 2);
  g.endFill();

  // Screen glow lines
  g.lineStyle(0.5, C.deskScreen, 0.35);
  g.moveTo(mx - 8, myBase - 24);
  g.lineTo(mx + 6, myBase - 24);
  g.moveTo(mx - 8, myBase - 21);
  g.lineTo(mx + 2, myBase - 21);

  layer.addChild(g);
}

// ─── Chair ───────────────────────────────────────────────────────────────────

export function drawChair(layer: PIXI.Container, col: number, row: number) {
  const g = new PIXI.Graphics();
  const { x, y } = toScreen(col, row);
  const hh = TILE_H / 2;
  const chairH = 10;

  isoBlock(g, col, row, chairH, C.chairSeat, C.chairBack, 0x0d1e30);

  // Backrest
  g.beginFill(C.chairBack);
  g.drawRoundedRect(x - 9, y - chairH - hh - 12, 18, 12, 2);
  g.endFill();

  layer.addChild(g);
}

// ─── Meeting table (larger, 2x2) ─────────────────────────────────────────────

export function drawMeetingTable(layer: PIXI.Container, col: number, row: number) {
  const g = new PIXI.Graphics();

  // 2x2 table top
  for (let dc = 0; dc < 2; dc++) {
    for (let dr = 0; dr < 2; dr++) {
      isoBlock(g, col + dc, row + dr, 14, C.meetTable, 0x0c2035, 0x0a1a2a);
    }
  }

  layer.addChild(g);
}

// ─── Plant ───────────────────────────────────────────────────────────────────

export function drawPlant(layer: PIXI.Container, col: number, row: number) {
  const g = new PIXI.Graphics();
  const { x, y } = toScreen(col, row);
  const hh = TILE_H / 2;

  // Pot
  isoBlock(g, col, row, 10, 0x0a1828, 0x081220, 0x061018);

  // Leaves (3 circles staggered)
  const leafData: [number, number, number][] = [
    [x, y - hh - 18, 10],
    [x - 8, y - hh - 24, 8],
    [x + 7, y - hh - 22, 7],
  ];
  for (const [lx, ly, lr] of leafData) {
    g.beginFill(C.plantBody, 0.9);
    g.drawCircle(lx, ly, lr);
    g.endFill();
    g.beginFill(C.plantLeaf, 0.6);
    g.drawCircle(lx, ly, lr - 3);
    g.endFill();
  }

  layer.addChild(g);
}

// ─── Sector sign / nameplate ─────────────────────────────────────────────────

export function drawSign(layer: PIXI.Container, col: number, row: number, label: string, color = C.signText) {
  const g = new PIXI.Graphics();
  const { x, y } = toScreen(col, row);
  const hh = TILE_H / 2;

  // Pole
  g.beginFill(0x0d1e30);
  g.drawRect(x - 1, y - hh - 30, 2, 26);
  g.endFill();

  // Sign background
  g.beginFill(C.signBg);
  g.lineStyle(1, color, 0.8);
  g.drawRoundedRect(x - 22, y - hh - 48, 44, 18, 3);
  g.endFill();

  layer.addChild(g);

  // Label text
  const style = new PIXI.TextStyle({
    fontFamily: 'JetBrains Mono, monospace',
    fontSize: 7,
    fill: color,
    align: 'center',
    fontWeight: 'bold',
  });
  const txt = new PIXI.Text(label.toUpperCase(), style);
  txt.anchor.set(0.5);
  txt.x = x;
  txt.y = y - hh - 39;
  layer.addChild(txt);
}

// ─── Floor lamp ──────────────────────────────────────────────────────────────

export function drawLamp(layer: PIXI.Container, col: number, row: number) {
  const g = new PIXI.Graphics();
  const { x, y } = toScreen(col, row);
  const hh = TILE_H / 2;

  // Base
  g.beginFill(0x0a1828);
  g.drawEllipse(x, y, 6, 3);
  g.endFill();

  // Pole
  g.beginFill(0x0d2035);
  g.drawRect(x - 1, y - hh - 32, 2, 30);
  g.endFill();

  // Lamp head
  g.beginFill(C.lamp, 0.9);
  g.drawEllipse(x, y - hh - 32, 8, 4);
  g.endFill();

  // Glow radial
  const glow = new PIXI.Graphics();
  glow.beginFill(C.lamp, 0.06);
  glow.drawCircle(x, y - hh - 30, 28);
  glow.endFill();
  layer.addChild(glow);

  layer.addChild(g);
}

// ─── Window (in wall) ────────────────────────────────────────────────────────

export function drawWindow(layer: PIXI.Container, col: number, row: number) {
  const g = new PIXI.Graphics();
  const { x, y } = toScreen(col, row);

  // Reuse wall underneath
  drawWall(layer, col, row);

  // Window inset
  g.beginFill(C.windowGlass, 0.5);
  g.lineStyle(1, C.windowFrame, 0.9);
  g.drawRoundedRect(x - 14, y - 52, 28, 18, 2);
  g.endFill();

  // Cross bars
  g.lineStyle(0.5, C.windowFrame, 0.5);
  g.moveTo(x, y - 52);
  g.lineTo(x, y - 34);
  g.moveTo(x - 14, y - 43);
  g.lineTo(x + 14, y - 43);

  layer.addChild(g);
}
