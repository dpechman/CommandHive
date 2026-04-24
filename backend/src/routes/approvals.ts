import { Router } from 'express';
import { prisma, io } from '../server';

const router = Router();

router.get('/', async (_req, res) => {
  try {
    const approvals = await prisma.approval.findMany({ orderBy: { createdAt: 'desc' } });
    res.json(approvals);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch approvals' });
  }
});

router.post('/:id/approve', async (req, res) => {
  const { resolution } = req.body as { resolution?: string };
  try {
    const approval = await prisma.approval.update({
      where: { id: req.params.id },
      data: { status: 'approved', resolution, resolvedAt: new Date() },
    });
    io.emit('approval:resolved', { ...approval, action: 'approved' });
    return res.json(approval);
  } catch (err) {
    return res.status(500).json({ error: 'Failed to approve' });
  }
});

router.post('/:id/reject', async (req, res) => {
  const { resolution } = req.body as { resolution?: string };
  try {
    const approval = await prisma.approval.update({
      where: { id: req.params.id },
      data: { status: 'rejected', resolution, resolvedAt: new Date() },
    });
    io.emit('approval:resolved', { ...approval, action: 'rejected' });
    return res.json(approval);
  } catch (err) {
    return res.status(500).json({ error: 'Failed to reject' });
  }
});

router.post('/', async (req, res) => {
  const { title, description, amount, currency = 'BRL', requestedBy } = req.body as {
    title: string;
    description?: string;
    amount?: number;
    currency?: string;
    requestedBy?: string;
  };
  if (!title) return res.status(400).json({ error: 'title required' });
  try {
    const approval = await prisma.approval.create({
      data: { title, description, amount, currency, requestedBy },
    });
    io.emit('approval:requested', approval);
    return res.status(201).json(approval);
  } catch (err) {
    return res.status(500).json({ error: 'Failed to create approval' });
  }
});

export default router;
