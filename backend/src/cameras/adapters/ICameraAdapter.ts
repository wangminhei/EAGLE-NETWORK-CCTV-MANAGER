export interface ICameraAdapter {
  supportsPasswordChange(): boolean;
  getNotSupportedReason(): string;
  testLogin(username: string, password: string): Promise<boolean>;
  changePassword(username: string, oldPassword: string, newPassword: string): Promise<void>;
}
