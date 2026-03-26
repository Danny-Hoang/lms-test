import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const prismaMock = vi.hoisted(() => ({
  parent: {
    create: vi.fn(),
    findUnique: vi.fn(),
  },
  student: {
    create: vi.fn(),
    findUnique: vi.fn(),
  },
}));

vi.mock('@prisma/client', () => ({
  PrismaClient: vi.fn().mockImplementation(function PrismaClient() {
    return prismaMock;
  }),
  Gender: {
    MALE: 'MALE',
    FEMALE: 'FEMALE',
    OTHER: 'OTHER',
  },
}));

import app from '../src/app';

describe('Parents + Students endpoints', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('POST /api/parents', () => {
    it('creates a parent', async () => {
      const parent = {
        id: 1,
        name: 'Nguyen Van A',
        phone: '0901234567',
        email: 'a@test.com',
        createdAt: new Date('2026-03-26T00:00:00.000Z'),
      };

      prismaMock.parent.create.mockResolvedValueOnce(parent);

      const response = await request(app).post('/api/parents').send({
        name: 'Nguyen Van A',
        phone: '0901234567',
        email: 'a@test.com',
      });

      expect(response.status).toBe(201);
      expect(response.body).toMatchObject({
        id: 1,
        name: 'Nguyen Van A',
        phone: '0901234567',
        email: 'a@test.com',
      });
      expect(prismaMock.parent.create).toHaveBeenCalledWith({
        data: {
          name: 'Nguyen Van A',
          phone: '0901234567',
          email: 'a@test.com',
        },
      });
    });

    it('rejects missing required parent fields', async () => {
      const response = await request(app).post('/api/parents').send({
        name: 'Nguyen Van A',
        email: 'a@test.com',
      });

      expect(response.status).toBe(400);
      expect(response.body).toEqual({
        error: 'name, phone, and email are required',
      });
    });

    it('returns 409 when email already exists', async () => {
      prismaMock.parent.create.mockRejectedValueOnce({ code: 'P2002' });

      const response = await request(app).post('/api/parents').send({
        name: 'Nguyen Van A',
        phone: '0901234567',
        email: 'a@test.com',
      });

      expect(response.status).toBe(409);
      expect(response.body).toEqual({
        error: 'Email already exists',
      });
    });
  });

  describe('GET /api/parents/:id', () => {
    it('returns a parent with students', async () => {
      prismaMock.parent.findUnique.mockResolvedValueOnce({
        id: 1,
        name: 'Nguyen Van A',
        phone: '0901234567',
        email: 'a@test.com',
        createdAt: new Date('2026-03-26T00:00:00.000Z'),
        students: [
          {
            id: 2,
            name: 'Nguyen Van B',
          },
        ],
      });

      const response = await request(app).get('/api/parents/1');

      expect(response.status).toBe(200);
      expect(response.body).toMatchObject({
        id: 1,
        name: 'Nguyen Van A',
        students: [{ id: 2, name: 'Nguyen Van B' }],
      });
      expect(prismaMock.parent.findUnique).toHaveBeenCalledWith({
        where: { id: 1 },
        include: { students: true },
      });
    });

    it('rejects invalid parent ids', async () => {
      const response = await request(app).get('/api/parents/not-a-number');

      expect(response.status).toBe(400);
      expect(response.body).toEqual({ error: 'Invalid id' });
    });

    it('returns 404 when parent is missing', async () => {
      prismaMock.parent.findUnique.mockResolvedValueOnce(null);

      const response = await request(app).get('/api/parents/123');

      expect(response.status).toBe(404);
      expect(response.body).toEqual({ error: 'Parent not found' });
    });
  });

  describe('POST /api/students', () => {
    it('creates a student after confirming the parent exists', async () => {
      const parent = {
        id: 1,
        name: 'Nguyen Van A',
      };
      const student = {
        id: 10,
        name: 'Nguyen Van B',
        dob: new Date('2015-01-01T00:00:00.000Z'),
        gender: 'MALE',
        currentGrade: '5',
        parentId: 1,
        createdAt: new Date('2026-03-26T00:00:00.000Z'),
      };

      prismaMock.parent.findUnique.mockResolvedValueOnce(parent);
      prismaMock.student.create.mockResolvedValueOnce(student);

      const response = await request(app).post('/api/students').send({
        name: 'Nguyen Van B',
        dob: '2015-01-01',
        gender: 'MALE',
        current_grade: '5',
        parent_id: 1,
      });

      expect(response.status).toBe(201);
      expect(response.body).toMatchObject({
        id: 10,
        name: 'Nguyen Van B',
        gender: 'MALE',
        currentGrade: '5',
        parentId: 1,
      });
      expect(prismaMock.parent.findUnique).toHaveBeenCalledWith({
        where: { id: 1 },
      });
      expect(prismaMock.student.create).toHaveBeenCalledWith({
        data: {
          name: 'Nguyen Van B',
          dob: new Date('2015-01-01'),
          gender: 'MALE',
          currentGrade: '5',
          parentId: 1,
        },
      });
    });

    it('rejects missing required student fields', async () => {
      const response = await request(app).post('/api/students').send({
        name: 'Nguyen Van B',
        dob: '2015-01-01',
        gender: 'MALE',
      });

      expect(response.status).toBe(400);
      expect(response.body).toEqual({
        error: 'name, dob, gender, current_grade, and parent_id are required',
      });
    });

    it('returns 404 when the parent does not exist', async () => {
      prismaMock.parent.findUnique.mockResolvedValueOnce(null);

      const response = await request(app).post('/api/students').send({
        name: 'Nguyen Van B',
        dob: '2015-01-01',
        gender: 'MALE',
        current_grade: '5',
        parent_id: 999,
      });

      expect(response.status).toBe(404);
      expect(response.body).toEqual({ error: 'Parent not found' });
    });
  });

  describe('GET /api/students/:id', () => {
    it('returns a student with its parent', async () => {
      prismaMock.student.findUnique.mockResolvedValueOnce({
        id: 10,
        name: 'Nguyen Van B',
        dob: new Date('2015-01-01T00:00:00.000Z'),
        gender: 'MALE',
        currentGrade: '5',
        parentId: 1,
        createdAt: new Date('2026-03-26T00:00:00.000Z'),
        parent: {
          id: 1,
          name: 'Nguyen Van A',
        },
      });

      const response = await request(app).get('/api/students/10');

      expect(response.status).toBe(200);
      expect(response.body).toMatchObject({
        id: 10,
        name: 'Nguyen Van B',
        currentGrade: '5',
        parent: { id: 1, name: 'Nguyen Van A' },
      });
      expect(prismaMock.student.findUnique).toHaveBeenCalledWith({
        where: { id: 10 },
        include: { parent: true },
      });
    });

    it('rejects invalid student ids', async () => {
      const response = await request(app).get('/api/students/invalid');

      expect(response.status).toBe(400);
      expect(response.body).toEqual({ error: 'Invalid id' });
    });

    it('returns 404 when student is missing', async () => {
      prismaMock.student.findUnique.mockResolvedValueOnce(null);

      const response = await request(app).get('/api/students/999');

      expect(response.status).toBe(404);
      expect(response.body).toEqual({ error: 'Student not found' });
    });
  });
});
