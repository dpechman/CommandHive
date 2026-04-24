import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import dotenv from 'dotenv';
import { PrismaClient } from '@prisma/client';

import agentsRouter from './routes/agents';
import tasksRouter from './routes/tasks';
import approvalsRouter from './routes/approvals';
import messagesRouter from './routes/messages';
import eventsRouter from './routes/events';
import statsRouter from './routes/stats';
import logsRouter from './routes/logs';
import { registerSocketHandlers } from './socket/handlers';

dotenv.config();

export const prisma = new PrismaClient();

const app = express();
const httpServer = createServer(app);

export const io = new Server(httpServer, {
  cors: {
    origin: process.env.CLIENT_ORIGIN ?? 'http://localhost:5173',
    methods: ['GET', 'POST'],
  },
});

app.use(cors({ origin: process.env.CLIENT_ORIGIN ?? 'http://localhost:5173' }));
app.use(express.json());

app.use('/agents', agentsRouter);
app.use('/tasks', tasksRouter);
app.use('/approvals', approvalsRouter);
app.use('/messages', messagesRouter);
app.use('/events', eventsRouter);
app.use('/stats', statsRouter);
app.use('/logs', logsRouter);

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

registerSocketHandlers(io);

const PORT = Number(process.env.PORT ?? 3001);

httpServer.listen(PORT, () => {
  console.log(`🟢 CommandHive backend running on http://localhost:${PORT}`);
});

// Simulate real-time events for demo
setInterval(() => {
  simulateEvent();
}, 4000);

const statuses = ['active', 'busy', 'idle', 'processing'];
const agentIds = [
  'agent-ceo', 'agent-commercial-01', 'agent-finance-01', 'agent-support-01',
  'agent-support-02', 'agent-marketing-01', 'agent-ops-01', 'agent-dev-01',
  'agent-dev-02', 'agent-finance-02',
];
const eventTypes = ['agent:update', 'message:new', 'task:update', 'metric:update'];

let simulationCycle = 0;

async function simulateEvent() {
  simulationCycle++;
  const type = eventTypes[simulationCycle % eventTypes.length];
  const agentId = agentIds[simulationCycle % agentIds.length];

  if (type === 'agent:update') {
    const status = statuses[Math.floor(Math.random() * statuses.length)];
    const productivity = 75 + Math.random() * 25;
    try {
      await prisma.agent.update({
        where: { id: agentId },
        data: { status, productivity: Math.round(productivity * 10) / 10 },
      });
      io.emit('agent:update', { agentId, status, productivity: Math.round(productivity * 10) / 10 });
    } catch (_) { /* ignore */ }
  }

  if (type === 'message:new') {
    const convIds = ['conv-001', 'conv-002', 'conv-003'];
    const convId = convIds[simulationCycle % convIds.length];
    const msgs = [
      'Processando solicitação...',
      'Análise concluída. Resultado disponível.',
      'Aguardando confirmação humana.',
      'Pipeline executado com sucesso.',
      'Detectada anomalia nos dados de entrada.',
      'Sincronizando com sistema externo.',
      'Relatório gerado e enviado.',
      'Revisando parâmetros de configuração.',
    ];
    const content = msgs[simulationCycle % msgs.length];
    try {
      const msg = await prisma.message.create({
        data: { content, senderId: agentId, senderType: 'agent', conversationId: convId },
        include: { sender: true },
      });
      io.emit('message:new', msg);
    } catch (_) { /* ignore */ }
  }

  if (type === 'metric:update') {
    const value = Math.round(Math.random() * 100);
    io.emit('metric:update', { agentId, type: 'throughput', value, timestamp: new Date().toISOString() });
  }

  if (type === 'task:update') {
    io.emit('task:update', {
      taskId: `task-00${(simulationCycle % 9) + 1}`,
      agentId,
      status: ['in_progress', 'open', 'done'][simulationCycle % 3],
      timestamp: new Date().toISOString(),
    });
  }
}
