import { BaseAdapter } from './BaseAdapter';

export class GenericAdapter extends BaseAdapter {
  supportsPasswordChange(): boolean {
    return false;
  }

  getNotSupportedReason(): string {
    return 'Generic device password change is not supported';
  }
}
