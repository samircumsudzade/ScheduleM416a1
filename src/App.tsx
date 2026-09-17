import { useState, useEffect } from "react";

// ── Types ──────────────────────────────────────────────────────────
type WeekFilter = "ust" | "alt" | "her";
type ClassType = "Mühazirə" | "Seminar";
type LessonWeek = "her" | "ust" | "alt";

interface Lesson {
  id: string;
  day: string;
  time: string;
  week: LessonWeek;
  subject: string;
  type: ClassType;
  teacher: string;
  room: string;
}

// ── Data ───────────────────────────────────────────────────────────
const DAY_ORDER = ["Çərşənbə axşamı", "Çərşənbə", "Cümə axşamı", "Cümə"];

const INITIAL_LESSONS: Lesson[] = [
  { id: "1", day: "Çərşənbə axşamı", time: "19:00 – 20:20", week: "her", subject: "Tullantı sularının emalı və təkrar istifadəsi", type: "Mühazirə", teacher: "Şirinova Nəcibə", room: "4-512" },
  { id: "2", day: "Çərşənbə axşamı", time: "20:30 – 21:50", week: "her", subject: "Rektifikasiya və adsorbsiya prosesləri", type: "Mühazirə", teacher: "Eyvazova Şükufə", room: "3-508" },
  { id: "3", day: "Çərşənbə", time: "19:00 – 20:20", week: "her", subject: "Bərk sənaye tullantıları", type: "Mühazirə", teacher: "Mirzəyeva Gülnaz", room: "4-508" },
  { id: "4", day: "Çərşənbə", time: "20:30 – 21:50", week: "her", subject: "Praktikum: Mühəndis hesablama və simulyasiya (MATLAB/Python)", type: "Seminar", teacher: "Əbilova Ülviyyə", room: "3-508" },
  { id: "5", day: "Cümə axşamı", time: "19:00 – 20:20", week: "ust", subject: "Tullantı sularının emalı və təkrar istifadəsi", type: "Seminar", teacher: "Şirinova Nəcibə", room: "" },
  { id: "6", day: "Cümə axşamı", time: "19:00 – 20:20", week: "alt", subject: "Bərk sənaye tullantıları", type: "Seminar", teacher: "Mirzəyeva Gülnaz", room: "" },
  { id: "7", day: "Cümə axşamı", time: "20:30 – 21:50", week: "alt", subject: "Rektifikasiya və adsorbsiya prosesləri", type: "Seminar", teacher: "Eyvazova Şükufə", room: "" },
  { id: "8", day: "Cümə", time: "20:30 – 21:50", week: "her", subject: "RME1 – Tədqiqat metodları", type: "Mühazirə", teacher: "Əliyeva Həcər", room: "" },
];

// ── Helpers ────────────────────────────────────────────────────────
function filterLessons(lessons: Lesson[], tab: WeekFilter): Lesson[] {
  if (tab === "her") return lessons;
  return lessons.filter((l) => l.week === tab || l.week === "her");
}

function groupByDay(lessons: Lesson[]): Record<string, Lesson[]> {
  const map: Record<string, Lesson[]> = {};
  for (const day of DAY_ORDER) map[day] = [];
  for (const l of lessons) {
    if (map[l.day]) map[l.day].push(l);
    else map[l.day] = [l];
  }
  return map;
}

// ── Icons ─────────────────────────────────────────────────────────
const ClockIcon = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>
  </svg>
);
const PersonIcon = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>
  </svg>
);
const RoomIcon = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/>
  </svg>
);
const LockIcon = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>
  </svg>
);
const PlusIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
  </svg>
);
const ChevronIcon = ({ open }: { open: boolean }) => (
  <svg className={`w-4 h-4 transition-transform duration-300 ${open ? "rotate-180" : ""}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="6 9 12 15 18 9"/>
  </svg>
);
const CalendarIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>
  </svg>
);
const TrashIcon = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4h6v2"/>
  </svg>
);

// ── Type Badge ────────────────────────────────────────────────────
function TypeBadge({ type }: { type: ClassType }) {
  const isLecture = type === "Mühazirə";
  return (
    <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-700 tracking-wide ${
      isLecture
        ? "bg-blue-500/15 text-blue-300 border border-blue-500/25"
        : "bg-emerald-500/15 text-emerald-300 border border-emerald-500/25"
    }`}>
      {type}
    </span>
  );
}

// ── Week Badge ────────────────────────────────────────────────────
function WeekBadge({ week }: { week: LessonWeek }) {
  if (week === "her")
    return <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-600 bg-white/8 text-white/40 border border-white/10">Hər həftə</span>;
  if (week === "ust")
    return <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-600 bg-amber-400/12 text-amber-300 border border-amber-400/20">Üst həftə</span>;
  return <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-600 bg-violet-400/12 text-violet-300 border border-violet-400/20">Alt həftə</span>;
}

// ── Lesson Card ───────────────────────────────────────────────────
function LessonCard({ lesson, delay = 0 }: { lesson: Lesson; delay?: number }) {
  const isLecture = lesson.type === "Mühazirə";
  return (
    <div
      className="glass-card rounded-2xl overflow-hidden fade-up"
      style={{ animationDelay: `${delay}ms` }}
    >
      {/* Color accent strip */}
      <div className={`h-0.5 w-full ${isLecture ? "bg-gradient-to-r from-blue-500 to-indigo-500" : "bg-gradient-to-r from-emerald-500 to-teal-400"}`} />

      <div className="p-4">
        <div className="flex items-start justify-between gap-3 mb-3">
          <p className="text-[15px] font-600 text-white/90 leading-snug flex-1">{lesson.subject}</p>
          <TypeBadge type={lesson.type} />
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[12px] text-white/45">
          <span className="flex items-center gap-1.5 text-white/70 font-600">
            <ClockIcon />
            {lesson.time}
          </span>
          <WeekBadge week={lesson.week} />
        </div>

        <div className="mt-3 pt-3 border-t border-white/6 flex items-center justify-between">
          <span className="flex items-center gap-1.5 text-[12px] text-white/50">
            <PersonIcon />
            <span className="text-white/70 font-500">{lesson.teacher}</span>
          </span>
          {lesson.room ? (
            <span className="flex items-center gap-1 text-[11px] font-600 font-mono bg-white/8 text-white/60 border border-white/10 px-2 py-0.5 rounded-md">
              <RoomIcon />
              {lesson.room}
            </span>
          ) : (
            <span className="text-[11px] text-white/20 italic">—</span>
          )}
        </div>
      </div>
    </div>
  );
}

// ── Password Modal ────────────────────────────────────────────────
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
      setTimeout(() => setShake(false), 600);
      setPw("");
    }
  }

  return (
    <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-4" onClick={onClose}>
      <div className="absolute inset-0 bg-black/50 backdrop-blur-md" />
      <div
        className={`relative w-full max-w-sm rounded-3xl overflow-hidden ${shake ? "animate-shake" : ""}`}
        style={{ background: "rgba(15, 20, 40, 0.85)", backdropFilter: "blur(48px)", border: "1px solid rgba(255,255,255,0.12)" }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top gradient */}
        <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/25 to-transparent" />

        <div className="p-7 flex flex-col items-center gap-5">
          <div className="w-16 h-16 rounded-2xl flex items-center justify-center shadow-lg" style={{ background: "linear-gradient(135deg, #3b82f6, #6366f1)", boxShadow: "0 8px 32px rgba(99,102,241,0.5)" }}>
            <LockIcon />
          </div>

          <div className="text-center">
            <h2 className="text-[20px] font-700 text-white">Giriş tələb olunur</h2>
            <p className="text-[13px] text-white/45 mt-1 leading-relaxed">İdarəetmə panelinə daxil olmaq üçün<br />administrator şifrəsini daxil edin</p>
          </div>

          <div className="w-full space-y-2">
            <input
              autoFocus
              type="password"
              value={pw}
              onChange={(e) => { setPw(e.target.value); setError(false); }}
              onKeyDown={(e) => e.key === "Enter" && attempt()}
              placeholder="Şifrə"
              className={`field-input ${error ? "!border-red-500/50 !bg-red-500/10 !text-red-300" : ""}`}
            />
            {error && (
              <p className="text-[12px] text-red-400 font-500 text-center">Şifrə yanlışdır. Yenidən cəhd edin.</p>
            )}
          </div>

          <div className="flex gap-3 w-full">
            <button
              onClick={onClose}
              className="flex-1 py-3 rounded-2xl text-[14px] font-600 text-white/60 transition-all active:scale-95"
              style={{ background: "rgba(255,255,255,0.07)", border: "1px solid rgba(255,255,255,0.1)" }}
            >
              Ləğv et
            </button>
            <button onClick={attempt} className="flex-1 py-3 rounded-2xl text-[14px] font-600 btn-primary">
              Daxil ol
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Field ─────────────────────────────────────────────────────────
function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-[11px] font-700 text-white/35 uppercase tracking-widest">{label}</label>
      {children}
    </div>
  );
}

// ── Management Panel ──────────────────────────────────────────────
function ManagementPanel({ lessons, onSave, onClose }: {
  lessons: Lesson[];
  onSave: (lessons: Lesson[]) => void;
  onClose: () => void;
}) {
  const [draft, setDraft] = useState<Lesson[]>(JSON.parse(JSON.stringify(lessons)));
  const [editingId, setEditingId] = useState<string | null>(null);

  function update(id: string, field: keyof Lesson, value: string) {
    setDraft((prev) => prev.map((l) => l.id === id ? { ...l, [field]: value } : l));
  }

  function addLesson() {
    const n: Lesson = { id: Date.now().toString(), day: "Çərşənbə axşamı", time: "19:00 – 20:20", week: "her", subject: "Yeni fənn", type: "Mühazirə", teacher: "", room: "" };
    setDraft((p) => [...p, n]);
    setEditingId(n.id);
  }

  function removeLesson(id: string) {
    setDraft((p) => p.filter((l) => l.id !== id));
    if (editingId === id) setEditingId(null);
  }

  return (
    <div className="fixed inset-0 z-[90] flex flex-col" style={{ background: "#060b18" }}>
      <div className="aurora-bg" />

      {/* Header */}
      <div className="relative z-10 glass-header px-5 pt-16 pb-4 flex items-center justify-between flex-shrink-0">
        <div>
          <p className="text-[11px] font-700 text-blue-400 tracking-widest uppercase mb-0.5">Administrator</p>
          <h1 className="text-[24px] font-800 text-white">Cədvəl İdarəetməsi</h1>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => { onSave(draft); onClose(); }}
            className="px-4 py-2.5 rounded-2xl text-[13px] font-700 btn-primary"
          >
            Saxla
          </button>
          <button
            onClick={onClose}
            className="px-4 py-2.5 rounded-2xl text-[13px] font-600 text-white/60 transition-all active:scale-95"
            style={{ background: "rgba(255,255,255,0.07)", border: "1px solid rgba(255,255,255,0.1)" }}
          >
            Bağla
          </button>
        </div>
      </div>

      {/* Lesson list */}
      <div className="relative z-10 flex-1 overflow-y-auto px-4 pt-4">
        <div className="max-w-2xl mx-auto flex flex-col gap-2 pb-6">
          {draft.map((l, i) => (
            <div
              key={l.id}
              className="rounded-2xl overflow-hidden transition-all fade-up"
              style={{
                animationDelay: `${i * 30}ms`,
                background: editingId === l.id ? "rgba(59,130,246,0.1)" : "rgba(255,255,255,0.06)",
                border: editingId === l.id ? "1px solid rgba(59,130,246,0.4)" : "1px solid rgba(255,255,255,0.09)",
              }}
            >
              <button
                className="w-full text-left p-4"
                onClick={() => setEditingId(editingId === l.id ? null : l.id)}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <p className="text-[14px] font-600 text-white/85 leading-snug truncate">{l.subject}</p>
                    <p className="text-[12px] text-white/35 mt-0.5">{l.day} · {l.time}</p>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <WeekBadge week={l.week} />
                    <span className="text-white/30">
                      <ChevronIcon open={editingId === l.id} />
                    </span>
                  </div>
                </div>
              </button>

              {editingId === l.id && (
                <div className="px-4 pb-4 space-y-3 border-t border-white/6 pt-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <Field label="Gün">
                      <select value={l.day} onChange={(e) => update(l.id, "day", e.target.value)} className="field-input">
                        {DAY_ORDER.map((d) => <option key={d}>{d}</option>)}
                      </select>
                    </Field>
                    <Field label="Saat">
                      <input value={l.time} onChange={(e) => update(l.id, "time", e.target.value)} className="field-input" />
                    </Field>
                    <Field label="Həftə">
                      <select value={l.week} onChange={(e) => update(l.id, "week", e.target.value as LessonWeek)} className="field-input">
                        <option value="her">Hər həftə</option>
                        <option value="ust">Üst həftə</option>
                        <option value="alt">Alt həftə</option>
                      </select>
                    </Field>
                    <Field label="Növü">
                      <select value={l.type} onChange={(e) => update(l.id, "type", e.target.value as ClassType)} className="field-input">
                        <option>Mühazirə</option>
                        <option>Seminar</option>
                      </select>
                    </Field>
                  </div>
                  <Field label="Fənn">
                    <input value={l.subject} onChange={(e) => update(l.id, "subject", e.target.value)} className="field-input" />
                  </Field>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <Field label="Müəllim">
                      <input value={l.teacher} onChange={(e) => update(l.id, "teacher", e.target.value)} className="field-input" />
                    </Field>
                    <Field label="Otaq">
                      <input value={l.room} onChange={(e) => update(l.id, "room", e.target.value)} className="field-input" placeholder="—" />
                    </Field>
                  </div>
                  <button
                    onClick={() => removeLesson(l.id)}
                    className="w-full py-2.5 rounded-xl text-[13px] font-600 flex items-center justify-center gap-2 text-red-400 transition-all active:scale-95"
                    style={{ background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.2)" }}
                  >
                    <TrashIcon /> Sil
                  </button>
                </div>
              )}
            </div>
          ))}

          <button
            onClick={addLesson}
            className="w-full py-4 rounded-2xl text-[14px] font-600 text-blue-400 flex items-center justify-center gap-2 transition-all active:scale-98 mt-2"
            style={{ border: "2px dashed rgba(59,130,246,0.3)", background: "rgba(59,130,246,0.04)" }}
          >
            <PlusIcon /> Yeni dərs əlavə et
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Sidebar Nav Item ──────────────────────────────────────────────
function SideNavItem({ label, active, onClick }: { label: string; active: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="w-full text-left px-4 py-3 rounded-2xl text-[14px] font-600 transition-all duration-200"
      style={active
        ? { background: "rgba(59,130,246,0.18)", color: "rgba(255,255,255,0.95)", border: "1px solid rgba(59,130,246,0.3)" }
        : { color: "rgba(255,255,255,0.45)", border: "1px solid transparent" }
      }
    >
      {label}
    </button>
  );
}

// ── Stats Bar ─────────────────────────────────────────────────────
function StatsBar({ lessons }: { lessons: Lesson[] }) {
  const lectures = lessons.filter((l) => l.type === "Mühazirə").length;
  const seminars = lessons.filter((l) => l.type === "Seminar").length;
  return (
    <div className="grid grid-cols-3 gap-3 mb-6">
      {[
        { label: "Ümumi", value: lessons.length, color: "text-white/90" },
        { label: "Mühazirə", value: lectures, color: "text-blue-300" },
        { label: "Seminar", value: seminars, color: "text-emerald-300" },
      ].map((s) => (
        <div key={s.label} className="glass-card rounded-2xl p-3 text-center">
          <div className={`text-[22px] font-800 ${s.color}`}>{s.value}</div>
          <div className="text-[11px] text-white/35 font-500 mt-0.5">{s.label}</div>
        </div>
      ))}
    </div>
  );
}

// ── Main App ──────────────────────────────────────────────────────
const TABS: { key: WeekFilter; label: string }[] = [
  { key: "ust", label: "Üst həftə" },
  { key: "alt", label: "Alt həftə" },
  { key: "her", label: "Bütün" },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<WeekFilter>("ust");
  const [lessons, setLessons] = useState<Lesson[]>(INITIAL_LESSONS);
  const [showPwModal, setShowPwModal] = useState(false);
  const [showMgmt, setShowMgmt] = useState(false);
  const [tapCount, setTapCount] = useState(0);
  const [tapTimer, setTapTimer] = useState<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => { if (tapTimer) clearTimeout(tapTimer); };
  }, [tapTimer]);

  function handleCopyrightClick() {
    const next = tapCount + 1;
    setTapCount(next);
    if (tapTimer) clearTimeout(tapTimer);
    if (next >= 5) {
      setTapCount(0);
      setShowPwModal(true);
    } else {
      const t = setTimeout(() => setTapCount(0), 1500);
      setTapTimer(t);
    }
  }

  const filtered = filterLessons(lessons, activeTab);
  const grouped = groupByDay(filtered);
  let cardDelay = 0;

  const scheduleContent = (
    <>
      <StatsBar lessons={filtered} />
      {DAY_ORDER.map((day) => {
        const dayLessons = grouped[day];
        if (!dayLessons || dayLessons.length === 0) return null;
        return (
          <section key={day} className="mb-6">
            <div className="flex items-center gap-3 mb-3">
              <span className="text-[10px] font-800 text-white/30 uppercase tracking-[0.15em]">{day}</span>
              <div className="flex-1 h-px bg-white/6" />
              <span className="text-[10px] font-600 text-white/20">{dayLessons.length} dərs</span>
            </div>
            <div className="flex flex-col gap-2">
              {dayLessons
                .slice()
                .sort((a, b) => a.time.localeCompare(b.time))
                .map((l) => {
                  const delay = cardDelay;
                  cardDelay += 60;
                  return <LessonCard key={l.id} lesson={l} delay={delay} />;
                })}
            </div>
          </section>
        );
      })}
    </>
  );

  return (
    <div style={{ background: "#060b18", minHeight: "100dvh" }}>
      <div className="aurora-bg" />

      <div className="app-layout relative z-10">
        {/* ── Desktop Sidebar ── */}
        <aside className="sidebar glass-sidebar">
          <div className="p-6 flex flex-col h-full">
            {/* Logo */}
            <div className="mb-8 mt-6">
              <div className="flex items-center gap-3 mb-1">
                <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: "linear-gradient(135deg,#3b82f6,#6366f1)", boxShadow: "0 4px 16px rgba(99,102,241,0.4)" }}>
                  <CalendarIcon />
                </div>
                <div>
                  <p className="text-[15px] font-800 text-white leading-none">M416a1</p>
                  <p className="text-[11px] text-white/35 font-500">AZTU · 2025–2026</p>
                </div>
              </div>
            </div>

            {/* Group info */}
            <div className="rounded-2xl p-4 mb-6" style={{ background: "rgba(59,130,246,0.08)", border: "1px solid rgba(59,130,246,0.18)" }}>
              <p className="text-[11px] text-blue-400 font-700 uppercase tracking-widest mb-2">Qrup haqqında</p>
              <p className="text-[13px] text-white/70 font-500 leading-relaxed">Alt və Üst həftə bölgüsü ilə ümumi dərs cədvəli</p>
            </div>

            {/* Tabs as side nav */}
            <div className="space-y-1 mb-auto">
              <p className="text-[10px] font-700 text-white/25 uppercase tracking-widest mb-2 px-1">Həftə seçimi</p>
              {TABS.map((t) => (
                <SideNavItem key={t.key} label={t.label} active={activeTab === t.key} onClick={() => setActiveTab(t.key)} />
              ))}
            </div>

            {/* Footer */}
            <div className="mt-8">
              <div className="h-px bg-white/6 mb-4" />
              <button
                onClick={handleCopyrightClick}
                className="text-[11px] text-white/20 leading-relaxed text-left w-full font-400 transition-colors hover:text-white/35 select-none"
              >
                © 2026 AZTU M416a1<br />
                Samir Jumshudzada<br />
                Bütün hüquqlar qorunur
              </button>
            </div>
          </div>
        </aside>

        {/* ── Main Content ── */}
        <main className="main-content">
          {/* Mobile Header */}
          <div className="mobile-header glass-header sticky top-0 z-30 flex flex-col px-4 pt-12 pb-3">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-8 h-8 rounded-xl flex items-center justify-center" style={{ background: "linear-gradient(135deg,#3b82f6,#6366f1)", boxShadow: "0 4px 12px rgba(99,102,241,0.4)" }}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>
                </svg>
              </div>
              <div>
                <h1 className="text-[18px] font-800 text-white leading-none">Dərs Cədvəli</h1>
                <p className="text-[11px] text-white/35 font-500">M416a1 · AZTU</p>
              </div>
            </div>

            {/* Mobile segmented control */}
            <div className="seg-control flex">
              {TABS.map((t) => (
                <button
                  key={t.key}
                  onClick={() => setActiveTab(t.key)}
                  className={`seg-btn flex-1 py-2 ${activeTab === t.key ? "active" : ""}`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          {/* Desktop page header */}
          <div className="desktop-only hidden px-8 pt-10 pb-6 flex-col">
            <div className="flex items-end justify-between mb-6">
              <div>
                <p className="text-[12px] font-700 text-blue-400 tracking-widest uppercase mb-1">Dərs Cədvəli</p>
                <h1 className="text-[32px] font-800 text-white leading-none">
                  {activeTab === "ust" ? "Üst həftə" : activeTab === "alt" ? "Alt həftə" : "Bütün dərslər"}
                </h1>
              </div>
              <div className="text-[13px] text-white/30 font-500">
                {filtered.length} dərs
              </div>
            </div>
          </div>

          {/* Scroll container */}
          <div className="main-scroll px-4 md:px-8 pt-4 md:pt-0">
            {scheduleContent}
          </div>

          {/* Mobile bottom copyright */}
          <div className="mobile-header fixed bottom-0 left-0 right-0 z-30 glass-bottom flex flex-col items-center py-2">
            <button
              onClick={handleCopyrightClick}
              className="text-[10px] text-white/18 font-400 select-none active:text-white/30 transition-colors py-1"
            >
              © 2026 AZTU M416a1 · Samir Jumshudzada · Bütün hüquqlar qorunur
            </button>
          </div>
        </main>
      </div>

      {/* Password Modal */}
      {showPwModal && (
        <PasswordModal
          onSuccess={() => { setShowPwModal(false); setShowMgmt(true); }}
          onClose={() => setShowPwModal(false)}
        />
      )}

      {/* Management Panel */}
      {showMgmt && (
        <ManagementPanel
          lessons={lessons}
          onSave={(updated) => setLessons(updated)}
          onClose={() => setShowMgmt(false)}
        />
      )}
    </div>
  );
}
