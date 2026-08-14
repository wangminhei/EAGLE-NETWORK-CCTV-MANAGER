import { BaseAdapter } from './BaseAdapter';

export class HikvisionAdapter extends BaseAdapter {
  supportsPasswordChange(): boolean {
    return false;
  }

  getNotSupportedReason(): string {
    return 'Hikvision ISAPI integration pending for password change';
  }
}
