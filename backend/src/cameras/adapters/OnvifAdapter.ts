import { BaseAdapter } from './BaseAdapter';
// eslint-disable-next-line @typescript-eslint/no-require-imports, @typescript-eslint/no-var-requires
const onvif = require('onvif');

export class OnvifAdapter extends BaseAdapter {
  supportsPasswordChange(): boolean {
    return false; // Safely disable for now since onvif package support varies
  }

  getNotSupportedReason(): string {
    return 'ONVIF remote password change is not fully supported by this device class yet.';
  }

  async testLogin(username: string, password: string): Promise<boolean> {
    return new Promise((resolve) => {
      new onvif.Cam({
        hostname: this.ip,
        username: username,
        password: password,
        port: this.port || 80,
        timeout: 5000
      }, (err: Error) => {
        if (err) resolve(false);
        else resolve(true);
      });
    });
  }

  async changePassword(_username: string, _oldPassword: string, _newPassword: string): Promise<void> {
    throw new Error('Method not implemented.');
  }
}

