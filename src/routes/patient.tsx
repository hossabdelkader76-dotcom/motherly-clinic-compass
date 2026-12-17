import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { requireRole, useAuth } from "@/lib/auth";
import { useState } from "react";
import { Shell, Panel, Table } from "@/components/Shell";
import { DataEmpty, DataError, DataLoading } from "@/components/DataState";
import { PatientCard } from "@/components/PatientCard";
import { BookingSection } from "@/components/BookingSection";
import { egp } from "@/data/clinic";
import { appointmentDate, appointmentTime, fetchPatientData } from "@/lib/clinic-data";
import { usePreferences } from "@/components/Preferences";
import { ArticleCard } from "@/components/ArticleCard";
import { articleForCondition } from "@/data/articles";

export const Route = createFileRoute("/patient")({
  beforeLoad: () => requireRole("patient"),
  head: () => ({
    meta: [
      { title: "واجهة المريضة — قسم النساء والتوليد" },
      { name: "description", content: "ملف المريضة ومواعيدها والفواتير وقائمة الأسعار." },
      { property: "og:title", content: "واجهة المريضة — قسم النساء والتوليد" },
      { property: "og:description", content: "ملف المريضة ومواعيدها والفواتير وقائمة الأسعار." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: PatientPage,
});

function PatientPage() {
  const { language, t } = usePreferences();
  const { session, role } = useAuth();
  const isAdmin = role === "admin";
  const [pid, setPid] = useState<string | null>(null);
  const query = useQuery({
    queryKey: ["clinic", "patient", session?.user.id, isAdmin],
    queryFn: () => fetchPatientData(session!.user.id, isAdmin),
    enabled: !!session && (role === "patient" || isAdmin),
  });
  const data = query.data;
  // Patients only ever receive their own row; the chooser is admin-only.
  const p = data?.patients.find((x) => x.id === pid) ?? data?.patients[0];
  const doc = data?.doctors.find((d) => d.id === p?.doctorId);
  const myAppointments = p ? (data?.appointments.filter((a) => a.patientId === p.id) ?? []) : [];
  const nextAppointment = myAppointments.find((a) => new Date(a.startsAt).getTime() >= Date.now());
  const nextVisitLabel =
    p?.nextVisit ?? (nextAppointment ? appointmentDate(nextAppointment.startsAt) : null);
  const suggested = p ? articleForCondition(p.status ?? "") : undefined;

  return (
    <Shell
      title={p ? `${t("أهلاً")}، ${t(p.name)}` : "واجهة المريضة"}
      subtitle={
        p
          ? nextVisitLabel
            ? `${t("موعدك القادم")}: ${nextVisitLabel}${doc ? ` ${t("مع")} ${t(doc.name)}` : ""}`
            : t("لا يوجد موعد قادم")
          : "ملفي، مواعيدي، والفواتير"
      }
    >
      {query.isPending ? (
        <DataLoading />
      ) : query.isError || !data ? (
        <DataError onRetry={() => void query.refetch()} />
      ) : !p && isAdmin ? (
        <Panel title="ملف المريضة">
          <DataEmpty message="لا يوجد ملف مريضة مرتبط بحسابك بعد. تواصل مع إدارة القسم لإنشاء ملفك." />
        </Panel>
      ) : !p ? (
        // New patient with no record yet: profile creation + booking.
        <BookingSection
          userId={session!.user.id}
          accountName={(session!.user.user_metadata?.["full_name"] as string | undefined) ?? ""}
          patient={null}
          doctors={data.doctors}
          services={data.services}
          onChanged={() => void query.refetch()}
        />
      ) : (
        <>
          {isAdmin && (
            <select
              aria-label={t("اختر المريضة")}
              value={p.id}
              onChange={(e) => setPid(e.target.value)}
              className="rounded-lg border bg-card px-3 py-2"
            >
              {data.patients.map((x) => (
                <option key={x.id} value={x.id}>
                  {t(x.name)}
                </option>
              ))}
            </select>
          )}
          <PatientCard p={p} />
          {!isAdmin && (
            <BookingSection
              userId={session!.user.id}
              accountName={
                (session!.user.user_metadata?.["full_name"] as string | undefined) ?? p.name
              }
              patient={p}
              doctors={data.doctors}
              services={data.services}
              onChanged={() => void query.refetch()}
            />
          )}
          <Panel title="مواعيدي">
            {myAppointments.length === 0 ? (
              <DataEmpty message="لا توجد مواعيد بعد." />
            ) : (
              <Table
                head={["التاريخ", "الوقت", "الطبيب", "النوع"]}
                rows={myAppointments.map((a) => [
                  appointmentDate(a.startsAt),
                  appointmentTime(a.startsAt),
                  a.doctorName ? t(a.doctorName) : t("لا يوجد طبيب معيّن بعد"),
                  t(a.type),
                ])}
              />
            )}
          </Panel>
          {suggested && (
            <Panel title="مقال مقترح لحالتك">
              <div className="max-w-md">
                <ArticleCard article={suggested} />
              </div>
            </Panel>
          )}
          {doc && (
            <Panel title={`${t("مواعيد")} ${t(doc.name)}`}>
              {doc.schedule.length === 0 ? (
                <DataEmpty message="لا توجد مواعيد بعد." />
              ) : (
                <Table
                  head={["اليوم", "من", "إلى"]}
                  rows={doc.schedule.map((s) => [t(s.day), s.from, s.to])}
                />
              )}
            </Panel>
          )}
          <Panel title="قائمة أسعار الخدمات">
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
        </>
      )}
    </Shell>
  );
}
