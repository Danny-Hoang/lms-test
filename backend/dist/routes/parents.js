"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.parentsRouter = void 0;
const express_1 = require("express");
const client_1 = require("@prisma/client");
const errorHandler_1 = require("../middlewares/errorHandler");
const router = (0, express_1.Router)();
exports.parentsRouter = router;
const prisma = new client_1.PrismaClient();
// POST /api/parents
router.post('/', async (req, res, next) => {
    try {
        const { name, phone, email } = req.body;
        if (!name || !phone || !email) {
            return next((0, errorHandler_1.createError)('name, phone, and email are required', 400));
        }
        const parent = await prisma.parent.create({
            data: { name, phone, email },
        });
        return res.status(201).json(parent);
    }
    catch (error) {
        if (typeof error === 'object' &&
            error !== null &&
            'code' in error &&
            error.code === 'P2002') {
            return next((0, errorHandler_1.createError)('Email already exists', 409));
        }
        return next(error);
    }
});
// GET /api/parents/:id
router.get('/:id', async (req, res, next) => {
    try {
        const id = parseInt(req.params.id, 10);
        if (isNaN(id))
            return next((0, errorHandler_1.createError)('Invalid id', 400));
        const parent = await prisma.parent.findUnique({
            where: { id },
            include: { students: true },
        });
        if (!parent)
            return next((0, errorHandler_1.createError)('Parent not found', 404));
        return res.json(parent);
    }
    catch (error) {
        return next(error);
    }
});
//# sourceMappingURL=parents.js.map