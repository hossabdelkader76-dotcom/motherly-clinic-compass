import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { Languages, Moon, Sun } from "lucide-react";

type Language = "ar" | "en";
type Theme = "light" | "dark";

const english: Record<string, string> = {
  "الأدمن": "Admin",
  "الدكتور": "Doctor",
  "التمريض": "Nursing",
  "قسم النساء والتوليد": "Obstetrics & Gynecology",
  "زهراء": "ZAHRAA",
  "رعاية متكاملة لصحة المرأة": "Women's Health & Gynecology",
  "زهراء — رعاية متكاملة لصحة المرأة": "ZAHRAA — Women's Health & Gynecology",
  "لوحة الأدمن": "Admin dashboard",
  "نظرة شاملة على القسم": "Department overview",
  "الأطباء": "Doctors",
  "إجمالي الفواتير": "Total bills",
  "مستحق غير مدفوع": "Outstanding balance",
  "الأطباء وعدد الحالات": "Doctors and case totals",
  "الاسم": "Name",
  "التخصص": "Specialty",
  "الخبرة": "Experience",
  "إجمالي الحالات": "Total cases",
  "ولادات": "Deliveries",
  "عمليات": "Surgeries",
  "المواعيد": "Appointments",
  "مواعيد": "Appointments",
  "الهاتف": "Phone",
  "قائمة الأسعار": "Price list",
  "الخدمة": "Service",
  "السعر": "Price",
  "الوردية": "Shift",
  "القسم": "Ward",
  "المرضى": "Patients",
  "السن": "Age",
  "الحالة": "Status",
  "الطبيب": "Doctor",
  "الغرفة": "Room",
  "المتبقي": "Balance due",
  "واجهة الدكتور": "Doctor view",
  "اختر الطبيب": "Choose a doctor",
  "مريضات حالياً": "Current patients",
  "مواعيد العيادة": "Clinic schedule",
  "مواعيد اليوم": "Today's appointments",
  "الوقت": "Time",
  "النوع": "Type",
  "مريضاتي": "My patients",
  "واجهة التمريض": "Nursing view",
  "مهام اليوم والمريضات المقيمات": "Today's tasks and inpatients",
  "مهام اليوم": "Today's tasks",
  "المريضات المقيمات والعلامات الحيوية": "Inpatients and vital signs",
  "المريضة": "Patient",
  "الضغط": "Blood pressure",
  "النبض": "Pulse",
  "الحرارة": "Temperature",
  "الحساسية": "Allergies",
  "فريق التمريض": "Nursing team",
  "واجهة المريضة": "Patient view",
  "اختر المريضة": "Choose a patient",
  "اليوم": "Day",
  "من": "From",
  "إلى": "To",
  "قائمة أسعار الخدمات": "Service prices",
  "ملف المريضة": "Patient profile",
  "أسبوع الحمل": "Pregnancy week",
  "الطبيب المعالج": "Attending doctor",
  "التاريخ المرضي": "Medical history",
  "آخر زيارة": "Last visit",
  "الزيارة القادمة": "Next visit",
  "العلامات الحيوية": "Vital signs",
  "الوزن": "Weight",
  "الفاتورة": "Bill",
  "مدفوع": "Paid",
  "غير مدفوع": "Unpaid",
  "الإجمالي": "Total",
  "سنة": "years",
  "الأسبوع": "Week",
  "كجم": "kg",
  "أطباء": "doctors",
  "خدمة بأسعار واضحة": "services with clear pricing",
  "نظام واحد يجمع الأطباء والتمريض والمرضى — المواعيد، الحالات، والأسعار في مكان واحد.": "One place for doctors, nurses, and patients to manage appointments, cases, and pricing.",
  "الأطباء، التمريض، المرضى، الأسعار والإيرادات": "Doctors, nurses, patients, pricing, and revenue",
  "المواعيد، الحالات، وتفاصيل كل مريضة": "Appointments, cases, and patient details",
  "المهام، العلامات الحيوية، والغرف": "Tasks, vital signs, and rooms",
  "ملفي، مواعيدي، والفواتير": "My profile, appointments, and bills",
  "لوحة الأدمن — زهراء": "Admin dashboard — ZAHRAA",
  "واجهة الدكتور — زهراء": "Doctor view — ZAHRAA",
  "واجهة التمريض — زهراء": "Nursing view — ZAHRAA",
  "واجهة المريضة — زهراء": "Patient view — ZAHRAA",
  "د. منى عبد الرحمن": "Dr. Mona Abdelrahman",
  "د. أحمد السيد": "Dr. Ahmed ElSayed",
  "د. سارة فؤاد": "Dr. Sara Fouad",
  "هالة محمود": "Hala Mahmoud",
  "إيمان سعيد": "Eman Saeed",
  "نورا خالد": "Nora Khaled",
  "ياسمين حسن": "Yasmin Hassan",
  "رحاب علي": "Rehab Ali",
  "دعاء إبراهيم": "Doaa Ibrahim",
  "مريم عادل": "Mariam Adel",
  "استشاري نساء وتوليد": "Obstetrics & gynecology consultant",
  "أخصائي حقن مجهري وعقم": "IVF and infertility specialist",
  "أخصائي حمل حرج": "High-risk pregnancy specialist",
  "غرفة الولادة": "Delivery ward",
  "الإقامة": "Inpatient ward",
  "الحضانات": "Neonatal unit",
  "صباحي 8ص - 4م": "Morning 8 AM - 4 PM",
  "مسائي 4م - 12ص": "Evening 4 PM - 12 AM",
  "ليلي 12ص - 8ص": "Night 12 AM - 8 AM",
  "متابعة حمل": "Pregnancy follow-up",
  "ولادة": "Labor and delivery",
  "بعد الولادة": "Postpartum",
  "أمراض نساء": "Gynecology",
  "كشف عادي": "Standard consultation",
  "كشف استشاري": "Consultant consultation",
  "سونار 2D": "2D ultrasound",
  "سونار 4D": "4D ultrasound",
  "ولادة طبيعية": "Vaginal delivery",
  "ولادة قيصرية": "Cesarean delivery",
  "منظار رحمي": "Hysteroscopy",
  "تحاليل متابعة حمل": "Pregnancy follow-up tests",
  "إقامة يوم بالقسم": "One-day inpatient stay",
  "حضانة يوم": "One-day neonatal care",
  "السبت": "Saturday",
  "الأحد": "Sunday",
  "الاثنين": "Monday",
  "الثلاثاء": "Tuesday",
  "الأربعاء": "Wednesday",
  "الخميس": "Thursday",
  "الجمعة": "Friday",
  "استشارة عقم": "Fertility consultation",
  "مراجعة بعد الولادة": "Postpartum review",
  "عملية قيصرية": "Cesarean section",
  "قياس الضغط والنبض": "Check blood pressure and pulse",
  "إعطاء مسكن ومتابعة النزيف": "Give pain relief and monitor bleeding",
  "تجهيز للعمليات": "Prepare for surgery",
  "متابعة الرضاعة": "Monitor breastfeeding",
  "لا يوجد": "None",
  "بنسلين": "Penicillin",
  "حمل أول، سكر حمل مُتحكم فيه": "First pregnancy; gestational diabetes under control",
  "قيصرية سابقة 2022": "Previous cesarean section in 2022",
  "ولادة طبيعية منذ يومين": "Vaginal delivery two days ago",
  "تأخر إنجاب 4 سنوات": "Infertility for four years",
  "أهلاً": "Hello",
  "موعدك القادم": "Your next appointment",
  "مع": "with",
  "فصيلة الدم": "Blood type",
  "المكتبة التوعوية — زهراء": "Awareness library — ZAHRAA",
  "إدارة مقالات المكتبة — زهراء": "Manage library articles — ZAHRAA",
  "تعيين كلمة مرور جديدة — زهراء": "Set a new password — ZAHRAA",
  "إنشاء حساب": "Create account",
  "أنشئ حساباً واختر نوعه للبدء.": "Create an account and choose your role to get started.",
  "الاسم الكامل": "Full name",
  "البريد الإلكتروني": "Email address",
  "رقم الهاتف (اختياري)": "Phone number (optional)",
  "كلمة المرور": "Password",
  "نوع الحساب": "Account type",
  "مريضة": "Patient",
  "طبيب": "Doctor",
  "ممرض/ة": "Nurse",
  "اختيار الطبيب أو التمريض يحفظ طلبك مع بيانات التسجيل فقط؛ لا تُمنح صلاحيات الكادر قبل إعداد وموافقة الأدمن.": "Choosing doctor or nurse saves a request with the signup data only; staff access requires an administrator workflow and approval.",
  "تم إنشاء الحساب. تحقق من بريدك الإلكتروني لتأكيده.": "Account created. Check your email to confirm it.",
  "تم إنشاء الحساب وحفظ الدور المطلوب. لا تُفعّل صلاحيات الكادر إلا بعد إعداد وموافقة الأدمن.": "Account created and requested role saved. Staff access requires administrator setup and approval.",
  "جاري إنشاء الحساب...": "Creating account...",
  "تعذر إنشاء الحساب.": "Could not create the account.",
  "تسجيل الدخول": "Sign in",
  "تسجيل الخروج": "Sign out",
  "أدخل بريدك وكلمة المرور للوصول إلى صفحتك.": "Enter your email and password to reach your page.",
  "جاري تسجيل الدخول...": "Signing in...",
  "تعذر تسجيل الدخول.": "Could not sign in.",
  "البريد الإلكتروني أو كلمة المرور غير صحيحة.": "Invalid email or password.",
  "يرجى تأكيد بريدك الإلكتروني أولاً.": "Please confirm your email first.",
  "هذا البريد مسجل بالفعل. جرّب تسجيل الدخول.": "This email is already registered. Try signing in.",
  "كلمة المرور ضعيفة. استخدم كلمة مرور أطول.": "Weak password. Use a longer password.",
  "محاولات كثيرة. انتظر قليلاً ثم حاول مرة أخرى.": "Too many attempts. Wait a moment and try again.",
  "حدث خطأ في قاعدة البيانات أثناء إنشاء الحساب. حاول مرة أخرى لاحقاً.":
    "A database error occurred while creating the account. Try again later.",
  "تعذر إرسال بريد التأكيد. حاول مرة أخرى لاحقاً.":
    "Could not send the confirmation email. Try again later.",
  "إنشاء الحسابات غير متاح حالياً.": "Account creation is currently unavailable.",
  "تسجيل الدخول بالبريد الإلكتروني غير مفعّل حالياً. تواصل مع إدارة القسم.":
    "Email sign-in is not enabled yet. Please contact the department administration.",
  "البريد الإلكتروني غير صالح.": "The email address is invalid.",
  "تم إنشاء الحساب وتسجيل الدخول.": "Account created and signed in.",
  "أنت مسجل الدخول بالفعل.": "You are already signed in.",
  "صفحتي": "My page",
  "جاري التحقق من الجلسة...": "Checking session...",
  "الرئيسية": "Home",
  "المكتبة التوعوية": "Awareness library",
  "مقالات قصيرة في الحمل والولادة وصحة المرأة والفحوصات والمتابعة": "Short articles on pregnancy, birth, women's health, checkups, and follow-up",
  "ابحثي في المقالات": "Search articles",
  "التصنيفات": "Categories",
  "الكل": "All",
  "لا توجد مقالات مطابقة لبحثك.": "No articles match your search.",
  "مقال تجريبي": "Sample article",
  "اقرئي المقال": "Read article",
  "محتوى توعوي فقط، وليس تشخيصاً أو بديلاً عن الكشف الطبي.": "Awareness content only — not a diagnosis or a substitute for medical examination.",
  "عودة إلى المكتبة": "Back to the library",
  "التصنيف": "Category",
  "المصدر": "Source",
  "مراجعة الطبيب": "Reviewed by",
  "تاريخ النشر": "Published",
  "قيد التحديد": "TBD",
  "هذا مقال تجريبي لعرض الشكل فقط، ويُستبدل بمقال مُراجَع قبل الإطلاق.": "This is a sample article showing the layout only; it will be replaced with a reviewed article before launch.",
  "هل تحتاجين إلى كشف أو متابعة؟": "Need a checkup or follow-up?",
  "احجزي موعداً مع أحد أطباء القسم لمناقشة حالتك.": "Book an appointment with one of the department's doctors to discuss your case.",
  "احجزي موعداً": "Book an appointment",
  "مقالات ذات صلة": "Related articles",
  "مقال مقترح لحالتك": "Suggested article for your condition",
  "إدارة مقالات المكتبة": "Manage library articles",
  "إضافة وتعديل مقالات المكتبة التوعوية": "Add and edit awareness library articles",
  "هذه اللوحة محلية حالياً: التعديلات لا تُحفظ بعد، وستُربط بجدول المقالات في قاعدة البيانات.": "This panel is local-only for now: edits are not saved yet and will be wired to the articles table in the database.",
  "تعديل مقال": "Edit article",
  "إضافة مقال": "Add article",
  "العنوان بالعربية": "Title (Arabic)",
  "العنوان بالإنجليزية": "Title (English)",
  "تجريبي / مسودة": "Sample / draft",
  "منشور": "Published",
  "ملخص بالعربية": "Summary (Arabic)",
  "ملخص بالإنجليزية": "Summary (English)",
  "النص بالعربية": "Body (Arabic)",
  "النص بالإنجليزية": "Body (English)",
  "المصدر (مجلة علمية أو جهة طبية)": "Source (journal or medical body)",
  "الطبيب المُراجِع": "Reviewing doctor",
  "رابط الصورة": "Image URL",
  "وسوم الحالة (مفصولة بفواصل)": "Condition tags (comma-separated)",
  "حفظ التعديل": "Save changes",
  "إضافة المقال": "Add the article",
  "إلغاء": "Cancel",
  "المقالات الحالية": "Current articles",
  "تعديل": "Edit",
  "حذف": "Delete",
  "الوضع الفاتح": "Light mode",
  "الوضع الداكن": "Dark mode",
  "اللغة": "Language",
  "يرجى تسجيل الدخول أولاً للوصول إلى هذه الصفحة.": "Please sign in first to access this page.",
  "حسابك لا يملك صلاحية الوصول بعد. تواصل مع الأدمن لتفعيل دورك.": "Your account does not have access yet. Contact the admin to activate your role.",
  "إغلاق": "Dismiss",
  "هذا الحقل مطلوب.": "This field is required.",
  "يرجى إدخال البريد الإلكتروني.": "Please enter your email address.",
  "يرجى إدخال كلمة المرور.": "Please enter your password.",
  "كلمة المرور قصيرة. استخدم 6 أحرف على الأقل.": "Password is too short. Use at least 6 characters.",
  "6 أحرف على الأقل.": "At least 6 characters.",
  "تأكيد كلمة المرور": "Confirm password",
  "يرجى تأكيد كلمة المرور.": "Please confirm your password.",
  "كلمتا المرور غير متطابقتين.": "Passwords do not match.",
  "رقم الهاتف غير صالح.": "The phone number is invalid.",
  "إظهار كلمة المرور": "Show password",
  "إخفاء كلمة المرور": "Hide password",
  "نسيت كلمة المرور؟": "Forgot your password?",
  "جاري إرسال رابط الاستعادة...": "Sending reset link...",
  "إذا كان هذا البريد مسجلاً، ستصلك رسالة فيها رابط لاستعادة كلمة المرور.": "If this email is registered, you will receive a password reset link.",
  "تعذر إرسال رابط الاستعادة. حاول مرة أخرى لاحقاً.": "Could not send the reset link. Try again later.",
  "تعذر الاتصال بالخادم. تحقق من اتصالك بالإنترنت وحاول مرة أخرى.": "Could not reach the server. Check your internet connection and try again.",
  "حدث خطأ في الخادم. حاول مرة أخرى بعد قليل.": "A server error occurred. Please try again shortly.",
  "تعيين كلمة مرور جديدة": "Set a new password",
  "كلمة المرور الجديدة": "New password",
  "حفظ كلمة المرور": "Save password",
  "جاري الحفظ...": "Saving...",
  "تم تغيير كلمة المرور. يمكنك الآن تسجيل الدخول.": "Password changed. You can now sign in.",
  "تعذر تغيير كلمة المرور.": "Could not change the password.",
  "رابط الاستعادة غير صالح أو منتهي. اطلب رابطاً جديداً من صفحة تسجيل الدخول.": "This reset link is invalid or expired. Request a new one from the sign-in page.",
  "جاري التحميل...": "Loading...",
  "الصفحة غير موجودة": "Page not found",
  "الصفحة التي تبحث عنها غير موجودة أو تم نقلها.": "The page you're looking for doesn't exist or has been moved.",
  "العودة للرئيسية": "Go home",
  "تعذر تحميل هذه الصفحة": "This page didn't load",
  "حدث خطأ من جهتنا. جرّب التحديث أو عد إلى الصفحة الرئيسية.": "Something went wrong on our end. You can try refreshing or head back home.",
  "حاول مرة أخرى": "Try again",
  "نظام الإدارة": "Management System",
  "مقال تجريبي: متابعة الحمل": "Sample: Pregnancy follow-up",
  "مقال تجريبي: صحة المرأة": "Sample: Women's health",
  "مقال تجريبي: الفحوصات والمتابعة": "Sample: Checkups & follow-up",
  "مقال تجريبي: التوعية بسرطان عنق الرحم": "Sample: Cervical cancer awareness",
  "يُستبدل بمقال مُراجَع": "replace with reviewed article",
  "جاري تحميل البيانات...": "Loading data...",
  "تعذر تحميل البيانات. حاول مرة أخرى.": "Could not load the data. Please try again.",
  "غير مسجل": "Not recorded",
  "لا يوجد طبيب معيّن بعد": "No doctor assigned yet",
  "لا توجد مريضات بعد.": "No patients yet.",
  "لا توجد مواعيد بعد.": "No appointments yet.",
  "لا توجد مهام بعد.": "No tasks yet.",
  "لا توجد مريضات مقيمات حالياً.": "No inpatients right now.",
  "لا توجد فواتير بعد.": "No bills yet.",
  "لا يوجد موعد قادم": "No upcoming appointment",
  "مواعيدي": "My appointments",
  "التاريخ": "Date",
  "لا يوجد ملف مريضة مرتبط بحسابك بعد. تواصل مع إدارة القسم لإنشاء ملفك.":
    "No patient record is linked to your account yet. Please contact the department administration to create your file.",
  "لا توجد مريضات لهذا الطبيب بعد.": "No patients for this doctor yet.",
  "مواعيد الطبيب وحالاته": "Doctor appointments and cases",
  "حجز موعد": "Book an appointment",
  "أنشئي ملفك أولاً حتى تكون حالتك مسجلة بدقة قبل الحجز.":
    "Create your profile first so your status is recorded accurately before booking.",
  "أكملي بيانات ملفك حتى تكون حالتك مسجلة بدقة قبل الحجز.":
    "Complete your profile so your status is recorded accurately before booking.",
  "رقم الهاتف": "Phone number",
  "اختر": "Choose",
  "حفظ الملف والمتابعة للحجز": "Save profile and continue to booking",
  "تعذر حفظ الملف. حاول مرة أخرى، وإذا استمرت المشكلة تواصل مع إدارة القسم.":
    "Could not save your profile. Try again, and if it persists contact the department administration.",
  "تم حفظ ملفك.": "Your profile has been saved.",
  "تعديل ملفي": "Edit my profile",
  "اختر سبب الزيارة والطبيب، ثم التاريخ والوقت المناسبين خلال الأيام الأربعة عشر القادمة.":
    "Choose the visit purpose and doctor, then a date and time in the next 14 days.",
  "سبب الزيارة": "Visit purpose",
  "زيارة القسم وتقييم الملف": "Department visit and profile assessment",
  "زيارة القسم لتقييم حالتك وتسجيلها بدقة في ملفك.":
    "Visit the department to assess your condition and record it accurately in your file.",
  "خدمة محددة": "A specific service",
  "احجزي خدمة بعينها مثل السونار رباعي الأبعاد مع طبيب من اختيارك.":
    "Book a specific service, such as a 4D ultrasound, with a doctor of your choice.",
  "لا توجد خدمات متاحة حالياً.": "No services are available right now.",
  "لا يوجد أطباء متاحون للحجز حالياً.": "No doctors are available for booking right now.",
  "لا توجد مواعيد عيادة مسجلة.": "No clinic schedule recorded.",
  "التواريخ والأوقات المتاحة": "Available dates and times",
  "لا توجد مواعيد متاحة لهذا الطبيب خلال الأيام الأربعة عشر القادمة.":
    "No appointments are available with this doctor in the next 14 days.",
  "محجوز": "Booked",
  "انتهى": "Passed",
  "تأكيد الحجز": "Confirm booking",
  "جاري تأكيد الحجز...": "Confirming booking...",
  "تم تأكيد حجزك.": "Your booking is confirmed.",
  "يرجى اختيار الخدمة أولاً.": "Please choose a service first.",
  "هذا الموعد تم حجزه للتو. اختر وقتاً آخر.":
    "This time was just booked. Please pick another time.",
  "تعذر إتمام الحجز. حاول مرة أخرى، وإذا استمرت المشكلة تواصل مع إدارة القسم.":
    "Could not complete the booking. Try again, and if it persists contact the department administration.",
  "يرجى إدخال سن صحيح بين 10 و 80.": "Please enter a valid age between 10 and 80.",
  "يرجى اختيار فصيلة الدم.": "Please choose your blood type.",
  "يرجى اختيار الحالة.": "Please choose your status.",
  "يرجى إدخال أسبوع حمل صحيح بين 1 و 42.":
    "Please enter a valid pregnancy week between 1 and 42.",
};

/**
 * Route head() titles are authored in Arabic (the default language), so the
 * tab title does not follow the language switcher by itself. Translate it
 * segment by segment ("Page — Section") in whichever direction is needed;
 * unknown segments (e.g. a future article title) are left as-is.
 */
export function translateTitle(title: string, language: Language): string {
  if (language === "en") {
    if (english[title]) return english[title];
    return title
      .split(" — ")
      .map((part) => english[part] ?? part)
      .join(" — ");
  }
  const arabicByEnglish = new Map(Object.entries(english).map(([ar, en]) => [en, ar]));
  if (arabicByEnglish.has(title)) return arabicByEnglish.get(title) as string;
  return title
    .split(" — ")
    .map((part) => arabicByEnglish.get(part) ?? part)
    .join(" — ");
}

type PreferencesContextValue = {
  language: Language;
  theme: Theme;
  setLanguage: (language: Language) => void;
  setTheme: (theme: Theme) => void;
  t: (text: string) => string;
};

const PreferencesContext = createContext<PreferencesContextValue | null>(null);

export function PreferencesProvider({ children }: { children: ReactNode }) {
  const [language, setLanguage] = useState<Language>("ar");
  const [theme, setTheme] = useState<Theme>("light");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const savedLanguage = localStorage.getItem("clinic-language");
      const savedTheme = localStorage.getItem("clinic-theme");
      if (savedLanguage === "ar" || savedLanguage === "en") setLanguage(savedLanguage);
      if (savedTheme === "light" || savedTheme === "dark") setTheme(savedTheme);
    } finally {
      setReady(true);
    }
  }, []);

  useEffect(() => {
    if (!ready) return;
    document.documentElement.lang = language;
    document.documentElement.dir = language === "ar" ? "rtl" : "ltr";
    document.documentElement.classList.toggle("dark", theme === "dark");
    localStorage.setItem("clinic-language", language);
    localStorage.setItem("clinic-theme", theme);
  }, [language, theme, ready]);

  // Keep the tab title in the selected language, including after client-side
  // navigations where the router rewrites <title> from the route's head().
  useEffect(() => {
    if (!ready) return;
    const apply = () => {
      const translated = translateTitle(document.title, language);
      if (translated !== document.title) document.title = translated;
    };
    apply();
    const titleElement = document.querySelector("title");
    if (!titleElement) return;
    const observer = new MutationObserver(apply);
    observer.observe(titleElement, { childList: true, characterData: true, subtree: true });
    return () => observer.disconnect();
  }, [language, ready]);

  const value = {
    language,
    theme,
    setLanguage,
    setTheme,
    t: (text: string) => (language === "en" ? english[text] ?? text : text),
  };

  return <PreferencesContext.Provider value={value}>{children}</PreferencesContext.Provider>;
}

export function usePreferences() {
  const value = useContext(PreferencesContext);
  if (!value) throw new Error("usePreferences must be used within PreferencesProvider");
  return value;
}

export function PreferencesBar() {
  const { language, theme, setLanguage, setTheme, t } = usePreferences();
  const controlClass = "grid size-9 place-items-center rounded-md border bg-background text-foreground hover:bg-accent";

  return (
    <div className="flex items-center gap-2">
      <div className="flex items-center gap-1 rounded-md border bg-background p-1">
        <button
          type="button"
          className={`${controlClass} ${theme === "light" ? "bg-accent" : ""}`}
          aria-label={t("الوضع الفاتح")}
          aria-pressed={theme === "light"}
          title={t("الوضع الفاتح")}
          onClick={() => setTheme("light")}
        >
          <Sun className="size-4" />
        </button>
        <button
          type="button"
          className={`${controlClass} ${theme === "dark" ? "bg-accent" : ""}`}
          aria-label={t("الوضع الداكن")}
          aria-pressed={theme === "dark"}
          title={t("الوضع الداكن")}
          onClick={() => setTheme("dark")}
        >
          <Moon className="size-4" />
        </button>
      </div>
      <label className="flex h-10 items-center gap-2 rounded-md border bg-background px-2.5 text-sm">
        <Languages className="size-4 text-muted-foreground" />
        <span className="sr-only">{t("اللغة")}</span>
        <select
          aria-label={t("اللغة")}
          className="bg-transparent outline-none"
          value={language}
          onChange={(event) => setLanguage(event.target.value as Language)}
        >
          <option value="ar">العربية</option>
          <option value="en">English</option>
        </select>
      </label>
    </div>
  );
}