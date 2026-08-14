import { BaseAdapter } from './BaseAdapter';

export class UniviewAdapter extends BaseAdapter {
  supportsPasswordChange(): boolean {
    return false;
  }

  getNotSupportedReason(): string {
    return 'Uniview API integration pending for password change';
  }
}
