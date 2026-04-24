import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useHiveStore } from '../../store';
import type { Agent } from '../../types';
import { getSocket } from '../../hooks/useSocket';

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

const ORIGIN_COLORS: Record<string, string> = {
  internal: '#a855f7',
  paperclip: '#00d4ff',
  openclaw: '#00ff88',
};

function Badge({ children, color }: { children: React.ReactNode; color: string }) {
  return (
    <span
      className="text-[10px] px-2 py-0.5 rounded font-mono"
      style={{ backgroundColor: `${color}22`, color, border: `1px solid ${color}44` }}
    >
      {children}
    </span>
  );
}

export function AgentProfile() {
  const { selectedAgentId, agents, tasks, messages, setView } = useHiveStore();
  const [chatInput, setChatInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [activeTab, setActiveTab] = useState<'overview' | 'tasks' | 'messages' | 'logs'>('overview');

  const agent: Agent | undefined = agents.find((a) => a.id === selectedAgentId);

  if (!agent) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center">
          <p className="text-slate-500 text-sm">Nenhum agente selecionado</p>
          <button
            onClick={() => setView('dashboard')}
            className="mt-3 text-xs text-hive-accent hover:text-white font-mono"
          >
            ← Voltar ao Dashboard
          </button>
        </div>
      </div>
    );
  }

  const agentTasks = tasks.filter((t) => t.agentId === agent.id);
  const agentMessages = messages.filter((m) => m.senderId === agent.id).slice(-30);
  const statusColor = STATUS_COLORS[agent.status] ?? '#4a5568';

  async function sendMessage() {
    if (!chatInput.trim() || isSending) return;
    setIsSending(true);
    const socket = getSocket();
    socket.emit('agent:message', {
      agentId: agent!.id,
      content: chatInput.trim(),
    });
    setChatInput('');
    setTimeout(() => setIsSending(false), 1500);
  }

  function handleAction(action: string) {
    const socket = getSocket();
    if (action === 'pause') {
      // Pause all tasks of agent
      agentTasks
        .filter((t) => t.status === 'in_progress')
        .forEach((t) => socket.emit('task:pause', { taskId: t.id }));
    }
  }

  const tabs = [
    { id: 'overview', label: 'Visão Geral' },
    { id: 'tasks', label: `Tarefas (${agentTasks.length})` },
    { id: 'messages', label: `Mensagens (${agentMessages.length})` },
    { id: 'logs', label: 'Logs' },
  ] as const;

  return (
    <div className="flex flex-col h-full overflow-hidden">
      {/* Header */}
      <div
        className="flex-shrink-0 p-5 border-b border-hive-border"
        style={{ background: `linear-gradient(135deg, ${statusColor}11 0%, #0d1526 100%)` }}
      >
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-4">
            <div
              className="w-14 h-14 rounded-full flex items-center justify-center text-2xl font-bold"
              style={{
                background: `linear-gradient(135deg, ${statusColor}33 0%, ${statusColor}11 100%)`,
                border: `2px solid ${statusColor}`,
                boxShadow: `0 0 24px ${statusColor}44`,
              }}
            >
              {agent.name[0]}
            </div>
            <div>
              <h2 className="text-lg font-bold text-white font-mono">{agent.name}</h2>
              <p className="text-sm text-slate-400">{agent.role}</p>
              <div className="flex items-center gap-2 mt-1">
                <Badge color={statusColor}>{STATUS_LABELS[agent.status] ?? agent.status}</Badge>
                <Badge color={ORIGIN_COLORS[agent.origin] ?? '#4a5568'}>{agent.origin}</Badge>
                <Badge color="#4a5568">{agent.department}</Badge>
              </div>
            </div>
          </div>
          <button
            onClick={() => setView('dashboard')}
            className="text-slate-500 hover:text-white text-xs font-mono transition-colors"
          >
            ✕ Fechar
          </button>
        </div>

        {/* Quick stats */}
        <div className="grid grid-cols-4 gap-3 mt-4">
          {[
            { label: 'Tarefas', value: agent.tasksTotal, color: '#00d4ff' },
            { label: 'Concluídas', value: agent.tasksDone, color: '#00ff88' },
            { label: 'Produtividade', value: `${agent.productivity.toFixed(0)}%`, color: '#ffb300' },
            { label: 'Custo', value: `R$${agent.totalCost.toFixed(0)}`, color: '#a855f7' },
          ].map((s) => (
            <div key={s.label} className="bg-hive-panel rounded-lg p-2.5 border border-hive-border">
              <div className="text-[10px] text-slate-500 font-mono">{s.label}</div>
              <div className="text-sm font-bold font-mono" style={{ color: s.color }}>{s.value}</div>
            </div>
          ))}
        </div>

        {/* Action buttons */}
        <div className="flex gap-2 mt-3">
          {[
            { label: '💬 Conversar', color: '#00d4ff', action: 'chat' },
            { label: '⏸ Pausar', color: '#ffb300', action: 'pause' },
            { label: '🔄 Reiniciar', color: '#00ff88', action: 'restart' },
            { label: '📋 Tarefa', color: '#a855f7', action: 'task' },
          ].map((btn) => (
            <button
              key={btn.action}
              onClick={() => handleAction(btn.action)}
              className="flex-1 py-1.5 rounded-lg text-xs font-mono transition-all hover:scale-105"
              style={{
                background: `${btn.color}22`,
                border: `1px solid ${btn.color}44`,
                color: btn.color,
              }}
            >
              {btn.label}
            </button>
          ))}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-hive-border flex-shrink-0">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className="flex-1 py-2.5 text-xs font-mono transition-colors relative"
            style={{
              color: activeTab === tab.id ? '#00d4ff' : '#4a5568',
            }}
          >
            {tab.label}
            {activeTab === tab.id && (
              <motion.div
                layoutId="agent-tab-indicator"
                className="absolute bottom-0 left-0 right-0 h-0.5"
                style={{ backgroundColor: '#00d4ff' }}
              />
            )}
          </button>
        ))}
      </div>

      {/* Tab content */}
      <div className="flex-1 overflow-y-auto p-4">
        <AnimatePresence mode="wait">
          {activeTab === 'overview' && (
            <motion.div
              key="overview"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="space-y-3"
            >
              <div className="bg-hive-panel rounded-xl p-3 border border-hive-border">
                <h3 className="text-xs font-mono text-slate-400 uppercase mb-2">Detalhes</h3>
                {[
                  { label: 'ID', value: agent.id },
                  { label: 'Departamento', value: agent.department },
                  { label: 'Origem', value: agent.origin },
                  { label: 'Custo/hora', value: `R$ ${agent.costPerHour.toFixed(2)}` },
                  { label: 'Custo total', value: `R$ ${agent.totalCost.toFixed(2)}` },
                  { label: 'Criado em', value: new Date(agent.createdAt).toLocaleDateString('pt-BR') },
                ].map((row) => (
                  <div key={row.label} className="flex justify-between py-1.5 border-b border-hive-border last:border-0">
                    <span className="text-xs text-slate-500">{row.label}</span>
                    <span className="text-xs text-white font-mono">{row.value}</span>
                  </div>
                ))}
              </div>

              {/* Productivity bar */}
              <div className="bg-hive-panel rounded-xl p-3 border border-hive-border">
                <div className="flex justify-between mb-2">
                  <span className="text-xs text-slate-400 font-mono">Produtividade</span>
                  <span className="text-xs text-hive-green font-mono font-bold">{agent.productivity.toFixed(1)}%</span>
                </div>
                <div className="w-full bg-hive-border rounded-full h-1.5">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${agent.productivity}%` }}
                    className="h-1.5 rounded-full"
                    style={{ backgroundColor: statusColor }}
                    transition={{ duration: 1.2, ease: 'easeOut' }}
                  />
                </div>
              </div>
            </motion.div>
          )}

          {activeTab === 'tasks' && (
            <motion.div key="tasks" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-2">
              {agentTasks.length === 0 && (
                <p className="text-xs text-slate-600 text-center py-8">Sem tarefas atribuídas</p>
              )}
              {agentTasks.map((task) => (
                <div key={task.id} className="bg-hive-panel rounded-lg p-3 border border-hive-border">
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-xs text-white font-medium">{task.title}</span>
                    <span
                      className="text-[9px] px-1.5 py-0.5 rounded font-mono flex-shrink-0"
                      style={{
                        color: task.status === 'done' ? '#00ff88' : task.status === 'blocked' ? '#ff3366' : '#00d4ff',
                        backgroundColor: task.status === 'done' ? '#00ff8822' : task.status === 'blocked' ? '#ff336622' : '#00d4ff22',
                      }}
                    >
                      {task.status.toUpperCase()}
                    </span>
                  </div>
                  {task.description && (
                    <p className="text-[10px] text-slate-500 mt-1">{task.description}</p>
                  )}
                  <div className="flex gap-2 mt-2">
                    <span
                      className="text-[9px] font-mono px-1.5 py-0.5 rounded"
                      style={{
                        color: task.priority === 'critical' ? '#ff3366' : task.priority === 'high' ? '#ffb300' : '#4a5568',
                        backgroundColor: task.priority === 'critical' ? '#ff336622' : task.priority === 'high' ? '#ffb30022' : '#4a556822',
                      }}
                    >
                      {task.priority.toUpperCase()}
                    </span>
                  </div>
                </div>
              ))}
            </motion.div>
          )}

          {activeTab === 'messages' && (
            <motion.div key="messages" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <div className="space-y-2 mb-3">
                {agentMessages.length === 0 && (
                  <p className="text-xs text-slate-600 text-center py-8">Sem mensagens</p>
                )}
                {agentMessages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`p-2.5 rounded-lg text-xs ${
                      msg.senderType === 'human'
                        ? 'bg-hive-accent/10 border border-hive-accent/30 ml-8'
                        : 'bg-hive-panel border border-hive-border'
                    }`}
                  >
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-mono font-semibold" style={{ color: msg.senderType === 'human' ? '#00d4ff' : statusColor }}>
                        {msg.senderType === 'human' ? 'Você' : agent.name}
                      </span>
                      <span className="text-slate-600 text-[9px]">
                        {new Date(msg.createdAt).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                    <p className="text-slate-300">{msg.content}</p>
                  </div>
                ))}
              </div>
              {/* Chat input */}
              <div className="flex gap-2 mt-2 sticky bottom-0">
                <input
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') sendMessage(); }}
                  placeholder={`Mensagem para ${agent.name}...`}
                  className="flex-1 bg-hive-panel border border-hive-border rounded-lg px-3 py-2 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-hive-accent"
                />
                <button
                  onClick={sendMessage}
                  disabled={isSending || !chatInput.trim()}
                  className="px-3 py-2 rounded-lg text-xs font-mono transition-all disabled:opacity-40 hover:scale-105"
                  style={{ background: '#00d4ff22', border: '1px solid #00d4ff44', color: '#00d4ff' }}
                >
                  {isSending ? '...' : '→'}
                </button>
              </div>
            </motion.div>
          )}

          {activeTab === 'logs' && (
            <motion.div key="logs" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-1.5">
              <p className="text-[10px] text-slate-600 font-mono">Logs em tempo real do agente</p>
              {[
                { type: 'INFO', msg: 'Agente inicializado com sucesso', time: '09:14:22' },
                { type: 'TASK', msg: 'Nova tarefa recebida: Relatório Q2', time: '09:15:01' },
                { type: 'PROC', msg: 'Processando dados de vendas...', time: '09:15:03' },
                { type: 'INFO', msg: 'Conexão com API estabelecida', time: '09:15:45' },
                { type: 'DONE', msg: 'Análise concluída: 842 registros', time: '09:17:12' },
              ].map((log, i) => (
                <div key={i} className="flex items-start gap-2 py-1.5 border-b border-hive-border/50">
                  <span className="text-[9px] font-mono text-slate-600 flex-shrink-0">{log.time}</span>
                  <span
                    className="text-[9px] font-mono px-1.5 py-0.5 rounded flex-shrink-0"
                    style={{
                      color: log.type === 'DONE' ? '#00ff88' : log.type === 'TASK' ? '#00d4ff' : '#4a5568',
                      backgroundColor: log.type === 'DONE' ? '#00ff8811' : log.type === 'TASK' ? '#00d4ff11' : 'transparent',
                    }}
                  >
                    {log.type}
                  </span>
                  <span className="text-[10px] text-slate-400">{log.msg}</span>
                </div>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
