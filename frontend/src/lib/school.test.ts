import { describe, expect, it } from 'vitest';
import type { ClassSummary, SubscriptionDetails } from '../types';
import {
  getRegistrationPath,
  getSubscriptionProgress,
  getSubscriptionStatus,
  groupClassesByDay,
  serializeClassPayload,
  serializeStudentPayload,
  serializeSubscriptionPayload,
} from './school';

describe('groupClassesByDay', () => {
  it('creates a stable weekly map and places classes under the correct day', () => {
    const classes: ClassSummary[] = [
      {
        id: 1,
        name: 'English A1',
        subject: 'English',
        dayOfWeek: 'WEDNESDAY',
        timeSlot: '14:00-15:30',
        teacherName: 'Teacher B',
        maxStudents: 20,
        currentStudents: 8,
        availableSlots: 12,
      },
      {
        id: 2,
        name: 'Math 101',
        subject: 'Math',
        dayOfWeek: 'MONDAY',
        timeSlot: '08:00-09:30',
        teacherName: 'Teacher A',
        maxStudents: 25,
        currentStudents: 12,
        availableSlots: 13,
      },
    ];

    const grouped = groupClassesByDay(classes);

    expect(grouped.MONDAY).toHaveLength(1);
    expect(grouped.MONDAY[0]?.name).toBe('Math 101');
    expect(grouped.WEDNESDAY).toHaveLength(1);
    expect(grouped.WEDNESDAY[0]?.name).toBe('English A1');
    expect(grouped.SUNDAY).toEqual([]);
  });
});

describe('payload serializers', () => {
  it('serializes student payloads to the backend snake_case contract', () => {
    expect(
      serializeStudentPayload({
        name: ' Lan ',
        dob: '2014-01-05',
        gender: 'FEMALE',
        currentGrade: ' Grade 4 ',
        parentId: 17,
      })
    ).toEqual({
      name: 'Lan',
      dob: '2014-01-05',
      gender: 'FEMALE',
      current_grade: 'Grade 4',
      parent_id: 17,
    });
  });

  it('serializes class and subscription payloads to the backend snake_case contract', () => {
    expect(
      serializeClassPayload({
        name: ' Math 101 ',
        subject: ' Math ',
        dayOfWeek: 'MONDAY',
        timeSlot: '08:00-09:30',
        teacherName: ' Teacher A ',
        maxStudents: 25,
      })
    ).toEqual({
      name: 'Math 101',
      subject: 'Math',
      day_of_week: 'MONDAY',
      time_slot: '08:00-09:30',
      teacher_name: 'Teacher A',
      max_students: 25,
    });

    expect(
      serializeSubscriptionPayload({
        studentId: 9,
        packageName: ' Intensive ',
        startDate: '2026-03-01',
        endDate: '2026-06-01',
        totalSessions: 24,
      })
    ).toEqual({
      student_id: 9,
      package_name: 'Intensive',
      start_date: '2026-03-01',
      end_date: '2026-06-01',
      total_sessions: 24,
    });
  });
});

describe('registration path', () => {
  it('matches the backend registrations router mount path', () => {
    expect(getRegistrationPath(14)).toBe('/registrations/classes/14/register');
  });
});

describe('subscription status helpers', () => {
  it('marks future subscriptions with remaining sessions as active', () => {
    const subscription: SubscriptionDetails = {
      id: 5,
      studentId: 10,
      packageName: 'Standard',
      startDate: '2026-03-01',
      endDate: '2026-06-01',
      totalSessions: 20,
      usedSessions: 6,
    };

    expect(getSubscriptionStatus(subscription, new Date('2026-03-26'))).toBe('ACTIVE');
    expect(getSubscriptionProgress(subscription)).toBe(30);
  });

  it('marks used-up or expired subscriptions as expired', () => {
    const expiredByDate: SubscriptionDetails = {
      id: 6,
      studentId: 11,
      packageName: 'Starter',
      startDate: '2025-11-01',
      endDate: '2025-12-01',
      totalSessions: 12,
      usedSessions: 4,
    };

    const expiredByUsage: SubscriptionDetails = {
      id: 7,
      studentId: 12,
      packageName: 'Bootcamp',
      startDate: '2026-01-01',
      endDate: '2026-06-01',
      totalSessions: 10,
      usedSessions: 10,
    };

    expect(getSubscriptionStatus(expiredByDate, new Date('2026-03-26'))).toBe('EXPIRED');
    expect(getSubscriptionStatus(expiredByUsage, new Date('2026-03-26'))).toBe('EXPIRED');
    expect(getSubscriptionProgress(expiredByUsage)).toBe(100);
  });
});
