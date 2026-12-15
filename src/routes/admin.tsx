import { createFileRoute } from "@tanstack/react-router";
import { Shell, Panel, Stat, Table, Pill } from "@/components/Shell";
import { doctors, nurses, patients, services, egp, doctorOf, billTotal, billDue } from "@/data/clinic";

export const Route = createFileRoute("/admin")({
  head: () => ({ meta: [
    { title: "لوحة الأدمن — قسم النساء والتوليد" },
    { name: "description", content: "إدارة الأطباء والتمريض والمرضى والأسعار." },
    { property: "og:title", content: "لوحة الأدمن — قسم النساء والتوليد" },
    { property: "og:description", content: "إدارة الأطباء والتمريض والمرضى والأسعار." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: Admin,
});

function Admin() {
  const revenue = patients.reduce((s, p) => s + billTotal(p), 0);
  const due = patients.reduce((s, p) => s + billDue(p), 0);
  return (
    <Shell title="لوحة الأدمن" subtitle="نظرة شاملة على القسم">
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <Stat label="الأطباء" value={doctors.length} />
        <Stat label="التمريض" value={nurses.length} />
        <Stat label="إجمالي الفواتير" value={egp(revenue)} />
        <Stat label="مستحق غير مدفوع" value={egp(due)} />
      </div>
      <Panel title="الأطباء وعدد الحالات">
        <Table head={["الاسم", "التخصص", "الخبرة", "إجمالي الحالات", "ولادات", "عمليات", "المواعيد", "الهاتف"]}
          rows={doctors.map((d) => [<b>{d.name}</b>, d.specialty, `${d.years} سنة`, d.cases, d.deliveries, d.surgeries,
            <div className="flex flex-wrap gap-1">{d.schedule.map((s) => <Pill key={s.day}>{s.day} {s.from}-{s.to}</Pill>)}</div>, d.phone])} />
      </Panel>
      <div className="grid gap-6 md:grid-cols-2">
        <Panel title="قائمة الأسعار">
          <Table head={["الخدمة", "السعر"]} rows={services.map((s) => [s.name, <b className="text-primary">{egp(s.price)}</b>])} />
        </Panel>
        <Panel title="التمريض">
          <Table head={["الاسم", "الوردية", "القسم"]} rows={nurses.map((n) => [n.name, n.shift, n.ward])} />
        </Panel>
      </div>
      <Panel title="المرضى">
        <Table head={["الاسم", "السن", "الحالة", "الطبيب", "الغرفة", "الفاتورة", "المتبقي"]}
          rows={patients.map((p) => [<b>{p.name}</b>, p.age, <Pill>{p.status}</Pill>, doctorOf(p.doctorId)?.name ?? "-", p.room ?? "-", egp(billTotal(p)), egp(billDue(p))])} />
      </Panel>
    </Shell>
  );
}
