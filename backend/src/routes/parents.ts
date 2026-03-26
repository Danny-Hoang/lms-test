import { Router, Request, Response, NextFunction } from 'express';
import { PrismaClient } from '@prisma/client';
import { createError } from '../middlewares/errorHandler';

const router = Router();
const prisma = new PrismaClient();

// POST /api/parents
router.post('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { name, phone, email } = req.body as {
      name?: string;
      phone?: string;
      email?: string;
    };

    if (!name || !phone || !email) {
      return next(createError('name, phone, and email are required', 400));
    }

    const parent = await prisma.parent.create({
      data: { name, phone, email },
    });

    return res.status(201).json(parent);
  } catch (error: unknown) {
    if (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      (error as { code: string }).code === 'P2002'
    ) {
      return next(createError('Email already exists', 409));
    }
    return next(error);
  }
});

// GET /api/parents/:id
router.get('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) return next(createError('Invalid id', 400));

    const parent = await prisma.parent.findUnique({
      where: { id },
      include: { students: true },
    });

    if (!parent) return next(createError('Parent not found', 404));

    return res.json(parent);
  } catch (error) {
    return next(error);
  }
});

export { router as parentsRouter };
