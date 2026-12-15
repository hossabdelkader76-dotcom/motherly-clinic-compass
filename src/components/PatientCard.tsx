import { Panel, Pill, Table } from "@/components/Shell";
import { type Patient, doctorOf, egp, billTotal, billDue } from "@/data/clinic";

export function PatientCard({ p }: { p: Patient }) {
  return (
    <Panel title={`ملف المريضة: ${p.name}`}>
      <div className="grid gap-3 text-sm sm:grid-cols-3">
        <Info k="السن" v={`${p.age} سنة`} /><Info k="فصيلة الدم" v={p.bloodType} /><Info k="الهاتف" v={p.phone} />
        <Info k="الحالة" v={<Pill>{p.status}</Pill>} /><Info k="أسبوع الحمل" v={p.pregnancyWeek ? `الأسبوع ${p.pregnancyWeek}` : "-"} />
        <Info k="الطبيب المعالج" v={doctorOf(p.doctorId)?.name ?? "-"} /><Info k="الغرفة" v={p.room ?? "-"} />
        <Info k="الحساسية" v={p.allergies} /><Info k="التاريخ المرضي" v={p.history} />
        <Info k="آخر زيارة" v={p.lastVisit} /><Info k="الزيارة القادمة" v={p.nextVisit} />
      </div>
      <h3 className="mt-5 mb-2 font-semibold">العلامات الحيوية</h3>
      <div className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
        <Info k="الضغط" v={p.vitals.bp} /><Info k="النبض" v={p.vitals.pulse} /><Info k="الحرارة" v={`${p.vitals.temp}°`} /><Info k="الوزن" v={`${p.vitals.weight} كجم`} />
      </div>
      <h3 className="mt-5 mb-2 font-semibold">الفاتورة</h3>
      <Table head={["الخدمة", "السعر", "الحالة"]} rows={p.bills.map((b) => [b.service, egp(b.price), b.paid ? "مدفوع" : <span className="text-destructive">غير مدفوع</span>])} />
      <div className="mt-3 flex justify-between text-sm"><span>الإجمالي: <b>{egp(billTotal(p))}</b></span><span>المتبقي: <b className="text-destructive">{egp(billDue(p))}</b></span></div>
    </Panel>
  );
}

function Info({ k, v }: { k: string; v: React.ReactNode }) {
  return <div className="rounded-xl bg-muted p-3"><div className="text-xs text-muted-foreground">{k}</div><div className="mt-0.5 font-medium">{v}</div></div>;
}
