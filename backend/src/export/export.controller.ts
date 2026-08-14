import { Router, Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import * as xlsx from 'xlsx';

export const exportRouter = Router();
const prisma = new PrismaClient();

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const exportData = (res: Response, data: any[], format: string, filename: string) => {
  if (format === 'json') {
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', `attachment; filename=${filename}.json`);
    return res.send(JSON.stringify(data, null, 2));
  }

  // Create worksheet
  const ws = xlsx.utils.json_to_sheet(data);
  const wb = xlsx.utils.book_new();
  xlsx.utils.book_append_sheet(wb, ws, 'Data');

  if (format === 'csv') {
    const csvStr = xlsx.utils.sheet_to_csv(ws);
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename=${filename}.csv`);
    return res.send(csvStr);
  }

  if (format === 'xlsx') {
    const buffer = xlsx.write(wb, { type: 'buffer', bookType: 'xlsx' });
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename=${filename}.xlsx`);
    return res.send(buffer);
  }

  return res.status(400).json({ status: 'error', message: 'Unsupported format' });
};

exportRouter.get('/devices', async (req: Request, res: Response) => {
  try {
    const format = (req.query.format as string) || 'csv';
    const devices = await prisma.device.findMany({
      orderBy: { lastSeen: 'desc' },
      select: {
        ip: true,
        mac: true,
        vendor: true,
        model: true,
        type: true,
        status: true,
        group: true,
        tags: true,
        firstSeen: true,
        lastSeen: true
      }
    });
    return exportData(res, devices, format, 'devices_export');
  } catch (error) {
    return res.status(500).json({ status: 'error', message: 'Export failed' });
  }
});

exportRouter.get('/cameras', async (req: Request, res: Response) => {
  try {
    const format = (req.query.format as string) || 'csv';
    const cameras = await prisma.device.findMany({
      where: {
        type: { in: ['Camera', 'NVR', 'DVR'] }
      },
      orderBy: { lastSeen: 'desc' },
      select: {
        ip: true,
        mac: true,
        vendor: true,
        model: true,
        type: true,
        status: true,
        group: true,
        tags: true,
        onvifSupport: true,
        httpPort: true,
        firstSeen: true,
        lastSeen: true
      }
    });
    return exportData(res, cameras, format, 'cameras_export');
  } catch (error) {
    return res.status(500).json({ status: 'error', message: 'Export failed' });
  }
});

exportRouter.get('/logs', async (req: Request, res: Response) => {
  try {
    const format = (req.query.format as string) || 'csv';
    const logs = await prisma.log.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        device: {
          select: { ip: true, vendor: true }
        }
      }
    });

    const flatLogs = logs.map(l => ({
      timestamp: l.createdAt,
      user: l.user || 'system',
      deviceIp: l.device?.ip || '',
      deviceVendor: l.device?.vendor || '',
      action: l.action,
      message: l.message,
      result: l.result || '',
      errorCode: l.errorCode || ''
    }));

    return exportData(res, flatLogs, format, 'audit_logs_export');
  } catch (error) {
    return res.status(500).json({ status: 'error', message: 'Export failed' });
  }
});
