# Backend Implementation Plan

## Tech Stack

| Component | Technology |
|---|---|
| Runtime | Node.js 20 |
| Language | TypeScript (strict) |
| Framework | Express.js |
| ORM | Prisma |
| Database | PostgreSQL 15 |
| Containerization | Docker (multi-stage) |

---

## Project Structure

```
backend/
├── Dockerfile
├── package.json
├── tsconfig.json
├── .env.example
├── prisma/
│   ├── schema.prisma
│   └── seed.ts
└── src/
    ├── index.ts                 # Express entry point
    ├── routes/
    │   ├── parents.ts
    │   ├── students.ts
    │   ├── classes.ts
    │   ├── registrations.ts
    │   └── subscriptions.ts
    ├── middlewares/
    │   └── errorHandler.ts
    └── utils/
        └── validation.ts        # Time-slot overlap, helper functions
```

---

## Database Schema (Prisma)

### Enums

```prisma
enum DayOfWeek {
  MONDAY
  TUESDAY
  WEDNESDAY
  THURSDAY
  FRIDAY
  SATURDAY
  SUNDAY
}

enum Gender {
  MALE
  FEMALE
  OTHER
}
```

### Models

```prisma
model Parent {
  id        Int       @id @default(autoincrement())
  name      String
  phone     String
  email     String    @unique
  createdAt DateTime  @default(now()) @map("created_at")
  students  Student[]

  @@map("parents")
}

model Student {
  id            Int                 @id @default(autoincrement())
  name          String
  dob           DateTime            @db.Date
  gender        Gender
  currentGrade  String              @map("current_grade")
  parentId      Int                 @map("parent_id")
  createdAt     DateTime            @default(now()) @map("created_at")
  parent        Parent              @relation(fields: [parentId], references: [id])
  registrations ClassRegistration[]
  subscriptions Subscription[]

  @@map("students")
}

model Class {
  id            Int                 @id @default(autoincrement())
  name          String
  subject       String
  dayOfWeek     DayOfWeek           @map("day_of_week")
  timeSlot      String              @map("time_slot")  // "HH:MM-HH:MM"
  teacherName   String              @map("teacher_name")
  maxStudents   Int                 @map("max_students")
  createdAt     DateTime            @default(now()) @map("created_at")
  registrations ClassRegistration[]

  @@map("classes")
}

model ClassRegistration {
  id           Int      @id @default(autoincrement())
  classId      Int      @map("class_id")
  studentId    Int      @map("student_id")
  registeredAt DateTime @default(now()) @map("registered_at")
  class        Class    @relation(fields: [classId], references: [id])
  student      Student  @relation(fields: [studentId], references: [id])

  @@unique([classId, studentId])
  @@map("class_registrations")
}

model Subscription {
  id            Int      @id @default(autoincrement())
  studentId     Int      @map("student_id")
  packageName   String   @map("package_name")
  startDate     DateTime @map("start_date") @db.Date
  endDate       DateTime @map("end_date") @db.Date
  totalSessions Int      @map("total_sessions")
  usedSessions  Int      @default(0) @map("used_sessions")
  createdAt     DateTime @default(now()) @map("created_at")
  student       Student  @relation(fields: [studentId], references: [id])

  @@map("subscriptions")
}
```

---

## API Endpoints

### 1. Parents (`/api/parents`)

| Method | Path | Description |
|---|---|---|
| `POST` | `/api/parents` | Tạo phụ huynh mới |
| `GET` | `/api/parents/:id` | Xem chi tiết phụ huynh (kèm danh sách students) |

**POST body:**
```json
{ "name": "Nguyen Van A", "phone": "0901234567", "email": "a@test.com" }
```

---

### 2. Students (`/api/students`)

| Method | Path | Description |
|---|---|---|
| `POST` | `/api/students` | Tạo học sinh (validate `parent_id` tồn tại) |
| `GET` | `/api/students/:id` | Xem chi tiết + include `parent` relation |

**POST body:**
```json
{
  "name": "Nguyen Van B", "dob": "2015-01-01",
  "gender": "MALE", "current_grade": "5", "parent_id": 1
}
```

---

### 3. Classes (`/api/classes`)

| Method | Path | Description |
|---|---|---|
| `POST` | `/api/classes` | Tạo lớp mới |
| `GET` | `/api/classes?day={weekday}` | Lọc theo ngày (optional), trả tất cả nếu không có `day` |

**POST body:**
```json
{
  "name": "Math 101", "subject": "Math", "day_of_week": "MONDAY",
  "time_slot": "08:00-09:30", "teacher_name": "Teacher A", "max_students": 30
}
```

---

### 4. ClassRegistrations

#### `POST /api/classes/:classId/register`

**Body:** `{ "student_id": 1 }`

**Business Rules (thực hiện tuần tự):**

1. **Kiểm tra sĩ số**: Đếm registrations hiện tại của class. Nếu `count >= max_students` → `409 Conflict`.
2. **Kiểm tra trùng lịch**: Tìm tất cả lớp student đã đăng ký cùng `day_of_week`. So sánh `time_slot` overlap. Nếu trùng → `409 Conflict`.
3. **Kiểm tra gói học**: Tìm subscription active của student (`end_date >= today` && `used_sessions < total_sessions`). Nếu không có → `400 Bad Request`.

Nếu pass hết → tạo registration + tăng `used_sessions` của subscription lên 1.

#### `DELETE /api/registrations/:id`

**Cancellation logic:**
- Tính thời gian từ bây giờ đến giờ bắt đầu lớp (dùng `day_of_week` + `time_slot` của tuần tiếp theo).
- Nếu **> 24h** trước giờ học → xóa registration + giảm `used_sessions` 1 (hoàn buổi).
- Nếu **≤ 24h** → xóa registration nhưng **không** hoàn buổi.

---

### 5. Subscriptions (`/api/subscriptions`)

| Method | Path | Description |
|---|---|---|
| `POST` | `/api/subscriptions` | Tạo gói học |
| `GET` | `/api/subscriptions/:id` | Xem trạng thái (total vs used, remaining) |
| `PATCH` | `/api/subscriptions/:id/use` | Đánh dấu dùng 1 buổi (`used_sessions += 1`) |

**POST body:**
```json
{
  "student_id": 1, "package_name": "Basic 10",
  "start_date": "2026-03-01", "end_date": "2026-06-30",
  "total_sessions": 10
}
```

---

## Seed Data

```typescript
// 2 Parents
const parents = [
  { name: "Nguyen Van A", phone: "0901234567", email: "nguyenvana@test.com" },
  { name: "Tran Thi B", phone: "0912345678", email: "tranthib@test.com" }
];

// 3 Students
const students = [
  { name: "Nguyen Van C", dob: "2015-03-15", gender: "MALE", currentGrade: "5", parentId: 1 },
  { name: "Nguyen Thi D", dob: "2017-07-20", gender: "FEMALE", currentGrade: "3", parentId: 1 },
  { name: "Tran Van E", dob: "2016-01-10", gender: "MALE", currentGrade: "4", parentId: 2 }
];

// 3 Classes
const classes = [
  { name: "Math 101", subject: "Math", dayOfWeek: "MONDAY", timeSlot: "08:00-09:30", teacherName: "Pham Van F", maxStudents: 25 },
  { name: "English A1", subject: "English", dayOfWeek: "WEDNESDAY", timeSlot: "14:00-15:30", teacherName: "Le Thi G", maxStudents: 20 },
  { name: "Science Basics", subject: "Science", dayOfWeek: "MONDAY", timeSlot: "10:00-11:30", teacherName: "Hoang Van H", maxStudents: 30 }
];

// 2 Subscriptions
const subscriptions = [
  { studentId: 1, packageName: "Basic 10", startDate: "2026-03-01", endDate: "2026-06-30", totalSessions: 10, usedSessions: 2 },
  { studentId: 3, packageName: "Premium 20", startDate: "2026-03-01", endDate: "2026-09-30", totalSessions: 20, usedSessions: 0 }
];
```

---

## Dockerfile

```dockerfile
# Stage 1: Install & Build
FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY prisma ./prisma
RUN npx prisma generate
COPY tsconfig.json ./
COPY src ./src
RUN npm run build

# Stage 2: Production
FROM node:20-alpine
WORKDIR /app
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/prisma ./prisma
COPY package*.json ./
EXPOSE 3001
CMD ["sh", "-c", "npx prisma migrate deploy && node dist/index.js"]
```

---

## Verification

```bash
# 1. Build & run
docker-compose up --build

# 2. Seed data
docker-compose exec backend npx prisma db seed

# 3. Test endpoints
curl http://localhost:3001/api/parents/1
curl http://localhost:3001/api/students/1
curl http://localhost:3001/api/classes?day=MONDAY
curl -X POST http://localhost:3001/api/classes/1/register \
  -H "Content-Type: application/json" -d '{"student_id":1}'
```
