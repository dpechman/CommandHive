import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useHiveStore } from '../../store';
import type { Task } from '../../types';
import { getSocket } from '../../hooks/useSocket';

const STATUS_CONFIG: Record<string, { label: string; color: string }> = {
  open: { label: 'Aberta', color: '#ffb300' },
  in_progress: { label: 'Em andamento', color: '#00d4ff' },
  done: { label: 'Concluída', color: '#00ff88' },
  blocked: { label: 'Bloqueada', color: '#ff3366' },
  paused: { label: 'Pausada', color: '#4a5568' },
  cancelled: { label: 'Cancelada', color: '#2d3748' },
};

const PRIORITY_CONFIG: Record<string, { label: string; color: string }> = {
  low: { label: 'Baixa', color: '#4a5568' },
  medium: { label: 'Média', color: '#00d4ff' },
  high: { label: 'Alta', color: '#ffb300' },
  critical: { label: 'Crítica', color: '#ff3366' },
};

function TaskCard({ task }: { task: Task }) {
  const { agents, updateTask } = useHiveStore();
  const [showReassign, setShowReassign] = useState(false);
  const socket = getSocket();

  const agent = agents.find((a) => a.id === task.agentId);
  const statusCfg = STATUS_CONFIG[task.status] ?? { label: task.status, color: '#4a5568' };
  const priorityCfg = PRIORITY_CONFIG[task.priority] ?? { label: task.priority, color: '#4a5568' };

  function pause() {
    socket.emit('task:pause', { taskId: task.id });
    updateTask(task.id, { status: 'paused' });
  }

  function cancel() {
    socket.emit('task:cancel', { taskId: task.id });
    updateTask(task.id, { status: 'cancelled' });
  }

  function reassign(agentId: string) {
    socket.emit('task:reassign', { taskId: task.id, agentId });
    updateTask(task.id, { agentId, agent: agents.find((a) => a.id === agentId) });
    setShowReassign(false);
  }

  const isActive = task.status === 'open' || task.status === 'in_progress';

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95 }}
      className="rounded-xl p-4 border"
      style={{
        background: 'linear-gradient(135deg, #0d1526 0%, #111c35 100%)',
        borderColor: `${statusCfg.color}33`,
      }}
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-2 mb-2">
        <h3 className="text-sm text-white font-medium leading-tight">{task.title}</h3>
        <div className="flex gap-1.5 flex-shrink-0">
          <span
            className="text-[9px] px-1.5 py-0.5 rounded font-mono"
            style={{ backgroundColor: `${priorityCfg.color}22`, color: priorityCfg.color }}
          >
            {priorityCfg.label.toUpperCase()}
          </span>
          <span
            className="text-[9px] px-1.5 py-0.5 rounded font-mono"
            style={{ backgroundColor: `${statusCfg.color}22`, color: statusCfg.color }}
          >
            {statusCfg.label.toUpperCase()}
          </span>
        </div>
      </div>

      {task.description && (
        <p className="text-[10px] text-slate-400 mb-2 leading-relaxed">{task.description}</p>
      )}

      {/* Agent */}
      <div className="flex items-center gap-2 mb-3">
        <span className="text-[10px] text-slate-500">Responsável:</span>
        {agent ? (
          <span className="text-[10px] text-white font-medium">{agent.name}</span>
        ) : (
          <span className="text-[10px] text-slate-600">Não atribuída</span>
        )}
      </div>

      {/* Actions */}
      {isActive && (
        <div className="flex gap-2">
          <button
            onClick={pause}
            className="flex-1 py-1.5 rounded text-[10px] font-mono transition-all hover:scale-105"
            style={{ background: '#ffb30022', border: '1px solid #ffb30044', color: '#ffb300' }}
          >
            ⏸ Pausar
          </button>
          <button
            onClick={() => setShowReassign(!showReassign)}
            className="flex-1 py-1.5 rounded text-[10px] font-mono transition-all hover:scale-105"
            style={{ background: '#00d4ff22', border: '1px solid #00d4ff44', color: '#00d4ff' }}
          >
            ↩ Reatribuir
          </button>
          <button
            onClick={cancel}
            className="flex-1 py-1.5 rounded text-[10px] font-mono transition-all hover:scale-105"
            style={{ background: '#ff336622', border: '1px solid #ff336644', color: '#ff3366' }}
          >
            ✗ Cancelar
          </button>
        </div>
      )}

      {/* Reassign dropdown */}
      <AnimatePresence>
        {showReassign && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="mt-2 overflow-hidden"
          >
            <div className="bg-hive-bg border border-hive-border rounded-lg p-2 space-y-1">
              <p className="text-[10px] text-slate-500 mb-1.5">Selecionar agente:</p>
              {agents.filter((a) => a.status !== 'error' && a.status !== 'offline').map((a) => (
                <button
                  key={a.id}
                  onClick={() => reassign(a.id)}
                  className="w-full text-left px-2 py-1.5 rounded text-[10px] text-slate-300 hover:bg-hive-border transition-colors"
                >
                  {a.name} · <span className="text-slate-500">{a.department}</span>
                </button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

export function Tasks() {
  const { tasks, agents, addTask } = useHiveStore();
  const [filter, setFilter] = useState<string>('all');
  const [showCreate, setShowCreate] = useState(false);
  const [newTask, setNewTask] = useState({ title: '', description: '', agentId: '', priority: 'medium' });

  const socket = getSocket();

  const filtered = tasks.filter((t) => filter === 'all' || t.status === filter);

  function createTask() {
    if (!newTask.title.trim()) return;
    socket.emit('task:create', {
      title: newTask.title.trim(),
      description: newTask.description.trim() || undefined,
      agentId: newTask.agentId || undefined,
      priority: newTask.priority,
    });
    setNewTask({ title: '', description: '', agentId: '', priority: 'medium' });
    setShowCreate(false);
  }

  const statusFilters = [
    { id: 'all', label: `Todas (${tasks.length})` },
    { id: 'open', label: `Abertas (${tasks.filter((t) => t.status === 'open').length})` },
    { id: 'in_progress', label: `Em andamento (${tasks.filter((t) => t.status === 'in_progress').length})` },
    { id: 'done', label: `Concluídas (${tasks.filter((t) => t.status === 'done').length})` },
    { id: 'blocked', label: `Bloqueadas (${tasks.filter((t) => t.status === 'blocked').length})` },
  ];

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="p-5 border-b border-hive-border flex-shrink-0">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h1 className="text-xl font-bold text-white font-mono">Controle de Tarefas</h1>
            <p className="text-xs text-slate-500 mt-0.5">Criar, pausar, cancelar e reatribuir tarefas</p>
          </div>
          <button
            onClick={() => setShowCreate(!showCreate)}
            className="px-4 py-2 rounded-lg text-xs font-mono font-semibold transition-all hover:scale-105"
            style={{ background: '#00d4ff22', border: '1px solid #00d4ff44', color: '#00d4ff' }}
          >
            + Nova Tarefa
          </button>
        </div>

        {/* Create form */}
        <AnimatePresence>
          {showCreate && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden"
            >
              <div className="bg-hive-panel rounded-xl p-4 border border-hive-border space-y-3 mb-3">
                <h3 className="text-xs font-mono text-slate-400 uppercase">Nova Tarefa</h3>
                <input
                  value={newTask.title}
                  onChange={(e) => setNewTask({ ...newTask, title: e.target.value })}
                  placeholder="Título da tarefa *"
                  className="w-full bg-hive-bg border border-hive-border rounded-lg px-3 py-2 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-hive-accent"
                />
                <textarea
                  value={newTask.description}
                  onChange={(e) => setNewTask({ ...newTask, description: e.target.value })}
                  placeholder="Descrição (opcional)"
                  rows={2}
                  className="w-full bg-hive-bg border border-hive-border rounded-lg px-3 py-2 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-hive-accent resize-none"
                />
                <div className="flex gap-2">
                  <select
                    value={newTask.agentId}
                    onChange={(e) => setNewTask({ ...newTask, agentId: e.target.value })}
                    className="flex-1 bg-hive-bg border border-hive-border rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-hive-accent"
                  >
                    <option value="">Agente (opcional)</option>
                    {agents.map((a) => (
                      <option key={a.id} value={a.id}>{a.name} · {a.department}</option>
                    ))}
                  </select>
                  <select
                    value={newTask.priority}
                    onChange={(e) => setNewTask({ ...newTask, priority: e.target.value })}
                    className="bg-hive-bg border border-hive-border rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-hive-accent"
                  >
                    <option value="low">Baixa</option>
                    <option value="medium">Média</option>
                    <option value="high">Alta</option>
                    <option value="critical">Crítica</option>
                  </select>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={createTask}
                    className="flex-1 py-2 rounded-lg text-xs font-mono font-semibold transition-all hover:scale-105"
                    style={{ background: '#00ff8822', border: '1px solid #00ff8844', color: '#00ff88' }}
                  >
                    ✓ Criar Tarefa
                  </button>
                  <button
                    onClick={() => setShowCreate(false)}
                    className="px-4 py-2 rounded-lg text-xs font-mono transition-colors"
                    style={{ background: '#ff336622', border: '1px solid #ff336644', color: '#ff3366' }}
                  >
                    ✗
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Filter tabs */}
        <div className="flex gap-2 overflow-x-auto">
          {statusFilters.map((f) => (
            <button
              key={f.id}
              onClick={() => setFilter(f.id)}
              className="px-3 py-1.5 rounded-lg text-[10px] font-mono transition-all whitespace-nowrap"
              style={{
                background: filter === f.id ? '#00d4ff22' : 'transparent',
                border: `1px solid ${filter === f.id ? '#00d4ff44' : '#1a2840'}`,
                color: filter === f.id ? '#00d4ff' : '#4a5568',
              }}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Task grid */}
      <div className="flex-1 overflow-y-auto p-5">
        <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4">
          <AnimatePresence>
            {filtered.length === 0 && (
              <p className="text-xs text-slate-600 text-center py-8 col-span-3">Nenhuma tarefa</p>
            )}
            {filtered.map((task) => (
              <TaskCard key={task.id} task={task} />
            ))}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
