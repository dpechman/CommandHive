import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useHiveStore } from '../../store';
import type { Conversation, Message } from '../../types';
import { getSocket } from '../../hooks/useSocket';

function ConversationItem({
  conv,
  isSelected,
  onSelect,
}: {
  conv: Conversation;
  isSelected: boolean;
  onSelect: () => void;
}) {
  const lastMessage = conv.messages?.[conv.messages.length - 1];
  const participants = conv.participants ?? [];

  return (
    <motion.button
      whileHover={{ x: 3 }}
      onClick={onSelect}
      className="w-full text-left p-3 rounded-lg transition-colors"
      style={{
        background: isSelected ? '#00d4ff11' : 'transparent',
        border: `1px solid ${isSelected ? '#00d4ff44' : '#1a2840'}`,
      }}
    >
      <div className="flex items-center justify-between mb-1">
        <span className="text-xs font-semibold text-white truncate">{conv.title ?? 'Conversa'}</span>
        <span className="text-[9px] text-slate-600 font-mono flex-shrink-0">
          {new Date(conv.updatedAt).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
        </span>
      </div>
      <p className="text-[10px] text-slate-500 truncate">
        {lastMessage?.content ?? 'Sem mensagens'}
      </p>
      <div className="flex items-center gap-1 mt-1.5">
        {participants.slice(0, 4).map((p) => (
          <span
            key={p.id}
            className="text-[9px] px-1.5 py-0.5 rounded bg-hive-border text-slate-500"
          >
            {p.agent?.name?.split(' ')[0] ?? '?'}
          </span>
        ))}
        {participants.length > 4 && (
          <span className="text-[9px] text-slate-600">+{participants.length - 4}</span>
        )}
      </div>
    </motion.button>
  );
}

function MessageBubble({ message, agents }: { message: Message; agents: import('../../types').Agent[] }) {
  const isHuman = message.senderType === 'human';
  const senderName = isHuman
    ? 'Você'
    : ((agents as import('../../types').Agent[]).find((a: import('../../types').Agent) => a.id === message.senderId)?.name ?? 'Agente');

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className={`flex ${isHuman ? 'justify-end' : 'justify-start'}`}
    >
      <div
        className={`max-w-[75%] rounded-xl px-3 py-2 ${
          isHuman
            ? 'rounded-br-sm'
            : 'rounded-bl-sm'
        }`}
        style={{
          background: isHuman
            ? 'linear-gradient(135deg, #00d4ff22 0%, #00d4ff11 100%)'
            : 'linear-gradient(135deg, #0d1526 0%, #111c35 100%)',
          border: `1px solid ${isHuman ? '#00d4ff44' : '#1a2840'}`,
        }}
      >
        <div className="flex items-center gap-2 mb-0.5">
          <span
            className="text-[10px] font-semibold font-mono"
            style={{ color: isHuman ? '#00d4ff' : '#00ff88' }}
          >
            {senderName}
          </span>
          <span className="text-[9px] text-slate-600">
            {new Date(message.createdAt).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
          </span>
        </div>
        <p className="text-xs text-slate-200 leading-relaxed">{message.content}</p>
      </div>
    </motion.div>
  );
}

export function Chat() {
  const { conversations, messages, agents, selectedConversationId, selectConversation } = useHiveStore();
  const [input, setInput] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const selectedConv = conversations.find((c) => c.id === selectedConversationId);
  const convMessages = messages.filter((m) => m.conversationId === selectedConversationId);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [convMessages.length]);

  function sendMessage() {
    if (!input.trim() || !selectedConversationId) return;
    const socket = getSocket();
    const conv = conversations.find((c) => c.id === selectedConversationId);
    const participants = conv?.participants ?? [];
    const firstAgent = participants[0]?.agentId;

    if (firstAgent) {
      socket.emit('agent:message', {
        agentId: firstAgent,
        content: input.trim(),
        conversationId: selectedConversationId,
      });
    }
    setInput('');
  }

  return (
    <div className="flex h-full">
      {/* Sidebar */}
      <div className="w-56 flex-shrink-0 border-r border-hive-border flex flex-col">
        <div className="p-3 border-b border-hive-border">
          <h2 className="text-xs font-bold text-white font-mono uppercase tracking-wider">Conversas</h2>
        </div>
        <div className="flex-1 overflow-y-auto p-2 space-y-1">
          {conversations.map((conv) => (
            <ConversationItem
              key={conv.id}
              conv={conv}
              isSelected={selectedConversationId === conv.id}
              onSelect={() => selectConversation(conv.id)}
            />
          ))}
          {conversations.length === 0 && (
            <p className="text-[10px] text-slate-600 text-center py-4">Sem conversas</p>
          )}
        </div>
      </div>

      {/* Chat area */}
      <div className="flex-1 flex flex-col min-w-0">
        {selectedConv ? (
          <>
            {/* Header */}
            <div className="p-3 border-b border-hive-border flex items-center gap-3 flex-shrink-0">
              <div>
                <h3 className="text-sm font-semibold text-white">{selectedConv.title ?? 'Conversa'}</h3>
                <p className="text-[10px] text-slate-500">
                  {(selectedConv.participants ?? []).length} participantes
                </p>
              </div>
              {/* Participant avatars */}
              <div className="flex items-center gap-1 ml-auto">
                {(selectedConv.participants ?? []).slice(0, 5).map((p) => (
                  <div
                    key={p.id}
                    className="w-6 h-6 rounded-full flex items-center justify-center text-[9px] font-bold"
                    style={{ background: '#00d4ff22', border: '1px solid #00d4ff44', color: '#00d4ff' }}
                    title={p.agent?.name}
                  >
                    {p.agent?.name?.[0] ?? '?'}
                  </div>
                ))}
              </div>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              <AnimatePresence initial={false}>
                {convMessages.length === 0 && (
                  <p className="text-xs text-slate-600 text-center py-8">Sem mensagens nesta conversa</p>
                )}
                {convMessages.map((msg) => (
                  <MessageBubble key={msg.id} message={msg} agents={agents} />
                ))}
              </AnimatePresence>
              <div ref={messagesEndRef} />
            </div>

            {/* Input */}
            <div className="p-3 border-t border-hive-border flex-shrink-0">
              <div className="flex gap-2">
                <input
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(); } }}
                  placeholder="Digite uma mensagem... (@agente para mencionar)"
                  className="flex-1 bg-hive-panel border border-hive-border rounded-lg px-3 py-2 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-hive-accent"
                />
                <button
                  onClick={sendMessage}
                  disabled={!input.trim()}
                  className="px-4 py-2 rounded-lg text-xs font-mono font-semibold transition-all disabled:opacity-40 hover:scale-105"
                  style={{ background: '#00d4ff22', border: '1px solid #00d4ff44', color: '#00d4ff' }}
                >
                  Enviar
                </button>
              </div>
            </div>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center">
            <p className="text-xs text-slate-600">Selecione uma conversa</p>
          </div>
        )}
      </div>
    </div>
  );
}
