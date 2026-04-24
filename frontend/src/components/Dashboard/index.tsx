import { motion } from 'framer-motion';
import { useHiveStore } from '../../store';

interface StatCardProps {
  label: string;
  value: string | number;
  sub?: string;
  color?: string;
  icon: string;
}

function StatCard({ label, value, sub, color = '#00d4ff', icon }: StatCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-xl p-4 flex flex-col gap-1"
      style={{
        background: 'linear-gradient(135deg, #0d1526 0%, #111c35 100%)',
        border: `1px solid ${color}33`,
        boxShadow: `0 0 20px ${color}11`,
      }}
    >
      <div className="flex items-center justify-between mb-1">
        <span className="text-xs text-slate-500 uppercase tracking-wider font-mono">{label}</span>
        <span className="text-lg">{icon}</span>
      </div>
      <span
        className="text-2xl font-bold font-mono"
        style={{ color, textShadow: `0 0 10px ${color}66` }}
      >
        {value}
      </span>
      {sub && <span className="text-[10px] text-slate-500">{sub}</span>}
    </motion.div>
  );
}

const AGENT_STATUS_LABEL: Record<string, string> = {
  active: 'Ativo',
  busy: 'Ocupado',
  processing: 'Processando',
  idle: 'Inativo',
  error: 'Erro',
  offline: 'Offline',
};

const STATUS_COLOR: Record<string, string> = {
  active: '#00ff88',
  busy: '#ffb300',
  processing: '#00d4ff',
  idle: '#4a5568',
  error: '#ff3366',
  offline: '#2d3748',
};

export function Dashboard() {
  const { stats, agents, tasks, approvals, setView, selectAgent } = useHiveStore();

  const recentTasks = tasks.slice(0, 8);
  const pendingApprovals = approvals.filter((a) => a.status === 'pending').slice(0, 4);

  return (
    <div className="flex flex-col gap-6 h-full overflow-y-auto p-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white font-mono tracking-tight">
            Dashboard Executivo
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">Visão geral operacional em tempo real</p>
        </div>
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-hive-panel border border-hive-border">
          <span className="w-2 h-2 rounded-full bg-hive-green animate-pulse" />
          <span className="text-xs text-slate-400 font-mono">LIVE</span>
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard
          label="Total Agentes"
          value={stats?.totalAgents ?? agents.length}
          sub="agentes registrados"
          color="#00d4ff"
          icon="🤖"
        />
        <StatCard
          label="Online Agora"
          value={stats?.onlineAgents ?? 0}
          sub={`de ${stats?.totalAgents ?? 0} total`}
          color="#00ff88"
          icon="🟢"
        />
        <StatCard
          label="Tarefas Abertas"
          value={stats?.openTasks ?? 0}
          sub={`${stats?.doneTasks ?? 0} concluídas`}
          color="#ffb300"
          icon="📋"
        />
        <StatCard
          label="Aprovações"
          value={stats?.pendingApprovals ?? 0}
          sub="aguardando ação"
          color="#a855f7"
          icon="⏳"
        />
        <StatCard
          label="Custo Total"
          value={`R$ ${(stats?.totalCost ?? 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`}
          sub="custo acumulado"
          color="#ff3366"
          icon="💰"
        />
        <StatCard
          label="Throughput"
          value={`${stats?.throughput ?? 0}%`}
          sub="tarefas concluídas"
          color="#00d4ff"
          icon="⚡"
        />
        <StatCard
          label="Erros"
          value={stats?.errorAgents ?? 0}
          sub="agentes em erro"
          color="#ff3366"
          icon="🔴"
        />
        <StatCard
          label="Produtividade"
          value={`${stats?.avgProductivity?.toFixed(1) ?? 0}%`}
          sub="média dos agentes"
          color="#00ff88"
          icon="📈"
        />
      </div>

      {/* Bottom sections */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Agent list */}
        <div className="lg:col-span-2 rounded-xl bg-hive-panel border border-hive-border p-4">
          <h2 className="text-sm font-semibold text-slate-300 mb-3 font-mono uppercase tracking-wider">
            Agentes
          </h2>
          <div className="space-y-2 max-h-72 overflow-y-auto">
            {agents.map((agent) => (
              <motion.div
                key={agent.id}
                whileHover={{ x: 4 }}
                onClick={() => { selectAgent(agent.id); setView('agent'); }}
                className="flex items-center gap-3 p-2.5 rounded-lg cursor-pointer hover:bg-hive-border transition-colors"
              >
                <span
                  className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                  style={{
                    backgroundColor: STATUS_COLOR[agent.status] ?? '#4a5568',
                    boxShadow: `0 0 6px ${STATUS_COLOR[agent.status] ?? '#4a5568'}`,
                  }}
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-white font-medium truncate">{agent.name}</span>
                    <span
                      className="text-[9px] px-1.5 py-0.5 rounded font-mono flex-shrink-0"
                      style={{
                        backgroundColor: `${STATUS_COLOR[agent.status] ?? '#4a5568'}22`,
                        color: STATUS_COLOR[agent.status] ?? '#4a5568',
                      }}
                    >
                      {AGENT_STATUS_LABEL[agent.status] ?? agent.status}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="text-[10px] text-slate-500 truncate">{agent.role}</span>
                    <span className="text-[10px] text-slate-600">·</span>
                    <span className="text-[10px] text-slate-500">{agent.department}</span>
                  </div>
                </div>
                <div className="text-right flex-shrink-0">
                  <div className="text-xs font-mono text-slate-300">{agent.productivity.toFixed(0)}%</div>
                  <div className="text-[10px] text-slate-600">prod.</div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>

        {/* Pending approvals */}
        <div className="rounded-xl bg-hive-panel border border-hive-border p-4">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold text-slate-300 font-mono uppercase tracking-wider">
              Aprovações
            </h2>
            <button
              onClick={() => setView('approvals')}
              className="text-[10px] text-hive-accent hover:text-white transition-colors font-mono"
            >
              Ver todas →
            </button>
          </div>
          <div className="space-y-2">
            {pendingApprovals.length === 0 && (
              <p className="text-xs text-slate-600 text-center py-4">Nenhuma aprovação pendente</p>
            )}
            {pendingApprovals.map((appr) => (
              <motion.div
                key={appr.id}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                className="p-2.5 rounded-lg border border-yellow-500/20 bg-yellow-500/5"
              >
                <p className="text-xs text-white font-medium line-clamp-2">{appr.title}</p>
                {appr.amount && (
                  <p className="text-[10px] text-yellow-400 mt-1 font-mono">
                    R$ {appr.amount.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                  </p>
                )}
                <button
                  onClick={() => setView('approvals')}
                  className="mt-1.5 text-[10px] text-purple-400 hover:text-purple-300 font-mono"
                >
                  Revisar →
                </button>
              </motion.div>
            ))}
          </div>

          {/* Recent tasks */}
          <h2 className="text-sm font-semibold text-slate-300 mt-5 mb-3 font-mono uppercase tracking-wider">
            Tarefas Recentes
          </h2>
          <div className="space-y-1.5 max-h-48 overflow-y-auto">
            {recentTasks.map((task) => (
              <div key={task.id} className="flex items-center gap-2 p-1.5 rounded">
                <span
                  className="w-1.5 h-1.5 rounded-full flex-shrink-0"
                  style={{
                    backgroundColor:
                      task.status === 'done' ? '#00ff88'
                        : task.status === 'blocked' ? '#ff3366'
                        : task.status === 'in_progress' ? '#00d4ff'
                        : '#ffb300',
                  }}
                />
                <span className="text-[10px] text-slate-400 truncate">{task.title}</span>
                <span
                  className="text-[9px] ml-auto font-mono flex-shrink-0"
                  style={{
                    color:
                      task.priority === 'critical' ? '#ff3366'
                        : task.priority === 'high' ? '#ffb300'
                        : '#4a5568',
                  }}
                >
                  {task.priority.toUpperCase()}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
