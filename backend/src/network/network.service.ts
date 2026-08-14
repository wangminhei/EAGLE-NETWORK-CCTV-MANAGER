import si from 'systeminformation';
import { Netmask } from 'netmask';
import { NetworkInterface } from 'shared';
import crypto from 'crypto';

export class NetworkService {
  /**
   * Scan and format all network interfaces
   */
  async getInterfaces(): Promise<NetworkInterface[]> {
    const interfaces = await si.networkInterfaces();
    
    // systeminformation networkInterfaces can be an array or a single object depending on OS/version.
    // ensure we are dealing with an array.
    const ifaces = Array.isArray(interfaces) ? interfaces : [interfaces];

    const results: NetworkInterface[] = [];

    for (const iface of ifaces) {
      if (!iface.ip4 || iface.ip4 === '127.0.0.1' || iface.ip4 === '') continue;

      let cidr = '';
      let network = '';
      let broadcast = '';
      let range = { start: '', end: '' };

      try {
        const block = new Netmask(`${iface.ip4}/${iface.ip4subnet}`);
        cidr = `${block.base}/${block.bitmask}`;
        network = block.base;
        broadcast = block.broadcast || '';
        range = { start: block.first, end: block.last };
      } catch (err) {
        // Fallback or ignore if subnet is weird
        cidr = 'Unknown';
        network = 'Unknown';
        broadcast = 'Unknown';
      }

      // Generate a stable ID for the interface based on its name or MAC
      const id = crypto.createHash('md5').update(iface.iface || iface.mac || Math.random().toString()).digest('hex');

      const dns = iface.dnsSuffix ? [iface.dnsSuffix] : [];

      results.push({
        id,
        name: iface.iface || 'Unknown',
        description: iface.ifaceName || iface.iface,
        ipv4: iface.ip4,
        ipv6: iface.ip6 || undefined,
        mac: iface.mac || undefined,
        subnet: iface.ip4subnet || '',
        cidr,
        network,
        broadcast,
        range,
        gateway: iface.default ? await this.getDefaultGateway() : undefined, // systeminformation doesn't directly return gateway per interface in networkInterfaces sometimes
        dns: dns.length > 0 ? dns : undefined,
        status: iface.operstate === 'up' ? 'Up' : iface.operstate === 'down' ? 'Down' : 'Unknown'
      });
    }

    return results;
  }

  /**
   * Helper to fetch default gateway from si.networkGatewayDefault
   */
  async getDefaultGateway(): Promise<string | undefined> {
    try {
      const defaultGateway = await si.networkGatewayDefault();
      return defaultGateway || undefined;
    } catch (e) {
      return undefined;
    }
  }

  /**
   * Get the current active interface (has default gateway)
   */
  async getCurrentInterface(): Promise<NetworkInterface | null> {
    const defaultGateway = await this.getDefaultGateway();
    const interfaces = await this.getInterfaces();
    
    // First, try to find the one with the matching gateway or the one marked as 'default' internally.
    // If not, find the first active (Up) one.
    
    // We didn't bind gateway to interfaces strictly above unless `iface.default` was true
    // Let's rely on systeminformation's default interface routing
    try {
      const defaultIfaceName = await si.networkInterfaceDefault();
      const match = interfaces.find(i => i.name === defaultIfaceName);
      if (match) {
        if (!match.gateway) match.gateway = defaultGateway;
        return match;
      }
    } catch (e) {
      // ignore
    }

    // Fallback: first up interface
    const upInterface = interfaces.find(i => i.status === 'Up');
    if (upInterface) {
      if (!upInterface.gateway) upInterface.gateway = defaultGateway;
      return upInterface;
    }

    return interfaces.length > 0 ? interfaces[0] : null;
  }
}
