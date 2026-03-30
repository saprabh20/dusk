import cors from 'cors';
import express from 'express';
import { env } from './config/env.js';
import { requireAuth } from './middleware/auth.js';
import taskRoutes from './routes/tasks.js';
import commentRoutes from './routes/comments.js';

const app = express();

app.use(
  cors({
    origin: env.clientUrl,
  }),
);
app.use(express.json());

app.get('/health', (_req, res) => {
  res.json({ ok: true });
});

app.use('/api', requireAuth, taskRoutes);
app.use('/api', requireAuth, commentRoutes);

app.use((error, _req, res, _next) => {
  return res.status(500).json({ message: error.message || 'Unexpected server error' });
});

export default app;
