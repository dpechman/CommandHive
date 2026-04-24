/**
 * AgentBehavior — drives the AI character through the office:
 * idle → walk to target → sit at desk → work → talk → etc.
 */
import * as PIXI from 'pixi.js';
import type { Agent, Task, Approval } from '../../types';
import { IsoCharacter } from './IsoCharacter';
import { toScreen, findPath } from './isoMath';
import { DESK_SEATS, MEETING_SEATS, MANAGER_DESK, DeskSeat } from './officeLayout';

const WALK_SPEED = 0.012; // grid cells per tick fraction

export interface AgentActor {
  agentId: string;
  char: IsoCharacter;
  seat: DeskSeat | null;
  screenX: number;
  screenY: number;
  // current path walk state
  path: Array<[number, number]>;
  pathStep: number;
  pathFraction: number;
  onArrival: (() => void) | null;
  // behavior timers
  idleTimer: number;
  stateTimer: number;
}

export class AgentBehaviorEngine {
  actors: Map<string, AgentActor> = new Map();
  private walkable: (col: number, row: number) => boolean;
  private charLayer: PIXI.Container;
  private uiLayer: PIXI.Container;
  private onAgentClick: (agentId: string) => void;

  // Approval alert graphics
  private approvalAlerts: Map<string, PIXI.Container> = new Map();
  // Message trail graphics
  private trails: PIXI.Graphics[] = [];
  private trailLayer: PIXI.Container;

  constructor(
    charLayer: PIXI.Container,
    uiLayer: PIXI.Container,
    walkable: (col: number, row: number) => boolean,
    onAgentClick: (agentId: string) => void,
  ) {
    this.charLayer = charLayer;
    this.uiLayer = uiLayer;
    this.walkable = walkable;
    this.onAgentClick = onAgentClick;

    this.trailLayer = new PIXI.Container();
    charLayer.addChild(this.trailLayer);
  }

  // ── Spawn all agents from backend data ──────────────────────────────────────

  syncAgents(agents: Agent[]) {
    // Remove actors for deleted agents
    for (const [id] of this.actors) {
      if (!agents.find((a) => a.id === id)) {
        const actor = this.actors.get(id)!;
        this.charLayer.removeChild(actor.char.container);
        this.actors.delete(id);
      }
    }

    // Create or update each agent
    agents.forEach((agent, i) => {
      if (!this.actors.has(agent.id)) {
        this.spawnActor(agent, i);
      } else {
        this.updateActorStatus(agent);
      }
    });
  }

  private spawnActor(agent: Agent, index: number) {
    // Assign a desk seat by department if available
    const matchSeat = DESK_SEATS.find(
      (s) => s.dept === agent.department && !this.isSeatTaken(s),
    ) ?? DESK_SEATS[index % DESK_SEATS.length];

    // Start position: at their desk or scattered near dept
    const startCol = matchSeat.col + (Math.random() > 0.5 ? 1 : 0);
    const startRow = matchSeat.row + 1;

    const char = new IsoCharacter(
      startCol, startRow,
      agent.name, agent.department, agent.status,
    );

    // Make clickable
    char.container.interactive = true;
    char.container.cursor = 'pointer';
    char.container.on('pointerdown', () => this.onAgentClick(agent.id));

    // Name label
    const style = new PIXI.TextStyle({
      fontFamily: 'Inter, sans-serif',
      fontSize: 7,
      fill: 0x7090b0,
      align: 'center',
    });
    const label = new PIXI.Text(agent.name.split(' ')[0], style);
    label.anchor.set(0.5);
    label.y = 10;
    char.container.addChild(label);

    this.charLayer.addChild(char.container);

    const { x, y } = toScreen(startCol, startRow);

    const actor: AgentActor = {
      agentId: agent.id,
      char,
      seat: matchSeat,
      screenX: x,
      screenY: y,
      path: [],
      pathStep: 0,
      pathFraction: 0,
      onArrival: null,
      idleTimer: Math.floor(Math.random() * 200) + 60,
      stateTimer: 0,
    };

    this.actors.set(agent.id, actor);

    // Begin by walking to desk then sitting
    this.walkTo(actor, matchSeat.col, matchSeat.row, () => {
      actor.char.setState('work');
    });
  }

  private isSeatTaken(seat: DeskSeat): boolean {
    for (const actor of this.actors.values()) {
      if (actor.seat === seat) return true;
    }
    return false;
  }

  private updateActorStatus(agent: Agent) {
    const actor = this.actors.get(agent.id);
    if (!actor) return;
    actor.char.setAgentStatus(agent.status);
    if (agent.status === 'error') actor.char.setState('error');
    if (agent.status === 'offline') actor.char.setState('idle');
  }

  // ── Walk helper ─────────────────────────────────────────────────────────────

  walkTo(actor: AgentActor, col: number, row: number, onArrival?: () => void) {
    const path = findPath(
      Math.round(actor.char.col), Math.round(actor.char.row),
      col, row,
      this.walkable,
    );
    actor.path = path;
    actor.pathStep = 0;
    actor.pathFraction = 0;
    actor.onArrival = onArrival ?? null;
    actor.char.setState('walk');
  }

  // ── Trigger events from outside ─────────────────────────────────────────────

  triggerMessage(fromId: string, toId: string, text: string) {
    const from = this.actors.get(fromId);
    const to = this.actors.get(toId);
    if (!from || !to) return;

    // Show bubble on sender
    from.char.showBubble(text.slice(0, 50), 3500);
    from.char.setState('talk');

    // Animated trail between them
    this.spawnTrail(from.screenX, from.screenY, to.screenX, to.screenY);

    // After short delay, receiver reacts
    setTimeout(() => {
      to.char.showBubble('…processando', 2000);
      to.char.setState('thinking');
      setTimeout(() => to.char.setState('work'), 2500);
    }, 1200);

    // Walk toward each other and talk
    const midCol = Math.round((from.char.col + to.char.col) / 2);
    const midRow = Math.round((from.char.row + to.char.row) / 2);
    this.walkTo(from, midCol, midRow, () => {
      from.char.setState('talk');
      setTimeout(() => {
        from.char.setState('work');
        if (from.seat) this.walkTo(from, from.seat.col, from.seat.row, () => from.char.setState('work'));
      }, 3000);
    });
  }

  triggerApproval(agentId: string, approvalTitle: string) {
    const actor = this.actors.get(agentId);
    if (!actor) return;

    // Agent walks to manager desk
    this.walkTo(actor, MANAGER_DESK.col + 1, MANAGER_DESK.row, () => {
      actor.char.setState('waiting');
      actor.char.showBubble('Aguardando aprovação...', 5000);

      // Alert icon above manager desk
      this.showApprovalAlert(agentId, approvalTitle);
    });
  }

  triggerTaskDone(agentId: string) {
    const actor = this.actors.get(agentId);
    if (!actor) return;
    actor.char.triggerDone();
    actor.char.showBubble('Tarefa concluída! ✓', 2500);
    // Return to desk
    if (actor.seat) {
      setTimeout(() => {
        this.walkTo(actor, actor.seat!.col, actor.seat!.row, () => {
          actor.char.setState('work');
        });
      }, 2000);
    }
  }

  triggerMeeting(participantIds: string[]) {
    participantIds.forEach((id, i) => {
      const actor = this.actors.get(id);
      if (!actor) return;
      const [mc, mr] = MEETING_SEATS[i % MEETING_SEATS.length];
      this.walkTo(actor, mc, mr, () => {
        actor.char.setState('talk');
        actor.char.showBubble('Em reunião…', 4000);
      });
    });
  }

  // ── Approval alert indicator ─────────────────────────────────────────────────

  private showApprovalAlert(agentId: string, title: string) {
    // Remove old
    const old = this.approvalAlerts.get(agentId);
    if (old) this.uiLayer.removeChild(old);

    const c = new PIXI.Container();
    const { x, y } = toScreen(MANAGER_DESK.col, MANAGER_DESK.row);

    // Pulsing ring
    const ring = new PIXI.Graphics();
    ring.lineStyle(2, 0xff3366, 0.9);
    ring.drawCircle(0, 0, 22);
    c.addChild(ring);

    // Icon
    const style = new PIXI.TextStyle({ fontSize: 14 });
    const icon = new PIXI.Text('⚠️', style);
    icon.anchor.set(0.5);
    icon.y = -38;
    c.addChild(icon);

    // Label
    const labelStyle = new PIXI.TextStyle({ fontFamily: 'Inter', fontSize: 7, fill: 0xff3366 });
    const label = new PIXI.Text(title.slice(0, 22), labelStyle);
    label.anchor.set(0.5);
    label.y = -52;
    c.addChild(label);

    c.x = x;
    c.y = y;

    // Pulse animation stored in ticker
    let phase = 0;
    const ticker = PIXI.Ticker.shared;
    const animate = () => {
      phase += 0.08;
      ring.alpha = 0.5 + Math.sin(phase) * 0.5;
      c.scale.set(0.95 + Math.sin(phase) * 0.05);
    };
    ticker.add(animate);
    (c as any)._tickerFn = animate;

    this.uiLayer.addChild(c);
    this.approvalAlerts.set(agentId, c);

    // Auto-remove after 8s
    setTimeout(() => {
      ticker.remove(animate);
      this.uiLayer.removeChild(c);
      this.approvalAlerts.delete(agentId);
    }, 8000);
  }

  // ── Message trail ─────────────────────────────────────────────────────────────

  private spawnTrail(x1: number, y1: number, x2: number, y2: number) {
    const g = new PIXI.Graphics();
    g.lineStyle(1.5, 0x00d4ff, 0.7);
    g.moveTo(x1, y1);
    g.lineTo(x2, y2);

    // Dot on the line
    g.beginFill(0x00d4ff);
    g.drawCircle(x1, y1, 3);
    g.endFill();

    this.trailLayer.addChild(g);

    // Animate dot traveling along line
    let progress = 0;
    const dot = new PIXI.Graphics();
    dot.beginFill(0x00d4ff, 0.9);
    dot.drawCircle(0, 0, 3.5);
    dot.endFill();
    dot.x = x1; dot.y = y1;
    this.trailLayer.addChild(dot);

    const tick = () => {
      progress += 0.025;
      dot.x = x1 + (x2 - x1) * progress;
      dot.y = y1 + (y2 - y1) * progress;
      g.alpha = 1 - progress;
      dot.alpha = Math.sin(progress * Math.PI);
      if (progress >= 1) {
        PIXI.Ticker.shared.remove(tick);
        this.trailLayer.removeChild(g);
        this.trailLayer.removeChild(dot);
        g.destroy();
        dot.destroy();
      }
    };
    PIXI.Ticker.shared.add(tick);
  }

  // ── Main tick (call every frame) ─────────────────────────────────────────────

  tick() {
    for (const actor of this.actors.values()) {
      this.tickActor(actor);
    }
    // Depth sort character layer so front-most row renders on top
    this.charLayer.children.sort((a, b) => a.y - b.y);
  }

  private tickActor(actor: AgentActor) {
    const { char } = actor;

    // ── Walk along path ──────────────────────────────────────────────────────
    if (actor.path.length > 1 && actor.pathStep < actor.path.length - 1) {
      actor.pathFraction += WALK_SPEED;

      if (actor.pathFraction >= 1) {
        actor.pathFraction = 0;
        actor.pathStep++;

        if (actor.pathStep >= actor.path.length - 1) {
          // Arrived
          const [endCol, endRow] = actor.path[actor.path.length - 1];
          char.col = endCol;
          char.row = endRow;
          actor.path = [];
          if (actor.onArrival) {
            actor.onArrival();
            actor.onArrival = null;
          }
        }
      }

      if (actor.path.length > 1 && actor.pathStep < actor.path.length - 1) {
        const [fc, fr] = actor.path[actor.pathStep];
        const [tc, tr] = actor.path[actor.pathStep + 1];
        const from = toScreen(fc, fr);
        const to   = toScreen(tc, tr);
        actor.screenX = from.x + (to.x - from.x) * actor.pathFraction;
        actor.screenY = from.y + (to.y - from.y) * actor.pathFraction;
        char.setFacing(to.x, from.x);

        // Update current logical col/row interpolated
        char.col = fc + (tc - fc) * actor.pathFraction;
        char.row = fr + (tr - fr) * actor.pathFraction;
      }
    } else {
      // ── Idle behavior ──────────────────────────────────────────────────────
      actor.idleTimer--;
      if (actor.idleTimer <= 0 && char.state !== 'error' && char.state !== 'waiting') {
        // Pick a random behavior
        const roll = Math.random();
        actor.idleTimer = 300 + Math.floor(Math.random() * 400);

        if (roll < 0.3 && actor.seat) {
          // Go back to desk and work
          this.walkTo(actor, actor.seat.col, actor.seat.row, () => {
            char.setState('work');
          });
        } else if (roll < 0.45) {
          // Go think near current position
          char.setState('thinking');
          actor.stateTimer = 80 + Math.floor(Math.random() * 80);
        } else if (roll < 0.55) {
          // Short walk to random nearby tile
          const dc = Math.round(char.col) + Math.floor(Math.random() * 4) - 2;
          const dr = Math.round(char.row) + Math.floor(Math.random() * 4) - 2;
          this.walkTo(actor, Math.max(1, Math.min(dc, 20)), Math.max(1, Math.min(dr, 20)), () => {
            char.setState('idle');
          });
        } else {
          char.setState('idle');
        }
      }

      if (actor.stateTimer > 0) {
        actor.stateTimer--;
        if (actor.stateTimer === 0 && char.state === 'thinking') {
          char.setState('work');
        }
      }
    }

    // ── Tick the character visuals ──────────────────────────────────────────
    char.tick(actor.screenX, actor.screenY);
  }
}
