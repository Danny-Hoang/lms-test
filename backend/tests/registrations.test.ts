import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import app from '../src/app';

const prismaMock = vi.hoisted(() => ({
  class: {
    findUnique: vi.fn(),
  },
  student: {
    findUnique: vi.fn(),
  },
  classRegistration: {
    findUnique: vi.fn(),
    findMany: vi.fn(),
    create: vi.fn(),
    delete: vi.fn(),
  },
  subscription: {
    findFirst: vi.fn(),
    update: vi.fn(),
  },
  $transaction: vi.fn(async (operations: any[]) => Promise.all(operations)),
}));

const validationMock = vi.hoisted(() => ({
  timeSlotsOverlap: vi.fn(() => false),
  nextClassDateTime: vi.fn(),
  msUntil: vi.fn(),
}));

vi.mock('@prisma/client', () => ({
  PrismaClient: class PrismaClientMock {
    constructor() {
      return prismaMock as any;
    }
  },
}));

vi.mock('../src/utils/validation', () => validationMock);

function resetPrismaMock() {
  prismaMock.class.findUnique.mockReset();
  prismaMock.student.findUnique.mockReset();
  prismaMock.classRegistration.findUnique.mockReset();
  prismaMock.classRegistration.findMany.mockReset();
  prismaMock.classRegistration.create.mockReset();
  prismaMock.classRegistration.delete.mockReset();
  prismaMock.subscription.findFirst.mockReset();
  prismaMock.subscription.update.mockReset();
  prismaMock.$transaction.mockReset();
  prismaMock.$transaction.mockImplementation(async (operations: any[]) => Promise.all(operations));
  validationMock.timeSlotsOverlap.mockReset();
  validationMock.timeSlotsOverlap.mockImplementation(() => false);
  validationMock.nextClassDateTime.mockReset();
  validationMock.msUntil.mockReset();
}

beforeEach(() => {
  resetPrismaMock();
});

describe('registrations router', () => {
  it('returns class full before checking duplicate registrations', async () => {
    prismaMock.class.findUnique.mockResolvedValue({
      id: 1,
      name: 'Math 101',
      subject: 'Math',
      dayOfWeek: 'MONDAY',
      timeSlot: '08:00-09:30',
      teacherName: 'Teacher A',
      maxStudents: 1,
      createdAt: new Date(),
      _count: { registrations: 1 },
    });
    prismaMock.student.findUnique.mockResolvedValue({
      id: 7,
      name: 'Student A',
    });
    prismaMock.classRegistration.findUnique.mockResolvedValue({
      id: 11,
      classId: 1,
      studentId: 7,
      registeredAt: new Date(),
    });

    const response = await request(app)
      .post('/api/classes/1/register')
      .send({ student_id: 7 });

    expect(response.status).toBe(409);
    expect(response.body).toEqual({ error: 'Class is full' });
  });

  it('creates a registration and increments the active subscription session count', async () => {
    prismaMock.class.findUnique.mockResolvedValue({
      id: 1,
      name: 'Math 101',
      subject: 'Math',
      dayOfWeek: 'MONDAY',
      timeSlot: '08:00-09:30',
      teacherName: 'Teacher A',
      maxStudents: 30,
      createdAt: new Date(),
      _count: { registrations: 12 },
    });
    prismaMock.student.findUnique.mockResolvedValue({
      id: 7,
      name: 'Student A',
    });
    prismaMock.classRegistration.findMany.mockResolvedValue([]);
    prismaMock.subscription.findFirst.mockResolvedValue({
      id: 55,
      studentId: 7,
      packageName: 'Basic 10',
      startDate: new Date('2026-03-01T00:00:00.000Z'),
      endDate: new Date('2026-06-30T00:00:00.000Z'),
      totalSessions: 10,
      usedSessions: 2,
      createdAt: new Date(),
    });
    prismaMock.classRegistration.create.mockResolvedValue({
      id: 99,
      classId: 1,
      studentId: 7,
      registeredAt: new Date(),
      class: { id: 1, name: 'Math 101' },
      student: { id: 7, name: 'Student A' },
    });
    prismaMock.subscription.update.mockResolvedValue({
      id: 55,
      usedSessions: 3,
    });

    const response = await request(app)
      .post('/api/classes/1/register')
      .send({ student_id: 7 });

    expect(response.status).toBe(201);
    expect(response.body).toMatchObject({
      id: 99,
      classId: 1,
      studentId: 7,
    });
    expect(prismaMock.subscription.update).toHaveBeenCalledTimes(1);
  });

  it('refunds the session when deleting a registration more than 24h before class', async () => {
    prismaMock.classRegistration.findUnique.mockResolvedValue({
      id: 10,
      classId: 1,
      studentId: 7,
      registeredAt: new Date('2026-03-20T12:00:00.000Z'),
      class: {
        id: 1,
        name: 'Future Class',
        dayOfWeek: 'FRIDAY',
        timeSlot: '10:00-11:30',
      },
    });
    validationMock.nextClassDateTime.mockReturnValue(new Date('2026-03-27T10:00:00.000Z'));
    validationMock.msUntil.mockReturnValue(48 * 60 * 60 * 1000);
    prismaMock.subscription.findFirst.mockResolvedValue({
      id: 55,
      studentId: 7,
      packageName: 'Basic 10',
      startDate: new Date('2026-03-01T00:00:00.000Z'),
      endDate: new Date('2026-06-30T00:00:00.000Z'),
      totalSessions: 10,
      usedSessions: 2,
      createdAt: new Date(),
    });
    prismaMock.classRegistration.delete.mockResolvedValue({
      id: 10,
    });
    prismaMock.subscription.update.mockResolvedValue({
      id: 55,
      usedSessions: 1,
    });

    const response = await request(app).delete('/api/registrations/10');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      message: 'Registration cancelled. Session refunded.',
      refunded: true,
    });
    expect(prismaMock.subscription.update).toHaveBeenCalledTimes(1);
  });

  it('does not refund the session when deleting a registration within 24h of class start', async () => {
    prismaMock.classRegistration.findUnique.mockResolvedValue({
      id: 11,
      classId: 1,
      studentId: 7,
      registeredAt: new Date('2026-03-20T12:00:00.000Z'),
      class: {
        id: 1,
        name: 'Soon Class',
        dayOfWeek: 'FRIDAY',
        timeSlot: '10:00-11:30',
      },
    });
    validationMock.nextClassDateTime.mockReturnValue(new Date('2026-03-27T10:00:00.000Z'));
    validationMock.msUntil.mockReturnValue(22 * 60 * 60 * 1000);
    prismaMock.classRegistration.delete.mockResolvedValue({
      id: 11,
    });

    const response = await request(app).delete('/api/registrations/11');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      message: 'Registration cancelled. Session NOT refunded (less than 24h before class).',
      refunded: false,
    });
    expect(prismaMock.subscription.update).not.toHaveBeenCalled();
  });
});
