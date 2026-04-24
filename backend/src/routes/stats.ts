import { Router } from 'express';
import { prisma } from '../server';

const router = Router();

router.get('/', async (_req, res) => {
  try {
    const [
      totalAgents,
      onlineAgents,
      openTasks,
      pendingApprovals,
      doneTasks,
      totalTasks,
      errorAgents,
    ] = await Promise.all([
      prisma.agent.count(),
      prisma.agent.count({ where: { status: { in: ['active', 'busy', 'processing'] } } }),
      prisma.task.count({ where: { status: { in: ['open', 'in_progress', 'blocked'] } } }),
      prisma.approval.count({ where: { status: 'pending' } }),
      prisma.task.count({ where: { status: 'done' } }),
      prisma.task.count(),
      prisma.agent.count({ where: { status: 'error' } }),
    ]);

    const agents = await prisma.agent.findMany();
    const totalCost = agents.reduce((sum, a) => sum + a.totalCost, 0);
    const avgProductivity = agents.length
      ? agents.reduce((sum, a) => sum + a.productivity, 0) / agents.length
      : 0;

    const throughput = totalTasks > 0 ? Math.round((doneTasks / totalTasks) * 100) : 0;

    res.json({
      totalAgents,
      onlineAgents,
      openTasks,
      pendingApprovals,
      doneTasks,
      totalTasks,
      errorAgents,
      totalCost: Math.round(totalCost * 100) / 100,
      avgProductivity: Math.round(avgProductivity * 10) / 10,
      throughput,
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch stats' });
  }
});

export default router;
