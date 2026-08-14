import { ICameraAdapter } from './ICameraAdapter';

export abstract class BaseAdapter implements ICameraAdapter {
  protected ip: string;
  protected port: number;

  constructor(ip: string, port: number) {
    this.ip = ip;
    this.port = port;
  }

  supportsPasswordChange(): boolean {
    return false;
  }

  getNotSupportedReason(): string {
    return 'Not implemented';
  }

  async testLogin(username: string, password: string): Promise<boolean> {
    // Basic HTTP Auth fallback
    try {
      const protocol = this.port === 443 ? 'https' : 'http';
      const url = `${protocol}://${this.ip}:${this.port}/`;
      
      const credentials = Buffer.from(`${username}:${password}`).toString('base64');
      const response = await fetch(url, {
        headers: {
          'Authorization': `Basic ${credentials}`
        },
        signal: AbortSignal.timeout(5000)
      });
      
      return response.status !== 401;
    } catch {
      return false;
    }
  }

  async changePassword(_username: string, _oldPassword: string, _newPassword: string): Promise<void> {
    throw new Error('Method not implemented.');
  }
}
