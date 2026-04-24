import { useEffect, useRef, useCallback } from 'react';
import * as PIXI from 'pixi.js';
import { useHiveStore } from '../../store';
import { buildOffice, DESK_SEATS } from './officeLayout';
import { AgentBehaviorEngine } from './AgentBehavior';
import { toScreen } from './isoMath';

// How often behavior/status sync runs (ms)
const SYNC_INTERVAL = 3000;

export function useIsoOffice(
  containerRef: React.RefObject<HTMLDivElement>,
  onAgentClick: (agentId: string) => void,
) {
  const appRef    = useRef<PIXI.Application | null>(null);
  const engineRef = useRef<AgentBehaviorEngine | null>(null);
  const worldRef  = useRef<PIXI.Container | null>(null);
  const miniAppRef= useRef<PIXI.Application | null>(null);

  // Camera state
  const camRef = useRef({ x: 0, y: 0, scale: 1, dragging: false, dragStartX: 0, dragStartY: 0, camStartX: 0, camStartY: 0 });

  const agents    = useHiveStore((s) => s.agents);
  const tasks     = useHiveStore((s) => s.tasks);
  const approvals = useHiveStore((s) => s.approvals);
  const setView   = useHiveStore((s) => s.setView);
  const selectAgent = useHiveStore((s) => s.selectAgent);

  const agentsRef    = useRef(agents);
  const approvalsRef = useRef(approvals);
  const tasksRef     = useRef(tasks);

  useEffect(() => { agentsRef.current = agents; },    [agents]);
  useEffect(() => { approvalsRef.current = approvals; }, [approvals]);
  useEffect(() => { tasksRef.current = tasks; },      [tasks]);

  const handleAgentClick = useCallback((agentId: string) => {
    selectAgent(agentId);
    setView('agent');
  }, [selectAgent, setView]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    // ── Main PixiJS app ──────────────────────────────────────────────────────
    const app = new PIXI.Application({
      width: el.clientWidth,
      height: el.clientHeight,
      backgroundColor: 0x060b14,
      antialias: true,
      resolution: window.devicePixelRatio || 1,
      autoDensity: true,
    });
    appRef.current = app;
    el.appendChild(app.view as HTMLCanvasElement);

    // ── World container (moved by camera) ────────────────────────────────────
    const world = new PIXI.Container();
    app.stage.addChild(world);
    worldRef.current = world;

    // Build office
    const { charLayer, uiLayer, walkable } = buildOffice(world);

    // Center camera on map center initially
    const centerScreen = toScreen(11, 11);
    camRef.current.x = app.screen.width / 2 - centerScreen.x;
    camRef.current.y = app.screen.height / 2 - centerScreen.y;
    camRef.current.scale = 1.0;
    world.x = camRef.current.x;
    world.y = camRef.current.y;
    world.scale.set(camRef.current.scale);

    // ── Behavior engine ──────────────────────────────────────────────────────
    const engine = new AgentBehaviorEngine(charLayer, uiLayer, walkable, handleAgentClick);
    engineRef.current = engine;

    // Initial agent sync
    engine.syncAgents(agentsRef.current);

    // ── Game loop ────────────────────────────────────────────────────────────
    app.ticker.add(() => {
      engine.tick();
    });

    // ── Periodic sync ────────────────────────────────────────────────────────
    const syncTimer = setInterval(() => {
      engine.syncAgents(agentsRef.current);

      // Trigger approvals
      const pending = approvalsRef.current.filter((a) => a.status === 'pending');
      if (pending.length > 0 && agentsRef.current.length > 0) {
        const approval = pending[Math.floor(Math.random() * pending.length)];
        const randomAgent = agentsRef.current[Math.floor(Math.random() * agentsRef.current.length)];
        if (Math.random() < 0.15) {
          engine.triggerApproval(randomAgent.id, approval.title);
        }
      }

      // Random agent-to-agent messages
      if (agentsRef.current.length >= 2 && Math.random() < 0.25) {
        const a = agentsRef.current[Math.floor(Math.random() * agentsRef.current.length)];
        let b = agentsRef.current[Math.floor(Math.random() * agentsRef.current.length)];
        if (b.id !== a.id) {
          engine.triggerMessage(a.id, b.id, `Dados de ${a.department} prontos`);
        }
      }

      // Random task-done flash
      const activeTasks = tasksRef.current.filter((t) => t.status === 'in_progress' && t.agentId);
      if (activeTasks.length > 0 && Math.random() < 0.12) {
        const t = activeTasks[Math.floor(Math.random() * activeTasks.length)];
        if (t.agentId) engine.triggerTaskDone(t.agentId);
      }
    }, SYNC_INTERVAL);

    // ── Camera: mouse drag + wheel zoom ──────────────────────────────────────
    const canvas = app.view as HTMLCanvasElement;

    const onMouseDown = (e: MouseEvent) => {
      const cam = camRef.current;
      cam.dragging = true;
      cam.dragStartX = e.clientX;
      cam.dragStartY = e.clientY;
      cam.camStartX = cam.x;
      cam.camStartY = cam.y;
      canvas.style.cursor = 'grabbing';
    };

    const onMouseMove = (e: MouseEvent) => {
      const cam = camRef.current;
      if (!cam.dragging) return;
      cam.x = cam.camStartX + (e.clientX - cam.dragStartX);
      cam.y = cam.camStartY + (e.clientY - cam.dragStartY);
      world.x = cam.x;
      world.y = cam.y;
    };

    const onMouseUp = () => {
      camRef.current.dragging = false;
      canvas.style.cursor = 'grab';
    };

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const cam = camRef.current;
      const factor = e.deltaY < 0 ? 1.1 : 0.91;
      const newScale = Math.min(2.2, Math.max(0.35, cam.scale * factor));

      // Zoom toward mouse pointer
      const rect = canvas.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      cam.x = mx - (mx - cam.x) * (newScale / cam.scale);
      cam.y = my - (my - cam.y) * (newScale / cam.scale);
      cam.scale = newScale;
      world.x = cam.x;
      world.y = cam.y;
      world.scale.set(cam.scale);
    };

    canvas.style.cursor = 'grab';
    canvas.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
    canvas.addEventListener('wheel', onWheel, { passive: false });

    // ── Touch drag ────────────────────────────────────────────────────────────
    let lastTouchX = 0, lastTouchY = 0;
    const onTouchStart = (e: TouchEvent) => {
      lastTouchX = e.touches[0].clientX;
      lastTouchY = e.touches[0].clientY;
    };
    const onTouchMove = (e: TouchEvent) => {
      const cam = camRef.current;
      const dx = e.touches[0].clientX - lastTouchX;
      const dy = e.touches[0].clientY - lastTouchY;
      cam.x += dx; cam.y += dy;
      world.x = cam.x; world.y = cam.y;
      lastTouchX = e.touches[0].clientX;
      lastTouchY = e.touches[0].clientY;
    };
    canvas.addEventListener('touchstart', onTouchStart);
    canvas.addEventListener('touchmove', onTouchMove);

    // ── Resize ────────────────────────────────────────────────────────────────
    const onResize = () => {
      app.renderer.resize(el.clientWidth, el.clientHeight);
    };
    window.addEventListener('resize', onResize);

    // ── Mini-map setup ────────────────────────────────────────────────────────
    setupMinimap(app, world, camRef);

    return () => {
      clearInterval(syncTimer);
      canvas.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
      canvas.removeEventListener('wheel', onWheel);
      canvas.removeEventListener('touchstart', onTouchStart);
      canvas.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('resize', onResize);
      app.destroy(true);
      appRef.current = null;
      engineRef.current = null;
    };
  }, []);  // eslint-disable-line react-hooks/exhaustive-deps

  // External triggers
  return {
    triggerMessage:  (fromId: string, toId: string, text: string) => engineRef.current?.triggerMessage(fromId, toId, text),
    triggerApproval: (agentId: string, title: string) => engineRef.current?.triggerApproval(agentId, title),
    triggerTaskDone: (agentId: string) => engineRef.current?.triggerTaskDone(agentId),
    triggerMeeting:  (ids: string[]) => engineRef.current?.triggerMeeting(ids),
  };
}

// ─── Mini-map ─────────────────────────────────────────────────────────────────

function setupMinimap(
  app: PIXI.Application,
  world: PIXI.Container,
  camRef: React.MutableRefObject<{ x: number; y: number; scale: number }>,
) {
  const MM_W = 120;
  const MM_H = 80;
  const MM_SCALE = 0.045;

  // Background
  const mmBg = new PIXI.Graphics();
  mmBg.beginFill(0x060b14, 0.88);
  mmBg.lineStyle(1, 0x1a2840, 0.9);
  mmBg.drawRoundedRect(0, 0, MM_W, MM_H, 6);
  mmBg.endFill();

  // Map dots for each desk
  const mmDots = new PIXI.Graphics();

  // Viewport indicator (updated every frame)
  const mmViewport = new PIXI.Graphics();

  const mmContainer = new PIXI.Container();
  mmContainer.addChild(mmBg);
  mmContainer.addChild(mmDots);
  mmContainer.addChild(mmViewport);

  // Draw static desk dots
  DESK_SEATS.forEach((seat) => {
    const { x, y } = toScreen(seat.col, seat.row);
    mmDots.beginFill(0x00d4ff, 0.5);
    mmDots.drawCircle(x * MM_SCALE + MM_W / 2, y * MM_SCALE + MM_H / 2, 1.5);
    mmDots.endFill();
  });

  mmContainer.x = app.screen.width - MM_W - 12;
  mmContainer.y = app.screen.height - MM_H - 12;
  app.stage.addChild(mmContainer);

  // Update viewport rect each frame
  app.ticker.add(() => {
    const cam = camRef.current;
    mmViewport.clear();
    mmViewport.lineStyle(1, 0x00d4ff, 0.8);
    const vx = (-cam.x / cam.scale) * MM_SCALE + MM_W / 2;
    const vy = (-cam.y / cam.scale) * MM_SCALE + MM_H / 2;
    const vw = (app.screen.width / cam.scale) * MM_SCALE;
    const vh = (app.screen.height / cam.scale) * MM_SCALE;
    mmViewport.drawRect(vx, vy, vw, vh);

    // Keep minimap anchored to bottom-right
    mmContainer.x = app.screen.width - MM_W - 12;
    mmContainer.y = app.screen.height - MM_H - 12;
  });
}
