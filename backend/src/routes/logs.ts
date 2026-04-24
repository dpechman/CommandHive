import { Router } from 'express';
import { prisma } from '../server';

const router = Router();

router.get('/', async (req, res) => {
  try {
    const { agentId, type, limit = '100' } = req.query as {
      agentId?: string;
      type?: string;
      limit?: string;
    };
    const where: Record<string, unknown> = {};
    if (agentId) where.agentId = agentId;
    if (type) where.type = type;

    const logs = await prisma.eventLog.findMany({
      where,
      include: { agent: true },
      orderBy: { createdAt: 'desc' },
      take: Number(limit),
    });
    res.json(logs);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch logs' });
  }
});

export default router;
