import { Router, Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { encrypt } from '../utils/crypto';
import { OnvifService } from '../onvif/onvif.service';
import { CameraAdapterFactory } from './adapters/CameraAdapterFactory';

export const camerasRouter = Router();
const prisma = new PrismaClient();
const onvifService = new OnvifService();

camerasRouter.get('/:id/capabilities', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const device = await prisma.device.findUnique({ where: { id } });
    if (!device) {
      return res.status(404).json({ status: 'error', message: 'Device not found' });
    }
    
    const adapter = CameraAdapterFactory.getAdapter(device);
    const supported = adapter.supportsPasswordChange();
    const reason = supported ? '' : adapter.getNotSupportedReason();

    return res.json({
      status: 'success',
      data: {
        supportsPasswordChange: supported,
        reason
      }
    });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Internal server error';
    return res.status(500).json({ status: 'error', message: msg });
  }
});

camerasRouter.post('/:id/change-password', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { username, currentPassword, newPassword } = req.body;

    const device = await prisma.device.findUnique({ where: { id } });
    if (!device) {
      return res.status(404).json({ status: 'error', message: 'Device not found' });
    }

    const adapter = CameraAdapterFactory.getAdapter(device);
    
    if (!adapter.supportsPasswordChange()) {
      return res.status(400).json({ status: 'error', message: adapter.getNotSupportedReason() });
    }

    // Attempt password change
    await adapter.changePassword(username, currentPassword, newPassword);

    // If successful, log the event
    await prisma.log.create({
      data: {
        deviceId: device.id,
        action: 'PASSWORD_CHANGE',
        message: `Password changed successfully for device ${device.ip} via ${adapter.constructor.name}`,
        result: 'Success',
        user: 'admin'
      }
    });

    // Encrypt and update new password if credentials were saved previously
    if (device.authUsername === username) {
      await prisma.device.update({
        where: { id },
        data: { authPassword: encrypt(newPassword) }
      });
    }

    return res.json({ status: 'success', message: 'Password changed successfully' });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Failed to change password';
    // Log failure
    await prisma.log.create({
      data: {
        deviceId: req.params.id,
        action: 'PASSWORD_CHANGE',
        message: `Password change failed: ${msg}`,
        result: 'Failed',
        user: 'admin',
        errorCode: 'AUTH_ERR'
      }
    });
    return res.status(500).json({ status: 'error', message: msg });
  }
});

camerasRouter.post('/:id/test-auth', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { username, password, authType, save } = req.body;

    const device = await prisma.device.findUnique({ where: { id } });
    if (!device) {
      return res.status(404).json({ status: 'error', message: 'Device not found' });
    }

    if (!device.ip) {
      return res.status(400).json({ status: 'error', message: 'Device IP not found' });
    }

    let authSuccess = false;

    if (authType === 'ONVIF') {
      try {
        // Test ONVIF auth by fetching device details
        const port = device.httpPort || 80;
        await onvifService.getDeviceDetails(device.ip, port, username, password);
        authSuccess = true;
      } catch (err: unknown) {
        authSuccess = false;
      }
    } else {
      // Basic HTTP auth fallback test
      try {
        const port = device.httpPort || 80;
        const protocol = port === 443 ? 'https' : 'http';
        const url = `${protocol}://${device.ip}:${port}/`;
        
        const credentials = Buffer.from(`${username}:${password}`).toString('base64');
        const response = await fetch(url, {
          headers: {
            'Authorization': `Basic ${credentials}`
          },
          // timeout to prevent hanging
          signal: AbortSignal.timeout(5000)
        });
        
        // If we don't get 401 Unauthorized, we consider it a success for testing purposes
        if (response.status !== 401) {
          authSuccess = true;
        }
      } catch (err: unknown) {
        authSuccess = false; // network error or timeout
      }
    }

    if (authSuccess) {
      if (save) {
        await prisma.device.update({
          where: { id },
          data: {
            authType,
            authUsername: username,
            authPassword: encrypt(password)
          }
        });
      }
      return res.json({ status: 'success', message: 'Authentication successful' });
    } else {
      return res.status(401).json({ status: 'error', message: 'Authentication failed' });
    }
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Authentication failed';
    return res.status(500).json({ status: 'error', message: msg });
  }
});

camerasRouter.post('/bulk/auth-test', async (req: Request, res: Response) => {
  try {
    const { deviceIds, username, password, authType, save } = req.body;
    if (!Array.isArray(deviceIds) || deviceIds.length === 0) {
      return res.status(400).json({ status: 'error', message: 'deviceIds array is required' });
    }

    const devices = await prisma.device.findMany({ where: { id: { in: deviceIds } } });
    const results = [];

    for (const device of devices) {
      const adapter = CameraAdapterFactory.getAdapter(device);
      const isOk = await adapter.testLogin(username, password);
      
      if (isOk) {
        if (save) {
          const encPassword = encrypt(password);
          await prisma.device.update({
            where: { id: device.id },
            data: { authUsername: username, authPassword: encPassword, authType: authType || 'HTTP' }
          });
        }
        await prisma.log.create({
          data: { deviceId: device.id, action: 'AUTH_TEST', message: 'Bulk authentication test successful', result: 'Success', user: 'admin' }
        });
        results.push({ id: device.id, status: 'success', message: 'Authenticated' });
      } else {
        await prisma.log.create({
          data: { deviceId: device.id, action: 'AUTH_TEST', message: 'Bulk authentication test failed', result: 'Failed', user: 'admin' }
        });
        results.push({ id: device.id, status: 'error', message: 'Authentication failed' });
      }
    }

    return res.json({ status: 'success', data: results });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Bulk auth test failed';
    return res.status(500).json({ status: 'error', message: msg });
  }
});

camerasRouter.post('/bulk/change-password', async (req: Request, res: Response) => {
  try {
    const { deviceIds, username, currentPassword, newPassword } = req.body;
    if (!Array.isArray(deviceIds) || deviceIds.length === 0) {
      return res.status(400).json({ status: 'error', message: 'deviceIds array is required' });
    }

    const devices = await prisma.device.findMany({ where: { id: { in: deviceIds } } });
    const results = [];

    for (const device of devices) {
      const adapter = CameraAdapterFactory.getAdapter(device);
      
      if (!adapter.supportsPasswordChange()) {
        results.push({ id: device.id, status: 'error', message: adapter.getNotSupportedReason() });
        continue;
      }

      const isOk = await adapter.testLogin(username, currentPassword);
      if (!isOk) {
        results.push({ id: device.id, status: 'error', message: 'Current password incorrect' });
        continue;
      }

      try {
        await adapter.changePassword(username, currentPassword, newPassword);
        
        if (device.authUsername === username) {
           await prisma.device.update({
             where: { id: device.id },
             data: { authPassword: encrypt(newPassword) }
           });
        }
        
        await prisma.log.create({
          data: { deviceId: device.id, action: 'BULK_PASSWORD_CHANGE', message: 'Password changed successfully', result: 'Success', user: 'admin' }
        });
        results.push({ id: device.id, status: 'success', message: 'Password changed' });
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Failed';
        await prisma.log.create({
          data: { deviceId: device.id, action: 'BULK_PASSWORD_CHANGE', message: msg, result: 'Failed', user: 'admin', errorCode: 'BULK_ERR' }
        });
        results.push({ id: device.id, status: 'error', message: msg });
      }
    }

    return res.json({ status: 'success', data: results });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Bulk password change failed';
    return res.status(500).json({ status: 'error', message: msg });
  }
});
