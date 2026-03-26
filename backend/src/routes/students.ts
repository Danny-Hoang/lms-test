import { Router, Request, Response, NextFunction } from 'express';
import { PrismaClient, Gender } from '@prisma/client';
import { createError } from '../middlewares/errorHandler';

const router = Router();
const prisma = new PrismaClient();

// POST /api/students
router.post('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { name, dob, gender, current_grade, parent_id } = req.body as {
      name?: string;
      dob?: string;
      gender?: string;
      current_grade?: string;
      parent_id?: number;
    };

    if (!name || !dob || !gender || !current_grade || !parent_id) {
      return next(createError('name, dob, gender, current_grade, and parent_id are required', 400));
    }

    if (!Object.values(Gender).includes(gender as Gender)) {
      return next(createError(`gender must be one of: ${Object.values(Gender).join(', ')}`, 400));
    }

    // Validate parent exists
    const parent = await prisma.parent.findUnique({ where: { id: Number(parent_id) } });
    if (!parent) return next(createError('Parent not found', 404));

    const student = await prisma.student.create({
      data: {
        name,
        dob: new Date(dob),
        gender: gender as Gender,
        currentGrade: current_grade,
        parentId: Number(parent_id),
      },
    });

    return res.status(201).json(student);
  } catch (error) {
    return next(error);
  }
});

// GET /api/students/:id
router.get('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) return next(createError('Invalid id', 400));

    const student = await prisma.student.findUnique({
      where: { id },
      include: { parent: true },
    });

    if (!student) return next(createError('Student not found', 404));

    return res.json(student);
  } catch (error) {
    return next(error);
  }
});

export { router as studentsRouter };
