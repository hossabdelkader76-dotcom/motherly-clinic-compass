import { validatePhone, validateRequired } from "@/lib/validation";
import type { ScheduleSlot } from "@/lib/clinic-data";

/**
 * Pure patient self-booking logic.
 *
 * Timezone: the clinic is in Africa/Cairo, but a patient's browser may not
 * be. All availability is therefore computed in Cairo wall-clock time and
 * converted to a UTC instant for storage, so the time a patient picks is
 * the time the department sees regardless of where she books from.
 * Conversion uses Intl (which knows Egypt's DST rules: UTC+3 in summer,
 * UTC+2 in winter) instead of a hard-coded offset.
 */

export const CLINIC_TIME_ZONE = "Africa/Cairo";
export const BOOKING_WINDOW_DAYS = 14;
export const SLOT_MINUTES = 30;

/** Appointment `type` stored for a general department/profile visit. */
export const DEPARTMENT_VISIT_PURPOSE = "زيارة القسم وتقييم الملف";

/**
 * Arabic weekday names indexed by JS Date#getDay (0 = Sunday).
 * doctor_schedules.day stores these names; note the clinic week in the
 * seed data starts on Saturday, but mapping goes through getDay, so the
 * display order of a schedule never affects which dates match.
 */
export const ARABIC_WEEKDAYS = [
  "الأحد",
  "الاثنين",
  "الثلاثاء",
  "الأربعاء",
  "الخميس",
  "الجمعة",
  "السبت",
] as const;

export function arabicWeekdayForDate(date: string): string {
  const [year, month, day] = date.split("-").map(Number);
  const weekday = new Date(Date.UTC(year!, month! - 1, day!)).getUTCDay();
  return ARABIC_WEEKDAYS[weekday]!;
}

/** "YYYY-MM-DD" in Cairo for an instant. */
export function cairoDateString(instant: Date): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: CLINIC_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(instant);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")}`;
}

/** Add days to a "YYYY-MM-DD" date (pure calendar math, no timezone). */
export function addDays(date: string, days: number): string {
  const [year, month, day] = date.split("-").map(Number);
  const next = new Date(Date.UTC(year!, month! - 1, day! + days));
  return next.toISOString().slice(0, 10);
}

/**
 * Convert a Cairo wall-clock date + "HH:MM" to the UTC instant (ISO string)
 * that Supabase stores in appointments.starts_at.
 *
 * Method: guess the wall time as UTC, ask Intl what that instant looks
 * like in Cairo, and shift by the difference. Two passes settle DST
 * transition days.
 */
export function cairoWallTimeToUtcIso(date: string, time: string): string {
  const [year, month, day] = date.split("-").map(Number);
  const [hour, minute] = time.split(":").map(Number);
  const wallAsUtc = Date.UTC(year!, month! - 1, day!, hour!, minute!);
  let instant = wallAsUtc;
  for (let pass = 0; pass < 2; pass += 1) {
    const parts = new Intl.DateTimeFormat("en-CA", {
      timeZone: CLINIC_TIME_ZONE,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
    }).formatToParts(new Date(instant));
    const get = (type: string) => Number(parts.find((p) => p.type === type)?.value ?? 0);
    // Intl can report midnight as hour 24 with hour12:false in some engines.
    const cairoHour = get("hour") % 24;
    const seenAsUtc = Date.UTC(
      get("year"),
      get("month") - 1,
      get("day"),
      cairoHour,
      get("minute"),
      get("second"),
    );
    const shift = wallAsUtc - seenAsUtc;
    if (shift === 0) break;
    instant += shift;
  }
  return new Date(instant).toISOString();
}

/** Window passed to get_doctor_busy_slots: now until the end of day 14. */
export function bookingWindow(now: Date): { from: string; to: string } {
  const today = cairoDateString(now);
  return {
    from: now.toISOString(),
    to: cairoWallTimeToUtcIso(addDays(today, BOOKING_WINDOW_DAYS), "00:00"),
  };
}

export type BookingSlot = {
  /** Cairo wall-clock "HH:MM" shown to the patient. */
  time: string;
  /** UTC instant stored in appointments.starts_at. */
  startsAt: string;
  available: boolean;
  /** Why the slot cannot be picked; undefined when available. */
  unavailableReason?: "past" | "booked";
};

export type BookingDay = {
  /** Cairo "YYYY-MM-DD". */
  date: string;
  /** Arabic weekday name, e.g. "السبت". */
  weekday: string;
  slots: BookingSlot[];
};

function parseTimeToMinutes(time: string): number | null {
  const match = /^(\d{1,2}):(\d{2})/.exec(time.trim());
  if (!match) return null;
  const minutes = Number(match[1]) * 60 + Number(match[2]);
  return minutes >= 0 && minutes < 24 * 60 ? minutes : null;
}

function minutesToTime(minutes: number): string {
  const hour = Math.floor(minutes / 60);
  const minute = minutes % 60;
  return `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
}

/**
 * Availability for one doctor over the next BOOKING_WINDOW_DAYS Cairo days
 * (today included). Slots run every SLOT_MINUTES from schedule start to
 * end minus one slot, so a 10:00–16:00 clinic offers 10:00 … 15:30.
 * Past slots (today) and already-booked instants are kept in the list but
 * marked unavailable so the UI can show them disabled. Days the doctor
 * does not work come back with an empty slot list.
 */
export function generateAvailability({
  schedule,
  busyStartsAt,
  now,
  days = BOOKING_WINDOW_DAYS,
  slotMinutes = SLOT_MINUTES,
}: {
  schedule: ScheduleSlot[];
  busyStartsAt: string[];
  now: Date;
  days?: number;
  slotMinutes?: number;
}): BookingDay[] {
  const busyInstants = new Set(
    busyStartsAt.map((iso) => new Date(iso).getTime()).filter((time) => !Number.isNaN(time)),
  );
  const today = cairoDateString(now);
  const result: BookingDay[] = [];

  for (let offset = 0; offset < days; offset += 1) {
    const date = addDays(today, offset);
    const weekday = arabicWeekdayForDate(date);
    const slots: BookingSlot[] = [];

    for (const entry of schedule) {
      if (entry.day !== weekday) continue;
      const start = parseTimeToMinutes(entry.from);
      const end = parseTimeToMinutes(entry.to);
      if (start == null || end == null || end - start < slotMinutes) continue;
      for (let minute = start; minute + slotMinutes <= end; minute += slotMinutes) {
        const time = minutesToTime(minute);
        const startsAt = cairoWallTimeToUtcIso(date, time);
        const instant = new Date(startsAt).getTime();
        const unavailableReason =
          instant <= now.getTime()
            ? ("past" as const)
            : busyInstants.has(instant)
              ? ("booked" as const)
              : undefined;
        slots.push({
          time,
          startsAt,
          available: unavailableReason === undefined,
          ...(unavailableReason ? { unavailableReason } : {}),
        });
      }
    }

    slots.sort((a, b) => a.time.localeCompare(b.time));
    result.push({ date, weekday, slots });
  }

  return result;
}

/**
 * Appointment type stored for a booking: the Arabic service name for a
 * specific service (e.g. "سونار 4D"), or the department-visit purpose.
 */
export function appointmentTypeForPurpose(serviceName: string | null): string {
  return serviceName?.trim() ? serviceName.trim() : DEPARTMENT_VISIT_PURPOSE;
}

export const PATIENT_STATUSES = ["متابعة حمل", "ولادة", "بعد الولادة", "أمراض نساء"] as const;
export const BLOOD_TYPES = ["O+", "O-", "A+", "A-", "B+", "B-", "AB+", "AB-"] as const;

export type ProfileFormInput = {
  name: string;
  phone: string;
  age: string;
  bloodType: string;
  status: string;
  pregnancyWeek: string;
  allergies: string;
  history: string;
};

export type ProfileFormErrors = Partial<Record<keyof ProfileFormInput, string | undefined>>;

/** Pregnancy week only applies to pregnancy follow-up and labor statuses. */
export function statusNeedsPregnancyWeek(status: string): boolean {
  return status === "متابعة حمل" || status === "ولادة";
}

/**
 * Validate the profile-completion form. Returns Arabic dictionary keys
 * for t(), matching src/lib/validation.ts conventions.
 */
export function validateProfileInput(input: ProfileFormInput): ProfileFormErrors {
  const errors: ProfileFormErrors = {};

  const nameError = validateRequired(input.name);
  if (nameError) errors.name = nameError;

  if (!input.phone.trim()) {
    errors.phone = "هذا الحقل مطلوب.";
  } else {
    const phoneError = validatePhone(input.phone);
    if (phoneError) errors.phone = phoneError;
  }

  const age = Number(input.age);
  if (!input.age.trim()) {
    errors.age = "هذا الحقل مطلوب.";
  } else if (!Number.isInteger(age) || age < 10 || age > 80) {
    errors.age = "يرجى إدخال سن صحيح بين 10 و 80.";
  }

  if (!BLOOD_TYPES.includes(input.bloodType as (typeof BLOOD_TYPES)[number])) {
    errors.bloodType = "يرجى اختيار فصيلة الدم.";
  }

  if (!PATIENT_STATUSES.includes(input.status as (typeof PATIENT_STATUSES)[number])) {
    errors.status = "يرجى اختيار الحالة.";
  } else if (statusNeedsPregnancyWeek(input.status)) {
    const week = Number(input.pregnancyWeek);
    if (!input.pregnancyWeek.trim()) {
      errors.pregnancyWeek = "هذا الحقل مطلوب.";
    } else if (!Number.isInteger(week) || week < 1 || week > 42) {
      errors.pregnancyWeek = "يرجى إدخال أسبوع حمل صحيح بين 1 و 42.";
    }
  }

  return errors;
}

/** A record is ready for booking once the accuracy-critical fields exist. */
export function isProfileComplete(patient: {
  phone: string | null;
  age: number | null;
  bloodType: string | null;
}): boolean {
  return Boolean(patient.phone?.trim()) && patient.age != null && Boolean(patient.bloodType);
}
