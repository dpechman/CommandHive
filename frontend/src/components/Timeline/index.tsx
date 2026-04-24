import { motion, AnimatePresence } from 'framer-motion';
import { useHiveStore } from '../../store';

const EVENT_ICONS: Record<string, string> = {
  'agent:update': '🔄',
  'message:new': '💬',
  'task:new': '📋',
  'task:update': '✏️',
  'task:done': '✅',
  'error:new': '🔴',
  'metric:update': '📊',
  'approval:requested': '⏳',
  'approval:resolved': '✓',
};

const EVENT_COLORS: Record<string, string> = {
  'agent:update': '#00d4ff',
  'message:new': '#a855f7',
  'task:new': '#ffb300',
  'task:update': '#00d4ff',
  'task:done': '#00ff88',
  'error:new': '#ff3366',
  'metric:update': '#4a5568',
  'approval:requested': '#ffb300',
  'approval:resolved': '#00ff88',
};

export function Timeline() {
  const { eventLogs, agents } = useHiveStore();

  function getAgentName(agentId?: string) {
    if (!agentId) return 'Sistema';
    const agent = agents.find((a) => a.id === agentId);
    return agent?.name ?? agentId;
  }

  function parsePayload(payload: string): string {
    try {
      const obj = JSON.parse(payload) as Record<string, unknown>;
      const entries = Object.entries(obj)
        .filter(([k]) => !['agentId', 'logId'].includes(k))
        .slice(0, 3)
        .map(([k, v]) => `${k}: ${String(v)}`)
        .join(' · ');
      return entries || '';
    } catch {
      return payload.slice(0, 60);
    }
  }

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between p-5 border-b border-hive-border flex-shrink-0">
        <div>
          <h1 className="text-xl font-bold text-white font-mono">Timeline Global</h1>
          <p className="text-xs text-slate-500 mt-0.5">Eventos em tempo real de todos os agentes</p>
        </div>
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-hive-panel border border-hive-border">
          <span className="w-2 h-2 rounded-full bg-hive-green animate-pulse" />
          <span className="text-xs text-slate-400 font-mono">LIVE · {eventLogs.length} eventos</span>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-5">
        <div className="relative">
          {/* Vertical line */}
          <div className="absolute left-6 top-0 bottom-0 w-px bg-hive-border" />

          <AnimatePresence initial={false}>
            {eventLogs.length === 0 && (
              <p className="text-xs text-slate-600 text-center py-8 pl-12">
                Aguardando eventos...
              </p>
            )}
            {eventLogs.map((log, index) => {
              const color = EVENT_COLORS[log.type] ?? '#4a5568';
              const icon = EVENT_ICONS[log.type] ?? '•';
              const payload = parsePayload(log.payload);

              return (
                <motion.div
                  key={log.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  transition={{ delay: index < 5 ? index * 0.05 : 0 }}
                  className="relative flex items-start gap-4 pb-4"
                >
                  {/* Dot */}
                  <div
                    className="relative z-10 w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5 text-[10px]"
                    style={{
                      backgroundColor: `${color}22`,
                      border: `1.5px solid ${color}`,
                      boxShadow: `0 0 8px ${color}44`,
                    }}
                  >
                    <span style={{ color }}>{icon}</span>
                  </div>

                  {/* Content */}
                  <div className="flex-1 min-w-0 bg-hive-panel rounded-lg p-3 border border-hive-border">
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <div className="flex items-center gap-2">
                        <span
                          className="text-[10px] font-mono px-1.5 py-0.5 rounded"
                          style={{ backgroundColor: `${color}22`, color }}
                        >
                          {log.type}
                        </span>
                        <span className="text-xs text-white font-medium">{getAgentName(log.agentId)}</span>
                      </div>
                      <span className="text-[10px] text-slate-600 font-mono flex-shrink-0">
                        {new Date(log.createdAt).toLocaleTimeString('pt-BR', {
                          hour: '2-digit',
                          minute: '2-digit',
                          second: '2-digit',
                        })}
                      </span>
                    </div>
                    {payload && (
                      <p className="text-[10px] text-slate-400 font-mono truncate">{payload}</p>
                    )}
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
