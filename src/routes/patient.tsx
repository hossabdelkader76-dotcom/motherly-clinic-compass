import { createFileRoute } from "@tanstack/react-router";
import { requireRole } from "@/lib/auth";
import { useState } from "react";
import { Shell, Panel, Table } from "@/components/Shell";
import { PatientCard } from "@/components/PatientCard";
import { patients, services, egp, doctorOf } from "@/data/clinic";
import { usePreferences } from "@/components/Preferences";
import { ArticleCard } from "@/components/ArticleCard";
import { articleForCondition } from "@/data/articles";

export const Route = createFileRoute("/patient")({
  beforeLoad: () => requireRole("patient"),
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
  const { language, t } = usePreferences();
  const [pid, setPid] = useState("p1");
  const p = patients.find((x) => x.id === pid) ?? patients[0]!;
  const doc = doctorOf(p.doctorId);
  return (
    <Shell title={`${t("أهلاً")}، ${t(p.name)}`} subtitle={`${t("موعدك القادم")}: ${p.nextVisit} ${doc ? `${t("مع")} ${t(doc.name)}` : ""}`}>
      <select aria-label={t("اختر المريضة")} value={pid} onChange={(e) => setPid(e.target.value)} className="rounded-lg border bg-card px-3 py-2">
        {patients.map((x) => <option key={x.id} value={x.id}>{t(x.name)}</option>)}
      </select>
      <PatientCard p={p} />
      {(() => {
        const suggested = articleForCondition(p.status);
        return suggested ? (
          <Panel title="مقال مقترح لحالتك">
            <div className="max-w-md">
              <ArticleCard article={suggested} />
            </div>
          </Panel>
        ) : null;
      })()}
      {doc && <Panel title={`${t("مواعيد")} ${t(doc.name)}`}>
        <Table head={["اليوم", "من", "إلى"]} rows={doc.schedule.map((s) => [t(s.day), s.from, s.to])} />
      </Panel>}
      <Panel title="قائمة أسعار الخدمات">
        <Table head={["الخدمة", "السعر"]} rows={services.map((s) => [t(s.name), <b className="text-primary">{egp(s.price, language)}</b>])} />
      </Panel>
    </Shell>
  );
}
