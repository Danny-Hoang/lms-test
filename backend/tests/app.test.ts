import request from 'supertest';
import { beforeAll, describe, expect, it, vi } from 'vitest';

vi.mock('../src/routes/parents', async () => {
  const express = await import('express');
  return { parentsRouter: express.Router() };
});

vi.mock('../src/routes/students', async () => {
  const express = await import('express');
  return { studentsRouter: express.Router() };
});

vi.mock('../src/routes/classes', async () => {
  const express = await import('express');
  return { classesRouter: express.Router() };
});

vi.mock('../src/routes/subscriptions', async () => {
  const express = await import('express');
  return { subscriptionsRouter: express.Router() };
});

vi.mock('../src/routes/registrations', async () => {
  const express = await import('express');
  const router = express.Router();

  router.post('/classes/:classId/register', (_req, res) => {
    res.status(201).json({ route: 'register' });
  });

  router.delete('/registrations/:id', (_req, res) => {
    res.json({ route: 'cancel-registration' });
  });

  return { registrationsRouter: router };
});

describe('app bootstrap', () => {
  let app: typeof import('../src/app').default;

  beforeAll(async () => {
    ({ default: app } = await import('../src/app'));
  });

  it('serves the health endpoint', async () => {
    const response = await request(app).get('/health');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: 'ok' });
  });

  it('mounts class registration under /api/classes/:classId/register', async () => {
    const response = await request(app).post('/api/classes/12/register').send({});

    expect(response.status).toBe(201);
    expect(response.body).toEqual({ route: 'register' });
  });

  it('mounts registration cancellation under /api/registrations/:id', async () => {
    const response = await request(app).delete('/api/registrations/34');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ route: 'cancel-registration' });
  });
});
