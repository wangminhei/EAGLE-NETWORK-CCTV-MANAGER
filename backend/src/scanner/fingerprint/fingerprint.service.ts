import * as net from 'net';
import { PrismaClient } from '@prisma/client';
import pino from 'pino';
import { BaseAdapter } from './adapters/base.adapter';
import { HikvisionAdapter } from './adapters/hikvision.adapter';
import { DahuaAdapter } from './adapters/dahua.adapter';
import { OnvifAdapter } from './adapters/onvif.adapter';

const prisma = new PrismaClient();
const logger = pino();

export class FingerprintService {
  private adapters: BaseAdapter[] = [
    new HikvisionAdapter(),
    new DahuaAdapter(),
    new OnvifAdapter()
  ];

  // Common ports to scan (HTTP, HTTPS, RTSP, ONVIF defaults, Hikvision, Dahua)
  private commonPorts = [80, 443, 554, 8000, 8080, 8899, 37777];

  async identifyDevice(ip: string): Promise<void> {
    try {
      const openPorts = await this.scanPorts(ip, this.commonPorts);
      
      if (openPorts.length === 0) {
        return; // Nothing to fingerprint
      }

      logger.info(`Fingerprinting ${ip} with open ports: ${openPorts.join(', ')}`);

      let matchedData = null;

      for (const adapter of this.adapters) {
        const result = await adapter.identify(ip, openPorts);
        if (result.match) {
          logger.info(`Matched adapter ${adapter.name} for IP ${ip}`);
          matchedData = result;
          break;
        }
      }

      // If no adapter matched but port 80/443 is open, it might be a generic router/PC
      if (!matchedData) {
        if (openPorts.includes(80) || openPorts.includes(443)) {
          // Fallback basic check
          matchedData = { match: true, type: 'Unknown', openPorts: openPorts.join(',') };
        }
      }

      if (matchedData) {
        await prisma.device.update({
          where: { ip },
          data: {
            vendor: matchedData.vendor,
            type: matchedData.type || 'Unknown',
            model: matchedData.model,
            firmware: matchedData.firmware,
            httpPort: matchedData.httpPort,
            httpsPort: matchedData.httpsPort,
            rtspPort: matchedData.rtspPort,
            onvifSupport: matchedData.onvifSupport,
            openPorts: openPorts.join(',')
          }
        });
      }

    } catch (e) {
      logger.error(e, `Error fingerprinting ${ip}`);
    }
  }

  private async scanPorts(ip: string, ports: number[]): Promise<number[]> {
    const openPorts: number[] = [];
    
    const checkPort = (port: number) => {
      return new Promise<void>((resolve) => {
        const socket = new net.Socket();
        socket.setTimeout(1000); // 1s timeout for port scan
        
        socket.on('connect', () => {
          openPorts.push(port);
          socket.destroy();
          resolve();
        });
        
        socket.on('timeout', () => {
          socket.destroy();
          resolve();
        });
        
        socket.on('error', () => {
          socket.destroy();
          resolve();
        });
        
        socket.connect(port, ip);
      });
    };

    // Scan ports in parallel
    await Promise.all(ports.map(port => checkPort(port)));
    
    return openPorts;
  }
}
