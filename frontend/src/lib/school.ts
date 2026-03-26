import type {
  ClassSummary,
  CreateClassDto,
  CreateStudentDto,
  CreateSubscriptionDto,
  DayOfWeek,
  Gender,
  SubscriptionDetails,
} from '../types';

export const DAYS_OF_WEEK: DayOfWeek[] = [
  'MONDAY',
  'TUESDAY',
  'WEDNESDAY',
  'THURSDAY',
  'FRIDAY',
  'SATURDAY',
  'SUNDAY',
];

export const DAY_LABELS: Record<DayOfWeek, string> = {
  MONDAY: 'Thu 2',
  TUESDAY: 'Thu 3',
  WEDNESDAY: 'Thu 4',
  THURSDAY: 'Thu 5',
  FRIDAY: 'Thu 6',
  SATURDAY: 'Thu 7',
  SUNDAY: 'Chu nhat',
};

export const GENDER_OPTIONS: Array<{ value: Gender; label: string }> = [
  { value: 'MALE', label: 'Nam' },
  { value: 'FEMALE', label: 'Nu' },
  { value: 'OTHER', label: 'Khac' },
];

export function groupClassesByDay(classes: ClassSummary[]): Record<DayOfWeek, ClassSummary[]> {
  const grouped = DAYS_OF_WEEK.reduce(
    (result, day) => {
      result[day] = [];
      return result;
    },
    {} as Record<DayOfWeek, ClassSummary[]>
  );

  classes.forEach((classItem) => {
    grouped[classItem.dayOfWeek].push(classItem);
  });

  return grouped;
}

export function serializeStudentPayload(data: CreateStudentDto) {
  return {
    name: data.name.trim(),
    dob: data.dob,
    gender: data.gender,
    current_grade: data.currentGrade.trim(),
    parent_id: Number(data.parentId),
  };
}

export function serializeClassPayload(data: CreateClassDto) {
  return {
    name: data.name.trim(),
    subject: data.subject.trim(),
    day_of_week: data.dayOfWeek,
    time_slot: data.timeSlot.trim(),
    teacher_name: data.teacherName.trim(),
    max_students: Number(data.maxStudents),
  };
}

export function serializeSubscriptionPayload(data: CreateSubscriptionDto) {
  return {
    student_id: Number(data.studentId),
    package_name: data.packageName.trim(),
    start_date: data.startDate,
    end_date: data.endDate,
    total_sessions: Number(data.totalSessions),
  };
}

export function getRegistrationPath(classId: number): string {
  return `/registrations/classes/${classId}/register`;
}

export function getCurrentStudents(classItem: ClassSummary): number {
  if (typeof classItem.currentStudents === 'number') {
    return classItem.currentStudents;
  }

  return classItem._count?.registrations ?? 0;
}

export function getAvailableSlots(classItem: ClassSummary): number {
  if (typeof classItem.availableSlots === 'number') {
    return classItem.availableSlots;
  }

  return Math.max(classItem.maxStudents - getCurrentStudents(classItem), 0);
}

export function isClassFull(classItem: ClassSummary): boolean {
  return getCurrentStudents(classItem) >= classItem.maxStudents;
}

export function formatDate(value: string, locale = 'vi-VN'): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return new Intl.DateTimeFormat(locale, {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(date);
}

export function getSubscriptionRemainingSessions(subscription: SubscriptionDetails): number {
  if (typeof subscription.remainingSessions === 'number') {
    return subscription.remainingSessions;
  }

  return Math.max(subscription.totalSessions - subscription.usedSessions, 0);
}

export function getSubscriptionStatus(
  subscription: SubscriptionDetails,
  referenceDate = new Date()
): 'ACTIVE' | 'EXPIRED' {
  const today = new Date(referenceDate);
  today.setHours(0, 0, 0, 0);

  const endDate = new Date(subscription.endDate);
  endDate.setHours(0, 0, 0, 0);

  if (subscription.isActive === true) {
    return 'ACTIVE';
  }

  if (endDate < today || getSubscriptionRemainingSessions(subscription) === 0) {
    return 'EXPIRED';
  }

  return 'ACTIVE';
}

export function getSubscriptionProgress(subscription: SubscriptionDetails): number {
  if (subscription.totalSessions <= 0) {
    return 0;
  }

  return Math.min(
    100,
    Math.round((subscription.usedSessions / subscription.totalSessions) * 100)
  );
}
