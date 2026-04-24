import { Router } from 'express';
import { prisma } from '../server';

const router = Router();

router.get('/', async (req, res) => {
  try {
    const { conversationId, agentId, limit = '50' } = req.query as {
      conversationId?: string;
      agentId?: string;
      limit?: string;
    };
    const where: Record<string, unknown> = {};
    if (conversationId) where.conversationId = conversationId;
    if (agentId) where.senderId = agentId;
    const messages = await prisma.message.findMany({
      where,
      include: { sender: true, conversation: true },
      orderBy: { createdAt: 'desc' },
      take: Number(limit),
    });
    res.json(messages.reverse());
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch messages' });
  }
});

router.get('/conversations', async (_req, res) => {
  try {
    const conversations = await prisma.conversation.findMany({
      include: {
        participants: { include: { agent: true } },
        messages: { orderBy: { createdAt: 'desc' }, take: 1 },
      },
      orderBy: { updatedAt: 'desc' },
    });
    res.json(conversations);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch conversations' });
  }
});

export default router;
