import ping from 'ping';
import pLimit from 'p-limit';
import { exec } from 'child_process';
import { promisify } from 'util';
import { NetworkInterface, ScannerStatus } from 'shared';
import { PrismaClient } from '@prisma/client';
import pino from 'pino';
import { FingerprintService } from './fingerprint/fingerprint.service';
// eslint-disable-next-line @typescript-eslint/no-require-imports, @typescript-eslint/no-var-requires
const macLookup = require('mac-lookup');

const execAsync = promisify(exec);
const prisma = new PrismaClient();
const logger = pino();

export class ScannerService {
  private currentStatus: ScannerStatus = {
    isScanning: false,
    progress: 0,
    total: 0,
    message: 'Idle'
  };

  private abortController: AbortController | null = null;

  getStatus(): ScannerStatus {
    return this.currentStatus;
  }

  stopScan() {
    if (this.abortController) {
      this.abortController.abort();
      this.abortController = null;
    }
    this.currentStatus.isScanning = false;
    this.currentStatus.message = 'Scan stopped';
  }

  async startScan(networkIface: NetworkInterface) {
    if (this.currentStatus.isScanning) {
      throw new Error('Scan already in progress');
    }

    this.abortController = new AbortController();
    const signal = this.abortController.signal;

    this.currentStatus = {
      isScanning: true,
      progress: 0,
      total: 0,
      message: 'Generating IP range...'
    };

    try {
      const { start, end } = networkIface.range;
      const ipsToScan = this.generateIpRange(start, end);
      
      this.currentStatus.total = ipsToScan.length;
      this.currentStatus.message = `Pinging ${ipsToScan.length} hosts...`;

      // Limit concurrency to avoid network congestion
      const limit = pLimit(50);
      let completed = 0;
      const onlineHosts: string[] = [];

      const pingTasks = ipsToScan.map(ip => limit(async () => {
        if (signal.aborted) return;
        
        try {
          const res = await ping.promise.probe(ip, { timeout: 2 });
          if (res.alive) {
            onlineHosts.push(ip);
          }
        } catch (e) {
          // Ignore ping errors
        } finally {
          if (!signal.aborted) {
            completed++;
            this.currentStatus.progress = Math.round((completed / this.currentStatus.total) * 50); // 50% for pinging
          }
        }
      }));

      await Promise.all(pingTasks);

      if (signal.aborted) return;

      this.currentStatus.message = 'Resolving MAC addresses via ARP...';
      
      // Parse ARP table to get MAC addresses
      const arpCache = await this.getArpCache();

      const devices = [];

      // Always include the current machine's IP if it's in the range
      if (!onlineHosts.includes(networkIface.ipv4)) {
         onlineHosts.push(networkIface.ipv4);
      }

      for (let i = 0; i < onlineHosts.length; i++) {
        if (signal.aborted) return;
        const ip = onlineHosts[i];
        
        let mac = arpCache[ip];
        if (ip === networkIface.ipv4) {
          mac = networkIface.mac || ''; // Use own mac for local IP
        }

        let vendor: string | null = null;
        if (mac) {
          try {
            vendor = await new Promise((resolve) => {
              macLookup.lookup(mac, (err: Error | null, name: string | null) => {
                resolve(name || null);
              });
            });
          } catch (e) {
             // Ignore lookup errors
          }
        }

        devices.push({
          ip,
          mac: mac ? this.normalizeMac(mac) : null,
          hostname: null, // Basic phase 3
          vendor,
          status: 'Online',
          lastSeen: new Date()
        });
        
        this.currentStatus.progress = 50 + Math.round(((i + 1) / onlineHosts.length) * 50); // Next 50%
      }

      this.currentStatus.message = 'Saving to database...';

      // Save to database
      for (const d of devices) {
        if (signal.aborted) return;
        await prisma.device.upsert({
          where: { ip: d.ip },
          update: {
            mac: d.mac || undefined,
            vendor: d.vendor || undefined,
            status: d.status,
            lastSeen: d.lastSeen
          },
          create: {
            ip: d.ip,
            mac: d.mac || undefined,
            vendor: d.vendor || undefined,
            status: d.status,
            firstSeen: d.lastSeen,
            lastSeen: d.lastSeen,
            type: 'Unknown'
          }
        });
      }

      this.currentStatus.message = 'Fingerprinting devices...';
      
      const fingerprintService = new FingerprintService();
      // Run fingerprinting asynchronously so it doesn't block UI progress completely,
      // but we await it to ensure it completes before scan is completely done.
      // We process them in chunks or Promise.all if it's safe.
      const fpTasks = devices.map((d) => limit(async () => {
         if (signal.aborted) return;
         await fingerprintService.identifyDevice(d.ip);
         // update progress? It's fine to leave at 100% or scale it.
      }));
      await Promise.all(fpTasks);

      this.currentStatus.isScanning = false;
      this.currentStatus.progress = 100;
      this.currentStatus.message = 'Scan completed';

    } catch (error) {
      logger.error(error);
      this.currentStatus.isScanning = false;
      this.currentStatus.message = 'Scan failed';
    } finally {
      this.abortController = null;
    }
  }

  private generateIpRange(start: string, end: string): string[] {
    const ip2long = (ip: string) => ip.split('.').reduce((ipInt, octet) => (ipInt << 8) + parseInt(octet, 10), 0) >>> 0;
    const long2ip = (ipInt: number) => [ (ipInt >>> 24), (ipInt >> 16 & 255), (ipInt >> 8 & 255), (ipInt & 255) ].join('.');
    
    const startNum = ip2long(start);
    const endNum = ip2long(end);
    
    const ips = [];
    for (let i = startNum; i <= endNum; i++) {
      ips.push(long2ip(i));
    }
    return ips;
  }

  private async getArpCache(): Promise<Record<string, string>> {
    const cache: Record<string, string> = {};
    try {
      // Windows arp command
      const { stdout } = await execAsync('arp -a');
      const lines = stdout.split('\n');
      for (const line of lines) {
        const parts = line.trim().split(/\s+/);
        if (parts.length >= 3) {
          const ip = parts[0];
          const mac = parts[1];
          // Check if valid IP and MAC format
          if (/^(\d{1,3}\.){3}\d{1,3}$/.test(ip) && /^([0-9A-Fa-f]{2}[:-]){5}([0-9A-Fa-f]{2})$/.test(mac)) {
            cache[ip] = mac;
          }
        }
      }
    } catch (e) {
      logger.error(e, 'Failed to run arp -a');
    }
    return cache;
  }

  private normalizeMac(mac: string): string {
    return mac.replace(/-/g, ':').toUpperCase();
  }
}
