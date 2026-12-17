import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { requireRole, useAuth } from "@/lib/auth";
import { useState } from "react";
import { Shell, Panel, Table, Pill } from "@/components/Shell";
import { DataEmpty, DataError, DataLoading } from "@/components/DataState";
import { appointmentTime, fetchNurseData } from "@/lib/clinic-data";
import { usePreferences } from "@/components/Preferences";

export const Route = createFileRoute("/nurse")({
  beforeLoad: () => requireRole("nurse"),
  head: () => ({
    meta: [
      { title: "واجهة التمريض — قسم النساء والتوليد" },
      { name: "description", content: "مهام التمريض والعلامات الحيوية للمريضات." },
      { property: "og:title", content: "واجهة التمريض — قسم النساء والتوليد" },
      { property: "og:description", content: "مهام التمريض والعلامات الحيوية للمريضات." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: NursePage,
});

function NursePage() {
  const { t } = usePreferences();
  const { session, role } = useAuth();
  // Local checkbox overrides seeded from each task's DB `done` flag.
  const [doneOverrides, setDoneOverrides] = useState<Record<string, boolean>>({});
  const query = useQuery({
    queryKey: ["clinic", "nurse"],
    queryFn: fetchNurseData,
    enabled: !!session && (role === "nurse" || role === "admin"),
  });
  const data = query.data;

  return (
    <Shell title="واجهة التمريض" subtitle="مهام اليوم والمريضات المقيمات">
      {query.isPending ? (
        <DataLoading />
      ) : query.isError || !data ? (
        <DataError onRetry={() => void query.refetch()} />
      ) : (
        <>
          <Panel title="مهام اليوم">
            {data.tasks.length === 0 ? (
              <DataEmpty message="لا توجد مهام بعد." />
            ) : (
              <ul className="space-y-2">
                {data.tasks.map((task) => {
                  const done = doneOverrides[task.id] ?? task.done;
                  return (
                    <li key={task.id} className="flex items-center gap-3 rounded-xl bg-muted p-3">
                      <input
                        type="checkbox"
                        aria-label={t(task.task)}
                        checked={done}
                        onChange={() => setDoneOverrides((d) => ({ ...d, [task.id]: !done }))}
                        className="size-4 accent-primary"
                      />
                      <span className="w-14 font-mono text-sm">{appointmentTime(task.dueAt)}</span>
                      <span className={done ? "line-through text-muted-foreground" : ""}>
                        {t(task.task)} — {t(task.patientName)}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </Panel>
          <Panel title="المريضات المقيمات والعلامات الحيوية">
            {data.inpatients.length === 0 ? (
              <DataEmpty message="لا توجد مريضات مقيمات حالياً." />
            ) : (
              <Table
                head={["المريضة", "الغرفة", "الحالة", "الضغط", "النبض", "الحرارة", "الحساسية"]}
                rows={data.inpatients.map((p) => [
                  <b key="n">{t(p.name)}</b>,
                  p.room ?? t("غير مسجل"),
                  <Pill key="s">{p.status}</Pill>,
                  p.vitals.bp ?? t("غير مسجل"),
                  p.vitals.pulse ?? t("غير مسجل"),
                  p.vitals.temp != null ? `${p.vitals.temp}°` : t("غير مسجل"),
                  t(p.allergies || "لا يوجد"),
                ])}
              />
            )}
          </Panel>
          <Panel title="فريق التمريض">
            <Table
              head={["الاسم", "الوردية", "القسم"]}
              rows={data.nurses.map((n) => [t(n.name), t(n.shift), t(n.ward)])}
            />
          </Panel>
        </>
      )}
    </Shell>
  );
}
