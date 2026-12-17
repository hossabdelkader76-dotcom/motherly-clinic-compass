import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { requireRole, useAuth } from "@/lib/auth";
import { useState } from "react";
import { Shell, Panel, Stat, Table, Pill } from "@/components/Shell";
import { DataEmpty, DataError, DataLoading } from "@/components/DataState";
import { PatientCard } from "@/components/PatientCard";
import { appointmentDate, appointmentTime, fetchDoctorData } from "@/lib/clinic-data";
import { usePreferences } from "@/components/Preferences";

export const Route = createFileRoute("/doctor")({
  beforeLoad: () => requireRole("doctor"),
  head: () => ({
    meta: [
      { title: "واجهة الدكتور — قسم النساء والتوليد" },
      { name: "description", content: "مواعيد الطبيب وحالاته وتفاصيل المريضات." },
      { property: "og:title", content: "واجهة الدكتور — قسم النساء والتوليد" },
      { property: "og:description", content: "مواعيد الطبيب وحالاته وتفاصيل المريضات." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: DoctorPage,
});

function DoctorPage() {
  const { t } = usePreferences();
  const { session, role } = useAuth();
  const [docId, setDocId] = useState<string | null>(null);
  const [pid, setPid] = useState<string | null>(null);
  const query = useQuery({
    queryKey: ["clinic", "doctor"],
    queryFn: fetchDoctorData,
    enabled: !!session && (role === "doctor" || role === "admin"),
  });
  const data = query.data;
  const doc = data?.doctors.find((d) => d.id === docId) ?? data?.doctors[0];
  const mine = doc ? (data?.patients.filter((p) => p.doctorId === doc.id) ?? []) : [];
  const selected = mine.find((p) => p.id === pid) ?? mine[0];
  const appointments = doc ? (data?.appointments.filter((a) => a.doctorId === doc.id) ?? []) : [];

  return (
    <Shell
      title={doc ? t(doc.name) : "واجهة الدكتور"}
      subtitle={doc ? t(doc.specialty) : "مواعيد الطبيب وحالاته"}
    >
      {query.isPending ? (
        <DataLoading />
      ) : query.isError || !data || !doc ? (
        <DataError onRetry={() => void query.refetch()} />
      ) : (
        <>
          <select
            aria-label={t("اختر الطبيب")}
            value={doc.id}
            onChange={(e) => {
              setDocId(e.target.value);
              setPid(null);
            }}
            className="rounded-lg border bg-card px-3 py-2"
          >
            {data.doctors.map((d) => (
              <option key={d.id} value={d.id}>
                {t(d.name)}
              </option>
            ))}
          </select>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            <Stat label="إجمالي الحالات" value={doc.cases} />
            <Stat label="ولادات" value={doc.deliveries} />
            <Stat label="عمليات" value={doc.surgeries} />
            <Stat label="مريضات حالياً" value={mine.length} />
          </div>
          <div className="grid gap-6 md:grid-cols-2">
            <Panel title="مواعيد العيادة">
              {doc.schedule.length === 0 ? (
                <DataEmpty message="لا توجد مواعيد بعد." />
              ) : (
                <div className="flex flex-wrap gap-2">
                  {doc.schedule.map((s) => (
                    <Pill key={s.day}>
                      {t(s.day)}: {s.from} - {s.to}
                    </Pill>
                  ))}
                </div>
              )}
            </Panel>
            <Panel title="مواعيد اليوم">
              {appointments.length === 0 ? (
                <DataEmpty message="لا توجد مواعيد بعد." />
              ) : (
                <Table
                  head={["التاريخ", "الوقت", "المريضة", "النوع"]}
                  rows={appointments.map((a) => [
                    appointmentDate(a.startsAt),
                    appointmentTime(a.startsAt),
                    t(a.patientName),
                    t(a.type),
                  ])}
                />
              )}
            </Panel>
          </div>
          <Panel title="مريضاتي">
            {mine.length === 0 ? (
              <DataEmpty message="لا توجد مريضات لهذا الطبيب بعد." />
            ) : (
              <div className="flex flex-wrap gap-2">
                {mine.map((p) => (
                  <button
                    key={p.id}
                    onClick={() => setPid(p.id)}
                    className={`rounded-full border px-4 py-1.5 text-sm ${selected?.id === p.id ? "bg-primary text-primary-foreground" : "bg-card"}`}
                  >
                    {t(p.name)}
                  </button>
                ))}
              </div>
            )}
          </Panel>
          {selected && <PatientCard p={selected} />}
        </>
      )}
    </Shell>
  );
}
