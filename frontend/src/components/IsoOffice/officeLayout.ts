/**
 * Office layout definition.
 * Returns metadata about rooms, desks, walkable tiles and
 * functions to build all PIXI geometry layers.
 */
import * as PIXI from 'pixi.js';
import {
  drawFloor, drawWall, drawDesk, drawChair, drawPlant,
  drawSign, drawLamp, drawMeetingTable, drawRug, drawDoor, drawWindow,
  drawPartition,
} from './isoTiles';
import { toScreen } from './isoMath';

export const MAP_COLS = 22;
export const MAP_ROWS = 22;

// ─── Walkability map (true = walkable) ───────────────────────────────────────

const WALK = Array.from({ length: MAP_ROWS }, () =>
  Array.from({ length: MAP_COLS }, () => true),
);

function block(col: number, row: number, w = 1, h = 1) {
  for (let r = row; r < row + h; r++)
    for (let c = col; c < col + w; c++)
      if (r >= 0 && r < MAP_ROWS && c >= 0 && c < MAP_COLS)
        WALK[r][c] = false;
}

// ─── Named desk seats (agent spawn/work positions) ────────────────────────────

export interface DeskSeat {
  col: number;
  row: number;
  dept: string;
  chairCol: number;
  chairRow: number;
}

export const DESK_SEATS: DeskSeat[] = [
  // Executive room (top-left area)
  { col: 2, row: 2, dept: 'Executive', chairCol: 2, chairRow: 3 },

  // Comercial (top-right)
  { col: 7, row: 2, dept: 'Comercial', chairCol: 7, chairRow: 3 },
  { col: 9, row: 2, dept: 'Comercial', chairCol: 9, chairRow: 3 },

  // Financeiro (mid-right)
  { col: 7, row: 7, dept: 'Financeiro', chairCol: 7, chairRow: 8 },
  { col: 9, row: 7, dept: 'Financeiro', chairCol: 9, chairRow: 8 },

  // Suporte (mid-left)
  { col: 2, row: 8, dept: 'Suporte', chairCol: 2, chairRow: 9 },
  { col: 4, row: 8, dept: 'Suporte', chairCol: 4, chairRow: 9 },

  // Marketing (bottom-left)
  { col: 2, row: 14, dept: 'Marketing', chairCol: 2, chairRow: 15 },

  // Operações (bottom-center)
  { col: 7, row: 14, dept: 'Operações', chairCol: 7, chairRow: 15 },

  // Dev (bottom-right)
  { col: 13, row: 14, dept: 'Dev', chairCol: 13, chairRow: 15 },
  { col: 15, row: 14, dept: 'Dev', chairCol: 15, chairRow: 15 },
];

// Meeting room seats
export const MEETING_SEATS: Array<[number, number]> = [
  [12, 2], [13, 2], [12, 4], [13, 4],
];

// Human manager desk (for approval requests)
export const MANAGER_DESK = { col: 17, row: 10 };

// ─── Build the physical office in layers ─────────────────────────────────────

export function buildOffice(stage: PIXI.Container): {
  floorLayer: PIXI.Container;
  objectLayer: PIXI.Container;
  charLayer: PIXI.Container;
  uiLayer: PIXI.Container;
  walkable: (col: number, row: number) => boolean;
} {
  // ── Layers (order = depth sort) ──────────────────────────────────────────
  const floorLayer  = new PIXI.Container();
  const objectLayer = new PIXI.Container();
  const charLayer   = new PIXI.Container();
  const uiLayer     = new PIXI.Container();

  stage.addChild(floorLayer);
  stage.addChild(objectLayer);
  stage.addChild(charLayer);
  stage.addChild(uiLayer);

  // ── Floor ────────────────────────────────────────────────────────────────
  drawFloor(floorLayer, MAP_COLS, MAP_ROWS);

  // ── Outer walls ──────────────────────────────────────────────────────────
  for (let c = 0; c < MAP_COLS; c++) {
    drawWall(objectLayer, c, 0);
    drawWall(objectLayer, c, MAP_ROWS - 1);
    block(c, 0); block(c, MAP_ROWS - 1);
  }
  for (let r = 1; r < MAP_ROWS - 1; r++) {
    drawWall(objectLayer, 0, r);
    drawWall(objectLayer, MAP_COLS - 1, r);
    block(0, r); block(MAP_COLS - 1, r);
  }

  // ── Windows on right wall ─────────────────────────────────────────────────
  for (let r = 3; r < MAP_ROWS - 3; r += 3) {
    drawWindow(objectLayer, MAP_COLS - 1, r);
  }

  // ── Interior partitions ───────────────────────────────────────────────────
  // Divide Executive area
  for (let c = 5; c <= 5; c++) {
    for (let r = 0; r <= 5; r++) {
      drawPartition(objectLayer, c, r);
      block(c, r);
    }
  }
  // Door in partition
  drawDoor(objectLayer, 5, 5);
  WALK[5][5] = true;

  // Divide top from mid
  for (let c = 0; c <= 11; c++) {
    drawPartition(objectLayer, c, 6);
    block(c, 6);
  }
  drawDoor(objectLayer, 4, 6); WALK[6][4] = true;
  drawDoor(objectLayer, 10, 6); WALK[6][10] = true;

  // Divide mid from bottom
  for (let c = 0; c <= 11; c++) {
    drawPartition(objectLayer, c, 12);
    block(c, 12);
  }
  drawDoor(objectLayer, 4, 12); WALK[12][4] = true;
  drawDoor(objectLayer, 8, 12); WALK[12][8] = true;

  // Meeting room partition (right side)
  for (let r = 0; r <= 6; r++) {
    drawPartition(objectLayer, 11, r);
    block(11, r);
  }
  drawDoor(objectLayer, 11, 5); WALK[5][11] = true;

  // Manager room partition
  for (let r = 8; r <= 14; r++) {
    drawPartition(objectLayer, 15, r);
    block(15, r);
  }
  drawDoor(objectLayer, 15, 11); WALK[11][15] = true;

  // ── Rugs per zone ─────────────────────────────────────────────────────────
  drawRug(floorLayer, 1, 1, 3, 4);      // Executive
  drawRug(floorLayer, 6, 1, 5, 4);      // Comercial
  drawRug(floorLayer, 12, 1, 4, 5);     // Meeting
  drawRug(floorLayer, 6, 7, 4, 4);      // Financeiro
  drawRug(floorLayer, 1, 7, 4, 4);      // Suporte
  drawRug(floorLayer, 1, 13, 4, 5);     // Marketing
  drawRug(floorLayer, 6, 13, 4, 5);     // Operações
  drawRug(floorLayer, 12, 13, 5, 5);    // Dev
  drawRug(floorLayer, 16, 8, 5, 7);     // Manager

  // ── Desks & chairs ───────────────────────────────────────────────────────
  for (const seat of DESK_SEATS) {
    drawDesk(objectLayer, seat.col, seat.row);
    drawChair(objectLayer, seat.chairCol, seat.chairRow);
    block(seat.col, seat.row);
  }

  // ── Meeting room table + chairs ───────────────────────────────────────────
  drawMeetingTable(objectLayer, 12, 2);
  for (const [mc, mr] of MEETING_SEATS) {
    drawChair(objectLayer, mc, mr);
  }
  block(12, 2, 2, 2);

  // ── Manager desk ─────────────────────────────────────────────────────────
  drawDesk(objectLayer, MANAGER_DESK.col, MANAGER_DESK.row);
  drawChair(objectLayer, MANAGER_DESK.col, MANAGER_DESK.row + 1);
  block(MANAGER_DESK.col, MANAGER_DESK.row);

  // ── Plants ────────────────────────────────────────────────────────────────
  const plantPositions: Array<[number, number]> = [
    [1, 0], [MAP_COLS - 2, 1], [1, MAP_ROWS - 2], [MAP_COLS - 2, MAP_ROWS - 2],
    [6, 6], [11, 12],
  ];
  for (const [pc, pr] of plantPositions) {
    drawPlant(objectLayer, pc, pr);
    block(pc, pr);
  }

  // ── Lamps ─────────────────────────────────────────────────────────────────
  const lampPositions: Array<[number, number]> = [
    [3, 3], [8, 3], [14, 3], [3, 10], [9, 10], [14, 10], [3, 17], [9, 17], [17, 13],
  ];
  for (const [lc, lr] of lampPositions) {
    drawLamp(objectLayer, lc, lr);
  }

  // ── Sector signs ─────────────────────────────────────────────────────────
  drawSign(objectLayer, 2, 1,   'Executive', 0xffd700);
  drawSign(objectLayer, 8, 1,   'Comercial', 0x00d4ff);
  drawSign(objectLayer, 13, 1,  'Meeting',   0xc084fc);
  drawSign(objectLayer, 3, 8,   'Suporte',   0xff6b35);
  drawSign(objectLayer, 8, 7,   'Financeiro',0x00ff88);
  drawSign(objectLayer, 2, 14,  'Marketing', 0xc084fc);
  drawSign(objectLayer, 8, 14,  'Operações', 0xff8c00);
  drawSign(objectLayer, 14, 14, 'Dev',       0x38bdf8);
  drawSign(objectLayer, 17, 9,  'Gestor',    0xffd700);

  const walkable = (col: number, row: number) =>
    col >= 0 && col < MAP_COLS && row >= 0 && row < MAP_ROWS && WALK[row][col];

  return { floorLayer, objectLayer, charLayer, uiLayer, walkable };
}
