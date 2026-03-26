# Frontend Implementation Plan

## Tech Stack

| Component | Technology |
|---|---|
| Build Tool | Vite 5 |
| Framework | React 18 |
| Language | TypeScript (strict) |
| Styling | TailwindCSS 3 |
| HTTP Client | Axios |
| Routing | React Router v6 |
| Containerization | Docker (nginx) |

---

## Project Structure

```
frontend/
├── Dockerfile
├── nginx.conf
├── package.json
├── tsconfig.json
├── vite.config.ts
├── tailwind.config.js
├── postcss.config.js
├── index.html
└── src/
    ├── main.tsx
    ├── App.tsx
    ├── index.css                # TailwindCSS imports + custom styles
    ├── api/
    │   └── client.ts            # Axios instance + all API functions
    ├── types/
    │   └── index.ts             # TypeScript interfaces matching backend models
    ├── components/
    │   ├── Layout.tsx            # Sidebar nav + main content area
    │   ├── ParentForm.tsx
    │   ├── StudentForm.tsx
    │   ├── ClassCard.tsx
    │   ├── RegisterDialog.tsx
    │   └── SubscriptionCard.tsx
    └── pages/
        ├── ParentsPage.tsx
        ├── StudentsPage.tsx
        ├── ClassesPage.tsx
        └── SubscriptionsPage.tsx
```

---

## TypeScript Interfaces

```typescript
// types/index.ts

export interface Parent {
  id: number;
  name: string;
  phone: string;
  email: string;
  students?: Student[];
}

export interface Student {
  id: number;
  name: string;
  dob: string;
  gender: 'MALE' | 'FEMALE' | 'OTHER';
  currentGrade: string;
  parentId: number;
  parent?: Parent;
}

export interface Class {
  id: number;
  name: string;
  subject: string;
  dayOfWeek: DayOfWeek;
  timeSlot: string;
  teacherName: string;
  maxStudents: number;
  _count?: { registrations: number };
}

export interface ClassRegistration {
  id: number;
  classId: number;
  studentId: number;
  registeredAt: string;
  class?: Class;
  student?: Student;
}

export interface Subscription {
  id: number;
  studentId: number;
  packageName: string;
  startDate: string;
  endDate: string;
  totalSessions: number;
  usedSessions: number;
}

export type DayOfWeek = 'MONDAY' | 'TUESDAY' | 'WEDNESDAY' | 'THURSDAY' | 'FRIDAY' | 'SATURDAY' | 'SUNDAY';
```

---

## API Client

```typescript
// api/client.ts
import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:3001/api',
});

export const parentApi = {
  create: (data: CreateParentDto) => api.post('/parents', data),
  getById: (id: number) => api.get(`/parents/${id}`),
};

export const studentApi = {
  create: (data: CreateStudentDto) => api.post('/students', data),
  getById: (id: number) => api.get(`/students/${id}`),
};

export const classApi = {
  create: (data: CreateClassDto) => api.post('/classes', data),
  list: (day?: DayOfWeek) => api.get('/classes', { params: day ? { day } : {} }),
};

export const registrationApi = {
  register: (classId: number, studentId: number) =>
    api.post(`/classes/${classId}/register`, { student_id: studentId }),
  cancel: (id: number) => api.delete(`/registrations/${id}`),
};

export const subscriptionApi = {
  create: (data: CreateSubscriptionDto) => api.post('/subscriptions', data),
  getById: (id: number) => api.get(`/subscriptions/${id}`),
  useSession: (id: number) => api.patch(`/subscriptions/${id}/use`),
};
```

---

## Pages

### 1. ParentsPage

- **Form**: Name, Phone, Email → `POST /api/parents`
- **Display**: Sau khi tạo, hiện thông tin parent vừa tạo
- **Search**: Input ID → `GET /api/parents/:id` → hiển thị parent + danh sách students

### 2. StudentsPage

- **Form**: Name, DOB, Gender (select), Current Grade, Parent ID → `POST /api/students`
- **Display**: Sau khi tạo, hiện thông tin student kèm parent info
- **Search**: Input ID → `GET /api/students/:id`

### 3. ClassesPage (Main page)

**Layout**: Bảng 7 ngày (Mon → Sun), mỗi cột hiện danh sách lớp của ngày đó.

```
┌──────────┬──────────┬──────────┬─────┬──────────┐
│ Monday   │ Tuesday  │Wednesday │ ... │ Sunday   │
├──────────┼──────────┼──────────┼─────┼──────────┤
│ Math 101 │          │English A1│     │          │
│ 08:00-   │          │ 14:00-   │     │          │
│ 09:30    │          │ 15:30    │     │          │
│ Teacher A│          │Teacher B │     │          │
│ [12/25]  │          │ [8/20]   │     │          │
│ [Register│          │[Register]│     │          │
├──────────┤          ├──────────┤     │          │
│Science   │          │          │     │          │
│10:00-    │          │          │     │          │
│11:30     │          │          │     │          │
│Teacher C │          │          │     │          │
│ [5/30]   │          │          │     │          │
│[Register]│          │          │     │          │
└──────────┴──────────┴──────────┴─────┴──────────┘
```

- Mỗi class card hiện: tên lớp, time_slot, teacher, sĩ số hiện tại/max
- Nút **Register** → mở dialog nhập Student ID → gọi `POST /api/classes/:id/register`
- Hiện form tạo lớp mới ở trên

### 4. SubscriptionsPage

- **Form**: Student ID, Package Name, Start Date, End Date, Total Sessions → `POST /api/subscriptions`
- **Search**: Input ID → hiện subscription card (progress bar: used/total)
- Nút **Use Session** → `PATCH /api/subscriptions/:id/use`

---

## Components

### Layout
- Sidebar navigation: Parents | Students | Classes | Subscriptions
- Responsive: sidebar collapse on mobile
- Dark header/sidebar, white content area

### ParentForm / StudentForm
- Controlled form components with validation
- Success/error toast messages

### ClassCard
- Card hiển thị thông tin lớp trong weekly grid
- Badge sĩ số (xanh nếu còn chỗ, đỏ nếu đầy)

### RegisterDialog
- Modal: nhập Student ID, confirm đăng ký
- Hiện error message nếu API trả về lỗi (sĩ số đầy, trùng lịch, hết gói)

### SubscriptionCard
- Progress bar (used/total sessions)
- Hiển thị remaining sessions, start/end date
- Status badge: Active (xanh) | Expired (đỏ)

---

## Styling Direction (TailwindCSS)

- **Color palette**: Indigo primary, Slate gray secondary, Emerald success, Rose error
- **Cards**: `rounded-xl shadow-lg border border-slate-200`
- **Forms**: Clean inputs with focus ring, properly labeled
- **Weekly grid**: CSS Grid `grid-cols-7` with equal columns
- **Responsive**: Stack to single column on mobile

---

## Routing (React Router v6)

```tsx
<Routes>
  <Route path="/" element={<Layout />}>
    <Route index element={<ClassesPage />} />           {/* Default: weekly view */}
    <Route path="parents" element={<ParentsPage />} />
    <Route path="students" element={<StudentsPage />} />
    <Route path="classes" element={<ClassesPage />} />
    <Route path="subscriptions" element={<SubscriptionsPage />} />
  </Route>
</Routes>
```

---

## Dockerfile

```dockerfile
# Stage 1: Build
FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

# Stage 2: Serve with nginx
FROM nginx:alpine
COPY --from=builder /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
```

### nginx.conf
```nginx
server {
    listen 80;
    root /usr/share/nginx/html;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;  # SPA fallback
    }

    location /api/ {
        proxy_pass http://backend:3001;    # Proxy API calls to backend
    }
}
```

---

## Environment Variables

| Variable | Default | Description |
|---|---|---|
| `VITE_API_URL` | `http://localhost:3001/api` | Backend API base URL (dev) |

> [!NOTE]
> Trong Docker, frontend sẽ proxy `/api/` qua nginx tới backend container, không cần set `VITE_API_URL`.

---

## Verification

1. `npm run dev` → Verify app loads at `http://localhost:5173`
2. Tạo parent → confirm hiển thị thành công
3. Tạo student (chọn parent) → confirm hiển thị kèm parent info
4. Xem weekly class grid → confirm hiện đúng 7 cột, classes đúng ngày
5. Click Register → nhập Student ID → confirm đăng ký thành công
6. Thử đăng ký lớp đầy → confirm error message hiện
7. Tạo subscription → confirm progress bar hiện đúng
