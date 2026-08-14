
import { BaseAdapter, FingerprintResult } from './base.adapter';

export class DahuaAdapter extends BaseAdapter {
  name = 'Dahua';

  async identify(ip: string, openPorts: number[]): Promise<FingerprintResult> {
    // Dahua default TCP port is 37777, HTTP is 80
    if (!openPorts.includes(80) && !openPorts.includes(37777)) {
      return { match: false };
    }

    // A simple fingerprint: Dahua cameras often expose 37777 and say "Login to ..." in realm or specific headers
    if (openPorts.includes(37777)) {
       return {
          match: true,
          vendor: 'Dahua',
          type: 'Camera',
          httpPort: openPorts.includes(80) ? 80 : undefined,
          rtspPort: openPorts.includes(554) ? 554 : undefined,
          onvifSupport: openPorts.includes(80) 
       };
    }

    return { match: false };
  }
}
