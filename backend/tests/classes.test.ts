import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const prismaMock = vi.hoisted(() => ({
  class: {
    create: vi.fn(),
    findMany: vi.fn(),
  },
}));

vi.mock('@prisma/client', () => ({
  PrismaClient: vi.fn().mockImplementation(function PrismaClient() {
    return prismaMock;
  }),
  DayOfWeek: {
    MONDAY: 'MONDAY',
    TUESDAY: 'TUESDAY',
    WEDNESDAY: 'WEDNESDAY',
    THURSDAY: 'THURSDAY',
    FRIDAY: 'FRIDAY',
    SATURDAY: 'SATURDAY',
    SUNDAY: 'SUNDAY',
  },
}));

import app from '../src/app';

describe('Classes endpoints', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('creates a class', async () => {
    prismaMock.class.create.mockResolvedValueOnce({
      id: 1,
      name: 'Math 101',
      subject: 'Math',
      dayOfWeek: 'MONDAY',
      timeSlot: '08:00-09:30',
      teacherName: 'Teacher A',
      maxStudents: 30,
      createdAt: new Date('2026-03-26T00:00:00.000Z'),
    });

    const response = await request(app).post('/api/classes').send({
      name: 'Math 101',
      subject: 'Math',
      day_of_week: 'MONDAY',
      time_slot: '08:00-09:30',
      teacher_name: 'Teacher A',
      max_students: 30,
    });

    expect(response.status).toBe(201);
    expect(response.body).toMatchObject({
      id: 1,
      name: 'Math 101',
      dayOfWeek: 'MONDAY',
    });
  });

  it('rejects invalid time slots', async () => {
    const response = await request(app).post('/api/classes').send({
      name: 'Math 101',
      subject: 'Math',
      day_of_week: 'MONDAY',
      time_slot: '8:00-9:30',
      teacher_name: 'Teacher A',
      max_students: 30,
    });

    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      error: 'time_slot must be in format HH:MM-HH:MM',
    });
  });

  it('filters classes by day and returns slot availability', async () => {
    prismaMock.class.findMany.mockResolvedValueOnce([
      {
        id: 1,
        name: 'Math 101',
        subject: 'Math',
        dayOfWeek: 'MONDAY',
        timeSlot: '08:00-09:30',
        teacherName: 'Teacher A',
        maxStudents: 30,
        createdAt: new Date('2026-03-26T00:00:00.000Z'),
        _count: { registrations: 12 },
      },
    ]);

    const response = await request(app).get('/api/classes?day=MONDAY');

    expect(response.status).toBe(200);
    expect(response.body).toEqual([
      expect.objectContaining({
        id: 1,
        currentStudents: 12,
        availableSlots: 18,
      }),
    ]);
    expect(prismaMock.class.findMany).toHaveBeenCalledWith({
      where: { dayOfWeek: 'MONDAY' },
      include: {
        _count: { select: { registrations: true } },
      },
      orderBy: { createdAt: 'asc' },
    });
  });

  it('rejects invalid day filters', async () => {
    const response = await request(app).get('/api/classes?day=FUNDAY');

    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      error: 'day must be one of: MONDAY, TUESDAY, WEDNESDAY, THURSDAY, FRIDAY, SATURDAY, SUNDAY',
    });
  });
});
