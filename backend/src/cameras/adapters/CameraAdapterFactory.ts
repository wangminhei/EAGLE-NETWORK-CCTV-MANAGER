import { ICameraAdapter } from './ICameraAdapter';
import { OnvifAdapter } from './OnvifAdapter';
import { DahuaAdapter } from './DahuaAdapter';
import { HikvisionAdapter } from './HikvisionAdapter';
import { UniviewAdapter } from './UniviewAdapter';
import { GenericAdapter } from './GenericAdapter';
import { Device } from '@prisma/client';

export class CameraAdapterFactory {
  static getAdapter(device: Device): ICameraAdapter {
    const vendor = (device.vendor || '').toLowerCase();
    
    // Fallback to ONVIF if vendor specific not supported, but ONVIF is
    // Wait, ONVIF is generic over many vendors. So if ONVIF is supported, it might be the best bet for now.
    // However, if we had vendor specific, we would return that first.
    
    if (vendor.includes('dahua')) {
      return new DahuaAdapter(device.ip, device.httpPort || 80);
    }
    
    if (vendor.includes('hikvision')) {
      return new HikvisionAdapter(device.ip, device.httpPort || 80);
    }
    
    if (vendor.includes('uniview')) {
      return new UniviewAdapter(device.ip, device.httpPort || 80);
    }

    if (device.onvifSupport) {
      return new OnvifAdapter(device.ip, device.httpPort || 80);
    }

    return new GenericAdapter(device.ip, device.httpPort || 80);
  }
}
