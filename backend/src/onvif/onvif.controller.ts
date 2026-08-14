import { Router, Request, Response } from 'express';
import { OnvifService } from './onvif.service';
import { PrismaClient } from '@prisma/client';

export const onvifRouter = Router();
const onvifService = new OnvifService();
const prisma = new PrismaClient();

onvifRouter.post('/discover', async (req: Request, res: Response) => {
  try {
    // Run asynchronously to not block response
    onvifService.discover().catch(console.error);
    res.json({ status: 'success', message: 'Discovery started' });
  } catch (error: unknown) {
    const err = error as Error;
    res.status(500).json({ status: 'error', message: err.message });
  }
});

onvifRouter.get('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const device = await prisma.device.findUnique({ where: { id } });
    
    if (!device) {
      return res.status(404).json({ status: 'error', message: 'Device not found' });
    }

    res.json({
      status: 'success',
      data: {
        capabilities: device.onvifCapabilities ? JSON.parse(device.onvifCapabilities) : null,
        services: device.onvifServices ? JSON.parse(device.onvifServices) : null,
        profiles: device.onvifProfiles ? JSON.parse(device.onvifProfiles) : null
      }
    });
  } catch (error: unknown) {
    const err = error as Error;
    res.status(500).json({ status: 'error', message: err.message });
  }
});

onvifRouter.post('/:id/test', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { username, password } = req.body;
    
    const device = await prisma.device.findUnique({ where: { id } });
    
    if (!device) {
      return res.status(404).json({ status: 'error', message: 'Device not found' });
    }
    
    if (!device.ip) {
      return res.status(400).json({ status: 'error', message: 'Device has no IP address' });
    }

    const port = device.httpPort || 80;

    const data = await onvifService.getDeviceDetails(device.ip, port, username, password);

    res.json({ status: 'success', data });
  } catch (error: unknown) {
    const err = error as Error;
    res.status(500).json({ status: 'error', message: err.message || 'Connection failed' });
  }
});
