import { useState } from "react";

type WeekType = "her" | "ust" | "alt";
type ClassType = "Mühazirə" | "Seminar";

interface Lesson {
  id: string;
  day: string;
  time: string;
  week: WeekType | "her";
  subject: string;
  type: ClassType;
  teacher: string;
  room: string;
}

const initialLessons: Lesson[] = [
  {
    id: "1",
    day: "Çərşənbə axşamı",
    time: "19:00 - 20:20",
    week: "her",
    subject: "Tullantı sularının emalı və təkrar istifadəsi",
    type: "Mühazirə",
    teacher: "Şirinova Nəcibə",
    room: "4-512",
  },
  {
    id: "2",
    day: "Çərşənbə axşamı",
    time: "20:30 - 21:50",
    week: "her",
    subject: "Rektifikasiya və adsorbsiya prosesləri",
    type: "Mühazirə",
    teacher: "Eyvazova Şükufə",
    room: "3-508",
  },
  {
    id: "3",
    day: "Çərşənbə",
    time: "19:00 - 20:20",
    week: "her",
    subject: "Bərk sənaye tullantıları",
    type: "Mühazirə",
    teacher: "Mirzəyeva Gülnaz",
    room: "4-508",
  },
  {
    id: "4",
    day: "Çərşənbə",
    time: "20:30 - 21:50",
    week: "her",
    subject: "Praktikum: Mühəndis hesablama və simulyasiya (MATLAB/Python)",
    type: "Seminar",
    teacher: "Əbilova Ülviyyə",
    room: "3-508",
  },
  {
    id: "5",
    day: "Cümə axşamı",
    time: "19:00 - 20:20",
    week: "ust",
    subject: "Tullantı sularının emalı və təkrar istifadəsi",
    type: "Seminar",
    teacher: "Şirinova Nəcibə",
    room: "",
  },
  {
    id: "6",
    day: "Cümə axşamı",
    time: "19:00 - 20:20",
    week: "alt",
    subject: "Bərk sənaye tullantıları",
    type: "Seminar",
    teacher: "Mirzəyeva Gülnaz",
    room: "",
  },
  {
    id: "7",
    day: "Cümə axşamı",
    time: "20:30 - 21:50",
    week: "alt",
    subject: "Rektifikasiya və adsorbsiya prosesləri",
    type: "Seminar",
    teacher: "Eyvazova Şükufə",
    room: "",
  },
  {
    id: "8",
    day: "Cümə",
    time: "20:30 - 21:50",
    week: "her",
    subject: "RME1-Tədqiqat metodları",
    type: "Mühazirə",
    teacher: "Əliyeva Həcər",
    room: "",
  },
];

const DAY_ORDER = ["Çərşənbə axşamı", "Çərşənbə", "Cümə axşamı", "Cümə"];

function groupByDay(lessons: Lesson[]) {
  const map: Record<string, Lesson[]> = {};
  for (const day of DAY_ORDER) {
    map[day] = [];
  }
  for (const l of lessons) {
    if (!map[l.day]) map[l.day] = [];
    map[l.day].push(l);
  }
  return map;
}

function TypeBadge({ type }: { type: ClassType }) {
  if (type === "Mühazirə") {
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-blue-50 text-blue-600 border border-blue-100">
        Mühazirə
      </span>
    );
  }
  return (
    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-green-50 text-green-600 border border-green-100">
      Seminar
    </span>
  );
}

function WeekBadge({ week }: { week: WeekType | "her" }) {
  if (week === "her")
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium bg-gray-100 text-gray-500">
        Hər həftə
      </span>
    );
  if (week === "ust")
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium bg-amber-50 text-amber-700">
        Üst həftə
      </span>
    );
  return (
    <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium bg-indigo-50 text-indigo-600">
      Alt həftə
    </span>
  );
}

function LessonCard({ lesson }: { lesson: Lesson }) {
  return (
    <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100 flex flex-col gap-2 active:scale-[0.98] transition-transform duration-150">
      <div className="flex items-start justify-between gap-2">
        <p className="text-[15px] font-semibold text-gray-900 leading-snug flex-1">
          {lesson.subject}
        </p>
        <TypeBadge type={lesson.type} />
      </div>
      <div className="flex items-center gap-2 text-[13px] text-gray-500">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" />
        </svg>
        <span className="font-medium text-gray-700">{lesson.time}</span>
        <WeekBadge week={lesson.week} />
      </div>
      <div className="flex items-center justify-between text-[13px] text-gray-500">
        <span className="flex items-center gap-1.5">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>
          </svg>
          {lesson.teacher}
        </span>
        {lesson.room ? (
          <span className="font-mono text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-md">{lesson.room}</span>
        ) : (
          <span className="text-gray-300 text-xs italic">otaq yoxdur</span>
        )}
      </div>
    </div>
  );
}

// ── Password Modal ──────────────────────────────────────────────────
function PasswordModal({ onSuccess, onClose }: { onSuccess: () => void; onClose: () => void }) {
  const [pw, setPw] = useState("");
  const [error, setError] = useState(false);
  const [shake, setShake] = useState(false);

  function attempt() {
    if (pw.trim().toLowerCase() === "samir starosta") {
      onSuccess();
    } else {
      setError(true);
      setShake(true);
      setTimeout(() => setShake(false), 500);
      setPw("");
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4" onClick={onClose}>
      <div className="absolute inset-0 bg-black/30 backdrop-blur-sm" />
      <div
        className={`relative bg-white rounded-3xl shadow-2xl w-full max-w-sm p-6 ${shake ? "animate-shake" : ""}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex flex-col items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-blue-600 flex items-center justify-center shadow-lg shadow-blue-200">
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>
            </svg>
          </div>
          <div className="text-center">
            <h2 className="text-[19px] font-bold text-gray-900">Giriş tələb olunur</h2>
            <p className="text-[13px] text-gray-500 mt-1">İdarəetmə panelinə daxil olmaq üçün şifrəni daxil edin</p>
          </div>
          <input
            autoFocus
            type="password"
            value={pw}
            onChange={(e) => { setPw(e.target.value); setError(false); }}
            onKeyDown={(e) => e.key === "Enter" && attempt()}
            placeholder="Şifrə"
            className={`w-full rounded-xl border px-4 py-3 text-[15px] outline-none transition-all ${error ? "border-red-400 bg-red-50 text-red-700 placeholder-red-300" : "border-gray-200 bg-gray-50 text-gray-900 focus:border-blue-400 focus:bg-white"}`}
          />
          {error && (
            <p className="text-[12px] text-red-500 font-medium -mt-2">Şifrə yanlışdır. Yenidən cəhd edin.</p>
          )}
          <div className="flex gap-3 w-full mt-1">
            <button onClick={onClose} className="flex-1 py-3 rounded-xl bg-gray-100 text-gray-700 font-semibold text-[15px] active:bg-gray-200 transition-colors">
              Ləğv et
            </button>
            <button onClick={attempt} className="flex-1 py-3 rounded-xl bg-blue-600 text-white font-semibold text-[15px] shadow-sm active:bg-blue-700 transition-colors">
              Daxil ol
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Management Panel ────────────────────────────────────────────────
function ManagementPanel({ lessons, onSave, onClose }: {
  lessons: Lesson[];
  onSave: (lessons: Lesson[]) => void;
  onClose: () => void;
}) {
  const [draft, setDraft] = useState<Lesson[]>(JSON.parse(JSON.stringify(lessons)));
  const [editingId, setEditingId] = useState<string | null>(null);

  function update(id: string, field: keyof Lesson, value: string) {
    setDraft((prev) => prev.map((l) => (l.id === id ? { ...l, [field]: value } : l)));
  }

  function addLesson() {
    const newLesson: Lesson = {
      id: Date.now().toString(),
      day: "Çərşənbə axşamı",
      time: "19:00 - 20:20",
      week: "her",
      subject: "Yeni fənn",
      type: "Mühazirə",
      teacher: "",
      room: "",
    };
    setDraft((prev) => [...prev, newLesson]);
    setEditingId(newLesson.id);
  }

  function removeLesson(id: string) {
    setDraft((prev) => prev.filter((l) => l.id !== id));
    if (editingId === id) setEditingId(null);
  }

  const editing = draft.find((l) => l.id === editingId);

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-gray-50" style={{ overscrollBehavior: "contain" }}>
      {/* Header */}
      <div className="bg-white border-b border-gray-100 px-5 pt-14 pb-4 flex items-center justify-between">
        <div>
          <h1 className="text-[22px] font-bold text-gray-900">İdarəetmə</h1>
          <p className="text-[13px] text-gray-500">Cədvəli redaktə et</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => { onSave(draft); onClose(); }}
            className="px-4 py-2 bg-blue-600 text-white rounded-xl font-semibold text-[14px] active:bg-blue-700 transition-colors shadow-sm"
          >
            Saxla
          </button>
          <button
            onClick={onClose}
            className="px-4 py-2 bg-gray-100 text-gray-700 rounded-xl font-semibold text-[14px] active:bg-gray-200 transition-colors"
          >
            Bağla
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        {/* Lesson list */}
        <div className="px-4 pt-4 pb-2 flex flex-col gap-2">
          {draft.map((l) => (
            <div
              key={l.id}
              className={`bg-white rounded-2xl border transition-all ${editingId === l.id ? "border-blue-400 shadow-md shadow-blue-50" : "border-gray-100 shadow-sm"}`}
            >
              <button
                className="w-full text-left p-4"
                onClick={() => setEditingId(editingId === l.id ? null : l.id)}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1">
                    <p className="text-[14px] font-semibold text-gray-900 leading-snug">{l.subject}</p>
                    <p className="text-[12px] text-gray-400 mt-0.5">{l.day} · {l.time} · {l.teacher || "—"}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <WeekBadge week={l.week} />
                    <svg className={`w-4 h-4 text-gray-400 transition-transform ${editingId === l.id ? "rotate-180" : ""}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                      <polyline points="6 9 12 15 18 9"/>
                    </svg>
                  </div>
                </div>
              </button>

              {editingId === l.id && editing && (
                <div className="px-4 pb-4 flex flex-col gap-3 border-t border-gray-50 pt-3">
                  <Field label="Gün">
                    <select
                      value={l.day}
                      onChange={(e) => update(l.id, "day", e.target.value)}
                      className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5 text-[14px] text-gray-800 outline-none focus:border-blue-400 focus:bg-white transition-colors appearance-none"
                    >
                      {DAY_ORDER.map((d) => <option key={d}>{d}</option>)}
                    </select>
                  </Field>
                  <Field label="Saat">
                    <input
                      value={l.time}
                      onChange={(e) => update(l.id, "time", e.target.value)}
                      className="field-input"
                    />
                  </Field>
                  <Field label="Həftə">
                    <select
                      value={l.week}
                      onChange={(e) => update(l.id, "week", e.target.value as WeekType)}
                      className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5 text-[14px] text-gray-800 outline-none focus:border-blue-400 focus:bg-white transition-colors appearance-none"
                    >
                      <option value="her">Hər həftə</option>
                      <option value="ust">Üst həftə</option>
                      <option value="alt">Alt həftə</option>
                    </select>
                  </Field>
                  <Field label="Fənn">
                    <input
                      value={l.subject}
                      onChange={(e) => update(l.id, "subject", e.target.value)}
                      className="field-input"
                    />
                  </Field>
                  <Field label="Növü">
                    <select
                      value={l.type}
                      onChange={(e) => update(l.id, "type", e.target.value as ClassType)}
                      className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5 text-[14px] text-gray-800 outline-none focus:border-blue-400 focus:bg-white transition-colors appearance-none"
                    >
                      <option>Mühazirə</option>
                      <option>Seminar</option>
                    </select>
                  </Field>
                  <Field label="Müəllim">
                    <input
                      value={l.teacher}
                      onChange={(e) => update(l.id, "teacher", e.target.value)}
                      className="field-input"
                    />
                  </Field>
                  <Field label="Otaq">
                    <input
                      value={l.room}
                      onChange={(e) => update(l.id, "room", e.target.value)}
                      className="field-input"
                      placeholder="Boş qoya bilərsiniz"
                    />
                  </Field>
                  <button
                    onClick={() => removeLesson(l.id)}
                    className="w-full py-2.5 rounded-xl bg-red-50 text-red-500 font-semibold text-[14px] active:bg-red-100 transition-colors mt-1"
                  >
                    Sil
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>

        <div className="px-4 pb-8">
          <button
            onClick={addLesson}
            className="w-full py-3.5 rounded-2xl border-2 border-dashed border-blue-200 text-blue-500 font-semibold text-[15px] flex items-center justify-center gap-2 active:bg-blue-50 transition-colors mt-2"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
            </svg>
            Yeni dərs əlavə et
          </button>
        </div>
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-[12px] font-semibold text-gray-500 uppercase tracking-wide">{label}</label>
      {children}
    </div>
  );
}

// ── Main App ────────────────────────────────────────────────────────
type Tab = "alt" | "ust" | "her";

export default function App() {
  const [activeTab, setActiveTab] = useState<Tab>("ust");
  const [lessons, setLessons] = useState<Lesson[]>(initialLessons);
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [showManagement, setShowManagement] = useState(false);
  const [copyrightClicks, setCopyrightClicks] = useState(0);

  function handleCopyrightClick() {
    const next = copyrightClicks + 1;
    setCopyrightClicks(next);
    if (next >= 3) {
      setCopyrightClicks(0);
      setShowPasswordModal(true);
    }
  }

  const filteredLessons = lessons.filter(
    (l) => l.week === activeTab || l.week === "her"
  );
  const grouped = groupByDay(filteredLessons);

  const tabs: { key: Tab; label: string }[] = [
    { key: "ust", label: "Üst həftə" },
    { key: "alt", label: "Alt həftə" },
    { key: "her", label: "Bütün" },
  ];

  return (
    <div className="min-h-screen bg-gray-50" style={{ fontFamily: "-apple-system, BlinkMacSystemFont, 'SF Pro Display', 'Segoe UI', Helvetica, Arial, sans-serif" }}>
      {/* Status bar spacer */}
      <div className="h-safe-top" />

      {/* Header */}
      <div
        className="bg-white/90 backdrop-blur-xl sticky top-0 z-30 border-b border-gray-100"
        style={{ paddingTop: "env(safe-area-inset-top, 44px)" }}
      >
        <div className="px-5 pt-3 pb-1">
          <p className="text-[12px] font-semibold text-blue-600 tracking-widest uppercase">M416a1 Qrupu</p>
          <h1 className="text-[28px] font-bold text-gray-900 leading-tight mt-0.5">Dərs Cədvəli</h1>
          <p className="text-[13px] text-gray-400 mb-3">Alt və Üst həftə bölgüsü ilə</p>

          {/* Tabs */}
          <div className="flex gap-1 bg-gray-100 rounded-xl p-1">
            {tabs.map((tab) => (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                className={`flex-1 py-2 rounded-lg text-[13px] font-semibold transition-all duration-200 ${
                  activeTab === tab.key
                    ? "bg-white text-gray-900 shadow-sm"
                    : "text-gray-500"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
        <div className="h-3" />
      </div>

      {/* Content */}
      <div className="px-4 pt-4 pb-28 flex flex-col gap-5">
        {DAY_ORDER.map((day) => {
          const dayLessons = grouped[day];
          if (!dayLessons || dayLessons.length === 0) return null;
          return (
            <section key={day}>
              <h2 className="text-[11px] font-bold text-gray-400 uppercase tracking-widest mb-2.5 px-1">{day}</h2>
              <div className="flex flex-col gap-2">
                {dayLessons
                  .sort((a, b) => a.time.localeCompare(b.time))
                  .map((lesson) => (
                    <LessonCard key={lesson.id} lesson={lesson} />
                  ))}
              </div>
            </section>
          );
        })}
      </div>

      {/* Footer */}
      <div
        className="fixed bottom-0 left-0 right-0 bg-white/80 backdrop-blur-xl border-t border-gray-100 text-center pb-safe"
        style={{ paddingBottom: "env(safe-area-inset-bottom, 16px)" }}
      >
        <button
          onClick={handleCopyrightClick}
          className="w-full py-3 text-[12px] text-gray-400 select-none active:text-gray-600 transition-colors"
        >
          © 2024 M416a1 · ADNSU · Bütün hüquqlar qorunur
        </button>
      </div>

      {/* Password Modal */}
      {showPasswordModal && (
        <PasswordModal
          onSuccess={() => { setShowPasswordModal(false); setShowManagement(true); }}
          onClose={() => setShowPasswordModal(false)}
        />
      )}

      {/* Management Panel */}
      {showManagement && (
        <ManagementPanel
          lessons={lessons}
          onSave={(updated) => setLessons(updated)}
          onClose={() => setShowManagement(false)}
        />
      )}
    </div>
  );
}
