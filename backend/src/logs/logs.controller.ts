import { Router, Request, Response } from 'express';
import { PrismaClient, Prisma } from '@prisma/client';

export const logsRouter = Router();
const prisma = new PrismaClient();

logsRouter.get('/', async (req: Request, res: Response) => {
  try {
    const { deviceId, action, result, startDate, endDate, page = '1', limit = '50' } = req.query;

    const where: Prisma.LogWhereInput = {};

    if (deviceId) {
      where.deviceId = deviceId as string;
    }
    
    if (action) {
      where.action = action as string;
    }

    if (result) {
      where.result = result as string;
    }

    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) where.createdAt.gte = new Date(startDate as string);
      if (endDate) where.createdAt.lte = new Date(endDate as string);
    }

    const pageNum = parseInt(page as string, 10);
    const limitNum = parseInt(limit as string, 10);

    const [logs, total] = await Promise.all([
      prisma.log.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (pageNum - 1) * limitNum,
        take: limitNum,
        include: {
          device: { select: { ip: true, vendor: true } }
        }
      }),
      prisma.log.count({ where })
    ]);

    return res.json({
      status: 'success',
      data: logs,
      meta: {
        total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(total / limitNum)
      }
    });
  } catch (error) {
    console.error('Error fetching logs:', error);
    return res.status(500).json({ status: 'error', message: 'Failed to fetch logs' });
  }
});
