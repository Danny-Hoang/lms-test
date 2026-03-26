/**
 * Parse a time slot string "HH:MM-HH:MM" into minutes from midnight.
 */
function parseSlot(timeSlot: string): { start: number; end: number } {
  const [startStr, endStr] = timeSlot.split('-');
  const toMinutes = (t: string): number => {
    const [h, m] = t.split(':').map(Number);
    return h * 60 + m;
  };
  return { start: toMinutes(startStr), end: toMinutes(endStr) };
}

/**
 * Returns true if two time slots overlap.
 * Overlap means: one slot starts before the other ends.
 */
export function timeSlotsOverlap(slotA: string, slotB: string): boolean {
  const a = parseSlot(slotA);
  const b = parseSlot(slotB);
  // Overlap if: a.start < b.end && b.start < a.end
  return a.start < b.end && b.start < a.end;
}

/**
 * Given a DayOfWeek enum string and a time_slot "HH:MM-HH:MM",
 * returns the Date of the NEXT occurrence of that day+time (never today, always future).
 */
export function nextClassDateTime(dayOfWeek: string, timeSlot: string): Date {
  const dayMap: Record<string, number> = {
    SUNDAY: 0,
    MONDAY: 1,
    TUESDAY: 2,
    WEDNESDAY: 3,
    THURSDAY: 4,
    FRIDAY: 5,
    SATURDAY: 6,
  };

  const targetDay = dayMap[dayOfWeek];
  const [startStr] = timeSlot.split('-');
  const [hours, minutes] = startStr.split(':').map(Number);

  const now = new Date();
  const result = new Date(now);

  // Find days until the next target weekday (at least 1 day ahead)
  let daysUntil = (targetDay - now.getDay() + 7) % 7;
  if (daysUntil === 0) daysUntil = 7; // Never today — always next week's occurrence

  result.setDate(now.getDate() + daysUntil);
  result.setHours(hours, minutes, 0, 0);

  return result;
}

/**
 * Returns the number of milliseconds between now and a future date.
 */
export function msUntil(date: Date): number {
  return date.getTime() - Date.now();
}
