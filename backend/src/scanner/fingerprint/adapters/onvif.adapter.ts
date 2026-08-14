import axios from 'axios';
import { BaseAdapter, FingerprintResult } from './base.adapter';

export class OnvifAdapter extends BaseAdapter {
  name = 'Generic ONVIF';

  async identify(ip: string, openPorts: number[]): Promise<FingerprintResult> {
    const onvifPorts = [80, 8080, 8899, 2020];
    const targetPort = onvifPorts.find(p => openPorts.includes(p));

    if (!targetPort) {
      return { match: false };
    }

    try {
      const payload = `<?xml version="1.0" encoding="utf-8"?><s:Envelope xmlns:s="http://www.w3.org/2003/05/soap-envelope"><s:Body xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xmlns:xsd="http://www.w3.org/2001/XMLSchema"><GetSystemDateAndTime xmlns="http://www.onvif.org/ver10/device/wsdl"/></s:Body></s:Envelope>`;
      
      const response = await axios.post(`http://${ip}:${targetPort}/onvif/device_service`, payload, {
        headers: {
          'Content-Type': 'application/soap+xml; charset=utf-8'
        },
        timeout: 2000,
        validateStatus: () => true
      });

      if (response.status === 200 && response.data && typeof response.data === 'string' && response.data.includes('GetSystemDateAndTimeResponse')) {
        return {
          match: true,
          type: 'Camera',
          onvifSupport: true,
          httpPort: targetPort,
          rtspPort: openPorts.includes(554) ? 554 : undefined
        };
      }
    } catch (e) {
      // ignore
    }

    return { match: false };
  }
}
