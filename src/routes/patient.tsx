import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Shell, Panel, Table } from "@/components/Shell";
import { PatientCard } from "@/components/PatientCard";
import { patients, services, egp, doctorOf } from "@/data/clinic";

export const Route = createFileRoute("/patient")({
  head: () => ({ meta: [
    { title: "واجهة المريضة — قسم النساء والتوليد" },
    { name: "description", content: "ملف المريضة ومواعيدها والفواتير وقائمة الأسعار." },
    { property: "og:title", content: "واجهة المريضة — قسم النساء والتوليد" },
    { property: "og:description", content: "ملف المريضة ومواعيدها والفواتير وقائمة الأسعار." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: PatientPage,
});

function PatientPage() {
  const [pid, setPid] = useState("p1");
  const p = patients.find((x) => x.id === pid) ?? patients[0]!;
  const doc = doctorOf(p.doctorId);
  return (
    <Shell title={`أهلاً، ${p.name}`} subtitle={`موعدك القادم: ${p.nextVisit} مع ${doc?.name ?? ""}`}>
      <select aria-label="اختر المريضة" value={pid} onChange={(e) => setPid(e.target.value)} className="rounded-lg border bg-card px-3 py-2">
        {patients.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
      </select>
      <PatientCard p={p} />
      {doc && <Panel title={`مواعيد ${doc.name}`}>
        <Table head={["اليوم", "من", "إلى"]} rows={doc.schedule.map((s) => [s.day, s.from, s.to])} />
      </Panel>}
      <Panel title="قائمة أسعار الخدمات">
        <Table head={["الخدمة", "السعر"]} rows={services.map((s) => [s.name, <b className="text-primary">{egp(s.price)}</b>])} />
      </Panel>
    </Shell>
  );
}
