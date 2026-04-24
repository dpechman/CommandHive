import { Router } from 'express';
import { prisma, io } from '../server';

const router = Router();

router.get('/', async (req, res) => {
  try {
    const { status, agentId } = req.query as { status?: string; agentId?: string };
    const where: Record<string, unknown> = {};
    if (status) where.status = status;
    if (agentId) where.agentId = agentId;
    const tasks = await prisma.task.findMany({
      where,
      include: { agent: true },
      orderBy: { createdAt: 'desc' },
    });
    res.json(tasks);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch tasks' });
  }
});

router.post('/', async (req, res) => {
  const { title, description, priority = 'medium', agentId } = req.body as {
    title: string;
    description?: string;
    priority?: string;
    agentId?: string;
  };
  if (!title) return res.status(400).json({ error: 'title required' });

  try {
    const task = await prisma.task.create({
      data: { title, description, priority, agentId },
      include: { agent: true },
    });
    if (agentId) {
      await prisma.agent.update({ where: { id: agentId }, data: { tasksTotal: { increment: 1 } } });
    }
    io.emit('task:new', task);
    return res.status(201).json(task);
  } catch (err) {
    return res.status(500).json({ error: 'Failed to create task' });
  }
});

router.patch('/:id', async (req, res) => {
  const { status, agentId, priority } = req.body as {
    status?: string;
    agentId?: string;
    priority?: string;
  };
  try {
    const data: Record<string, unknown> = {};
    if (status) data.status = status;
    if (agentId !== undefined) data.agentId = agentId;
    if (priority) data.priority = priority;

    const task = await prisma.task.update({
      where: { id: req.params.id },
      data,
      include: { agent: true },
    });

    if (status === 'done') {
      io.emit('task:done', task);
      if (task.agentId) {
        await prisma.agent.update({
          where: { id: task.agentId },
          data: { tasksDone: { increment: 1 } },
        });
      }
    } else {
      io.emit('task:update', task);
    }

    return res.json(task);
  } catch (err) {
    return res.status(500).json({ error: 'Failed to update task' });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    await prisma.task.delete({ where: { id: req.params.id } });
    io.emit('task:update', { id: req.params.id, status: 'cancelled' });
    return res.json({ success: true });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to delete task' });
  }
});

export default router;
