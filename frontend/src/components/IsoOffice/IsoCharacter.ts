import * as PIXI from 'pixi.js';
import type { AgentStatus } from '../../types';

// ─── Character state enum ─────────────────────────────────────────────────────
export type CharState = 'idle' | 'walk' | 'work' | 'talk' | 'thinking' | 'waiting' | 'error' | 'done';

// Colors per status
const STATUS_COLOR: Record<AgentStatus, number> = {
  active:     0x00ff88,
  busy:       0xffb300,
  processing: 0x00d4ff,
  idle:       0x4a6080,
  error:      0xff3366,
  offline:    0x2d3748,
};

// Department colors for shirt
const DEPT_COLOR: Record<string, number> = {
  Executive:  0xffd700,
  Comercial:  0x00d4ff,
  Financeiro: 0x00ff88,
  Suporte:    0xff6b35,
  Marketing:  0xc084fc,
  'Operações':0xff8c00,
  Dev:        0x38bdf8,
};

// ─── IsoCharacter ─────────────────────────────────────────────────────────────

export class IsoCharacter {
  container: PIXI.Container;
  private body: PIXI.Graphics;
  private bubble: PIXI.Container;
  private bubbleText: PIXI.Text;
  private statusIcon: PIXI.Graphics;
  private statusIconText: PIXI.Text;

  state: CharState = 'idle';
  agentStatus: AgentStatus = 'idle';
  department = 'Dev';
  agentName = '';

  // Walk path
  path: Array<[number, number]> = [];
  pathProgress = 0;
  col = 0;
  row = 0;

  // Animation
  private walkPhase = 0;
  private idlePhase = 0;
  private thinkPhase = 0;
  private bubbleTimer = 0;
  private doneFlash = 0;
  private faceDir: 1 | -1 = 1; // 1 = right, -1 = left

  constructor(col: number, row: number, name: string, dept: string, status: AgentStatus) {
    this.col = col;
    this.row = row;
    this.agentName = name;
    this.department = dept;
    this.agentStatus = status;

    this.container = new PIXI.Container();

    // Body graphics
    this.body = new PIXI.Graphics();
    this.container.addChild(this.body);

    // Status icon above head
    this.statusIcon = new PIXI.Graphics();
    this.container.addChild(this.statusIcon);

    const iconStyle = new PIXI.TextStyle({ fontSize: 9, align: 'center' });
    this.statusIconText = new PIXI.Text('', iconStyle);
    this.statusIconText.anchor.set(0.5);
    this.container.addChild(this.statusIconText);

    // Speech bubble
    this.bubble = new PIXI.Container();
    this.bubble.visible = false;
    const bubbleBg = new PIXI.Graphics();
    bubbleBg.beginFill(0x0d1a2e, 0.92);
    bubbleBg.lineStyle(1, 0x00d4ff, 0.8);
    bubbleBg.drawRoundedRect(0, 0, 90, 22, 5);
    bubbleBg.endFill();
    // Tail
    bubbleBg.beginFill(0x0d1a2e, 0.92);
    bubbleBg.moveTo(8, 22);
    bubbleBg.lineTo(14, 22);
    bubbleBg.lineTo(10, 28);
    bubbleBg.closePath();
    bubbleBg.endFill();
    this.bubble.addChild(bubbleBg);

    const bubbleStyle = new PIXI.TextStyle({
      fontFamily: 'Inter, sans-serif',
      fontSize: 7,
      fill: 0xadd8e6,
      wordWrap: true,
      wordWrapWidth: 82,
    });
    this.bubbleText = new PIXI.Text('', bubbleStyle);
    this.bubbleText.x = 5;
    this.bubbleText.y = 5;
    this.bubble.addChild(this.bubbleText);
    this.container.addChild(this.bubble);

    this.drawBody();
  }

  // ── Draw blocky LEGO-style body ─────────────────────────────────────────────

  drawBody() {
    const g = this.body;
    g.clear();

    const color = STATUS_COLOR[this.agentStatus] ?? 0x4a6080;
    const shirt = DEPT_COLOR[this.department] ?? 0x00d4ff;
    const walkCycle = this.state === 'walk' ? Math.sin(this.walkPhase) : 0;
    const idle = Math.sin(this.idlePhase) * 0.8;

    const flip = this.faceDir; // scale.x handles the horizontal flip

    // Feet / shoes (two rectangles, animated alternating)
    const lFoot = walkCycle * 3;
    const rFoot = -walkCycle * 3;

    g.beginFill(0x080c14);
    g.drawRoundedRect(-6, 10 + lFoot, 5, 4, 1);
    g.drawRoundedRect(1, 10 + rFoot, 5, 4, 1);
    g.endFill();

    // Legs (blocky rectangles)
    g.beginFill(0x1a2840);
    g.drawRoundedRect(-6, 3 + lFoot / 2, 5, 9, 1);
    g.drawRoundedRect(1, 3 + rFoot / 2, 5, 9, 1);
    g.endFill();

    // Torso / shirt
    g.beginFill(shirt, 0.85);
    g.drawRoundedRect(-7, -9 + idle, 14, 13, 2);
    g.endFill();

    // Shirt collar detail
    g.beginFill(0xffffff, 0.12);
    g.drawRoundedRect(-3, -9 + idle, 6, 4, 1);
    g.endFill();

    // Arms
    const lArm = this.state === 'walk' ? walkCycle * 4 : (this.state === 'work' ? -6 : 0);
    const rArm = this.state === 'walk' ? -walkCycle * 4 : (this.state === 'work' ? -8 : 0);

    // Left arm
    g.beginFill(shirt, 0.7);
    g.drawRoundedRect(-12, -8 + idle + lArm, 5, 10, 1);
    g.endFill();

    // Left hand
    g.beginFill(0xd4a574, 0.9);
    g.drawCircle(-9, 2 + idle + lArm, 2.5);
    g.endFill();

    // Right arm
    g.beginFill(shirt, 0.7);
    g.drawRoundedRect(7, -8 + idle + rArm, 5, 10, 1);
    g.endFill();

    // Right hand
    g.beginFill(0xd4a574, 0.9);
    g.drawCircle(10, 2 + idle + rArm, 2.5);
    g.endFill();

    // Neck
    g.beginFill(0xd4a574);
    g.drawRoundedRect(-3, -14 + idle, 6, 6, 1);
    g.endFill();

    // Head (blocky)
    g.beginFill(0xd4a574);
    g.drawRoundedRect(-8, -26 + idle, 16, 14, 3);
    g.endFill();

    // Helmet/hair color strip
    g.beginFill(color, 0.5);
    g.drawRoundedRect(-8, -26 + idle, 16, 5, 3);
    g.endFill();

    // Eyes
    g.beginFill(0x080c14);
    g.drawRoundedRect(-5, -21 + idle, 3, 3, 1);
    g.drawRoundedRect(2, -21 + idle, 3, 3, 1);
    g.endFill();

    // Eye shine
    g.beginFill(0xffffff, 0.7);
    g.drawRect(-4, -20 + idle, 1, 1);
    g.drawRect(3, -20 + idle, 1, 1);
    g.endFill();

    // Thinking/working action props
    if (this.state === 'thinking') {
      const dots = Math.floor(this.thinkPhase / 15) % 4;
      g.beginFill(color, 0.8);
      for (let i = 0; i < dots; i++) {
        g.drawCircle(14 + i * 5, -24 + idle, 2);
      }
      g.endFill();
    }

    if (this.state === 'work') {
      // Tablet / document in hand
      g.beginFill(0x0d1a2e);
      g.lineStyle(0.5, 0x00d4ff, 0.7);
      g.drawRoundedRect(-14, -12, 8, 10, 1);
      g.endFill();
      g.lineStyle(0.3, 0x00d4ff, 0.4);
      g.moveTo(-13, -10); g.lineTo(-7, -10);
      g.moveTo(-13, -8); g.lineTo(-9, -8);
    }

    // Error state: red X above head
    if (this.state === 'error') {
      g.lineStyle(1.5, 0xff3366, 0.9);
      g.moveTo(-4, -30); g.lineTo(4, -38);
      g.moveTo(4, -30); g.lineTo(-4, -38);
    }

    // Done flash
    if (this.doneFlash > 0) {
      g.beginFill(0x00ff88, 0.15 * (this.doneFlash / 20));
      g.drawCircle(0, -10, 24);
      g.endFill();
    }

    this.container.scale.x = this.faceDir;
  }

  // ── Status icon above head ───────────────────────────────────────────────────

  updateStatusIcon() {
    this.statusIcon.clear();

    const iconMap: Record<CharState, string> = {
      idle:     '',
      walk:     '',
      work:     '💻',
      talk:     '💬',
      thinking: '🤔',
      waiting:  '⏳',
      error:    '⚠️',
      done:     '✅',
    };

    const icon = iconMap[this.state];
    this.statusIconText.text = icon;

    // Scale correction so icon stays unmirrored
    this.statusIconText.x = 0;
    this.statusIconText.y = -40;
    this.statusIconText.scale.x = this.faceDir; // counter-flip the icon
  }

  // ── Speech bubble ────────────────────────────────────────────────────────────

  showBubble(text: string, durationMs = 3000) {
    this.bubbleText.text = text.length > 40 ? text.slice(0, 40) + '…' : text;
    this.bubble.x = 10 * this.faceDir;
    this.bubble.y = -58;
    this.bubble.scale.x = this.faceDir; // keep readable
    this.bubble.visible = true;
    this.bubbleTimer = durationMs / 16; // ~frames at 60fps
  }

  hideBubble() {
    this.bubble.visible = false;
  }

  // ── Per-frame tick ───────────────────────────────────────────────────────────

  tick(screenX: number, screenY: number) {
    this.container.x = screenX;
    this.container.y = screenY;

    // Walk animation
    if (this.state === 'walk') this.walkPhase += 0.18;

    // Idle bob
    this.idlePhase += 0.04;

    // Thinking dots
    if (this.state === 'thinking') this.thinkPhase++;

    // Done flash fade
    if (this.doneFlash > 0) this.doneFlash--;

    // Bubble timeout
    if (this.bubbleTimer > 0) {
      this.bubbleTimer--;
      if (this.bubbleTimer <= 0) this.hideBubble();
    }

    this.drawBody();
    this.updateStatusIcon();
  }

  setState(s: CharState) {
    this.state = s;
  }

  setAgentStatus(s: AgentStatus) {
    this.agentStatus = s;
  }

  setFacing(targetX: number, myX: number) {
    this.faceDir = targetX >= myX ? 1 : -1;
  }

  triggerDone() {
    this.doneFlash = 30;
    this.setState('done');
    setTimeout(() => this.setState('idle'), 1500);
  }
}
