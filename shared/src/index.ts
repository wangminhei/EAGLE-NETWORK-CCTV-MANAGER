import { z } from 'zod';

export const DeviceSchema = z.object({
  id: z.string(),
  ip: z.string(),
  mac: z.string().optional().nullable(),
  hostname: z.string().optional().nullable(),
  vendor: z.string().optional().nullable(),
  model: z.string().optional().nullable(),
  firmware: z.string().optional().nullable(),
  serialNumber: z.string().optional().nullable(),
  hardwareId: z.string().optional().nullable(),
  httpPort: z.number().nullable().optional(),
  httpsPort: z.number().nullable().optional(),
  rtspPort: z.number().nullable().optional(),
  authType: z.string().nullable().optional(),
  authUsername: z.string().nullable().optional(),
  authPassword: z.string().nullable().optional(),
  onvifSupport: z.boolean().optional().default(false),
  onvifVersion: z.string().optional().nullable(),
  onvifCapabilities: z.string().optional().nullable(),
  onvifServices: z.string().optional().nullable(),
  onvifProfiles: z.string().optional().nullable(),
  type: z.string().default('Unknown'),
  status: z.enum(['Online', 'Offline']).default('Offline'),
  group: z.string().optional().nullable(),
  tags: z.string().optional().nullable(),
  responseTime: z.number().optional().nullable(),
  openPorts: z.string().optional().nullable(),
  firstSeen: z.string().or(z.date()),
  lastSeen: z.string().or(z.date()),
  createdAt: z.string().or(z.date()),
  updatedAt: z.string().or(z.date())
});

export type Device = z.infer<typeof DeviceSchema>;

export const LogSchema = z.object({
  id: z.string(),
  deviceId: z.string().nullable().optional(),
  action: z.string(),
  message: z.string(),
  user: z.string().nullable().optional(),
  result: z.string().nullable().optional(),
  errorCode: z.string().nullable().optional(),
  createdAt: z.string().or(z.date())
});

export type Log = z.infer<typeof LogSchema>;

export const NetworkInterfaceSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string().optional(),
  ipv4: z.string(),
  ipv6: z.string().optional(),
  mac: z.string().optional(),
  subnet: z.string(),
  cidr: z.string(),
  network: z.string(),
  broadcast: z.string(),
  range: z.object({
    start: z.string(),
    end: z.string()
  }),
  gateway: z.string().optional(),
  dns: z.array(z.string()).optional(),
  status: z.enum(['Up', 'Down', 'Unknown'])
});

export type NetworkInterface = z.infer<typeof NetworkInterfaceSchema>;

export const ScannerStatusSchema = z.object({
  isScanning: z.boolean(),
  progress: z.number(),
  total: z.number(),
  message: z.string()
});

export type ScannerStatus = z.infer<typeof ScannerStatusSchema>;
