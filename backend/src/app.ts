import express from 'express';
import { parentsRouter } from './routes/parents';
import { studentsRouter } from './routes/students';
import { classesRouter } from './routes/classes';
import { registrationsRouter } from './routes/registrations';
import { subscriptionsRouter } from './routes/subscriptions';
import { errorHandler } from './middlewares/errorHandler';

const app = express();

app.use(express.json());

app.use('/api/parents', parentsRouter);
app.use('/api/students', studentsRouter);
app.use('/api/classes', classesRouter);
app.use('/api', registrationsRouter);
app.use('/api/subscriptions', subscriptionsRouter);

app.get('/health', (_req, res) => {
  res.json({ status: 'ok' });
});

app.use(errorHandler);

export default app;
