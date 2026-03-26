import { Router, Request, Response, NextFunction } from 'express';
import { PrismaClient, DayOfWeek } from '@prisma/client';
import { createError } from '../middlewares/errorHandler';

const router = Router();
const prisma = new PrismaClient();

// POST /api/classes
router.post('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { name, subject, day_of_week, time_slot, teacher_name, max_students } = req.body as {
      name?: string;
      subject?: string;
      day_of_week?: string;
      time_slot?: string;
      teacher_name?: string;
      max_students?: number;
    };

    if (!name || !subject || !day_of_week || !time_slot || !teacher_name || !max_students) {
      return next(
        createError(
          'name, subject, day_of_week, time_slot, teacher_name, and max_students are required',
          400
        )
      );
    }

    if (!Object.values(DayOfWeek).includes(day_of_week as DayOfWeek)) {
      return next(createError(`day_of_week must be one of: ${Object.values(DayOfWeek).join(', ')}`, 400));
    }

    // Validate time_slot format HH:MM-HH:MM
    if (!/^\d{2}:\d{2}-\d{2}:\d{2}$/.test(time_slot)) {
      return next(createError('time_slot must be in format HH:MM-HH:MM', 400));
    }

    const cls = await prisma.class.create({
      data: {
        name,
        subject,
        dayOfWeek: day_of_week as DayOfWeek,
        timeSlot: time_slot,
        teacherName: teacher_name,
        maxStudents: Number(max_students),
      },
    });

    return res.status(201).json(cls);
  } catch (error) {
    return next(error);
  }
});

// GET /api/classes?day={DayOfWeek}
router.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { day } = req.query as { day?: string };

    if (day && !Object.values(DayOfWeek).includes(day as DayOfWeek)) {
      return next(
        createError(
          `day must be one of: ${Object.values(DayOfWeek).join(', ')}`,
          400
        )
      );
    }

    const where = day ? { dayOfWeek: day as DayOfWeek } : {};

    const classes = await prisma.class.findMany({
      where,
      include: {
        _count: { select: { registrations: true } },
      },
      orderBy: { createdAt: 'asc' },
    });

    // Add available slots info
    const result = classes.map((c) => ({
      ...c,
      currentStudents: c._count.registrations,
      availableSlots: c.maxStudents - c._count.registrations,
    }));

    return res.json(result);
  } catch (error) {
    return next(error);
  }
});

export { router as classesRouter };
