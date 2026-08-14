import axios from 'axios';
import { BaseAdapter, FingerprintResult } from './base.adapter';

export class HikvisionAdapter extends BaseAdapter {
  name = 'Hikvision';

  async identify(ip: string, openPorts: number[]): Promise<FingerprintResult> {
    if (!openPorts.includes(80) && !openPorts.includes(8000)) {
      return { match: false };
    }

    try {
      const response = await axios.get(`http://${ip}`, {
        timeout: 2000,
        validateStatus: () => true, // resolve on all status codes
      });

      const serverHeader = (response.headers['server'] || '').toString();
      
      // Hikvision devices typically have customized server headers or specific realms
      if (serverHeader.includes('App-webs/') || serverHeader.includes('webserver') || serverHeader.includes('DNVRS-Webs')) {
        return {
          match: true,
          vendor: 'Hikvision',
          type: serverHeader.includes('DNVRS') ? 'NVR' : 'Camera',
          httpPort: openPorts.includes(80) ? 80 : undefined,
          rtspPort: openPorts.includes(554) ? 554 : undefined,
          onvifSupport: openPorts.includes(80) // Often ONVIF is on 80 for Hikvision
        };
      }
    } catch (e) {
      // ignore
    }

    return { match: false };
  }
}
