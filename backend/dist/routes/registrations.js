"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.registrationsRouter = void 0;
const express_1 = require("express");
const client_1 = require("@prisma/client");
const errorHandler_1 = require("../middlewares/errorHandler");
const validation_1 = require("../utils/validation");
const router = (0, express_1.Router)();
exports.registrationsRouter = router;
const prisma = new client_1.PrismaClient();
// POST /api/classes/:classId/register
router.post('/classes/:classId/register', async (req, res, next) => {
    try {
        const classId = parseInt(req.params.classId, 10);
        const { student_id } = req.body;
        if (isNaN(classId) || !student_id) {
            return next((0, errorHandler_1.createError)('classId param and student_id body are required', 400));
        }
        const studentId = Number(student_id);
        // Fetch class info
        const cls = await prisma.class.findUnique({
            where: { id: classId },
            include: { _count: { select: { registrations: true } } },
        });
        if (!cls)
            return next((0, errorHandler_1.createError)('Class not found', 404));
        // Validate student exists
        const student = await prisma.student.findUnique({ where: { id: studentId } });
        if (!student)
            return next((0, errorHandler_1.createError)('Student not found', 404));
        // 1. Check capacity
        if (cls._count.registrations >= cls.maxStudents) {
            return next((0, errorHandler_1.createError)('Class is full', 409));
        }
        // 2. Check time-slot conflict
        const alreadyRegistered = await prisma.classRegistration.findMany({
            where: { studentId },
            include: { class: true },
        });
        const conflictingClass = alreadyRegistered.find((reg) => reg.class.dayOfWeek === cls.dayOfWeek &&
            (0, validation_1.timeSlotsOverlap)(reg.class.timeSlot, cls.timeSlot));
        if (conflictingClass) {
            return next((0, errorHandler_1.createError)(`Time slot conflict with class "${conflictingClass.class.name}" (${conflictingClass.class.timeSlot})`, 409));
        }
        // 3. Check active subscription
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const activeSub = await prisma.subscription.findFirst({
            where: { studentId, endDate: { gte: today } },
            orderBy: { endDate: 'asc' },
        });
        if (!activeSub || activeSub.usedSessions >= activeSub.totalSessions) {
            return next((0, errorHandler_1.createError)('No active subscription with remaining sessions', 400));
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
    }
    catch (error) {
        return next(error);
    }
});
// DELETE /api/registrations/:id
router.delete('/registrations/:id', async (req, res, next) => {
    try {
        const id = parseInt(req.params.id, 10);
        if (isNaN(id))
            return next((0, errorHandler_1.createError)('Invalid id', 400));
        const registration = await prisma.classRegistration.findUnique({
            where: { id },
            include: { class: true },
        });
        if (!registration)
            return next((0, errorHandler_1.createError)('Registration not found', 404));
        const { class: cls, studentId } = registration;
        const nextClass = (0, validation_1.nextClassDateTime)(cls.dayOfWeek, cls.timeSlot);
        const msRemaining = (0, validation_1.msUntil)(nextClass);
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
            const ops = [
                prisma.classRegistration.delete({ where: { id } }),
            ];
            if (activeSub && activeSub.usedSessions > 0) {
                ops.push(prisma.subscription.update({
                    where: { id: activeSub.id },
                    data: { usedSessions: { decrement: 1 } },
                }));
            }
            await prisma.$transaction(ops);
            return res.json({
                message: 'Registration cancelled. Session refunded.',
                refunded: true,
            });
        }
        else {
            // ≤ 24h before class → no refund
            await prisma.classRegistration.delete({ where: { id } });
            return res.json({
                message: 'Registration cancelled. Session NOT refunded (less than 24h before class).',
                refunded: false,
            });
        }
    }
    catch (error) {
        return next(error);
    }
});
//# sourceMappingURL=registrations.js.map