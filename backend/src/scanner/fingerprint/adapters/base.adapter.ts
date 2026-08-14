

export interface FingerprintResult {
  match: boolean;
  type?: string;
  vendor?: string;
  model?: string;
  firmware?: string;
  httpPort?: number;
  httpsPort?: number;
  rtspPort?: number;
  onvifSupport?: boolean;
}

export abstract class BaseAdapter {
  abstract name: string;
  
  /**
   * Identifies the device based on open ports and HTTP responses
   */
  abstract identify(ip: string, openPorts: number[]): Promise<FingerprintResult>;
}
