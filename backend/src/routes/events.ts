import { Router } from 'express';
import { prisma, io } from '../server';

const router = Router();

router.post('/', async (req, res) => {
  const { agentId, type, payload } = req.body as {
    agentId?: string;
    type: string;
    payload: Record<string, unknown>;
  };
  if (!type) return res.status(400).json({ error: 'type required' });
  try {
    const log = await prisma.eventLog.create({
      data: { agentId, type, payload: JSON.stringify(payload ?? {}) },
    });
    io.emit(type, { ...payload, agentId, logId: log.id });
    return res.status(201).json(log);
  } catch (err) {
    return res.status(500).json({ error: 'Failed to log event' });
  }
});

export default router;
