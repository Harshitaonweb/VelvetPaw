import express from 'express';
import cors from 'cors';
import { UPLOADS_DIR } from './middleware/upload.js';
import petsRouter from './routes/pets.js';
import weightsRouter from './routes/weights.js';
import careEventsRouter from './routes/careEvents.js';
import healthLogsRouter from './routes/healthLogs.js';
import exportRouter from './routes/export.js';

const app = express();
const PORT = Number(process.env.PORT) || 3001;

app.use(cors());
app.use(express.json({ limit: '5mb' }));
app.use('/uploads', express.static(UPLOADS_DIR));

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', app: 'VelvetPaw' });
});

app.use('/api/pets', petsRouter);
app.use('/api', weightsRouter);
app.use('/api', careEventsRouter);
app.use('/api', healthLogsRouter);
app.use('/api', exportRouter);

app.use((err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error('[VelvetPaw Server Error]', err);
  const message = err instanceof Error ? err.message : 'Internal server error';
  res.status(500).json({ error: message });
});

app.listen(PORT, () => {
  console.log(`🐾 VelvetPaw API listening on http://localhost:${PORT}`);
});
