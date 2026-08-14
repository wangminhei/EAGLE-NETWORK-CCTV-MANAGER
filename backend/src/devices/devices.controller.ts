import { Router, Request, Response, NextFunction } from 'express';
import { PrismaClient } from '@prisma/client';

const router = Router();
const prisma = new PrismaClient();

// GET /api/devices
router.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const devices = await prisma.device.findMany({
      orderBy: { lastSeen: 'desc' }
    });
    res.json({
      status: 'success',
      data: devices
    });
  } catch (error) {
    next(error);
  }
});

// POST /api/devices/bulk/update
router.post('/bulk/update', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { deviceIds, group, tags } = req.body;
    
    if (!Array.isArray(deviceIds) || deviceIds.length === 0) {
      return res.status(400).json({ status: 'error', message: 'deviceIds array is required' });
    }

    const dataToUpdate: Record<string, string> = {};
    if (group !== undefined) dataToUpdate.group = group;
    if (tags !== undefined) dataToUpdate.tags = tags;

    if (Object.keys(dataToUpdate).length === 0) {
      return res.status(400).json({ status: 'error', message: 'No fields to update' });
    }

    const result = await prisma.device.updateMany({
      where: {
        id: { in: deviceIds }
      },
      data: dataToUpdate
    });

    res.json({
      status: 'success',
      data: { count: result.count }
    });
  } catch (error) {
    next(error);
  }
});

export default router;
