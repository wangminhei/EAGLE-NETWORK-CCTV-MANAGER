import { PrismaClient } from '@prisma/client';
import pino from 'pino';
// eslint-disable-next-line @typescript-eslint/no-require-imports, @typescript-eslint/no-var-requires
const onvif = require('onvif');

const prisma = new PrismaClient();
const logger = pino();

export class OnvifService {
  /**
   * Run WS-Discovery to find ONVIF devices on the network.
   * This broadcasts a UDP packet and listens for responses.
   */
  async discover(): Promise<void> {
    return new Promise((resolve) => {
      onvif.Discovery.probe({ timeout: 5000 }, async (err: Error | null, cameras: Record<string, unknown>[]) => {
        if (err) {
          logger.error(err, 'WS-Discovery failed');
          return resolve();
        }

        logger.info(`Found ${cameras.length} ONVIF devices via WS-Discovery`);

        for (const cam of cameras) {
          const ip = cam.hostname as string;
          const port = cam.port as number;
          
          if (!ip) continue;

          try {
            // Upsert basic info into DB
            await prisma.device.upsert({
              where: { ip },
              update: {
                onvifSupport: true,
                httpPort: port,
                type: 'Camera',
                status: 'Online',
              },
              create: {
                ip,
                type: 'Camera',
                status: 'Online',
                onvifSupport: true,
                httpPort: port,
              }
            });
          } catch (e) {
            logger.error(e, `Failed to upsert discovered ONVIF device ${ip}`);
          }
        }
        
        resolve();
      });
    });
  }

  /**
   * Connect to an ONVIF device using provided credentials and fetch details.
   */
  async getDeviceDetails(ip: string, port: number, user?: string, pass?: string) {
    return new Promise((resolve, reject) => {
      const cam = new onvif.Cam({
        hostname: ip,
        username: user || '',
        password: pass || '',
        port: port || 80
      }, async (err: Error) => {
        if (err) {
          logger.error(err, `Failed to connect to ONVIF device at ${ip}`);
          return reject(err);
        }

        try {
          // Get basic information
          const info = await this.getDeviceInformation(cam);
          const services = cam.services;
          const profiles = cam.profiles;
          
          // Optionally extract RTSP URIs from profiles if supported
          const streamUris = await this.getStreamUris(cam, profiles);

          const result = {
            manufacturer: info.manufacturer,
            model: info.model,
            firmware: info.firmwareVersion,
            serialNumber: info.serialNumber,
            hardwareId: info.hardwareId,
            onvifServices: services,
            onvifProfiles: streamUris // Enhanced profiles with URIs
          };

          // Save non-sensitive info to DB
          await prisma.device.update({
            where: { ip },
            data: {
              vendor: info.manufacturer || undefined,
              model: info.model || undefined,
              firmware: info.firmwareVersion || undefined,
              serialNumber: info.serialNumber || undefined,
              hardwareId: info.hardwareId || undefined,
              onvifCapabilities: cam.capabilities ? JSON.stringify(cam.capabilities) : undefined,
              onvifServices: services ? JSON.stringify(services) : undefined,
              onvifProfiles: streamUris ? JSON.stringify(streamUris) : undefined
            }
          });

          resolve(result);

        } catch (fetchErr) {
          reject(fetchErr);
        }
      });
    });
  }

  private getDeviceInformation(cam: Record<string, unknown>): Promise<Record<string, unknown>> {
    return new Promise((resolve) => {
      // @ts-expect-error dynamic call
      cam.getDeviceInformation((err: Error, info: Record<string, unknown>) => {
        if (err) return resolve({}); // Ignore errors, return empty
        resolve(info);
      });
    });
  }

  private getStreamUris(cam: Record<string, unknown>, profiles: Record<string, unknown>[]): Promise<Record<string, unknown>[]> {
    return new Promise((resolve) => {
      if (!profiles || !Array.isArray(profiles)) return resolve([]);
      
      const enhancedProfiles: Record<string, unknown>[] = [];
      let pending = profiles.length;

      if (pending === 0) return resolve([]);

      profiles.forEach(profile => {
        // Create a copy of the profile
        const p = { ...profile };
        
        // @ts-expect-error dynamic call
        cam.getStreamUri({ protocol: 'RTSP', profileToken: profile.token }, (err: Error, stream: Record<string, unknown>) => {
          if (!err && stream && stream.uri) {
            p.streamUri = stream.uri;
          }
          enhancedProfiles.push(p);
          pending--;
          
          if (pending === 0) {
            resolve(enhancedProfiles);
          }
        });
      });
    });
  }
}
