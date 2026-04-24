import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useHiveStore } from '../../store';
import type { Approval } from '../../types';
import { getSocket } from '../../hooks/useSocket';

function ApprovalCard({ approval }: { approval: Approval }) {
  const { updateApproval } = useHiveStore();
  const [comment, setComment] = useState('');
  const [isResolving, setIsResolving] = useState(false);

  const isPending = approval.status === 'pending';

  async function handleResolve(action: 'approve' | 'reject') {
    setIsResolving(true);
    try {
      const socket = getSocket();
      if (action === 'approve') {
        socket.emit('human:approve', { approvalId: approval.id, resolution: comment || undefined });
        updateApproval(approval.id, { status: 'approved', resolution: comment || undefined });
      } else {
        socket.emit('human:reject', { approvalId: approval.id, resolution: comment || undefined });
        updateApproval(approval.id, { status: 'rejected', resolution: comment || undefined });
      }
    } finally {
      setIsResolving(false);
    }
  }

  const borderColor =
    approval.status === 'approved' ? '#00ff88'
    : approval.status === 'rejected' ? '#ff3366'
    : '#ffb300';

  return (
    <motion.div
      layout
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.9 }}
      className="rounded-xl p-4 border"
      style={{
        background: 'linear-gradient(135deg, #0d1526 0%, #111c35 100%)',
        borderColor: `${borderColor}44`,
        boxShadow: `0 0 20px ${borderColor}11`,
      }}
    >
      {/* Status badge */}
      <div className="flex items-start justify-between gap-2 mb-3">
        <h3 className="text-sm text-white font-semibold leading-tight">{approval.title}</h3>
        <span
          className="text-[10px] font-mono px-2 py-0.5 rounded flex-shrink-0"
          style={{
            backgroundColor: `${borderColor}22`,
            color: borderColor,
            border: `1px solid ${borderColor}44`,
          }}
        >
          {approval.status === 'pending' ? 'PENDENTE'
            : approval.status === 'approved' ? 'APROVADO'
            : 'REJEITADO'}
        </span>
      </div>

      {approval.description && (
        <p className="text-xs text-slate-400 mb-3 leading-relaxed">{approval.description}</p>
      )}

      {approval.amount && (
        <div className="flex items-center gap-2 mb-3">
          <span className="text-xs text-slate-500">Valor:</span>
          <span className="text-sm font-bold font-mono" style={{ color: borderColor }}>
            {approval.currency} {approval.amount.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
          </span>
        </div>
      )}

      <div className="text-[10px] text-slate-600 mb-3 font-mono">
        Solicitado em {new Date(approval.createdAt).toLocaleString('pt-BR')}
        {approval.requestedBy && ` · por ${approval.requestedBy}`}
      </div>

      {approval.resolution && (
        <div className="text-xs text-slate-400 bg-hive-border/50 rounded p-2 mb-3">
          <span className="text-slate-600">Resolução: </span>{approval.resolution}
        </div>
      )}

      {isPending && (
        <>
          <textarea
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Comentário opcional..."
            rows={2}
            className="w-full bg-hive-bg border border-hive-border rounded-lg px-3 py-2 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-hive-accent resize-none mb-3"
          />
          <div className="flex gap-2">
            <button
              onClick={() => handleResolve('approve')}
              disabled={isResolving}
              className="flex-1 py-2 rounded-lg text-xs font-mono font-semibold transition-all hover:scale-105 disabled:opacity-50"
              style={{
                background: 'linear-gradient(135deg, #00ff8844 0%, #00ff8822 100%)',
                border: '1px solid #00ff8866',
                color: '#00ff88',
              }}
            >
              ✓ Aprovar
            </button>
            <button
              onClick={() => handleResolve('reject')}
              disabled={isResolving}
              className="flex-1 py-2 rounded-lg text-xs font-mono font-semibold transition-all hover:scale-105 disabled:opacity-50"
              style={{
                background: 'linear-gradient(135deg, #ff336644 0%, #ff336622 100%)',
                border: '1px solid #ff336666',
                color: '#ff3366',
              }}
            >
              ✗ Rejeitar
            </button>
            <button
              onClick={() => {
                const socket = getSocket();
                socket.emit('human:comment', { approvalId: approval.id, comment });
                setComment('');
              }}
              className="px-3 py-2 rounded-lg text-xs font-mono transition-all hover:scale-105"
              style={{
                background: '#ffb30022',
                border: '1px solid #ffb30044',
                color: '#ffb300',
              }}
            >
              ↩ Ajuste
            </button>
          </div>
        </>
      )}
    </motion.div>
  );
}

export function Approvals() {
  const { approvals } = useHiveStore();
  const [filter, setFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all');

  const filtered = approvals.filter((a) => filter === 'all' || a.status === filter);
  const pendingCount = approvals.filter((a) => a.status === 'pending').length;

  const tabs = [
    { id: 'all', label: `Todas (${approvals.length})` },
    { id: 'pending', label: `Pendentes (${pendingCount})` },
    { id: 'approved', label: 'Aprovadas' },
    { id: 'rejected', label: 'Rejeitadas' },
  ] as const;

  return (
    <div className="flex flex-col h-full">
      <div className="p-5 border-b border-hive-border flex-shrink-0">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold text-white font-mono">Central de Aprovações</h1>
            <p className="text-xs text-slate-500 mt-0.5">Solicitações aguardando decisão humana</p>
          </div>
          {pendingCount > 0 && (
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-yellow-500/10 border border-yellow-500/30">
              <span className="w-2 h-2 rounded-full bg-yellow-400 animate-pulse" />
              <span className="text-xs text-yellow-400 font-mono">{pendingCount} pendentes</span>
            </div>
          )}
        </div>

        {/* Filter tabs */}
        <div className="flex gap-2 mt-4">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setFilter(tab.id)}
              className="px-3 py-1.5 rounded-lg text-xs font-mono transition-all"
              style={{
                background: filter === tab.id ? '#00d4ff22' : 'transparent',
                border: `1px solid ${filter === tab.id ? '#00d4ff44' : '#1a2840'}`,
                color: filter === tab.id ? '#00d4ff' : '#4a5568',
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-5">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <AnimatePresence>
            {filtered.length === 0 && (
              <p className="text-xs text-slate-600 text-center py-8 col-span-2">
                Nenhuma aprovação nesta categoria
              </p>
            )}
            {filtered.map((approval) => (
              <ApprovalCard key={approval.id} approval={approval} />
            ))}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
