"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.studentsRouter = void 0;
const express_1 = require("express");
const client_1 = require("@prisma/client");
const errorHandler_1 = require("../middlewares/errorHandler");
const router = (0, express_1.Router)();
exports.studentsRouter = router;
const prisma = new client_1.PrismaClient();
// POST /api/students
router.post('/', async (req, res, next) => {
    try {
        const { name, dob, gender, current_grade, parent_id } = req.body;
        if (!name || !dob || !gender || !current_grade || !parent_id) {
            return next((0, errorHandler_1.createError)('name, dob, gender, current_grade, and parent_id are required', 400));
        }
        if (!Object.values(client_1.Gender).includes(gender)) {
            return next((0, errorHandler_1.createError)(`gender must be one of: ${Object.values(client_1.Gender).join(', ')}`, 400));
        }
        // Validate parent exists
        const parent = await prisma.parent.findUnique({ where: { id: Number(parent_id) } });
        if (!parent)
            return next((0, errorHandler_1.createError)('Parent not found', 404));
        const student = await prisma.student.create({
            data: {
                name,
                dob: new Date(dob),
                gender: gender,
                currentGrade: current_grade,
                parentId: Number(parent_id),
            },
        });
        return res.status(201).json(student);
    }
    catch (error) {
        return next(error);
    }
});
// GET /api/students/:id
router.get('/:id', async (req, res, next) => {
    try {
        const id = parseInt(req.params.id, 10);
        if (isNaN(id))
            return next((0, errorHandler_1.createError)('Invalid id', 400));
        const student = await prisma.student.findUnique({
            where: { id },
            include: { parent: true },
        });
        if (!student)
            return next((0, errorHandler_1.createError)('Student not found', 404));
        return res.json(student);
    }
    catch (error) {
        return next(error);
    }
});
//# sourceMappingURL=students.js.map