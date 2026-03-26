"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const parents_1 = require("./routes/parents");
const students_1 = require("./routes/students");
const classes_1 = require("./routes/classes");
const registrations_1 = require("./routes/registrations");
const subscriptions_1 = require("./routes/subscriptions");
const errorHandler_1 = require("./middlewares/errorHandler");
const app = (0, express_1.default)();
app.use(express_1.default.json());
app.use('/api/parents', parents_1.parentsRouter);
app.use('/api/students', students_1.studentsRouter);
app.use('/api/classes', classes_1.classesRouter);
app.use('/api', registrations_1.registrationsRouter);
app.use('/api/subscriptions', subscriptions_1.subscriptionsRouter);
app.get('/health', (_req, res) => {
    res.json({ status: 'ok' });
});
app.use(errorHandler_1.errorHandler);
exports.default = app;
//# sourceMappingURL=app.js.map