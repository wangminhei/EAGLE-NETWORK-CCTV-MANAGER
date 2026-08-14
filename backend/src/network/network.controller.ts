import { Router, Request, Response, NextFunction } from 'express';
import { NetworkService } from './network.service';

const router = Router();
const networkService = new NetworkService();

// GET /api/network/interfaces
router.get('/interfaces', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const interfaces = await networkService.getInterfaces();
    res.json({
      status: 'success',
      data: interfaces
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/network/current
router.get('/current', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const current = await networkService.getCurrentInterface();
    if (!current) {
      return res.status(404).json({
        status: 'error',
        message: 'No active network interface found'
      });
    }
    res.json({
      status: 'success',
      data: current
    });
  } catch (error) {
    next(error);
  }
});

export default router;
