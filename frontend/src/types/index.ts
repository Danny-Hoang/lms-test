export interface Parent {
  id: number;
  name: string;
  phone: string;
  email: string;
  students?: Student[];
}

export type Gender = 'MALE' | 'FEMALE' | 'OTHER';

export interface Student {
  id: number;
  name: string;
  dob: string;
  gender: Gender;
  currentGrade: string;
  parentId: number;
  parent?: Parent;
}

export interface ClassSummary {
  id: number;
  name: string;
  subject: string;
  dayOfWeek: DayOfWeek;
  timeSlot: string;
  teacherName: string;
  maxStudents: number;
  _count?: { registrations: number };
  currentStudents?: number;
  availableSlots?: number;
}

export type Class = ClassSummary;

export interface ClassRegistration {
  id: number;
  classId: number;
  studentId: number;
  registeredAt: string;
  class?: ClassSummary;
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
  student?: Student;
}

export interface SubscriptionDetails extends Subscription {
  remainingSessions?: number;
  isActive?: boolean;
}

export type DayOfWeek = 'MONDAY' | 'TUESDAY' | 'WEDNESDAY' | 'THURSDAY' | 'FRIDAY' | 'SATURDAY' | 'SUNDAY';

export interface CreateParentDto {
  name: string;
  phone: string;
  email: string;
}

export interface CreateStudentDto {
  name: string;
  dob: string;
  gender: Gender;
  currentGrade: string;
  parentId: number;
}

export interface CreateClassDto {
  name: string;
  subject: string;
  dayOfWeek: DayOfWeek;
  timeSlot: string;
  teacherName: string;
  maxStudents: number;
}

export interface CreateSubscriptionDto {
  studentId: number;
  packageName: string;
  startDate: string;
  endDate: string;
  totalSessions: number;
}

export interface ApiErrorResponse {
  error?: string;
}

export interface RegistrationCancelResult {
  message: string;
  refunded: boolean;
}
