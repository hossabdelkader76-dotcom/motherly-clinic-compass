import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { requireRole, useAuth } from "@/lib/auth";
import { Shell, Panel, Stat, Table, Pill } from "@/components/Shell";
import { DataEmpty, DataError, DataLoading } from "@/components/DataState";
import { egp } from "@/data/clinic";
import { billDue, billTotal, fetchAdminData } from "@/lib/clinic-data";
import { usePreferences } from "@/components/Preferences";

export const Route = createFileRoute("/admin")({
  beforeLoad: () => requireRole("admin"),
  head: () => ({
    meta: [
      { title: "لوحة الأدمن — قسم النساء والتوليد" },
      { name: "description", content: "إدارة الأطباء والتمريض والمرضى والأسعار." },
      { property: "og:title", content: "لوحة الأدمن — قسم النساء والتوليد" },
      { property: "og:description", content: "إدارة الأطباء والتمريض والمرضى والأسعار." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Admin,
});

function Admin() {
  const { language, t } = usePreferences();
  const { session, role } = useAuth();
  const query = useQuery({
    queryKey: ["clinic", "admin"],
    queryFn: fetchAdminData,
    enabled: !!session && role === "admin",
  });
  const data = query.data;

  return (
    <Shell title="لوحة الأدمن" subtitle="نظرة شاملة على القسم">
      {query.isPending ? (
        <DataLoading />
      ) : query.isError || !data ? (
        <DataError onRetry={() => void query.refetch()} />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            <Stat label="الأطباء" value={data.doctors.length} />
            <Stat label="التمريض" value={data.nurses.length} />
            <Stat label="إجمالي الفواتير" value={egp(data.revenue, language)} />
            <Stat label="مستحق غير مدفوع" value={egp(data.due, language)} />
          </div>
          <Panel title="الأطباء وعدد الحالات">
            <Table
              head={[
                "الاسم",
                "التخصص",
                "الخبرة",
                "إجمالي الحالات",
                "ولادات",
                "عمليات",
                "المواعيد",
                "الهاتف",
              ]}
              rows={data.doctors.map((d) => [
                <b key="n">{t(d.name)}</b>,
                t(d.specialty),
                `${d.years} ${t("سنة")}`,
                d.cases,
                d.deliveries,
                d.surgeries,
                <div key="s" className="flex flex-wrap gap-1">
                  {d.schedule.map((s) => (
                    <Pill key={s.day}>
                      {t(s.day)} {s.from}-{s.to}
                    </Pill>
                  ))}
                </div>,
                d.phone ?? t("غير مسجل"),
              ])}
            />
          </Panel>
          <div className="grid gap-6 md:grid-cols-2">
            <Panel title="قائمة الأسعار">
              <Table
                head={["الخدمة", "السعر"]}
                rows={data.services.map((s) => [
                  t(s.name),
                  <b key="p" className="text-primary">
                    {egp(s.price, language)}
                  </b>,
                ])}
              />
            </Panel>
            <Panel title="التمريض">
              <Table
                head={["الاسم", "الوردية", "القسم"]}
                rows={data.nurses.map((n) => [t(n.name), t(n.shift), t(n.ward)])}
              />
            </Panel>
          </div>
          <Panel title="المرضى">
            {data.patients.length === 0 ? (
              <DataEmpty message="لا توجد مريضات بعد." />
            ) : (
              <Table
                head={["الاسم", "السن", "الحالة", "الطبيب", "الغرفة", "الفاتورة", "المتبقي"]}
                rows={data.patients.map((p) => [
                  <b key="n">{t(p.name)}</b>,
                  p.age ?? t("غير مسجل"),
                  <Pill key="s">{p.status}</Pill>,
                  p.doctorName ? t(p.doctorName) : t("لا يوجد طبيب معيّن بعد"),
                  p.room ?? t("غير مسجل"),
                  egp(billTotal(p.bills), language),
                  egp(billDue(p.bills), language),
                ])}
              />
            )}
          </Panel>
        </>
      )}
    </Shell>
  );
}
