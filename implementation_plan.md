# LMS Mini Application - Implementation Plan (Overview)

## Architecture

```
┌─────────────┐     ┌─────────────┐     ┌──────────────┐
│  Frontend   │────▶│  Backend    │────▶│  PostgreSQL  │
│  React/Vite │     │  Express/TS │     │    15        │
│  :3000/80   │     │  :3001      │     │   :5432      │
└─────────────┘     └─────────────┘     └──────────────┘
```

## Detailed Plans

- **Backend**: [backend_plan.md](file:///Users/thai/.gemini/antigravity/brain/4ca5e533-6969-49eb-b4cf-7183e3122733/backend_plan.md) — Schema, API endpoints, business logic, Dockerfile
- **Frontend**: [frontend_plan.md](file:///Users/thai/.gemini/antigravity/brain/4ca5e533-6969-49eb-b4cf-7183e3122733/frontend_plan.md) — Pages, components, routing, Dockerfile

---

## Shared DevOps

### docker-compose.yml

```yaml
version: '3.8'
services:
  postgres:
    image: postgres:15-alpine
    environment:
      POSTGRES_USER: lms
      POSTGRES_PASSWORD: lms_password
      POSTGRES_DB: lms_db
    ports: ["5432:5432"]
    volumes: [postgres_data:/var/lib/postgresql/data]

  backend:
    build: ./backend
    ports: ["3001:3001"]
    environment:
      DATABASE_URL: postgresql://lms:lms_password@postgres:5432/lms_db
    depends_on: [postgres]

  frontend:
    build: ./frontend
    ports: ["3000:80"]
    depends_on: [backend]

volumes:
  postgres_data:
```

### README.md
- Quick start: `docker-compose up --build`
- DB schema overview diagram
- API endpoint table with curl examples
- Seed data instructions
