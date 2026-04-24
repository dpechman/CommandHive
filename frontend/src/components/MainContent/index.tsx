import { useHiveStore } from '../../store';
import { Dashboard } from '../Dashboard';
import { OrgChart } from '../OrgChart';
import { IsoOffice } from '../IsoOffice';
import { AgentProfile } from '../AgentProfile';
import { Timeline } from '../Timeline';
import { Approvals } from '../Approvals';
import { Chat } from '../Chat';
import { Tasks } from '../Tasks';
import { PixiCanvas } from '../PixiCanvas';
import { AnimatePresence, motion } from 'framer-motion';

export function MainContent() {
  const { currentView } = useHiveStore();

  const showPixi = currentView === 'dashboard' || currentView === 'orgchart';

  // Office view renders its own full canvas — skip all overlays
  if (currentView === 'office') {
    return (
      <div className="flex-1 relative overflow-hidden">
        <IsoOffice />
      </div>
    );
  }

  return (
    <div className="flex-1 relative overflow-hidden">
      {/* PixiJS background layer */}
      {showPixi && <PixiCanvas />}

      {/* Content layer */}
      <div className="relative z-10 h-full">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentView}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
            className="h-full"
          >
            {currentView === 'dashboard' && <Dashboard />}
            {currentView === 'orgchart' && (
              <div className="h-full flex flex-col">
                <div className="p-4 border-b border-hive-border flex-shrink-0">
                  <h1 className="text-xl font-bold text-white font-mono">Organograma Interativo</h1>
                  <p className="text-xs text-slate-500 mt-0.5">Estrutura de agentes por departamento — clique em um node para ver detalhes</p>
                </div>
                <div className="flex-1">
                  <OrgChart />
                </div>
              </div>
            )}
            {currentView === 'agent' && <AgentProfile />}
            {currentView === 'timeline' && <Timeline />}
            {currentView === 'approvals' && <Approvals />}
            {currentView === 'chat' && <Chat />}
            {currentView === 'tasks' && <Tasks />}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
