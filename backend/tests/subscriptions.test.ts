import express from 'express';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const prismaMock = vi.hoisted(() => ({
  student: {
    findUnique: vi.fn(),
  },
  subscription: {
    create: vi.fn(),
    findUnique: vi.fn(),
    update: vi.fn(),
  },
}));

vi.mock('@prisma/client', async () => {
  const actual = await vi.importActual<typeof import('@prisma/client')>('@prisma/client');

  class PrismaClientMock {
    student = prismaMock.student;
    subscription = prismaMock.subscription;
  }

  return {
    ...actual,
    PrismaClient: PrismaClientMock as never,
  };
});

import { errorHandler } from '../src/middlewares/errorHandler';
import { subscriptionsRouter } from '../src/routes/subscriptions';

const app = express();
app.use(express.json());
app.use('/api/subscriptions', subscriptionsRouter);
app.use(errorHandler);

describe('subscriptions routes', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-03-26T09:00:00.000Z'));
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('creates a subscription for an existing student', async () => {
    prismaMock.student.findUnique.mockResolvedValue({ id: 1 });
    prismaMock.subscription.create.mockResolvedValue({
      id: 11,
      studentId: 1,
      packageName: 'Basic 10',
      startDate: new Date('2026-03-01T00:00:00.000Z'),
      endDate: new Date('2026-06-30T00:00:00.000Z'),
      totalSessions: 10,
      usedSessions: 0,
      createdAt: new Date('2026-03-26T09:00:00.000Z'),
    });

    const response = await request(app).post('/api/subscriptions').send({
      student_id: 1,
      package_name: 'Basic 10',
      start_date: '2026-03-01',
      end_date: '2026-06-30',
      total_sessions: 10,
    });

    expect(response.status).toBe(201);
    expect(prismaMock.student.findUnique).toHaveBeenCalledWith({ where: { id: 1 } });
    expect(prismaMock.subscription.create).toHaveBeenCalledWith({
      data: {
        studentId: 1,
        packageName: 'Basic 10',
        startDate: new Date('2026-03-01'),
        endDate: new Date('2026-06-30'),
        totalSessions: 10,
      },
    });
    expect(response.body).toMatchObject({
      id: 11,
      studentId: 1,
      packageName: 'Basic 10',
      totalSessions: 10,
      usedSessions: 0,
    });
  });

  it('returns subscription status without expanding the student relation', async () => {
    prismaMock.subscription.findUnique.mockResolvedValue({
      id: 7,
      studentId: 1,
      packageName: 'Basic 10',
      startDate: new Date('2026-03-01T00:00:00.000Z'),
      endDate: new Date('2026-06-30T00:00:00.000Z'),
      totalSessions: 10,
      usedSessions: 3,
      createdAt: new Date('2026-03-26T09:00:00.000Z'),
    });

    const response = await request(app).get('/api/subscriptions/7');

    expect(response.status).toBe(200);
    expect(prismaMock.subscription.findUnique).toHaveBeenCalledWith({
      where: { id: 7 },
    });
    expect(response.body).toMatchObject({
      id: 7,
      studentId: 1,
      packageName: 'Basic 10',
      totalSessions: 10,
      usedSessions: 3,
      remainingSessions: 7,
      isActive: true,
    });
    expect(response.body).not.toHaveProperty('student');
  });

  it('increments used sessions when a subscription is used', async () => {
    prismaMock.subscription.findUnique.mockResolvedValue({
      id: 9,
      studentId: 1,
      packageName: 'Premium 20',
      startDate: new Date('2026-03-01T00:00:00.000Z'),
      endDate: new Date('2026-09-30T00:00:00.000Z'),
      totalSessions: 20,
      usedSessions: 4,
      createdAt: new Date('2026-03-26T09:00:00.000Z'),
    });
    prismaMock.subscription.update.mockResolvedValue({
      id: 9,
      studentId: 1,
      packageName: 'Premium 20',
      startDate: new Date('2026-03-01T00:00:00.000Z'),
      endDate: new Date('2026-09-30T00:00:00.000Z'),
      totalSessions: 20,
      usedSessions: 5,
      createdAt: new Date('2026-03-26T09:00:00.000Z'),
    });

    const response = await request(app).patch('/api/subscriptions/9/use');

    expect(response.status).toBe(200);
    expect(prismaMock.subscription.update).toHaveBeenCalledWith({
      where: { id: 9 },
      data: { usedSessions: { increment: 1 } },
    });
    expect(response.body).toMatchObject({
      id: 9,
      usedSessions: 5,
      remainingSessions: 15,
    });
  });
});
