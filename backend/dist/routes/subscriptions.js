"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.subscriptionsRouter = void 0;
const express_1 = require("express");
const client_1 = require("@prisma/client");
const errorHandler_1 = require("../middlewares/errorHandler");
const router = (0, express_1.Router)();
exports.subscriptionsRouter = router;
const prisma = new client_1.PrismaClient();
// POST /api/subscriptions
router.post('/', async (req, res, next) => {
    try {
        const { student_id, package_name, start_date, end_date, total_sessions } = req.body;
        if (!student_id || !package_name || !start_date || !end_date || !total_sessions) {
            return next((0, errorHandler_1.createError)('student_id, package_name, start_date, end_date, and total_sessions are required', 400));
        }
        const student = await prisma.student.findUnique({ where: { id: Number(student_id) } });
        if (!student)
            return next((0, errorHandler_1.createError)('Student not found', 404));
        const startDt = new Date(start_date);
        const endDt = new Date(end_date);
        if (isNaN(startDt.getTime()) || isNaN(endDt.getTime())) {
            return next((0, errorHandler_1.createError)('start_date and end_date must be valid ISO dates', 400));
        }
        if (endDt <= startDt) {
            return next((0, errorHandler_1.createError)('end_date must be after start_date', 400));
        }
        if (Number(total_sessions) < 1) {
            return next((0, errorHandler_1.createError)('total_sessions must be at least 1', 400));
        }
        const subscription = await prisma.subscription.create({
            data: {
                studentId: Number(student_id),
                packageName: package_name,
                startDate: startDt,
                endDate: endDt,
                totalSessions: Number(total_sessions),
            },
        });
        return res.status(201).json(subscription);
    }
    catch (error) {
        return next(error);
    }
});
// GET /api/subscriptions/:id
router.get('/:id', async (req, res, next) => {
    try {
        const id = parseInt(req.params.id, 10);
        if (isNaN(id))
            return next((0, errorHandler_1.createError)('Invalid id', 400));
        const subscription = await prisma.subscription.findUnique({
            where: { id },
        });
        if (!subscription)
            return next((0, errorHandler_1.createError)('Subscription not found', 404));
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        return res.json({
            ...subscription,
            remainingSessions: subscription.totalSessions - subscription.usedSessions,
            isActive: subscription.endDate >= today &&
                subscription.usedSessions < subscription.totalSessions,
        });
    }
    catch (error) {
        return next(error);
    }
});
// PATCH /api/subscriptions/:id/use
router.patch('/:id/use', async (req, res, next) => {
    try {
        const id = parseInt(req.params.id, 10);
        if (isNaN(id))
            return next((0, errorHandler_1.createError)('Invalid id', 400));
        const subscription = await prisma.subscription.findUnique({ where: { id } });
        if (!subscription)
            return next((0, errorHandler_1.createError)('Subscription not found', 404));
        if (subscription.usedSessions >= subscription.totalSessions) {
            return next((0, errorHandler_1.createError)('No remaining sessions in this subscription', 400));
        }
        const updated = await prisma.subscription.update({
            where: { id },
            data: { usedSessions: { increment: 1 } },
        });
        return res.json({
            ...updated,
            remainingSessions: updated.totalSessions - updated.usedSessions,
        });
    }
    catch (error) {
        return next(error);
    }
});
//# sourceMappingURL=subscriptions.js.map