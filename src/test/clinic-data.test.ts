import { describe, expect, it } from "vitest";
import {
  appointmentDate,
  appointmentTime,
  billDue,
  billTotal,
  mapAppointment,
  mapDoctor,
  mapPatient,
  shortTime,
  type BillRow,
  type DoctorRow,
  type PatientRow,
  type ScheduleRow,
} from "@/lib/clinic-data";

const doctorRow: DoctorRow = {
  id: "doc-1",
  user_id: null,
  name: "د. منى عبد الرحمن",
  specialty: "استشاري نساء وتوليد",
  phone: "01001234567",
  years: 18,
  cases: 1240,
  deliveries: 860,
  surgeries: 310,
  created_at: "2026-12-15T00:00:00Z",
};

const schedule = (day: string, start: string, end: string): ScheduleRow => ({
  id: `s-${day}`,
  doctor_id: "doc-1",
  day,
  start_time: start,
  end_time: end,
});

/** A fresh sign-up row like Mariam's: trigger fills name/status only. */
const newPatientRow: PatientRow = {
  id: "pat-new",
  user_id: "user-mariam",
  name: "Mariam Karem",
  age: null,
  phone: null,
  blood_type: null,
  status: "متابعة حمل",
  pregnancy_week: null,
  doctor_id: null,
  room: null,
  allergies: "لا يوجد",
  history: "",
  last_visit: null,
  next_visit: null,
  bp: null,
  pulse: null,
  temp: null,
  weight: null,
  created_at: "2026-12-17T08:30:00Z",
};

const bill = (id: string, price: number, paid: boolean): BillRow => ({
  id,
  patient_id: "pat-new",
  service: "كشف عادي",
  price,
  paid,
  created_at: "2026-12-17T08:30:00Z",
});

describe("mapPatient", () => {
  it("maps a new sign-up with null fields without inventing data", () => {
    const view = mapPatient(newPatientRow, [], [doctorRow]);
    expect(view.name).toBe("Mariam Karem");
    expect(view.age).toBeNull();
    expect(view.doctorId).toBeNull();
    expect(view.doctorName).toBeNull();
    expect(view.room).toBeNull();
    expect(view.vitals).toEqual({ bp: null, pulse: null, temp: null, weight: null });
    expect(view.bills).toEqual([]);
    expect(billTotal(view.bills)).toBe(0);
    expect(billDue(view.bills)).toBe(0);
  });

  it("joins doctor name and only that patient's bills", () => {
    const row = { ...newPatientRow, doctor_id: "doc-1" };
    const other = { ...bill("b3", 999, false), patient_id: "someone-else" };
    const view = mapPatient(
      row,
      [bill("b1", 400, true), bill("b2", 900, false), other],
      [doctorRow],
    );
    expect(view.doctorName).toBe("د. منى عبد الرحمن");
    expect(view.bills.map((b) => b.id)).toEqual(["b1", "b2"]);
    expect(billTotal(view.bills)).toBe(1300);
    expect(billDue(view.bills)).toBe(900);
  });
});

describe("mapDoctor", () => {
  it("sorts schedule by Arabic week order and trims seconds", () => {
    const view = mapDoctor(doctorRow, [
      schedule("الأربعاء", "12:00:00", "18:00:00"),
      schedule("السبت", "10:00:00", "16:00:00"),
      { ...schedule("الأحد", "09:00:00", "10:00:00"), doctor_id: "other-doc" },
    ]);
    expect(view.schedule).toEqual([
      { day: "السبت", from: "10:00", to: "16:00" },
      { day: "الأربعاء", from: "12:00", to: "18:00" },
    ]);
  });
});

describe("appointment helpers", () => {
  it("joins patient and doctor names, tolerating a missing doctor", () => {
    const view = mapAppointment(
      {
        id: "appt-1",
        patient_id: "pat-new",
        doctor_id: null,
        starts_at: "2026-12-20T10:30:00Z",
        type: "متابعة حمل",
        created_at: "2026-12-17T08:30:00Z",
      },
      [newPatientRow],
      [doctorRow],
    );
    expect(view.patientName).toBe("Mariam Karem");
    expect(view.doctorName).toBeNull();
  });

  it("formats times and guards invalid values", () => {
    expect(shortTime("10:00:00")).toBe("10:00");
    expect(shortTime(null)).toBe("-");
    expect(appointmentTime("not-a-date")).toBe("-");
    expect(appointmentDate(null)).toBe("-");
    expect(appointmentDate("2026-12-20T10:30:00")).toBe("2026-12-20");
  });
});
