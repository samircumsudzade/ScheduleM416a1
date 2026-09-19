import { useState } from "react";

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
  { id: "5", day: "Cümə axşamı", time: "19:00 – 20:20", week: "ust", subject: "Tullantı sularının emalı və təkrar istifadəsi", type: "Seminar", teacher: "Şirinova Nəcibə", room: "3-508" },
  { id: "6", day: "Cümə axşamı", time: "19:00 – 20:20", week: "alt", subject: "Bərk sənaye tullantıları", type: "Seminar", teacher: "Mirzəyeva Gülnaz", room: "3-512" },
  { id: "7", day: "Cümə axşamı", time: "20:30 – 21:50", week: "alt", subject: "Rektifikasiya və adsorbsiya prosesləri", type: "Seminar", teacher: "Eyvazova Şükufə", room: "3-508" },
  { id: "8", day: "Cümə", time: "19:00 – 20:20", week: "her", subject: "RME1 – Tədqiqat metodları", type: "Mühazirə", teacher: "Əliyeva Həcər", room: "4-508" },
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

// ── Current-week detection ─────────────────────────────────────────
// Reference: Monday 14 Sep 2026 = start of üst həftə (index 0).
// Each subsequent Monday flips the parity.
const UST_REF = new Date("2026-09-14T00:00:00");

function getCurrentWeek(): "ust" | "alt" {
  const now = new Date();
  const msPerWeek = 7 * 24 * 60 * 60 * 1000;
  const weekIndex = Math.floor((now.getTime() - UST_REF.getTime()) / msPerWeek);
  return weekIndex % 2 === 0 ? "ust" : "alt";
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

// ── Current Week Banner ───────────────────────────────────────────
function CurrentWeekBanner({ compact = false }: { compact?: boolean }) {
  const week = getCurrentWeek();
  const isUst = week === "ust";
  const label = isUst ? "Üst həftə" : "Alt həftə";
  const bg = isUst ? "rgba(255,159,10,0.10)" : "rgba(88,86,214,0.09)";
  const color = isUst ? "#b25000" : "#5856d6";
  const dot = isUst ? "#f0a500" : "#5856d6";

  if (compact) {
    return (
      <div
        className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold"
        style={{ background: bg, color }}
      >
        <span className="w-1.5 h-1.5 rounded-full flex-shrink-0" style={{ background: dot }} />
        Bu həftə: {label}
      </div>
    );
  }

  return (
    <div
      className="flex items-center gap-2 px-3 py-2 rounded-xl text-[13px] font-medium"
      style={{ background: bg, color }}
    >
      <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: dot }} />
      <span>
        <span className="font-semibold">Bu həftə:</span> {label}
      </span>
    </div>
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

      {/* Current week indicator — pinned to sidebar bottom */}
      <div className="px-4 py-4" style={{ borderTop: "1px solid rgba(0,0,0,0.07)" }}>
        <CurrentWeekBanner />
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
  const lessons = INITIAL_LESSONS;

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
          <div className="flex items-start justify-between mb-3">
            <div>
              <h1 className="text-[24px] font-bold" style={{ color: "#1d1d1f" }}>Dərs Cədvəli</h1>
              <p className="text-[13px]" style={{ color: "#6e6e73" }}>M416a1 · AZTU</p>
            </div>
            <div className="mt-1">
              <CurrentWeekBanner compact />
            </div>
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
          <div className="flex flex-col items-end gap-2 mb-2">
            <CurrentWeekBanner compact />
            <span className="text-[14px]" style={{ color: "#aeaeb2" }}>{filtered.length} dərs</span>
          </div>
        </div>

        {/* Scrollable content */}
        <div className="px-4 md:px-8 pt-4 pb-4">
          {scheduleContent}
        </div>

        {/* Copyright footer — inline, not fixed */}
        <div className="flex justify-center items-center py-6 px-4 md:px-8">
          <span className="text-[11px] select-none text-center" style={{ color: "#aeaeb2" }}>
            © 2026 AZTU M416a1 · Samir Jumshudzada
          </span>
        </div>
      </div>
    </div>
  );
}
