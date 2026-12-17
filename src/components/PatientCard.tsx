import { Panel, Pill, Table } from "@/components/Shell";
import { egp } from "@/data/clinic";
import { billDue, billTotal, type PatientView } from "@/lib/clinic-data";
import { usePreferences } from "@/components/Preferences";

/** Patient file from a DB row; new sign-ups have many null fields. */
export function PatientCard({ p }: { p: PatientView }) {
  const { language, t } = usePreferences();
  const missing = t("غير مسجل");
  return (
    <Panel title={`${t("ملف المريضة")}: ${t(p.name)}`}>
      <div className="grid gap-3 text-sm sm:grid-cols-3">
        <Info k="السن" v={p.age != null ? `${p.age} ${t("سنة")}` : missing} />
        <Info k="فصيلة الدم" v={p.bloodType ?? missing} />
        <Info k="الهاتف" v={p.phone ?? missing} />
        <Info k="الحالة" v={<Pill>{p.status}</Pill>} />
        <Info
          k="أسبوع الحمل"
          v={p.pregnancyWeek ? `${t("الأسبوع")} ${p.pregnancyWeek}` : missing}
        />
        <Info k="الطبيب المعالج" v={p.doctorName ? t(p.doctorName) : t("لا يوجد طبيب معيّن بعد")} />
        <Info k="الغرفة" v={p.room ?? missing} />
        <Info k="الحساسية" v={t(p.allergies || "لا يوجد")} />
        <Info k="التاريخ المرضي" v={p.history ? t(p.history) : missing} />
        <Info k="آخر زيارة" v={p.lastVisit ?? missing} />
        <Info k="الزيارة القادمة" v={p.nextVisit ?? missing} />
      </div>
      <h3 className="mt-5 mb-2 font-semibold">{t("العلامات الحيوية")}</h3>
      <div className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
        <Info k="الضغط" v={p.vitals.bp ?? missing} />
        <Info k="النبض" v={p.vitals.pulse ?? missing} />
        <Info k="الحرارة" v={p.vitals.temp != null ? `${p.vitals.temp}°` : missing} />
        <Info k="الوزن" v={p.vitals.weight != null ? `${p.vitals.weight} ${t("كجم")}` : missing} />
      </div>
      <h3 className="mt-5 mb-2 font-semibold">{t("الفاتورة")}</h3>
      {p.bills.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t("لا توجد فواتير بعد.")}</p>
      ) : (
        <Table
          head={["الخدمة", "السعر", "الحالة"]}
          rows={p.bills.map((b) => [
            t(b.service),
            egp(b.price, language),
            b.paid ? t("مدفوع") : <span className="text-destructive">{t("غير مدفوع")}</span>,
          ])}
        />
      )}
      <div className="mt-3 flex justify-between text-sm">
        <span>
          {t("الإجمالي")}: <b>{egp(billTotal(p.bills), language)}</b>
        </span>
        <span>
          {t("المتبقي")}: <b className="text-destructive">{egp(billDue(p.bills), language)}</b>
        </span>
      </div>
    </Panel>
  );
}

function Info({ k, v }: { k: string; v: React.ReactNode }) {
  const { t } = usePreferences();
  return (
    <div className="rounded-xl bg-muted p-3">
      <div className="text-xs text-muted-foreground">{t(k)}</div>
      <div className="mt-0.5 font-medium">{v}</div>
    </div>
  );
}
