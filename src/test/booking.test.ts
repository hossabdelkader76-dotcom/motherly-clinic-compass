import { describe, expect, it } from "vitest";
import {
  DEPARTMENT_VISIT_PURPOSE,
  addDays,
  appointmentTypeForPurpose,
  arabicWeekdayForDate,
  bookingWindow,
  cairoDateString,
  cairoWallTimeToUtcIso,
  generateAvailability,
  isProfileComplete,
  validateProfileInput,
  type ProfileFormInput,
} from "@/lib/booking";
import type { ScheduleSlot } from "@/lib/clinic-data";

// Dr. Mona's seed schedule: Sat/Mon 10:00-16:00, Wed 12:00-18:00.
const schedule: ScheduleSlot[] = [
  { day: "السبت", from: "10:00", to: "16:00" },
  { day: "الاثنين", from: "10:00", to: "16:00" },
  { day: "الأربعاء", from: "12:00", to: "18:00" },
];

describe("Arabic weekday mapping", () => {
  it("maps calendar dates to the Arabic names stored in doctor_schedules", () => {
    // 2026-12-19 is a Saturday; the clinic week in the data starts there.
    expect(arabicWeekdayForDate("2026-12-19")).toBe("السبت");
    expect(arabicWeekdayForDate("2026-12-20")).toBe("الأحد");
    expect(arabicWeekdayForDate("2026-12-21")).toBe("الاثنين");
    expect(arabicWeekdayForDate("2026-12-22")).toBe("الثلاثاء");
    expect(arabicWeekdayForDate("2026-12-23")).toBe("الأربعاء");
    expect(arabicWeekdayForDate("2026-12-24")).toBe("الخميس");
    expect(arabicWeekdayForDate("2026-12-25")).toBe("الجمعة");
  });
});

describe("Cairo timezone conversion", () => {
  it("converts winter wall time at UTC+2", () => {
    expect(cairoWallTimeToUtcIso("2026-12-19", "10:00")).toBe("2026-12-19T08:00:00.000Z");
  });

  it("converts summer wall time at UTC+3 (Egypt DST)", () => {
    expect(cairoWallTimeToUtcIso("2026-07-04", "10:00")).toBe("2026-07-04T07:00:00.000Z");
  });

  it("reads the Cairo calendar date for an instant near midnight", () => {
    // 22:30 UTC in winter is already 00:30 the next day in Cairo.
    expect(cairoDateString(new Date("2026-12-17T22:30:00Z"))).toBe("2026-12-18");
  });

  it("builds a 14-day RPC window ending at Cairo midnight after day 14", () => {
    const now = new Date("2026-12-17T08:00:00Z"); // Thu 10:00 Cairo
    const window = bookingWindow(now);
    expect(window.from).toBe("2026-12-17T08:00:00.000Z");
    expect(window.to).toBe("2026-12-30T22:00:00.000Z"); // 2026-12-31 00:00 Cairo
  });
});

describe("generateAvailability", () => {
  // Thursday 2026-12-17, 10:00 Cairo.
  const now = new Date("2026-12-17T08:00:00Z");

  it("returns 14 days starting today in Cairo", () => {
    const days = generateAvailability({ schedule, busyStartsAt: [], now });
    expect(days).toHaveLength(14);
    expect(days[0]!.date).toBe("2026-12-17");
    expect(days[13]!.date).toBe("2026-12-30");
    expect(addDays("2026-12-17", 13)).toBe("2026-12-30");
  });

  it("only offers slots on the doctor's scheduled weekdays", () => {
    const days = generateAvailability({ schedule, busyStartsAt: [], now });
    const withSlots = days.filter((d) => d.slots.length > 0);
    expect(withSlots.map((d) => d.date)).toEqual([
      "2026-12-19", // Sat
      "2026-12-21", // Mon
      "2026-12-23", // Wed
      "2026-12-26", // Sat
      "2026-12-28", // Mon
      "2026-12-30", // Wed
    ]);
    // Thursday/Friday/Sunday/Tuesday: doctor does not work, no slots.
    expect(days.find((d) => d.date === "2026-12-17")!.slots).toEqual([]);
    expect(days.find((d) => d.date === "2026-12-25")!.slots).toEqual([]);
  });

  it("runs 30-minute slots from start to end minus one slot", () => {
    const days = generateAvailability({ schedule, busyStartsAt: [], now });
    const saturday = days.find((d) => d.date === "2026-12-19")!;
    expect(saturday.slots).toHaveLength(12); // 10:00 .. 15:30
    expect(saturday.slots[0]).toMatchObject({ time: "10:00", available: true });
    expect(saturday.slots.at(-1)).toMatchObject({ time: "15:30", available: true });
    const wednesday = days.find((d) => d.date === "2026-12-23")!;
    expect(wednesday.slots[0]!.time).toBe("12:00");
    expect(wednesday.slots.at(-1)!.time).toBe("17:30");
  });

  it("marks booked instants unavailable, matching by instant not string", () => {
    const days = generateAvailability({
      schedule,
      // Same instant as Sat 10:00 Cairo, written with a +02 offset like the seed.
      busyStartsAt: ["2026-12-19T10:00:00+02:00"],
      now,
    });
    const saturday = days.find((d) => d.date === "2026-12-19")!;
    expect(saturday.slots[0]).toMatchObject({
      time: "10:00",
      available: false,
      unavailableReason: "booked",
    });
    expect(saturday.slots[1]).toMatchObject({ time: "10:30", available: true });
  });

  it("marks today's past slots unavailable", () => {
    // Saturday 2026-12-19, 12:15 Cairo.
    const saturdayNow = new Date("2026-12-19T10:15:00Z");
    const days = generateAvailability({ schedule, busyStartsAt: [], now: saturdayNow });
    const today = days[0]!;
    expect(today.date).toBe("2026-12-19");
    const byTime = new Map(today.slots.map((s) => [s.time, s]));
    expect(byTime.get("10:00")).toMatchObject({ available: false, unavailableReason: "past" });
    expect(byTime.get("12:00")).toMatchObject({ available: false, unavailableReason: "past" });
    expect(byTime.get("12:30")).toMatchObject({ available: true });
  });

  it("returns no slots at all for a doctor with an empty schedule", () => {
    const days = generateAvailability({ schedule: [], busyStartsAt: [], now });
    expect(days).toHaveLength(14);
    expect(days.every((d) => d.slots.length === 0)).toBe(true);
  });
});

describe("appointment purpose naming", () => {
  it("stores the Arabic service name for a specific service like 4D ultrasound", () => {
    expect(appointmentTypeForPurpose("سونار 4D")).toBe("سونار 4D");
  });

  it("stores the department-visit purpose when no service is chosen", () => {
    expect(appointmentTypeForPurpose(null)).toBe(DEPARTMENT_VISIT_PURPOSE);
    expect(appointmentTypeForPurpose("  ")).toBe(DEPARTMENT_VISIT_PURPOSE);
  });
});

describe("profile validation", () => {
  const valid: ProfileFormInput = {
    name: "Mariam Karem",
    phone: "01098765432",
    age: "28",
    bloodType: "O+",
    status: "متابعة حمل",
    pregnancyWeek: "20",
    allergies: "لا يوجد",
    history: "",
  };

  it("accepts a complete pregnancy profile", () => {
    expect(validateProfileInput(valid)).toEqual({});
  });

  it("rejects bad phone, out-of-range age, and week outside 1-42", () => {
    const errors = validateProfileInput({
      ...valid,
      phone: "abc!!!",
      age: "9",
      pregnancyWeek: "43",
    });
    expect(errors.phone).toBeDefined();
    expect(errors.age).toBeDefined();
    expect(errors.pregnancyWeek).toBeDefined();
  });

  it("requires phone, blood type, and week only for pregnancy statuses", () => {
    const errors = validateProfileInput({
      ...valid,
      phone: "",
      bloodType: "",
      status: "أمراض نساء",
      pregnancyWeek: "",
    });
    expect(errors.phone).toBeDefined();
    expect(errors.bloodType).toBeDefined();
    expect(errors.pregnancyWeek).toBeUndefined();
  });

  it("treats a trigger-created record with null fields as incomplete", () => {
    expect(isProfileComplete({ phone: null, age: null, bloodType: null })).toBe(false);
    expect(isProfileComplete({ phone: "01098765432", age: 28, bloodType: "O+" })).toBe(true);
  });
});
