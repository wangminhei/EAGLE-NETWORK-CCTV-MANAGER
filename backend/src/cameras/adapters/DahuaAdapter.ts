import { BaseAdapter } from './BaseAdapter';

export class DahuaAdapter extends BaseAdapter {
  supportsPasswordChange(): boolean {
    return false;
  }

  getNotSupportedReason(): string {
    return 'Dahua API integration pending for password change';
  }
}
