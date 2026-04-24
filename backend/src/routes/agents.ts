import { Router } from 'express';
import { prisma } from '../server';

const router = Router();

router.get('/', async (_req, res) => {
  try {
    const agents = await prisma.agent.findMany({ orderBy: { department: 'asc' } });
    res.json(agents);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch agents' });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const agent = await prisma.agent.findUnique({
      where: { id: req.params.id },
      include: {
        tasks: { orderBy: { createdAt: 'desc' }, take: 10 },
        sentMessages: { orderBy: { createdAt: 'desc' }, take: 20, include: { conversation: true } },
        logs: { orderBy: { createdAt: 'desc' }, take: 20 },
        metrics: { orderBy: { recordedAt: 'desc' }, take: 10 },
      },
    });
    if (!agent) return res.status(404).json({ error: 'Agent not found' });
    return res.json(agent);
  } catch (err) {
    return res.status(500).json({ error: 'Failed to fetch agent' });
  }
});

router.post('/:id/message', async (req, res) => {
  const { content, senderType = 'human', conversationId } = req.body as {
    content: string;
    senderType?: string;
    conversationId?: string;
  };
  if (!content) return res.status(400).json({ error: 'content required' });

  try {
    const msg = await prisma.message.create({
      data: { content, senderId: req.params.id, senderType, conversationId },
      include: { sender: true },
    });

    const { io } = await import('../server');
    io.emit('message:new', msg);

    // Simulate agent reply after 1.5s
    setTimeout(async () => {
      const replies = [
        'Entendido. Processando sua solicitação.',
        'Vou verificar isso imediatamente.',
        'Tarefa recebida. Iniciando execução.',
        'Análise em andamento. Retorno em breve.',
        'Confirmado. Executando conforme instruído.',
      ];
      const replyContent = replies[Math.floor(Math.random() * replies.length)];
      try {
        const reply = await prisma.message.create({
          data: { content: replyContent, senderId: req.params.id, senderType: 'agent', conversationId },
          include: { sender: true },
        });
        io.emit('message:new', reply);
      } catch (_) { /* ignore */ }
    }, 1500);

    return res.status(201).json(msg);
  } catch (err) {
    return res.status(500).json({ error: 'Failed to send message' });
  }
});

export default router;
