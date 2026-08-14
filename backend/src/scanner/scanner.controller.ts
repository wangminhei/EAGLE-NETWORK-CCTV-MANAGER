import { Router, Request, Response, NextFunction } from 'express';
import { ScannerService } from './scanner.service';

const router = Router();
const scannerService = new ScannerService();

// POST /api/scanner/start
router.post('/start', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { networkInterface } = req.body;
    if (!networkInterface || !networkInterface.range) {
      return res.status(400).json({ status: 'error', message: 'Missing network interface data' });
    }
    
    // Background execution
    scannerService.startScan(networkInterface).catch(e => console.error(e));
    
    res.json({
      status: 'success',
      message: 'Scan started'
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/scanner/status
router.get('/status', (req: Request, res: Response) => {
  res.json({
    status: 'success',
    data: scannerService.getStatus()
  });
});

// POST /api/scanner/stop
router.post('/stop', (req: Request, res: Response) => {
  scannerService.stopScan();
  res.json({
    status: 'success',
    message: 'Scan stopped'
  });
});

export default router;
