import { useRef } from 'react';
import { useIsoOffice } from './useIsoOffice';
import { useHiveStore } from '../../store';

export function IsoOffice() {
  const containerRef = useRef<HTMLDivElement>(null);
  const selectAgent = useHiveStore((s) => s.selectAgent);
  const setView     = useHiveStore((s) => s.setView);

  useIsoOffice(containerRef, (agentId) => {
    selectAgent(agentId);
    setView('agent');
  });

  return (
    <div className="relative w-full h-full select-none overflow-hidden" style={{ background: '#060b14' }}>
      {/* PixiJS canvas mount point */}
      <div ref={containerRef} className="w-full h-full" />

      {/* HUD overlay — top-left legend */}
      <div
        className="absolute top-3 left-3 flex flex-col gap-1 pointer-events-none"
        style={{ zIndex: 10 }}
      >
        <div
          className="rounded-lg px-3 py-2"
          style={{
            background: 'rgba(6,11,20,0.85)',
            border: '1px solid #1a2840',
            backdropFilter: 'blur(4px)',
          }}
        >
          <p className="text-[9px] font-mono font-bold text-hive-accent mb-1.5 tracking-widest">COMMANDHIVE OFFICE</p>
          <div className="flex flex-col gap-0.5">
            {[
              { color: '#00ff88', label: 'Ativo' },
              { color: '#ffb300', label: 'Ocupado' },
              { color: '#00d4ff', label: 'Processando' },
              { color: '#4a6080', label: 'Idle' },
              { color: '#ff3366', label: 'Erro' },
            ].map(({ color, label }) => (
              <div key={label} className="flex items-center gap-1.5">
                <div className="w-2 h-2 rounded-full" style={{ background: color, boxShadow: `0 0 4px ${color}` }} />
                <span className="text-[8px] text-slate-400 font-mono">{label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* HUD — controls hint */}
      <div
        className="absolute bottom-24 left-3 pointer-events-none"
        style={{ zIndex: 10 }}
      >
        <div
          className="rounded-lg px-2 py-1.5"
          style={{
            background: 'rgba(6,11,20,0.75)',
            border: '1px solid #1a2840',
          }}
        >
          <p className="text-[8px] font-mono text-slate-500">
            🖱 Arrastar: mover câmera<br />
            ⚙ Scroll: zoom in/out<br />
            👆 Clique no agente: detalhes
          </p>
        </div>
      </div>
    </div>
  );
}
