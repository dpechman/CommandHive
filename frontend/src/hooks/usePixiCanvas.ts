import { useEffect, useRef } from 'react';
import * as PIXI from 'pixi.js';
import { useHiveStore } from '@/store';
import type { Agent } from '@/types';

// Color mapping
const STATUS_COLORS: Record<string, number> = {
  active: 0x00ff88,
  busy: 0xffb300,
  processing: 0x00d4ff,
  idle: 0x4a5568,
  error: 0xff3366,
  offline: 0x2d3748,
};

const DEPT_X: Record<string, number> = {
  Executive: 0,
  Comercial: -320,
  Financeiro: -180,
  Suporte: -40,
  Marketing: 100,
  Operações: 240,
  Dev: 380,
};

interface AgentNode {
  agent: Agent;
  container: PIXI.Container;
  gfx: PIXI.Graphics;
  pulseRing: PIXI.Graphics;
  label: PIXI.Text;
  x: number;
  y: number;
  pulsePhase: number;
}

interface Walker {
  container: PIXI.Container;
  body: PIXI.Graphics;
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  progress: number;
  speed: number;
  walkPhase: number;
  color: number;
  flipX: number;
}

interface FlashEffect {
  gfx: PIXI.Graphics;
  alpha: number;
  x: number;
  y: number;
  color: number;
}

export function usePixiCanvas(containerRef: React.RefObject<HTMLDivElement>) {
  const appRef = useRef<PIXI.Application | null>(null);
  const nodesRef = useRef<AgentNode[]>([]);
  const walkersRef = useRef<Walker[]>([]);
  const flashesRef = useRef<FlashEffect[]>([]);
  const agents = useHiveStore((s: { agents: Agent[] }) => s.agents);
  const agentsRef = useRef<Agent[]>(agents);

  useEffect(() => {
    agentsRef.current = agents;
  }, [agents]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const divEl = el as HTMLDivElement;

    const app = new PIXI.Application({
      width: divEl.clientWidth,
      height: divEl.clientHeight,
      backgroundColor: 0x080c14,
      antialias: true,
      resolution: window.devicePixelRatio || 1,
      autoDensity: true,
    });

    appRef.current = app;
    divEl.appendChild(app.view as HTMLCanvasElement);

    // Background stars
    const bgLayer = new PIXI.Container();
    app.stage.addChild(bgLayer);
    drawBackground(bgLayer, app.screen.width, app.screen.height);

    // Connections layer
    const connLayer = new PIXI.Graphics();
    app.stage.addChild(connLayer);

    // Nodes layer
    const nodeLayer = new PIXI.Container();
    app.stage.addChild(nodeLayer);

    // Walker layer (bonequinhos)
    const walkerLayer = new PIXI.Container();
    app.stage.addChild(walkerLayer);

    // Flash layer
    const flashLayer = new PIXI.Container();
    app.stage.addChild(flashLayer);

    let frame = 0;

    app.ticker.add(() => {
      frame++;
      const currentAgents = agentsRef.current;

      // Rebuild nodes if needed
      if (nodesRef.current.length !== currentAgents.length) {
        buildNodes(nodeLayer, currentAgents, nodesRef, app.screen);
      } else {
        // Update existing node colors
        nodesRef.current.forEach((node) => {
          const agent = currentAgents.find((a) => a.id === node.agent.id);
          if (agent && agent.status !== node.agent.status) {
            node.agent = agent;
            const color = STATUS_COLORS[agent.status] ?? 0x4a5568;
            node.gfx.clear();
            drawNodeGraphic(node.gfx, color);
          }
        });
      }

      // Animate pulse rings
      nodesRef.current.forEach((node) => {
        node.pulsePhase += 0.04;
        const scale = 1 + Math.sin(node.pulsePhase) * 0.15;
        node.pulseRing.scale.set(scale);
        const color = STATUS_COLORS[node.agent.status] ?? 0x4a5568;
        node.pulseRing.clear();
        node.pulseRing.lineStyle(1.5, color, 0.4 + Math.sin(node.pulsePhase) * 0.3);
        node.pulseRing.drawCircle(0, 0, 22);
      });

      // Draw connections every few frames
      if (frame % 3 === 0) {
        drawConnections(connLayer, nodesRef.current, frame);
      }

      // Spawn a new walker (bonequinho) every 60 frames
      if (frame % 60 === 0 && nodesRef.current.length > 1) {
        spawnWalker(walkerLayer, nodesRef.current, walkersRef);
      }

      // Animate walkers
      walkersRef.current = walkersRef.current.filter((w) => {
        w.progress += w.speed;
        if (w.progress >= 1) {
          walkerLayer.removeChild(w.container);
          w.container.destroy({ children: true });
          return false;
        }
        const t = w.progress;
        w.container.x = w.fromX + (w.toX - w.fromX) * t;
        w.container.y = w.fromY + (w.toY - w.fromY) * t;
        // Fade in/out near endpoints
        w.container.alpha = t < 0.07 ? t / 0.07 : t > 0.93 ? (1 - t) / 0.07 : 1;
        // Advance walk cycle and redraw stick figure
        w.walkPhase += 0.2;
        drawWalkerBody(w.body, w.color, w.walkPhase);
        return true;
      });

      // Animate flashes
      flashesRef.current = flashesRef.current.filter((f) => {
        f.alpha -= 0.04;
        f.gfx.alpha = f.alpha;
        if (f.alpha <= 0) {
          flashLayer.removeChild(f.gfx);
          f.gfx.destroy();
          return false;
        }
        const scale = 1 + (1 - f.alpha) * 2;
        f.gfx.scale.set(scale);
        return true;
      });

      // Random flash for active/error agents
      if (frame % 120 === 0 && nodesRef.current.length > 0) {
        const node = nodesRef.current[Math.floor(Math.random() * nodesRef.current.length)];
        if (node.agent.status === 'active' || node.agent.status === 'processing') {
          triggerFlash(flashLayer, node.x, node.y, 0x00ff88, flashesRef);
        }
        if (node.agent.status === 'error') {
          triggerFlash(flashLayer, node.x, node.y, 0xff3366, flashesRef);
        }
      }
    });

    function handleResize() {
      if (!appRef.current) return;
      const w = divEl.clientWidth;
      const h = divEl.clientHeight;
      appRef.current.renderer.resize(w, h);
      bgLayer.removeChildren();
      drawBackground(bgLayer, w, h);
      nodesRef.current = [];
      nodeLayer.removeChildren();
    }

    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      app.destroy(true);
      appRef.current = null;
      nodesRef.current = [];
      walkersRef.current = [];
      flashesRef.current = [];
    };
  }, []);

  const triggerTaskDone = (agentId: string) => {
    const app = appRef.current;
    if (!app) return;
    const node = nodesRef.current.find((n) => n.agent.id === agentId);
    if (!node) return;
    const flashLayer = app.stage.children[4] as PIXI.Container;
    triggerFlash(flashLayer, node.x, node.y, 0x00ff88, flashesRef);
  };

  const triggerError = (agentId: string) => {
    const app = appRef.current;
    if (!app) return;
    const node = nodesRef.current.find((n) => n.agent.id === agentId);
    if (!node) return;
    const flashLayer = app.stage.children[4] as PIXI.Container;
    triggerFlash(flashLayer, node.x, node.y, 0xff3366, flashesRef);
  };

  return { triggerTaskDone, triggerError };
}

function drawBackground(layer: PIXI.Container, w: number, h: number) {
  const stars = new PIXI.Graphics();
  for (let i = 0; i < 180; i++) {
    const x = Math.random() * w;
    const y = Math.random() * h;
    const r = Math.random() * 1.2;
    const alpha = 0.1 + Math.random() * 0.4;
    stars.beginFill(0xffffff, alpha);
    stars.drawCircle(x, y, r);
    stars.endFill();
  }
  layer.addChild(stars);

  // Grid lines
  const grid = new PIXI.Graphics();
  grid.lineStyle(1, 0x1a2840, 0.3);
  for (let x = 0; x < w; x += 60) {
    grid.moveTo(x, 0);
    grid.lineTo(x, h);
  }
  for (let y = 0; y < h; y += 60) {
    grid.moveTo(0, y);
    grid.lineTo(w, y);
  }
  layer.addChild(grid);
}

function buildNodes(
  layer: PIXI.Container,
  agents: Agent[],
  nodesRef: React.MutableRefObject<AgentNode[]>,
  screen: PIXI.Rectangle,
) {
  layer.removeChildren();
  nodesRef.current = [];

  const cx = screen.width / 2;
  const cy = screen.height / 2;

  agents.forEach((agent, i) => {
    const deptOffset = DEPT_X[agent.department] ?? (i - agents.length / 2) * 100;
    const x = cx + deptOffset;
    const y = agent.department === 'Executive' ? cy - 120 : cy + 40 + (i % 2) * 80;

    const container = new PIXI.Container();
    container.x = x;
    container.y = y;

    const pulseRing = new PIXI.Graphics();
    container.addChild(pulseRing);

    const gfx = new PIXI.Graphics();
    const color = STATUS_COLORS[agent.status] ?? 0x4a5568;
    drawNodeGraphic(gfx, color);
    container.addChild(gfx);

    const style = new PIXI.TextStyle({
      fontFamily: 'Inter, sans-serif',
      fontSize: 9,
      fill: 0xaabbcc,
      align: 'center',
    });
    const label = new PIXI.Text(agent.name.split(' ')[0], style);
    label.anchor.set(0.5);
    label.y = 28;
    container.addChild(label);

    layer.addChild(container);
    nodesRef.current.push({
      agent,
      container,
      gfx,
      pulseRing,
      label,
      x,   // absolute screen position
      y,
      pulsePhase: Math.random() * Math.PI * 2,
    });
  });
}

function drawNodeGraphic(gfx: PIXI.Graphics, color: number) {
  // Outer glow
  gfx.beginFill(color, 0.12);
  gfx.drawCircle(0, 0, 20);
  gfx.endFill();

  // Main circle
  gfx.beginFill(0x0d1526, 1);
  gfx.lineStyle(2, color, 0.9);
  gfx.drawCircle(0, 0, 14);
  gfx.endFill();

  // Inner dot
  gfx.beginFill(color, 1);
  gfx.drawCircle(0, 0, 5);
  gfx.endFill();
}

function drawConnections(gfx: PIXI.Graphics, nodes: AgentNode[], frame: number) {
  gfx.clear();
  if (nodes.length < 2) return;

  const ceo = nodes.find((n) => n.agent.department === 'Executive');
  if (!ceo) return;

  nodes.forEach((node) => {
    if (node === ceo) return;
    const color = STATUS_COLORS[node.agent.status] ?? 0x4a5568;
    const alpha = 0.1 + Math.abs(Math.sin(frame * 0.02 + node.pulsePhase)) * 0.2;

    gfx.lineStyle(1, color, alpha);
    gfx.moveTo(ceo.x, ceo.y);

    const midX = (ceo.x + node.x) / 2;
    const midY = Math.min(ceo.y, node.y) - 40;
    gfx.bezierCurveTo(midX, midY, midX, midY, node.x, node.y);
  });
}

// Draws animated stick figure (bonequinho) using walking cycle phase
function drawWalkerBody(gfx: PIXI.Graphics, color: number, phase: number) {
  gfx.clear();

  const legSwing = Math.sin(phase) * 6;
  const armSwing = Math.sin(phase) * 4;

  // Head
  gfx.lineStyle(0);
  gfx.beginFill(color, 0.95);
  gfx.drawCircle(0, -13, 4);
  gfx.endFill();

  // Body
  gfx.lineStyle(1.5, color, 0.9);
  gfx.moveTo(0, -9);
  gfx.lineTo(0, 0);

  // Left arm (swings opposite to right leg)
  gfx.moveTo(0, -7);
  gfx.lineTo(-5, -3 + armSwing);

  // Right arm
  gfx.moveTo(0, -7);
  gfx.lineTo(5, -3 - armSwing);

  // Left leg
  gfx.moveTo(0, 0);
  gfx.lineTo(-3 + legSwing, 9);

  // Right leg (opposite phase)
  gfx.moveTo(0, 0);
  gfx.lineTo(3 - legSwing, 9);
}

function spawnWalker(
  layer: PIXI.Container,
  nodes: AgentNode[],
  walkersRef: React.MutableRefObject<Walker[]>,
) {
  if (nodes.length < 2) return;

  const fromIdx = Math.floor(Math.random() * nodes.length);
  let toIdx = Math.floor(Math.random() * nodes.length);
  if (toIdx === fromIdx) toIdx = (fromIdx + 1) % nodes.length;

  const from = nodes[fromIdx];
  const to = nodes[toIdx];
  const color = STATUS_COLORS[from.agent.status] ?? 0x00d4ff;

  // Flip horizontally so the figure always faces the direction of travel
  const flipX = to.x >= from.x ? 1 : -1;

  const container = new PIXI.Container();
  container.x = from.x;
  container.y = from.y;
  container.scale.x = flipX;

  const body = new PIXI.Graphics();
  drawWalkerBody(body, color, 0);
  container.addChild(body);
  layer.addChild(container);

  walkersRef.current.push({
    container,
    body,
    fromX: from.x,
    fromY: from.y,
    toX: to.x,
    toY: to.y,
    progress: 0,
    speed: 0.003 + Math.random() * 0.004, // slow = realistic walking pace
    walkPhase: Math.random() * Math.PI * 2,
    color,
    flipX,
  });
}

function triggerFlash(
  layer: PIXI.Container,
  x: number,
  y: number,
  color: number,
  flashesRef: React.MutableRefObject<FlashEffect[]>,
) {
  const gfx = new PIXI.Graphics();
  gfx.beginFill(color, 0.6);
  gfx.drawCircle(0, 0, 24);
  gfx.endFill();
  gfx.x = x;
  gfx.y = y;
  layer.addChild(gfx);
  flashesRef.current.push({ gfx, alpha: 1, x, y, color });
}
