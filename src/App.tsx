import { useState, useEffect, useRef } from "react";

// ── Types ──────────────────────────────────────────────────────────
type WeekFilter = "butun" | "ust" | "alt";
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

const TABS: { key: WeekFilter; label: string }[] = [
  { key: "butun", label: "Bütün" },
  { key: "ust", label: "Üst həftə" },
  { key: "alt", label: "Alt həftə" },
];

function filterLessons(lessons: Lesson[], tab: WeekFilter): Lesson[] {
  if (tab === "butun") return lessons; // show everything
  return lessons.filter((l) => l.week === tab || l.week === "her");
}

function groupByDay(lessons: Lesson[]): Record<string, Lesson[]> {
  const map: Record<string, Lesson[]> = {};
  for (const d of DAY_ORDER) map[d] = [];
  for (const l of lessons) {
    if (map[l.day]) map[l.day].push(l);
  }
  return map;
}

// ── Badges ────────────────────────────────────────────────────────
function TypeBadge({ type }: { type: ClassType }) {
  return (
    <span
      className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold tracking-wide"
      style={type === "Mühazirə"
        ? { background: "rgba(0,113,227,0.09)", color: "#0071e3" }
        : { background: "rgba(52,199,89,0.1)", color: "#248a3d" }
      }
    >
      {type}
    </span>
  );
}

function WeekPill({ week }: { week: LessonWeek }) {
  if (week === "her") return null;
  return (
    <span
      className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-semibold"
      style={week === "ust"
        ? { background: "rgba(255,159,10,0.1)", color: "#b25000" }
        : { background: "rgba(88,86,214,0.09)", color: "#5856d6" }
      }
    >
      {week === "ust" ? "Üst" : "Alt"}
    </span>
  );
}

// ── Lesson Card ───────────────────────────────────────────────────
function LessonCard({ lesson, delay = 0 }: { lesson: Lesson; delay?: number }) {
  return (
    <div
      className="apple-card p-4 fade-up"
      style={{ animationDelay: `${delay}ms` }}
    >
      <div className="flex items-start justify-between gap-3 mb-2">
        <h3 className="text-[15px] font-semibold leading-snug flex-1" style={{ color: "#1d1d1f" }}>
          {lesson.subject}
        </h3>
        <div className="flex items-center gap-1.5 flex-shrink-0 mt-0.5">
          <WeekPill week={lesson.week} />
          <TypeBadge type={lesson.type} />
        </div>
      </div>

      <div
        className="flex items-center justify-between pt-2.5 mt-2.5"
        style={{ borderTop: "1px solid rgba(0,0,0,0.06)" }}
      >
        <div className="flex items-center gap-3">
          <span className="text-[13px] font-semibold" style={{ color: "#1d1d1f" }}>
            {lesson.time}
          </span>
          <span className="text-[13px]" style={{ color: "#6e6e73" }}>
            {lesson.teacher}
          </span>
        </div>
        {lesson.room && (
          <span
            className="text-[12px] font-mono font-medium px-2 py-0.5 rounded-md"
            style={{ background: "rgba(0,0,0,0.05)", color: "#6e6e73" }}
          >
            {lesson.room}
          </span>
        )}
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
      setTimeout(() => setShake(false), 500);
      setPw("");
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4" onClick={onClose}>
      <div className="absolute inset-0" style={{ background: "rgba(0,0,0,0.35)", backdropFilter: "blur(8px)" }} />
      <div
        className={`relative w-full max-w-sm rounded-3xl overflow-hidden ${shake ? "animate-shake" : ""}`}
        style={{ background: "#fff", boxShadow: "0 20px 60px rgba(0,0,0,0.2)" }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-7">
          <div className="w-14 h-14 rounded-2xl flex items-center justify-center mx-auto mb-5" style={{ background: "#0071e3" }}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>
            </svg>
          </div>
          <h2 className="text-[20px] font-bold text-center mb-1" style={{ color: "#1d1d1f" }}>Giriş tələb olunur</h2>
          <p className="text-[14px] text-center mb-5" style={{ color: "#6e6e73" }}>Administrator şifrəsini daxil edin</p>

          <input
            autoFocus
            type="password"
            value={pw}
            onChange={(e) => { setPw(e.target.value); setError(false); }}
            onKeyDown={(e) => e.key === "Enter" && attempt()}
            placeholder="Şifrə"
            className={`field-input mb-2 ${error ? "!border-red-400" : ""}`}
            style={error ? { boxShadow: "0 0 0 3px rgba(255,59,48,0.2)" } : {}}
          />
          {error && (
            <p className="text-[12px] text-red-500 text-center mb-3">Şifrə yanlışdır. Yenidən cəhd edin.</p>
          )}

          <div className="flex gap-2 mt-4">
            <button onClick={onClose} className="btn-ghost flex-1 text-center justify-center">Ləğv et</button>
            <button onClick={attempt} className="btn-apple flex-1 justify-center">Daxil ol</button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Field Component ───────────────────────────────────────────────
function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: "#aeaeb2" }}>{label}</label>
      {children}
    </div>
  );
}

// ── Management Panel ──────────────────────────────────────────────
function ManagementPanel({ lessons, onSave, onClose }: {
  lessons: Lesson[];
  onSave: (ls: Lesson[]) => void;
  onClose: () => void;
}) {
  const [draft, setDraft] = useState<Lesson[]>(JSON.parse(JSON.stringify(lessons)));
  const [expandedId, setExpandedId] = useState<string | null>(null);

  function update(id: string, field: keyof Lesson, val: string) {
    setDraft((p) => p.map((l) => l.id === id ? { ...l, [field]: val } : l));
  }

  function addLesson() {
    const n: Lesson = { id: Date.now().toString(), day: "Çərşənbə axşamı", time: "19:00 – 20:20", week: "her", subject: "Yeni fənn", type: "Mühazirə", teacher: "", room: "" };
    setDraft((p) => [...p, n]);
    setExpandedId(n.id);
  }

  return (
    <div className="fixed inset-0 z-40 flex flex-col" style={{ background: "#f5f5f7" }}>
      {/* Header */}
      <div className="flex-shrink-0 px-5 pt-14 pb-4 flex items-center justify-between" style={{ background: "rgba(245,245,247,0.9)", backdropFilter: "blur(20px)", borderBottom: "1px solid rgba(0,0,0,0.08)" }}>
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-widest mb-0.5" style={{ color: "#0071e3" }}>İdarəetmə</p>
          <h1 className="text-[22px] font-bold" style={{ color: "#1d1d1f" }}>Cədvəl Redaktəsi</h1>
        </div>
        <div className="flex gap-2">
          <button onClick={onClose} className="btn-ghost">Ləğv et</button>
          <button onClick={() => { onSave(draft); onClose(); }} className="btn-apple">Saxla</button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-4 pt-4">
        <div className="max-w-2xl mx-auto flex flex-col gap-2 pb-12">
          {draft.map((l, i) => (
            <div
              key={l.id}
              className="fade-up overflow-hidden"
              style={{
                animationDelay: `${i * 25}ms`,
                background: "#fff",
                borderRadius: 16,
                border: expandedId === l.id ? "1px solid #0071e3" : "1px solid rgba(0,0,0,0.08)",
                boxShadow: expandedId === l.id ? "0 0 0 3px rgba(0,113,227,0.12)" : "0 1px 6px rgba(0,0,0,0.06)",
              }}
            >
              <button
                className="w-full text-left px-4 py-3.5"
                onClick={() => setExpandedId(expandedId === l.id ? null : l.id)}
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <p className="text-[14px] font-semibold truncate" style={{ color: "#1d1d1f" }}>{l.subject}</p>
                    <p className="text-[12px] mt-0.5" style={{ color: "#6e6e73" }}>{l.day} · {l.time} · {l.teacher || "—"}</p>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <TypeBadge type={l.type} />
                    <svg
                      className={`w-4 h-4 transition-transform duration-200 ${expandedId === l.id ? "rotate-180" : ""}`}
                      style={{ color: "#aeaeb2" }}
                      viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"
                    >
                      <polyline points="6 9 12 15 18 9"/>
                    </svg>
                  </div>
                </div>
              </button>

              {expandedId === l.id && (
                <div className="px-4 pb-4 space-y-3" style={{ borderTop: "1px solid rgba(0,0,0,0.06)" }}>
                  <div className="pt-3 grid grid-cols-1 sm:grid-cols-2 gap-3">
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
                    onClick={() => { setDraft((p) => p.filter((x) => x.id !== l.id)); setExpandedId(null); }}
                    className="w-full py-2.5 rounded-xl text-[13px] font-semibold text-red-500 transition-colors hover:bg-red-50 active:bg-red-100"
                    style={{ border: "1px solid rgba(255,59,48,0.2)" }}
                  >
                    Sil
                  </button>
                </div>
              )}
            </div>
          ))}

          <button
            onClick={addLesson}
            className="w-full py-4 rounded-2xl text-[14px] font-semibold flex items-center justify-center gap-2 transition-colors hover:bg-blue-50"
            style={{ border: "2px dashed rgba(0,113,227,0.3)", color: "#0071e3" }}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
            </svg>
            Yeni dərs əlavə et
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Desktop Sidebar ───────────────────────────────────────────────
function Sidebar({ activeTab, setActiveTab }: { activeTab: WeekFilter; setActiveTab: (t: WeekFilter) => void }) {
  const tabIcons: Record<WeekFilter, React.ReactNode> = {
    butun: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>
      </svg>
    ),
    ust: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <polyline points="17 11 12 6 7 11"/><polyline points="17 18 12 13 7 18"/>
      </svg>
    ),
    alt: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <polyline points="7 13 12 18 17 13"/><polyline points="7 6 12 11 17 6"/>
      </svg>
    ),
  };

  return (
    <aside
      className="desktop-only fixed top-0 left-0 bottom-0 w-[240px] flex flex-col z-30"
      style={{ background: "rgba(245,245,247,0.92)", backdropFilter: "blur(20px)", borderRight: "1px solid rgba(0,0,0,0.08)" }}
    >
      <div className="flex-1 overflow-y-auto px-3 pt-16 pb-6">
        {/* Title */}
        <div className="px-3 mb-6">
          <h2 className="text-[22px] font-bold" style={{ color: "#1d1d1f" }}>M416a1</h2>
          <p className="text-[13px]" style={{ color: "#6e6e73" }}>AZTU · Dərs Cədvəli</p>
        </div>

        {/* Nav */}
        <div className="space-y-0.5">
          <p className="text-[11px] font-semibold uppercase tracking-wider px-3 mb-2" style={{ color: "#aeaeb2" }}>Həftə görünüşü</p>
          {TABS.map((t) => (
            <button
              key={t.key}
              onClick={() => setActiveTab(t.key)}
              className={`side-item ${activeTab === t.key ? "active" : ""}`}
            >
              {tabIcons[t.key]}
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Footer */}
      <div className="px-3 pb-6 pt-4" style={{ borderTop: "1px solid rgba(0,0,0,0.07)" }}>
        <p className="text-[11px] leading-relaxed px-3" style={{ color: "#aeaeb2" }}>
          © 2026 AZTU M416a1<br />
          Samir Jumshudzada<br />
          Bütün hüquqlar qorunur
        </p>
      </div>
    </aside>
  );
}

// ── Stats Row ─────────────────────────────────────────────────────
function StatsRow({ lessons }: { lessons: Lesson[] }) {
  const lectures = lessons.filter((l) => l.type === "Mühazirə").length;
  const seminars = lessons.filter((l) => l.type === "Seminar").length;
  const days = new Set(lessons.map((l) => l.day)).size;

  return (
    <div className="grid grid-cols-3 gap-3 mb-6">
      {[
        { label: "Dərs", value: lessons.length },
        { label: "Mühazirə", value: lectures },
        { label: "Seminar", value: seminars },
        // { label: "Günlər", value: days },
      ].map((s) => (
        <div key={s.label} className="apple-card p-4 text-center">
          <div className="text-[28px] font-bold" style={{ color: "#1d1d1f" }}>{s.value}</div>
          <div className="text-[12px] font-medium mt-0.5" style={{ color: "#6e6e73" }}>{s.label}</div>
        </div>
      ))}
    </div>
  );
}

// ── Main App ──────────────────────────────────────────────────────
export default function App() {
  const [activeTab, setActiveTab] = useState<WeekFilter>("butun");
  const [lessons, setLessons] = useState<Lesson[]>(INITIAL_LESSONS);
  const [showPwModal, setShowPwModal] = useState(false);
  const [showMgmt, setShowMgmt] = useState(false);
  const tapCount = useRef(0);
  const tapTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  function handleCopyrightClick() {
    tapCount.current += 1;
    if (tapTimer.current) clearTimeout(tapTimer.current);
    if (tapCount.current >= 5) {
      tapCount.current = 0;
      setShowPwModal(true);
    } else {
      tapTimer.current = setTimeout(() => { tapCount.current = 0; }, 1800);
    }
  }

  useEffect(() => () => { if (tapTimer.current) clearTimeout(tapTimer.current); }, []);

  const filtered = filterLessons(lessons, activeTab);
  const grouped = groupByDay(filtered);
  let cardDelay = 0;

  const scheduleContent = (
    <div>
      <StatsRow lessons={filtered} />
      {DAY_ORDER.map((day) => {
        const dayLessons = grouped[day];
        if (!dayLessons || dayLessons.length === 0) return null;
        return (
          <section key={day} className="mb-7">
            <div className="flex items-center gap-3 mb-3">
              <h2 className="text-[12px] font-semibold uppercase tracking-widest" style={{ color: "#aeaeb2" }}>{day}</h2>
              <div className="flex-1 h-px" style={{ background: "rgba(0,0,0,0.07)" }} />
            </div>
            <div className="flex flex-col gap-2">
              {dayLessons
                .slice()
                .sort((a, b) => a.time.localeCompare(b.time))
                .map((l) => {
                  const d = cardDelay;
                  cardDelay += 50;
                  return <LessonCard key={l.id} lesson={l} delay={d} />;
                })}
            </div>
          </section>
        );
      })}
    </div>
  );

  return (
    <div style={{ minHeight: "100dvh", background: "#f5f5f7" }}>
      {/* Desktop Sidebar */}
      <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} />

      {/* Main area */}
      <div className="main-area">
        {/* Mobile sticky header */}
        <header
          className="mobile-only sticky top-0 z-30 px-4 pt-12 pb-3"
          style={{ background: "rgba(245,245,247,0.92)", backdropFilter: "blur(20px)", borderBottom: "1px solid rgba(0,0,0,0.08)" }}
        >
          <div className="mb-3">
            <h1 className="text-[24px] font-bold" style={{ color: "#1d1d1f" }}>Dərs Cədvəli</h1>
            <p className="text-[13px]" style={{ color: "#6e6e73" }}>M416a1 · AZTU</p>
          </div>
          {/* Segmented control */}
          <div className="seg-wrap w-full">
            {TABS.map((t) => (
              <button
                key={t.key}
                onClick={() => setActiveTab(t.key)}
                className={`seg-btn flex-1 ${activeTab === t.key ? "active" : ""}`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </header>

        {/* Desktop page header */}
        <div className="desktop-only px-8 pt-12 pb-2 flex items-end justify-between">
          <div>
            <p className="text-[12px] font-semibold uppercase tracking-widest mb-1" style={{ color: "#aeaeb2" }}>
              {activeTab === "butun" ? "Bütün dərslər" : activeTab === "ust" ? "Üst həftə" : "Alt həftə"}
            </p>
            <h1 className="text-[34px] font-bold" style={{ color: "#1d1d1f" }}>
              {activeTab === "butun" ? "Tam Cədvəl" : activeTab === "ust" ? "Üst Həftə" : "Alt Həftə"}
            </h1>
          </div>
          <span className="text-[14px] mb-2" style={{ color: "#aeaeb2" }}>{filtered.length} dərs</span>
        </div>

        {/* Scrollable content */}
        <div className="px-4 md:px-8 pt-4 pb-24 md:pb-12">
          {scheduleContent}
        </div>

        {/* Mobile bottom bar with copyright */}
        <div
          className="mobile-only fixed bottom-0 left-0 right-0 flex justify-center items-center py-3"
          style={{ background: "rgba(245,245,247,0.92)", backdropFilter: "blur(20px)", borderTop: "1px solid rgba(0,0,0,0.08)" }}
        >
          <button
            onClick={handleCopyrightClick}
            className="text-[11px] select-none transition-colors"
            style={{ color: "#aeaeb2" }}
          >
            © 2026 AZTU M416a1 · Samir Jumshudzada · Bütün hüquqlar qorunur
          </button>
        </div>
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
