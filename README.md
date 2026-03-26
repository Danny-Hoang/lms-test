# Interview Test

Repo nay gom backend va frontend. Hien tai backend da co test, Dockerfile, va Docker Compose de chay local nhanh.

## Cau truc

- [backend](/Users/thai/interview-test/backend): Express + TypeScript + Prisma + PostgreSQL
- [frontend](/Users/thai/interview-test/frontend): frontend app
- [docker-compose.yml](/Users/thai/interview-test/docker-compose.yml): chay PostgreSQL va backend bang Docker

## Backend Local

### 1. Cai dependency

```bash
cd /Users/thai/interview-test/backend
npm install
```

### 2. Chay test

Test hien tai mock Prisma, nen khong can PostgreSQL.

```bash
npm run test:run
```

Chay rieng tung file:

```bash
npm run test:run -- tests/parents-students.test.ts
npm run test:run -- tests/classes.test.ts
npm run test:run -- tests/subscriptions.test.ts
npm run test:run -- tests/registrations.test.ts
```

### 3. Build backend

```bash
npm run build
```

## PostgreSQL Local

Co 2 cach chay local:

### Cach nhanh nhat: Docker Compose

Tu root cua repo:

```bash
cd /Users/thai/interview-test
docker compose up --build
```

Compose se:

- chay PostgreSQL 15
- build backend image
- doi PostgreSQL healthy
- `prisma db push`
- `prisma:seed`
- start backend tai port `3001`

Sau khi len, thu:

```bash
curl http://localhost:3001/health
curl http://localhost:3001/api/classes
```

Services:

- PostgreSQL: `localhost:5432`
- Backend: `http://localhost:3001`

Lenh huu ich:

```bash
docker compose logs -f backend
docker compose logs -f postgres
docker compose down
docker compose down -v
```

### Cach chay backend tren may, PostgreSQL bang Docker

Neu ban muon chay Node process tren may nhung database o local Docker:

```bash
docker run --name lms-postgres \
  -e POSTGRES_USER=lms \
  -e POSTGRES_PASSWORD=lms_password \
  -e POSTGRES_DB=lms_db \
  -p 5432:5432 \
  -d postgres:15
```

Sau do trong [backend](/Users/thai/interview-test/backend):

```bash
cp .env.local.example .env
npm run prisma:generate
npx prisma db push
npm run prisma:seed
npm run dev
```

Luu y:

- [backend/.env.example](/Users/thai/interview-test/backend/.env.example) dung cho Docker network, hostname la `postgres`
- [backend/.env.local.example](/Users/thai/interview-test/backend/.env.local.example) dung cho local machine, hostname la `localhost`

## Backend Env Files

- [backend/.env.example](/Users/thai/interview-test/backend/.env.example)

```env
DATABASE_URL="postgresql://lms:lms_password@postgres:5432/lms_db?schema=public"
PORT=3001
NODE_ENV=development
```

- [backend/.env.local.example](/Users/thai/interview-test/backend/.env.local.example)

```env
DATABASE_URL="postgresql://lms:lms_password@localhost:5432/lms_db?schema=public"
PORT=3001
NODE_ENV=development
```

## Kiem tra nhanh backend

Sau khi backend chay, co the thu:

```bash
curl http://localhost:3001/health
curl http://localhost:3001/api/parents/1
curl http://localhost:3001/api/students/1
curl http://localhost:3001/api/classes
curl http://localhost:3001/api/subscriptions/1
```

## Seed Data

Seed hien tai tao:

- 2 parents
- 3 students
- 3 classes
- 2 subscriptions

File seed nam o [backend/prisma/seed.ts](/Users/thai/interview-test/backend/prisma/seed.ts).
