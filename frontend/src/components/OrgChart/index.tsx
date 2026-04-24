import { useCallback, useMemo } from 'react';
import ReactFlow, {
  Background,
  Controls,
  MiniMap,
  useNodesState,
  useEdgesState,
  MarkerType,
  type Node,
  type Edge,
} from 'reactflow';
import 'reactflow/dist/style.css';
import { motion } from 'framer-motion';
import { useHiveStore } from '../../store';
import type { Agent } from '../../types';

const STATUS_COLORS: Record<string, string> = {
  active: '#00ff88',
  busy: '#ffb300',
  processing: '#00d4ff',
  idle: '#4a5568',
  error: '#ff3366',
  offline: '#2d3748',
};

const STATUS_LABELS: Record<string, string> = {
  active: 'Ativo',
  busy: 'Ocupado',
  processing: 'Processando',
  idle: 'Inativo',
  error: 'Erro',
  offline: 'Offline',
};

function AgentNodeComponent({ data }: { data: { agent: Agent; onSelect: (id: string) => void } }) {
  const { agent, onSelect } = data;
  const color = STATUS_COLORS[agent.status] ?? '#4a5568';

  return (
    <motion.div
      initial={{ scale: 0.8, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      onClick={() => onSelect(agent.id)}
      className="cursor-pointer select-none"
      style={{
        background: 'linear-gradient(135deg, #0d1526 0%, #111c35 100%)',
        border: `2px solid ${color}44`,
        borderRadius: '12px',
        padding: '10px 14px',
        minWidth: '130px',
        boxShadow: `0 0 16px ${color}33`,
        transition: 'box-shadow 0.2s',
      }}
      whileHover={{ scale: 1.05, boxShadow: `0 0 28px ${color}77` }}
    >
      <div className="flex items-center gap-2 mb-1">
        <span
          className="w-2.5 h-2.5 rounded-full flex-shrink-0"
          style={{ backgroundColor: color, boxShadow: `0 0 6px ${color}` }}
        />
        <span className="text-xs font-semibold text-white truncate">{agent.name}</span>
      </div>
      <div className="text-[10px] text-slate-400 truncate">{agent.role}</div>
      <div className="flex items-center justify-between mt-1.5">
        <span className="text-[9px] px-1.5 py-0.5 rounded" style={{ backgroundColor: `${color}22`, color }}>
          {STATUS_LABELS[agent.status] ?? agent.status}
        </span>
        <span className="text-[9px] text-slate-500">{agent.productivity.toFixed(0)}%</span>
      </div>
    </motion.div>
  );
}

const nodeTypes = { agentNode: AgentNodeComponent };

const DEPT_LAYOUT: Record<string, { x: number; y: number }> = {
  Executive: { x: 360, y: 0 },
  Comercial: { x: 0, y: 200 },
  Financeiro: { x: 160, y: 200 },
  Suporte: { x: 320, y: 200 },
  Marketing: { x: 480, y: 200 },
  Operações: { x: 640, y: 200 },
  Dev: { x: 800, y: 200 },
};

// Offset sub-agents vertically
const DEPT_SUB_OFFSET: Record<string, number> = {};

export function OrgChart() {
  const { agents, selectAgent, setView } = useHiveStore();

  const handleSelect = useCallback(
    (agentId: string) => {
      selectAgent(agentId);
      setView('agent');
    },
    [selectAgent, setView],
  );

  const { nodes: initialNodes, edges: initialEdges } = useMemo(() => {
    const nodeList: Node[] = [];
    const edgeList: Edge[] = [];
    const ceoAgent = agents.find((a) => a.department === 'Executive');

    const deptCounts: Record<string, number> = {};

    agents.forEach((agent) => {
      const dept = agent.department;
      const layout = DEPT_LAYOUT[dept] ?? { x: 400, y: 400 };
      const count = deptCounts[dept] ?? 0;
      deptCounts[dept] = count + 1;
      const yOffset = count * 160;

      nodeList.push({
        id: agent.id,
        type: 'agentNode',
        position: { x: layout.x, y: layout.y + yOffset },
        data: { agent, onSelect: handleSelect },
      });

      if (ceoAgent && agent.id !== ceoAgent.id) {
        edgeList.push({
          id: `edge-${ceoAgent.id}-${agent.id}`,
          source: ceoAgent.id,
          target: agent.id,
          animated: agent.status === 'active' || agent.status === 'busy',
          style: {
            stroke: STATUS_COLORS[agent.status] ?? '#1a2840',
            strokeWidth: 1.5,
            opacity: 0.6,
          },
          markerEnd: {
            type: MarkerType.ArrowClosed,
            color: STATUS_COLORS[agent.status] ?? '#1a2840',
          },
        });
      }
    });

    return { nodes: nodeList, edges: edgeList };
  }, [agents, handleSelect]);

  const [nodes, , onNodesChange] = useNodesState(initialNodes);
  const [edges, , onEdgesChange] = useEdgesState(initialEdges);

  return (
    <div style={{ width: '100%', height: '100%', background: 'transparent' }}>
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        nodeTypes={nodeTypes}
        fitView
        fitViewOptions={{ padding: 0.2 }}
        proOptions={{ hideAttribution: true }}
        style={{ background: 'transparent' }}
      >
        <Background color="#1a2840" gap={40} size={1} />
        <Controls
          style={{
            background: '#0d1526',
            border: '1px solid #1a2840',
            borderRadius: '8px',
          }}
        />
        <MiniMap
          nodeColor={(n) => {
            const agent = n.data?.agent as Agent | undefined;
            return agent ? (STATUS_COLORS[agent.status] ?? '#1a2840') : '#1a2840';
          }}
          style={{
            background: '#0d1526',
            border: '1px solid #1a2840',
            borderRadius: '8px',
          }}
        />
      </ReactFlow>
    </div>
  );
}

void DEPT_SUB_OFFSET;
