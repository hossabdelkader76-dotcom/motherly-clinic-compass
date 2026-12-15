export type Doctor = {
  id: string; name: string; specialty: string; phone: string; years: number;
  cases: number; deliveries: number; surgeries: number;
  schedule: { day: string; from: string; to: string }[];
};
export type Patient = {
  id: string; name: string; age: number; phone: string; bloodType: string;
  status: "متابعة حمل" | "ولادة" | "بعد الولادة" | "أمراض نساء";
  pregnancyWeek?: number; doctorId: string; room?: string;
  allergies: string; history: string; lastVisit: string; nextVisit: string;
  vitals: { bp: string; pulse: number; temp: number; weight: number };
  bills: { service: string; price: number; paid: boolean }[];
};
export type Nurse = { id: string; name: string; shift: string; ward: string };

export const services = [
  { name: "كشف عادي", price: 400 },
  { name: "كشف استشاري", price: 700 },
  { name: "سونار 2D", price: 350 },
  { name: "سونار 4D", price: 900 },
  { name: "ولادة طبيعية", price: 8000 },
  { name: "ولادة قيصرية", price: 15000 },
  { name: "منظار رحمي", price: 12000 },
  { name: "تحاليل متابعة حمل", price: 600 },
  { name: "إقامة يوم بالقسم", price: 1500 },
  { name: "حضانة يوم", price: 2500 },
];

export const doctors: Doctor[] = [
  { id: "d1", name: "د. منى عبد الرحمن", specialty: "استشاري نساء وتوليد", phone: "01001234567", years: 18, cases: 1240, deliveries: 860, surgeries: 310,
    schedule: [{ day: "السبت", from: "10:00", to: "16:00" }, { day: "الاثنين", from: "10:00", to: "16:00" }, { day: "الأربعاء", from: "12:00", to: "18:00" }] },
  { id: "d2", name: "د. أحمد السيد", specialty: "أخصائي حقن مجهري وعقم", phone: "01112345678", years: 11, cases: 780, deliveries: 320, surgeries: 190,
    schedule: [{ day: "الأحد", from: "14:00", to: "20:00" }, { day: "الثلاثاء", from: "14:00", to: "20:00" }] },
  { id: "d3", name: "د. سارة فؤاد", specialty: "أخصائي حمل حرج", phone: "01223456789", years: 8, cases: 540, deliveries: 410, surgeries: 95,
    schedule: [{ day: "السبت", from: "16:00", to: "22:00" }, { day: "الخميس", from: "09:00", to: "15:00" }] },
];

export const nurses: Nurse[] = [
  { id: "n1", name: "هالة محمود", shift: "صباحي 8ص - 4م", ward: "غرفة الولادة" },
  { id: "n2", name: "إيمان سعيد", shift: "مسائي 4م - 12ص", ward: "الإقامة" },
  { id: "n3", name: "نورا خالد", shift: "ليلي 12ص - 8ص", ward: "الحضانات" },
];

export const patients: Patient[] = [
  { id: "p1", name: "ياسمين حسن", age: 28, phone: "01098765432", bloodType: "O+", status: "متابعة حمل", pregnancyWeek: 32, doctorId: "d1",
    allergies: "لا يوجد", history: "حمل أول، سكر حمل مُتحكم فيه", lastVisit: "2026-12-08", nextVisit: "2026-12-22",
    vitals: { bp: "120/80", pulse: 82, temp: 36.8, weight: 74 },
    bills: [{ service: "كشف استشاري", price: 700, paid: true }, { service: "سونار 4D", price: 900, paid: false }] },
  { id: "p2", name: "رحاب علي", age: 33, phone: "01187654321", bloodType: "A-", status: "ولادة", pregnancyWeek: 39, doctorId: "d3", room: "غرفة 3",
    allergies: "بنسلين", history: "قيصرية سابقة 2022", lastVisit: "2026-12-15", nextVisit: "2026-12-16",
    vitals: { bp: "135/88", pulse: 96, temp: 37.1, weight: 81 },
    bills: [{ service: "ولادة قيصرية", price: 15000, paid: false }, { service: "إقامة يوم بالقسم", price: 1500, paid: false }] },
  { id: "p3", name: "دعاء إبراهيم", age: 30, phone: "01276543210", bloodType: "B+", status: "بعد الولادة", doctorId: "d1", room: "غرفة 7",
    allergies: "لا يوجد", history: "ولادة طبيعية منذ يومين", lastVisit: "2026-12-14", nextVisit: "2026-12-21",
    vitals: { bp: "118/76", pulse: 78, temp: 36.9, weight: 68 },
    bills: [{ service: "ولادة طبيعية", price: 8000, paid: true }, { service: "حضانة يوم", price: 2500, paid: true }] },
  { id: "p4", name: "مريم عادل", age: 36, phone: "01565432109", bloodType: "AB+", status: "أمراض نساء", doctorId: "d2",
    allergies: "لا يوجد", history: "تأخر إنجاب 4 سنوات", lastVisit: "2026-12-10", nextVisit: "2026-12-17",
    vitals: { bp: "125/82", pulse: 74, temp: 36.7, weight: 70 },
    bills: [{ service: "منظار رحمي", price: 12000, paid: false }] },
];

export const appointments = [
  { time: "10:00", patientId: "p1", doctorId: "d1", type: "متابعة حمل" },
  { time: "11:30", patientId: "p4", doctorId: "d2", type: "استشارة عقم" },
  { time: "13:00", patientId: "p3", doctorId: "d1", type: "مراجعة بعد الولادة" },
  { time: "16:00", patientId: "p2", doctorId: "d3", type: "عملية قيصرية" },
];

export const nurseTasks = [
  { time: "09:00", patientId: "p2", task: "قياس الضغط والنبض" },
  { time: "10:00", patientId: "p3", task: "إعطاء مسكن ومتابعة النزيف" },
  { time: "12:00", patientId: "p2", task: "تجهيز للعمليات" },
  { time: "14:00", patientId: "p3", task: "متابعة الرضاعة" },
];

export const egp = (n: number, language: "ar" | "en" = "ar") =>
  `${n.toLocaleString(language === "en" ? "en-US" : "ar-EG")} ${language === "en" ? "EGP" : "ج.م"}`;
export const doctorOf = (id: string) => doctors.find((d) => d.id === id);
export const patientOf = (id: string) => patients.find((p) => p.id === id);
export const billTotal = (p: Patient) => p.bills.reduce((s, b) => s + b.price, 0);
export const billDue = (p: Patient) => p.bills.filter((b) => !b.paid).reduce((s, b) => s + b.price, 0);
