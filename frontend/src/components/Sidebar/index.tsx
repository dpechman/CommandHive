import { motion } from 'framer-motion';
import { useHiveStore } from '../../store';
import type { View } from '../../types';

interface NavItem {
  id: View;
  label: string;
  icon: string;
  badge?: number;
}

export function Sidebar() {
  const { currentView, setView, agents, approvals, tasks, isConnected } = useHiveStore();

  const pendingApprovals = approvals.filter((a) => a.status === 'pending').length;
  const openTasks = tasks.filter((t) => t.status === 'open' || t.status === 'in_progress').length;
  const errorAgents = agents.filter((a) => a.status === 'error').length;

  const navItems: NavItem[] = [
    { id: 'dashboard', label: 'Dashboard', icon: '⬡' },
    { id: 'office',    label: 'Escritório 3D', icon: '🏢' },
    { id: 'orgchart',  label: 'Organograma', icon: '◈' },
    { id: 'agent',     label: 'Agentes', icon: '◉', badge: errorAgents > 0 ? errorAgents : undefined },
    { id: 'timeline',  label: 'Timeline', icon: '◎' },
    { id: 'approvals', label: 'Aprovações', icon: '◆', badge: pendingApprovals > 0 ? pendingApprovals : undefined },
    { id: 'chat',      label: 'Chat', icon: '◈' },
    { id: 'tasks',     label: 'Tarefas', icon: '▣', badge: openTasks > 0 ? openTasks : undefined },
  ];

  return (
    <div
      className="w-16 flex flex-col items-center py-4 gap-2 flex-shrink-0 border-r border-hive-border"
      style={{ background: 'linear-gradient(180deg, #080c14 0%, #0a0f1e 100%)' }}
    >
      {/* Logo */}
      <div className="mb-4">
        <div
          className="w-9 h-9 rounded-lg flex items-center justify-center text-lg font-bold"
          style={{
            background: 'linear-gradient(135deg, #00d4ff22 0%, #00ff8822 100%)',
            border: '1.5px solid #00d4ff44',
            boxShadow: '0 0 16px #00d4ff22',
            color: '#00d4ff',
          }}
        >
          ⬡
        </div>
      </div>

      {/* Nav items */}
      {navItems.map((item) => {
        const isActive = currentView === item.id;
        return (
          <motion.button
            key={item.id}
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => setView(item.id)}
            className="relative w-10 h-10 rounded-xl flex items-center justify-center transition-all"
            style={{
              background: isActive ? '#00d4ff22' : 'transparent',
              border: `1px solid ${isActive ? '#00d4ff44' : 'transparent'}`,
              color: isActive ? '#00d4ff' : '#4a5568',
              boxShadow: isActive ? '0 0 12px #00d4ff22' : 'none',
            }}
            title={item.label}
          >
            <span className="text-lg">{item.icon}</span>
            {item.badge !== undefined && item.badge > 0 && (
              <span
                className="absolute -top-1 -right-1 w-4 h-4 rounded-full text-[9px] font-bold flex items-center justify-center"
                style={{ background: '#ff3366', color: '#fff', boxShadow: '0 0 6px #ff336688' }}
              >
                {item.badge > 9 ? '9+' : item.badge}
              </span>
            )}
          </motion.button>
        );
      })}

      {/* Connection status */}
      <div className="mt-auto">
        <div
          className="w-2.5 h-2.5 rounded-full"
          style={{
            backgroundColor: isConnected ? '#00ff88' : '#ff3366',
            boxShadow: `0 0 8px ${isConnected ? '#00ff88' : '#ff3366'}`,
          }}
          title={isConnected ? 'Conectado' : 'Desconectado'}
        />
      </div>
    </div>
  );
}
