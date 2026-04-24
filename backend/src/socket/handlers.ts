import { Server, Socket } from 'socket.io';
import { prisma } from '../server';

export function registerSocketHandlers(io: Server) {
  io.on('connection', (socket: Socket) => {
    console.log(`🔌 Client connected: ${socket.id}`);

    socket.on('disconnect', () => {
      console.log(`🔌 Client disconnected: ${socket.id}`);
    });

    // Human approves a request
    socket.on('human:approve', async ({ approvalId, resolution }: { approvalId: string; resolution?: string }) => {
      try {
        const approval = await prisma.approval.update({
          where: { id: approvalId },
          data: { status: 'approved', resolution, resolvedAt: new Date() },
        });
        io.emit('approval:resolved', { ...approval, action: 'approved' });
      } catch (_) { /* ignore */ }
    });

    // Human rejects a request
    socket.on('human:reject', async ({ approvalId, resolution }: { approvalId: string; resolution?: string }) => {
      try {
        const approval = await prisma.approval.update({
          where: { id: approvalId },
          data: { status: 'rejected', resolution, resolvedAt: new Date() },
        });
        io.emit('approval:resolved', { ...approval, action: 'rejected' });
      } catch (_) { /* ignore */ }
    });

    // Human comments on an approval
    socket.on('human:comment', (payload: { approvalId: string; comment: string }) => {
      io.emit('human:comment', payload);
    });

    // Human sends message to agent
    socket.on('agent:message', async ({
      agentId,
      content,
      conversationId,
    }: { agentId: string; content: string; conversationId?: string }) => {
      try {
        const msg = await prisma.message.create({
          data: { content, senderId: agentId, senderType: 'human', conversationId },
          include: { sender: true },
        });
        io.emit('message:new', msg);

        // Auto-reply simulation
        setTimeout(async () => {
          const replies = [
            'Recebido. Processando...',
            'Entendido. Executando tarefa.',
            'Análise em andamento.',
            'Confirmado. Vou verificar imediatamente.',
          ];
          const replyContent = replies[Math.floor(Math.random() * replies.length)];
          try {
            const reply = await prisma.message.create({
              data: { content: replyContent, senderId: agentId, senderType: 'agent', conversationId },
              include: { sender: true },
            });
            io.emit('message:new', reply);
          } catch (_) { /* ignore */ }
        }, 1200 + Math.random() * 1000);
      } catch (_) { /* ignore */ }
    });

    // Create task via socket
    socket.on('task:create', async ({
      title,
      description,
      agentId,
      priority = 'medium',
    }: { title: string; description?: string; agentId?: string; priority?: string }) => {
      try {
        const task = await prisma.task.create({
          data: { title, description, agentId, priority },
          include: { agent: true },
        });
        if (agentId) {
          await prisma.agent.update({ where: { id: agentId }, data: { tasksTotal: { increment: 1 } } });
        }
        io.emit('task:new', task);
      } catch (_) { /* ignore */ }
    });

    // Pause task
    socket.on('task:pause', async ({ taskId }: { taskId: string }) => {
      try {
        const task = await prisma.task.update({
          where: { id: taskId },
          data: { status: 'paused' },
          include: { agent: true },
        });
        io.emit('task:update', task);
      } catch (_) { /* ignore */ }
    });

    // Cancel task
    socket.on('task:cancel', async ({ taskId }: { taskId: string }) => {
      try {
        const task = await prisma.task.update({
          where: { id: taskId },
          data: { status: 'cancelled' },
          include: { agent: true },
        });
        io.emit('task:update', task);
      } catch (_) { /* ignore */ }
    });

    // Reassign task
    socket.on('task:reassign', async ({ taskId, agentId }: { taskId: string; agentId: string }) => {
      try {
        const task = await prisma.task.update({
          where: { id: taskId },
          data: { agentId },
          include: { agent: true },
        });
        io.emit('task:update', task);
      } catch (_) { /* ignore */ }
    });
  });
}
