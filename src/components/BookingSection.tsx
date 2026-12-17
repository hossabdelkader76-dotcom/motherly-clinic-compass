import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useQuery } from "@tanstack/react-query";
import { Panel } from "@/components/Shell";
import { DataEmpty, DataError, DataLoading } from "@/components/DataState";
import { FieldError, focusFirstInvalid, inputClassName } from "@/components/form-fields";
import { usePreferences } from "@/components/Preferences";
import { egp } from "@/data/clinic";
import { supabase } from "@/integrations/supabase/client";
import {
  BLOOD_TYPES,
  DEPARTMENT_VISIT_PURPOSE,
  PATIENT_STATUSES,
  appointmentTypeForPurpose,
  bookingWindow,
  generateAvailability,
  isProfileComplete,
  statusNeedsPregnancyWeek,
  validateProfileInput,
  type BookingSlot,
  type ProfileFormErrors,
  type ProfileFormInput,
} from "@/lib/booking";
import type { DoctorView, PatientView, ServiceView } from "@/lib/clinic-data";

/**
 * Patient self-booking: complete profile -> purpose/service -> doctor ->
 * available date/time (next 14 days, Cairo time) -> confirm.
 *
 * Depends on the RLS policies + get_doctor_busy_slots RPC in
 * docs/BOOKING_DB.sql. Until those are applied through Lovable, saves and
 * availability fail with a bilingual error instead of pretending to work.
 */

type BusySlotsRpc = (
  fn: "get_doctor_busy_slots",
  args: { _doctor_id: string; _from: string; _to: string },
) => Promise<{ data: { starts_at: string }[] | null; error: { message: string } | null }>;

async function fetchBusySlots(doctorId: string): Promise<string[]> {
  const { from, to } = bookingWindow(new Date());
  // The RPC is not in the generated types yet; cast to its known shape.
  const rpc = supabase.rpc.bind(supabase) as unknown as BusySlotsRpc;
  const { data, error } = await rpc("get_doctor_busy_slots", {
    _doctor_id: doctorId,
    _from: from,
    _to: to,
  });
  if (error) throw new Error(error.message);
  return (data ?? []).map((row) => row.starts_at);
}

const labelClass = "grid gap-1.5 text-sm font-medium";
const choiceClass = (selected: boolean) =>
  `hover-grow rounded-xl border p-3 text-start ${
    selected ? "border-primary bg-primary/5 ring-1 ring-primary" : "bg-background hover:bg-accent"
  }`;

export function BookingSection({
  userId,
  accountName,
  patient,
  doctors,
  services,
  onChanged,
}: {
  userId: string;
  accountName: string;
  patient: PatientView | null;
  doctors: DoctorView[];
  services: ServiceView[];
  onChanged: () => void;
}) {
  const { language, t } = usePreferences();

  // --- profile step -------------------------------------------------------
  const [savedPatientId, setSavedPatientId] = useState<string | null>(null);
  const patientId = patient?.id ?? savedPatientId;
  const profileComplete = patient ? isProfileComplete(patient) : savedPatientId != null;
  const [editingProfile, setEditingProfile] = useState(false);
  const showProfileForm = !profileComplete || editingProfile;

  const [form, setForm] = useState<ProfileFormInput>({
    name: patient?.name ?? accountName,
    phone: patient?.phone ?? "",
    age: patient?.age != null ? String(patient.age) : "",
    bloodType: patient?.bloodType ?? "",
    status: patient?.status ?? "متابعة حمل",
    pregnancyWeek: patient?.pregnancyWeek != null ? String(patient.pregnancyWeek) : "",
    allergies: patient?.allergies ?? "لا يوجد",
    history: patient?.history ?? "",
  });
  const [formErrors, setFormErrors] = useState<ProfileFormErrors>({});
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [profileSaved, setProfileSaved] = useState(false);

  // Prefill once the record arrives/changes, without clobbering typing.
  const [prefilledFor, setPrefilledFor] = useState<string | null>(null);
  useEffect(() => {
    if (patient && prefilledFor !== patient.id) {
      setPrefilledFor(patient.id);
      setForm({
        name: patient.name,
        phone: patient.phone ?? "",
        age: patient.age != null ? String(patient.age) : "",
        bloodType: patient.bloodType ?? "",
        status: patient.status,
        pregnancyWeek: patient.pregnancyWeek != null ? String(patient.pregnancyWeek) : "",
        allergies: patient.allergies,
        history: patient.history,
      });
    }
  }, [patient, prefilledFor]);

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const errors = validateProfileInput(form);
    setFormErrors(errors);
    if (Object.keys(errors).length > 0) {
      // Let the inline errors render, then focus the first invalid field.
      requestAnimationFrame(() => {
        const formEl = document.getElementById("booking-profile-form");
        if (formEl instanceof HTMLFormElement) focusFirstInvalid(formEl);
      });
      return;
    }
    setSavingProfile(true);
    setProfileError(null);
    const row = {
      name: form.name.trim(),
      phone: form.phone.trim(),
      age: Number(form.age),
      blood_type: form.bloodType,
      status: form.status,
      pregnancy_week: statusNeedsPregnancyWeek(form.status) ? Number(form.pregnancyWeek) : null,
      allergies: form.allergies.trim() || "لا يوجد",
      history: form.history.trim(),
    };
    try {
      if (patientId) {
        const { error } = await supabase.from("patients").update(row).eq("id", patientId);
        if (error) throw error;
      } else {
        const { data, error } = await supabase
          .from("patients")
          .insert({ ...row, user_id: userId })
          .select("id")
          .single();
        if (error) throw error;
        setSavedPatientId(data.id);
      }
      setProfileSaved(true);
      setEditingProfile(false);
      onChanged();
    } catch {
      setProfileError("تعذر حفظ الملف. حاول مرة أخرى، وإذا استمرت المشكلة تواصل مع إدارة القسم.");
    } finally {
      setSavingProfile(false);
    }
  }

  // --- booking step -------------------------------------------------------
  const [purpose, setPurpose] = useState<"department" | "service">("department");
  const [serviceId, setServiceId] = useState<string | null>(null);
  const service = services.find((s) => s.id === serviceId) ?? null;
  const [doctorId, setDoctorId] = useState<string | null>(null);
  const doctor = doctors.find((d) => d.id === doctorId) ?? null;
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [selectedSlot, setSelectedSlot] = useState<BookingSlot | null>(null);
  const [booking, setBooking] = useState(false);
  const [bookingError, setBookingError] = useState<string | null>(null);
  const [bookedSummary, setBookedSummary] = useState<string | null>(null);

  const busyQuery = useQuery({
    queryKey: ["clinic", "busy-slots", doctorId],
    queryFn: () => fetchBusySlots(doctorId!),
    enabled: !!doctorId && profileComplete && !showProfileForm,
  });

  const availability = useMemo(() => {
    if (!doctor || !busyQuery.data) return [];
    return generateAvailability({
      schedule: doctor.schedule,
      busyStartsAt: busyQuery.data,
      now: new Date(),
    }).filter((day) => day.slots.length > 0);
  }, [doctor, busyQuery.data]);

  const activeDay =
    availability.find((day) => day.date === selectedDate) ??
    availability.find((day) => day.slots.some((slot) => slot.available)) ??
    availability[0];

  function chooseDoctor(id: string) {
    setDoctorId(id);
    setSelectedDate(null);
    setSelectedSlot(null);
    setBookingError(null);
    setBookedSummary(null);
  }

  async function confirmBooking() {
    if (!patientId || !doctor || !activeDay || !selectedSlot) return;
    if (purpose === "service" && !service) {
      setBookingError("يرجى اختيار الخدمة أولاً.");
      return;
    }
    setBooking(true);
    setBookingError(null);
    const type = appointmentTypeForPurpose(purpose === "service" ? service!.name : null);
    const { error } = await supabase.from("appointments").insert({
      patient_id: patientId,
      doctor_id: doctor.id,
      starts_at: selectedSlot.startsAt,
      type,
    });
    if (error) {
      setBooking(false);
      setBookingError(
        error.code === "23505"
          ? "هذا الموعد تم حجزه للتو. اختر وقتاً آخر."
          : "تعذر إتمام الحجز. حاول مرة أخرى، وإذا استمرت المشكلة تواصل مع إدارة القسم.",
      );
      if (error.code === "23505") {
        setSelectedSlot(null);
        void busyQuery.refetch();
      }
      return;
    }
    // Best effort: point the profile at the booked doctor/next visit.
    await supabase
      .from("patients")
      .update({ doctor_id: doctor.id, next_visit: activeDay.date })
      .eq("id", patientId)
      .then(
        () => undefined,
        () => undefined,
      );
    setBooking(false);
    setBookedSummary(
      `${t(type)} — ${t(doctor.name)} — ${t(activeDay.weekday)} ${activeDay.date} — ${selectedSlot.time}`,
    );
    setSelectedSlot(null);
    void busyQuery.refetch();
    onChanged();
  }

  const field = (key: keyof ProfileFormInput, label: string, input: React.ReactNode) => (
    <label className={labelClass}>
      {t(label)}
      {input}
      <FieldError id={`booking-${key}-error`} message={formErrors[key]} />
    </label>
  );
  const textInput = (
    key: keyof ProfileFormInput,
    props: React.InputHTMLAttributes<HTMLInputElement> = {},
  ) => (
    <input
      {...props}
      value={form[key]}
      onChange={(e) => {
        setForm((f) => ({ ...f, [key]: e.target.value }));
        setFormErrors((errors) => ({ ...errors, [key]: undefined }));
      }}
      aria-invalid={!!formErrors[key]}
      aria-describedby={formErrors[key] ? `booking-${key}-error` : undefined}
      className={inputClassName}
    />
  );

  return (
    <Panel title="حجز موعد">
      {showProfileForm ? (
        <form id="booking-profile-form" onSubmit={saveProfile} noValidate className="grid gap-4">
          <p className="text-sm text-muted-foreground">
            {t(
              patientId
                ? "أكملي بيانات ملفك حتى تكون حالتك مسجلة بدقة قبل الحجز."
                : "أنشئي ملفك أولاً حتى تكون حالتك مسجلة بدقة قبل الحجز.",
            )}
          </p>
          <div className="grid gap-4 sm:grid-cols-2">
            {field("name", "الاسم الكامل", textInput("name", { autoComplete: "name" }))}
            {field(
              "phone",
              "رقم الهاتف",
              textInput("phone", {
                type: "tel",
                inputMode: "tel",
                dir: "ltr",
                autoComplete: "tel",
              }),
            )}
            {field(
              "age",
              "السن",
              textInput("age", { type: "number", inputMode: "numeric", min: 10, max: 80 }),
            )}
            {field(
              "bloodType",
              "فصيلة الدم",
              <select
                value={form.bloodType}
                onChange={(e) => {
                  setForm((f) => ({ ...f, bloodType: e.target.value }));
                  setFormErrors((errors) => ({ ...errors, bloodType: undefined }));
                }}
                aria-invalid={!!formErrors.bloodType}
                aria-describedby={formErrors.bloodType ? "booking-bloodType-error" : undefined}
                className={inputClassName}
              >
                <option value="">{t("اختر")}</option>
                {BLOOD_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>,
            )}
            {field(
              "status",
              "الحالة",
              <select
                value={form.status}
                onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))}
                className={inputClassName}
              >
                {PATIENT_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {t(status)}
                  </option>
                ))}
              </select>,
            )}
            {statusNeedsPregnancyWeek(form.status) &&
              field(
                "pregnancyWeek",
                "أسبوع الحمل",
                textInput("pregnancyWeek", {
                  type: "number",
                  inputMode: "numeric",
                  min: 1,
                  max: 42,
                }),
              )}
            {field("allergies", "الحساسية", textInput("allergies"))}
            {field(
              "history",
              "التاريخ المرضي",
              <textarea
                value={form.history}
                onChange={(e) => setForm((f) => ({ ...f, history: e.target.value }))}
                rows={3}
                className={inputClassName}
              />,
            )}
          </div>
          {profileError && (
            <p role="alert" className="text-sm font-medium text-destructive">
              {t(profileError)}
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            <button
              type="submit"
              disabled={savingProfile}
              className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90 disabled:opacity-60"
            >
              {t(savingProfile ? "جاري الحفظ..." : "حفظ الملف والمتابعة للحجز")}
            </button>
            {editingProfile && profileComplete && (
              <button
                type="button"
                onClick={() => setEditingProfile(false)}
                className="rounded-lg border px-4 py-2 text-sm font-medium hover:bg-accent"
              >
                {t("إلغاء")}
              </button>
            )}
          </div>
        </form>
      ) : (
        <div className="grid gap-6">
          {profileSaved && (
            <p role="status" className="text-sm font-medium text-primary">
              {t("تم حفظ ملفك.")}
            </p>
          )}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm text-muted-foreground">
              {t(
                "اختر سبب الزيارة والطبيب، ثم التاريخ والوقت المناسبين خلال الأيام الأربعة عشر القادمة.",
              )}
            </p>
            <button
              type="button"
              onClick={() => setEditingProfile(true)}
              className="rounded-lg border px-3 py-1.5 text-sm font-medium hover:bg-accent"
            >
              {t("تعديل ملفي")}
            </button>
          </div>

          <fieldset className="grid gap-2">
            <legend className="mb-2 text-sm font-semibold">{t("سبب الزيارة")}</legend>
            <button
              type="button"
              aria-pressed={purpose === "department"}
              onClick={() => setPurpose("department")}
              className={choiceClass(purpose === "department")}
            >
              <span className="font-semibold">{t(DEPARTMENT_VISIT_PURPOSE)}</span>
              <span className="block text-sm text-muted-foreground">
                {t("زيارة القسم لتقييم حالتك وتسجيلها بدقة في ملفك.")}
              </span>
            </button>
            <button
              type="button"
              aria-pressed={purpose === "service"}
              onClick={() => setPurpose("service")}
              className={choiceClass(purpose === "service")}
            >
              <span className="font-semibold">{t("خدمة محددة")}</span>
              <span className="block text-sm text-muted-foreground">
                {t("احجزي خدمة بعينها مثل السونار رباعي الأبعاد مع طبيب من اختيارك.")}
              </span>
            </button>
            {purpose === "service" &&
              (services.length === 0 ? (
                <DataEmpty message="لا توجد خدمات متاحة حالياً." />
              ) : (
                <div className="grid gap-2 sm:grid-cols-2">
                  {services.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      aria-pressed={serviceId === s.id}
                      onClick={() => setServiceId(s.id)}
                      className={choiceClass(serviceId === s.id)}
                    >
                      <span className="font-medium">{t(s.name)}</span>
                      <span className="block text-sm font-semibold text-primary">
                        {egp(s.price, language)}
                      </span>
                    </button>
                  ))}
                </div>
              ))}
          </fieldset>

          <fieldset className="grid gap-2">
            <legend className="mb-2 text-sm font-semibold">{t("اختر الطبيب")}</legend>
            {doctors.length === 0 ? (
              <DataEmpty message="لا يوجد أطباء متاحون للحجز حالياً." />
            ) : (
              <div className="grid gap-2 sm:grid-cols-2">
                {doctors.map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    aria-pressed={doctorId === d.id}
                    onClick={() => chooseDoctor(d.id)}
                    className={choiceClass(doctorId === d.id)}
                  >
                    <span className="font-semibold">{t(d.name)}</span>
                    <span className="block text-sm text-muted-foreground">{t(d.specialty)}</span>
                    <span className="mt-1 block text-sm text-muted-foreground">
                      {d.schedule.length === 0
                        ? t("لا توجد مواعيد عيادة مسجلة.")
                        : d.schedule.map((s) => `${t(s.day)} ${s.from}–${s.to}`).join(" · ")}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </fieldset>

          {doctor && (
            <div className="grid gap-3">
              <h3 className="text-sm font-semibold">{t("التواريخ والأوقات المتاحة")}</h3>
              {busyQuery.isPending ? (
                <DataLoading />
              ) : busyQuery.isError ? (
                <DataError onRetry={() => void busyQuery.refetch()} />
              ) : availability.length === 0 ? (
                <DataEmpty message="لا توجد مواعيد متاحة لهذا الطبيب خلال الأيام الأربعة عشر القادمة." />
              ) : (
                <>
                  <div className="flex flex-wrap gap-2">
                    {availability.map((day) => {
                      const hasAvailable = day.slots.some((slot) => slot.available);
                      return (
                        <button
                          key={day.date}
                          type="button"
                          disabled={!hasAvailable}
                          aria-pressed={activeDay?.date === day.date}
                          onClick={() => {
                            setSelectedDate(day.date);
                            setSelectedSlot(null);
                          }}
                          className={`${choiceClass(activeDay?.date === day.date)} disabled:cursor-not-allowed disabled:opacity-50`}
                        >
                          <span className="font-medium">{t(day.weekday)}</span>
                          <span className="block text-sm text-muted-foreground">{day.date}</span>
                        </button>
                      );
                    })}
                  </div>
                  {activeDay && (
                    <div className="flex flex-wrap gap-2">
                      {activeDay.slots.map((slot) => (
                        <button
                          key={slot.startsAt}
                          type="button"
                          disabled={!slot.available}
                          aria-pressed={selectedSlot?.startsAt === slot.startsAt}
                          title={
                            slot.unavailableReason === "booked"
                              ? t("محجوز")
                              : slot.unavailableReason === "past"
                                ? t("انتهى")
                                : undefined
                          }
                          onClick={() => setSelectedSlot(slot)}
                          className={`${choiceClass(selectedSlot?.startsAt === slot.startsAt)} px-3 py-1.5 disabled:cursor-not-allowed disabled:opacity-50 disabled:line-through`}
                        >
                          {slot.time}
                        </button>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {bookedSummary && (
            <p
              role="status"
              className="rounded-xl border border-primary/40 bg-primary/5 p-3 text-sm font-medium"
            >
              {t("تم تأكيد حجزك.")} {bookedSummary}
            </p>
          )}
          {bookingError && (
            <p role="alert" className="text-sm font-medium text-destructive">
              {t(bookingError)}
            </p>
          )}

          {doctor && activeDay && selectedSlot && (
            <div className="grid gap-3 rounded-xl border bg-background p-4">
              <h3 className="text-sm font-semibold">{t("تأكيد الحجز")}</h3>
              <dl className="grid gap-1 text-sm">
                <div className="flex justify-between gap-3">
                  <dt className="text-muted-foreground">{t("سبب الزيارة")}</dt>
                  <dd className="font-medium">
                    {purpose === "service" && service
                      ? `${t(service.name)} — ${egp(service.price, language)}`
                      : t(DEPARTMENT_VISIT_PURPOSE)}
                  </dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-muted-foreground">{t("الطبيب")}</dt>
                  <dd className="font-medium">{t(doctor.name)}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-muted-foreground">{t("التاريخ")}</dt>
                  <dd className="font-medium">
                    {t(activeDay.weekday)} {activeDay.date}
                  </dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-muted-foreground">{t("الوقت")}</dt>
                  <dd className="font-medium">{selectedSlot.time}</dd>
                </div>
              </dl>
              <button
                type="button"
                disabled={booking}
                onClick={() => void confirmBooking()}
                className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90 disabled:opacity-60"
              >
                {t(booking ? "جاري تأكيد الحجز..." : "تأكيد الحجز")}
              </button>
            </div>
          )}
        </div>
      )}
    </Panel>
  );
}
