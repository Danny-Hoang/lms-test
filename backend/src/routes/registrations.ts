import { Router, Request, Response, NextFunction } from 'express';
import { PrismaClient, Prisma } from '@prisma/client';
import { createError } from '../middlewares/errorHandler';
import { timeSlotsOverlap, nextClassDateTime, msUntil } from '../utils/validation';

const router = Router();
const prisma = new PrismaClient();

// POST /api/classes/:classId/register
router.post('/classes/:classId/register', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const classId = parseInt(req.params.classId, 10);
    const { student_id } = req.body as { student_id?: number };

    if (isNaN(classId) || !student_id) {
      return next(createError('classId param and student_id body are required', 400));
    }

    const studentId = Number(student_id);

    // Fetch class info
    const cls = await prisma.class.findUnique({
      where: { id: classId },
      include: { _count: { select: { registrations: true } } },
    });
    if (!cls) return next(createError('Class not found', 404));

    // Validate student exists
    const student = await prisma.student.findUnique({ where: { id: studentId } });
    if (!student) return next(createError('Student not found', 404));

    // 1. Check capacity
    if (cls._count.registrations >= cls.maxStudents) {
      return next(createError('Class is full', 409));
    }

    // 2. Check time-slot conflict
    const alreadyRegistered = await prisma.classRegistration.findMany({
      where: { studentId },
      include: { class: true },
    });

    const conflictingClass = alreadyRegistered.find(
      (reg) =>
        reg.class.dayOfWeek === cls.dayOfWeek &&
        timeSlotsOverlap(reg.class.timeSlot, cls.timeSlot)
    );

    if (conflictingClass) {
      return next(
        createError(
          `Time slot conflict with class "${conflictingClass.class.name}" (${conflictingClass.class.timeSlot})`,
          409
        )
      );
    }

    // 3. Check active subscription
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const activeSub = await prisma.subscription.findFirst({
      where: { studentId, endDate: { gte: today } },
      orderBy: { endDate: 'asc' },
    });

    if (!activeSub || activeSub.usedSessions >= activeSub.totalSessions) {
      return next(createError('No active subscription with remaining sessions', 400));
    }

    // All checks passed — create registration + increment usedSessions atomically
    const [registration] = await prisma.$transaction([
      prisma.classRegistration.create({
        data: { classId, studentId },
        include: { class: true, student: true },
      }),
      prisma.subscription.update({
        where: { id: activeSub.id },
        data: { usedSessions: { increment: 1 } },
      }),
    ]);

    return res.status(201).json(registration);
  } catch (error) {
    return next(error);
  }
});

// DELETE /api/registrations/:id
router.delete('/registrations/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) return next(createError('Invalid id', 400));

    const registration = await prisma.classRegistration.findUnique({
      where: { id },
      include: { class: true },
    });

    if (!registration) return next(createError('Registration not found', 404));

    const { class: cls, studentId } = registration;
    const nextClass = nextClassDateTime(cls.dayOfWeek, cls.timeSlot);
    const msRemaining = msUntil(nextClass);
    const hoursRemaining = msRemaining / (1000 * 60 * 60);

    // More than 24h before class → refund session
    if (hoursRemaining > 24) {
      // Delete + refund in a transaction
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      const activeSub = await prisma.subscription.findFirst({
        where: { studentId, endDate: { gte: today } },
        orderBy: { endDate: 'asc' },
      });

      const ops: Prisma.PrismaPromise<unknown>[] = [
        prisma.classRegistration.delete({ where: { id } }),
      ];

      if (activeSub && activeSub.usedSessions > 0) {
        ops.push(
          prisma.subscription.update({
            where: { id: activeSub.id },
            data: { usedSessions: { decrement: 1 } },
          })
        );
      }

      await prisma.$transaction(ops);

      return res.json({
        message: 'Registration cancelled. Session refunded.',
        refunded: true,
      });
    } else {
      // ≤ 24h before class → no refund
      await prisma.classRegistration.delete({ where: { id } });

      return res.json({
        message: 'Registration cancelled. Session NOT refunded (less than 24h before class).',
        refunded: false,
      });
    }
  } catch (error) {
    return next(error);
  }
});

export { router as registrationsRouter };
