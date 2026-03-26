"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.classesRouter = void 0;
const express_1 = require("express");
const client_1 = require("@prisma/client");
const errorHandler_1 = require("../middlewares/errorHandler");
const router = (0, express_1.Router)();
exports.classesRouter = router;
const prisma = new client_1.PrismaClient();
// POST /api/classes
router.post('/', async (req, res, next) => {
    try {
        const { name, subject, day_of_week, time_slot, teacher_name, max_students } = req.body;
        if (!name || !subject || !day_of_week || !time_slot || !teacher_name || !max_students) {
            return next((0, errorHandler_1.createError)('name, subject, day_of_week, time_slot, teacher_name, and max_students are required', 400));
        }
        if (!Object.values(client_1.DayOfWeek).includes(day_of_week)) {
            return next((0, errorHandler_1.createError)(`day_of_week must be one of: ${Object.values(client_1.DayOfWeek).join(', ')}`, 400));
        }
        // Validate time_slot format HH:MM-HH:MM
        if (!/^\d{2}:\d{2}-\d{2}:\d{2}$/.test(time_slot)) {
            return next((0, errorHandler_1.createError)('time_slot must be in format HH:MM-HH:MM', 400));
        }
        const cls = await prisma.class.create({
            data: {
                name,
                subject,
                dayOfWeek: day_of_week,
                timeSlot: time_slot,
                teacherName: teacher_name,
                maxStudents: Number(max_students),
            },
        });
        return res.status(201).json(cls);
    }
    catch (error) {
        return next(error);
    }
});
// GET /api/classes?day={DayOfWeek}
router.get('/', async (req, res, next) => {
    try {
        const { day } = req.query;
        if (day && !Object.values(client_1.DayOfWeek).includes(day)) {
            return next((0, errorHandler_1.createError)(`day must be one of: ${Object.values(client_1.DayOfWeek).join(', ')}`, 400));
        }
        const where = day ? { dayOfWeek: day } : {};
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
    }
    catch (error) {
        return next(error);
    }
});
//# sourceMappingURL=classes.js.map