import { createFileRoute } from "@tanstack/react-router";
import { requireRole } from "@/lib/auth";
import { useState } from "react";
import { Shell, Panel, Stat, Table, Pill } from "@/components/Shell";
import { PatientCard } from "@/components/PatientCard";
import { doctors, patients, appointments, patientOf } from "@/data/clinic";
import { usePreferences } from "@/components/Preferences";

export const Route = createFileRoute("/doctor")({
  beforeLoad: () => requireRole("doctor"),
  head: () => ({ meta: [
    { title: "واجهة الدكتور — قسم النساء والتوليد" },
    { name: "description", content: "مواعيد الطبيب وحالاته وتفاصيل المريضات." },
    { property: "og:title", content: "واجهة الدكتور — قسم النساء والتوليد" },
    { property: "og:description", content: "مواعيد الطبيب وحالاته وتفاصيل المريضات." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: DoctorPage,
});

function DoctorPage() {
  const { t } = usePreferences();
  const [docId, setDocId] = useState("d1");
  const doc = doctors.find((d) => d.id === docId) ?? doctors[0]!;
  const mine = patients.filter((p) => p.doctorId === doc.id);
  const [pid, setPid] = useState<string | null>(null);
  const selected = mine.find((p) => p.id === pid) ?? mine[0];
  return (
    <Shell title={t(doc.name)} subtitle={t(doc.specialty)}>
      <select aria-label={t("اختر الطبيب")} value={docId} onChange={(e) => { setDocId(e.target.value); setPid(null); }} className="rounded-lg border bg-card px-3 py-2">
        {doctors.map((d) => <option key={d.id} value={d.id}>{t(d.name)}</option>)}
      </select>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <Stat label="إجمالي الحالات" value={doc.cases} /><Stat label="ولادات" value={doc.deliveries} />
        <Stat label="عمليات" value={doc.surgeries} /><Stat label="مريضات حالياً" value={mine.length} />
      </div>
      <div className="grid gap-6 md:grid-cols-2">
        <Panel title="مواعيد العيادة">
          <div className="flex flex-wrap gap-2">{doc.schedule.map((s) => <Pill key={s.day}>{t(s.day)}: {s.from} - {s.to}</Pill>)}</div>
        </Panel>
        <Panel title="مواعيد اليوم">
          <Table head={["الوقت", "المريضة", "النوع"]} rows={appointments.filter((a) => a.doctorId === doc.id).map((a) => [a.time, t(patientOf(a.patientId)?.name ?? "-"), t(a.type)])} />
        </Panel>
      </div>
      <Panel title="مريضاتي">
        <div className="flex flex-wrap gap-2">{mine.map((p) => (
          <button key={p.id} onClick={() => setPid(p.id)} className={`rounded-full border px-4 py-1.5 text-sm ${selected?.id === p.id ? "bg-primary text-primary-foreground" : "bg-card"}`}>{t(p.name)}</button>
        ))}</div>
      </Panel>
      {selected && <PatientCard p={selected} />}
    </Shell>
  );
}
