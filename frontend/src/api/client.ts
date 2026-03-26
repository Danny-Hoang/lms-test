import axios from 'axios';
import type {
  ApiErrorResponse,
  ClassRegistration,
  ClassSummary,
  CreateParentDto,
  CreateClassDto,
  CreateStudentDto,
  CreateSubscriptionDto,
  DayOfWeek,
  Parent,
  RegistrationCancelResult,
  Student,
  Subscription,
  SubscriptionDetails,
} from '../types';
import {
  getRegistrationPath,
  serializeClassPayload,
  serializeStudentPayload,
  serializeSubscriptionPayload,
} from '../lib/school';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
});

function unwrapResponse<T>(promise: Promise<{ data: T }>): Promise<T> {
  return promise.then((response) => response.data);
}

export function getApiErrorMessage(
  error: unknown,
  fallback = 'Da co loi xay ra. Vui long thu lai.'
): string {
  if (axios.isAxiosError<ApiErrorResponse>(error)) {
    return error.response?.data?.error ?? error.message ?? fallback;
  }

  if (error instanceof Error && error.message) {
    return error.message;
  }

  return fallback;
}

export const parentApi = {
  create: (data: CreateParentDto) => unwrapResponse(api.post<Parent>('/parents', data)),
  getById: (id: number) => unwrapResponse(api.get<Parent>(`/parents/${id}`)),
};

export const studentApi = {
  create: (data: CreateStudentDto) =>
    unwrapResponse(api.post<Student>('/students', serializeStudentPayload(data))),
  getById: (id: number) => unwrapResponse(api.get<Student>(`/students/${id}`)),
};

export const classApi = {
  create: (data: CreateClassDto) =>
    unwrapResponse(api.post<ClassSummary>('/classes', serializeClassPayload(data))),
  list: (day?: DayOfWeek) =>
    unwrapResponse(api.get<ClassSummary[]>('/classes', { params: day ? { day } : {} })),
};

export const registrationApi = {
  register: (classId: number, studentId: number) =>
    unwrapResponse(
      api.post<ClassRegistration>(getRegistrationPath(classId), { student_id: studentId })
    ),
  cancel: (id: number) =>
    unwrapResponse(api.delete<RegistrationCancelResult>(`/registrations/${id}`)),
};

export const subscriptionApi = {
  create: (data: CreateSubscriptionDto) =>
    unwrapResponse(api.post<Subscription>('/subscriptions', serializeSubscriptionPayload(data))),
  getById: (id: number) =>
    unwrapResponse(api.get<SubscriptionDetails>(`/subscriptions/${id}`)),
  useSession: (id: number) =>
    unwrapResponse(api.patch<SubscriptionDetails>(`/subscriptions/${id}/use`)),
};

export default api;
