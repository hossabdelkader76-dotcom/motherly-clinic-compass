import { createFileRoute } from "@tanstack/react-router";
import { requireRole } from "@/lib/auth";
import { useState } from "react";
import { Shell, Panel, Table, Pill } from "@/components/Shell";
import { nurses, nurseTasks, patients, patientOf } from "@/data/clinic";
import { usePreferences } from "@/components/Preferences";

export const Route = createFileRoute("/nurse")({
  beforeLoad: () => requireRole("nurse"),
  head: () => ({ meta: [
    { title: "واجهة التمريض — قسم النساء والتوليد" },
    { name: "description", content: "مهام التمريض والعلامات الحيوية للمريضات." },
    { property: "og:title", content: "واجهة التمريض — قسم النساء والتوليد" },
    { property: "og:description", content: "مهام التمريض والعلامات الحيوية للمريضات." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: NursePage,
});

function NursePage() {
  const { t } = usePreferences();
  const [done, setDone] = useState<number[]>([]);
  const inWard = patients.filter((p) => p.room);
  return (
    <Shell title="واجهة التمريض" subtitle="مهام اليوم والمريضات المقيمات">
      <Panel title="مهام اليوم">
        <ul className="space-y-2">{nurseTasks.map((task, i) => (
          <li key={i} className="flex items-center gap-3 rounded-xl bg-muted p-3">
            <input type="checkbox" aria-label={t(task.task)} checked={done.includes(i)} onChange={() => setDone((d) => d.includes(i) ? d.filter((x) => x !== i) : [...d, i])} className="size-4 accent-primary" />
            <span className="w-14 font-mono text-sm">{task.time}</span>
            <span className={done.includes(i) ? "line-through text-muted-foreground" : ""}>{t(task.task)} — {t(patientOf(task.patientId)?.name ?? "-")}</span>
          </li>
        ))}</ul>
      </Panel>
      <Panel title="المريضات المقيمات والعلامات الحيوية">
        <Table head={["المريضة", "الغرفة", "الحالة", "الضغط", "النبض", "الحرارة", "الحساسية"]}
          rows={inWard.map((p) => [<b>{t(p.name)}</b>, p.room, <Pill>{p.status}</Pill>, p.vitals.bp, p.vitals.pulse, `${p.vitals.temp}°`, t(p.allergies)])} />
      </Panel>
      <Panel title="فريق التمريض">
        <Table head={["الاسم", "الوردية", "القسم"]} rows={nurses.map((n) => [t(n.name), t(n.shift), t(n.ward)])} />
      </Panel>
    </Shell>
  );
}
