/**
 * Returns true if two time slots overlap.
 * Overlap means: one slot starts before the other ends.
 */
export declare function timeSlotsOverlap(slotA: string, slotB: string): boolean;
/**
 * Given a DayOfWeek enum string and a time_slot "HH:MM-HH:MM",
 * returns the Date of the NEXT occurrence of that day+time (never today, always future).
 */
export declare function nextClassDateTime(dayOfWeek: string, timeSlot: string): Date;
/**
 * Returns the number of milliseconds between now and a future date.
 */
export declare function msUntil(date: Date): number;
//# sourceMappingURL=validation.d.ts.map