import './styles/globals.css';
import { useSocket } from './hooks/useSocket';
import { useDataLoader } from './hooks/useDataLoader';
import { Sidebar } from './components/Sidebar';
import { MainContent } from './components/MainContent';
import { NotificationToast } from './components/NotificationToast';
import { useHiveStore } from './store';

function AppLoader() {
  // Initialize socket and data loading
  useSocket();
  useDataLoader();
  return null;
}

function TopBar() {
  const { isConnected, agents, stats } = useHiveStore();
  const online = agents.filter((a) => ['active', 'busy', 'processing'].includes(a.status)).length;

  return (
    <div
      className="h-10 flex items-center justify-between px-4 border-b border-hive-border flex-shrink-0"
      style={{ background: 'linear-gradient(90deg, #080c14 0%, #0a0f1e 100%)' }}
    >
      <div className="flex items-center gap-3">
        <span className="text-xs font-bold text-white font-mono tracking-widest">COMMANDHIVE</span>
        <span className="text-slate-700 text-xs">|</span>
        <span className="text-[10px] text-slate-500 font-mono">AI OPERATIONS CENTER</span>
      </div>

      <div className="flex items-center gap-4">
        <div className="flex items-center gap-1.5">
          <span className="w-1.5 h-1.5 rounded-full bg-hive-green animate-pulse" />
          <span className="text-[10px] text-slate-400 font-mono">{online} ONLINE</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="text-[10px] text-slate-500 font-mono">
            PROD: {stats?.avgProductivity?.toFixed(0) ?? '--'}%
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <span
            className="w-1.5 h-1.5 rounded-full"
            style={{
              backgroundColor: isConnected ? '#00ff88' : '#ff3366',
              boxShadow: `0 0 6px ${isConnected ? '#00ff88' : '#ff3366'}`,
            }}
          />
          <span
            className="text-[10px] font-mono"
            style={{ color: isConnected ? '#00ff88' : '#ff3366' }}
          >
            {isConnected ? 'CONNECTED' : 'OFFLINE'}
          </span>
        </div>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <div className="flex flex-col h-screen bg-hive-bg text-white overflow-hidden">
      <AppLoader />
      <TopBar />
      <div className="flex flex-1 overflow-hidden">
        <Sidebar />
        <MainContent />
      </div>
      <NotificationToast />
    </div>
  );
}
