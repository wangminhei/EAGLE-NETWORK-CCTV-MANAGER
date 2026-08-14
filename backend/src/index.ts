import express from 'express';
import cors from 'cors';
import pino from 'pino';
import pinoHttp from 'pino-http';
import healthRouter from './api/health';
import { networkRouter } from './network';
import { scannerRouter } from './scanner';
import { devicesRouter } from './devices';
import { onvifRouter } from './onvif/onvif.controller';
import { camerasRouter } from './cameras/cameras.controller';
import { exportRouter } from './export/export.controller';
import { logsRouter } from './logs/logs.controller';
import { env } from './config/env';
import { errorHandler } from './api/errorHandler';

const logger = pino();
const app = express();

app.use(cors());
app.use(express.json());
app.use(pinoHttp({ logger }));

app.use('/api/health', healthRouter);
app.use('/api/network', networkRouter);
app.use('/api/scanner', scannerRouter);
app.use('/api/devices', devicesRouter);
app.use('/api/onvif', onvifRouter);
app.use('/api/cameras', camerasRouter);
app.use('/api/export', exportRouter);
app.use('/api/logs', logsRouter);

app.use(errorHandler);

const PORT = env.PORT;

app.listen(PORT, () => {
  logger.info(`Server is running on port ${PORT}`);
});
