import { useLayoutEffect, useRef, useState } from "react";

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

type ViewMode = "list" | "calendar";

// Day metadata for the calendar grid (offset from Monday)
const DAY_META: { name: string; short: string; offset: number }[] = [
  { name: "Bazar ertəsi", short: "B.e", offset: 0 },
  { name: "Çərşənbə axşamı", short: "Ç.a", offset: 1 },
  { name: "Çərşənbə", short: "Çər", offset: 2 },
  { name: "Cümə axşamı", short: "C.a", offset: 3 },
  { name: "Cümə", short: "Cüm", offset: 4 },
];

// Calendar time-grid bounds
const CAL_START = 18 * 60 + 30; // 18:30
const CAL_END = 22 * 60; // 22:00

function toMin(t: string): number {
  const [h, m] = t.trim().split(":").map(Number);
  return h * 60 + m;
}

function parseRange(time: string): { start: number; end: number } {
  const [a, b] = time.split("–").map((s) => s.trim());
  return { start: toMin(a), end: b ? toMin(b) : toMin(a) + 80 };
}

function fmtMin(m: number): string {
  const h = Math.floor(m / 60);
  const mm = m % 60;
  return `${h}:${mm.toString().padStart(2, "0")}`;
}

// Column-packing layout for overlapping events within a single day.
interface Placed extends Lesson {
  start: number;
  end: number;
  col: number;
  cols: number;
}

function layoutDay(lessons: Lesson[]): Placed[] {
  const events = lessons
    .map((l) => ({ ...l, ...parseRange(l.time), col: 0, cols: 1 } as Placed))
    .sort((a, b) => a.start - b.start || a.end - b.end);

  const result: Placed[] = [];
  let cluster: Placed[] = [];
  let clusterEnd = -1;

  const flush = () => {
    const colEnds: number[] = [];
    for (const ev of cluster) {
      let placed = false;
      for (let i = 0; i < colEnds.length; i++) {
        if (colEnds[i] <= ev.start) {
          ev.col = i;
          colEnds[i] = ev.end;
          placed = true;
          break;
        }
      }
      if (!placed) {
        ev.col = colEnds.length;
        colEnds.push(ev.end);
      }
    }
    for (const ev of cluster) ev.cols = colEnds.length;
    result.push(...cluster);
    cluster = [];
  };

  for (const ev of events) {
    if (cluster.length && ev.start >= clusterEnd) {
      flush();
      clusterEnd = -1;
    }
    cluster.push(ev);
    clusterEnd = Math.max(clusterEnd, ev.end);
  }
  flush();
  return result;
}

// Which Monday and which week is being displayed
function getDisplayWeek(tab: WeekFilter): { monday: Date; week: "ust" | "alt"; isCurrent: boolean } {
  const now = new Date();
  const msWeek = 7 * 24 * 60 * 60 * 1000;
  const idx = Math.floor((now.getTime() - UST_REF.getTime()) / msWeek);
  const currentMonday = new Date(UST_REF.getTime() + idx * msWeek);
  const currentWeek: "ust" | "alt" = idx % 2 === 0 ? "ust" : "alt";

  if (tab === "butun" || tab === currentWeek) {
    return { monday: currentMonday, week: currentWeek, isCurrent: true };
  }
  return { monday: new Date(currentMonday.getTime() + msWeek), week: tab, isCurrent: false };
}

const AZ_DAY_BY_JS: Record<number, string> = {
  1: "Bazar ertəsi",
  2: "Çərşənbə axşamı",
  3: "Çərşənbə",
  4: "Cümə axşamı",
  5: "Cümə",
};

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

// ── View Toggle (icon-only List / Calendar) ───────────────────────
function ViewToggle({ view, setView }: { view: ViewMode; setView: (v: ViewMode) => void }) {
  const items: { key: ViewMode; label: string; icon: React.ReactNode }[] = [
    {
      key: "list",
      label: "Siyahı",
      icon: (
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <line x1="8" y1="6" x2="21" y2="6" /><line x1="8" y1="12" x2="21" y2="12" /><line x1="8" y1="18" x2="21" y2="18" />
          <line x1="3" y1="6" x2="3.01" y2="6" /><line x1="3" y1="12" x2="3.01" y2="12" /><line x1="3" y1="18" x2="3.01" y2="18" />
        </svg>
      ),
    },
    {
      key: "calendar",
      label: "Təqvim",
      icon: (
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="3" y="4" width="18" height="18" rx="2" /><line x1="16" y1="2" x2="16" y2="6" /><line x1="8" y1="2" x2="8" y2="6" /><line x1="3" y1="10" x2="21" y2="10" /><line x1="9" y1="14" x2="9" y2="18" /><line x1="15" y1="14" x2="15" y2="18" />
        </svg>
      ),
    },
  ];
  return (
    <div className="seg-wrap">
      {items.map((it) => (
        <button
          key={it.key}
          onClick={() => setView(it.key)}
          className={`seg-btn seg-icon ${view === it.key ? "active" : ""}`}
          aria-label={it.label}
          aria-pressed={view === it.key}
          title={it.label}
        >
          {it.icon}
        </button>
      ))}
    </div>
  );
}

// ── Calendar (full-bleed, Google-style time-grid week view) ───────
function CalendarView({ lessons, tab }: { lessons: Lesson[]; tab: WeekFilter }) {
  const { monday, isCurrent } = getDisplayWeek(tab);
  const span = CAL_END - CAL_START;

  const scrollRef = useRef<HTMLDivElement>(null);
  const [gridHeight, setGridHeight] = useState(560);

  // Fill the available viewport height, but never collapse below a legible density.
  useLayoutEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const measure = () => setGridHeight(Math.max(el.clientHeight, span * 1.9));
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [span]);

  const pxPerMin = gridHeight / span;
  const gridCols = `44px repeat(${DAY_META.length}, minmax(0, 1fr))`;

  const hourMarks: number[] = [];
  for (let m = Math.ceil(CAL_START / 60) * 60; m <= CAL_END; m += 60) hourMarks.push(m);

  const now = new Date();
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const todayName = AZ_DAY_BY_JS[now.getDay()];
  const showNow = isCurrent && nowMin >= CAL_START && nowMin <= CAL_END;

  return (
    <div className="flex flex-col h-full" style={{ background: "#fff" }}>
      {/* Sticky day header (aligned to the body grid) */}
      <div
        className="grid flex-none"
        style={{
          gridTemplateColumns: gridCols,
          borderBottom: "1px solid rgba(0,0,0,0.09)",
          background: "rgba(255,255,255,0.9)",
          backdropFilter: "blur(20px)",
        }}
      >
        <div />
        {DAY_META.map((d) => {
          const date = new Date(monday.getTime() + d.offset * 86400000);
          const isToday = isCurrent && d.name === todayName;
          return (
            <div key={d.name} className="flex flex-col items-center justify-center py-2 px-0.5" style={{ borderLeft: "1px solid rgba(0,0,0,0.05)" }}>
              <span className="text-[10px] md:text-[11px] font-semibold uppercase tracking-wide" style={{ color: isToday ? "#0071e3" : "#aeaeb2" }}>
                {d.short}
              </span>
              <span
                className="mt-0.5 inline-flex items-center justify-center text-[14px] md:text-[15px] font-bold"
                style={isToday ? { width: 26, height: 26, borderRadius: 999, background: "#0071e3", color: "#fff" } : { color: "#1d1d1f" }}
              >
                {date.getDate()}
              </span>
            </div>
          );
        })}
      </div>

      {/* Scrollable time grid */}
      <div ref={scrollRef} className="flex-1 min-h-0 overflow-y-auto">
        <div className="grid" style={{ gridTemplateColumns: gridCols, height: gridHeight }}>
          {/* Time gutter */}
          <div className="relative">
            {hourMarks.map((m) => (
              <div key={m} className="absolute right-1.5 text-[10px] font-medium" style={{ top: (m - CAL_START) * pxPerMin - 6, color: "#aeaeb2" }}>
                {fmtMin(m)}
              </div>
            ))}
          </div>

          {/* Day columns */}
          {DAY_META.map((d) => {
            const placed = layoutDay(lessons.filter((l) => l.day === d.name));
            const isToday = isCurrent && d.name === todayName;
            return (
              <div key={d.name} className="relative" style={{ borderLeft: "1px solid rgba(0,0,0,0.05)", background: isToday ? "rgba(0,113,227,0.03)" : undefined }}>
                {hourMarks.map((m) => (
                  <div key={m} className="absolute left-0 right-0" style={{ top: (m - CAL_START) * pxPerMin, borderTop: "1px solid rgba(0,0,0,0.05)" }} />
                ))}

                {showNow && isToday && (
                  <div className="absolute left-0 right-0 z-20" style={{ top: (nowMin - CAL_START) * pxPerMin }}>
                    <div className="absolute" style={{ left: -3, top: -3.5, width: 7, height: 7, borderRadius: 999, background: "#ff3b30" }} />
                    <div style={{ borderTop: "1.5px solid #ff3b30" }} />
                  </div>
                )}

                {placed.map((ev) => {
                  const isLecture = ev.type === "Mühazirə";
                  const accent = isLecture ? "#0071e3" : "#248a3d";
                  const bg = isLecture ? "rgba(0,113,227,0.10)" : "rgba(52,199,89,0.12)";
                  const gapPct = 2;
                  const widthPct = (100 - gapPct * (ev.cols + 1)) / ev.cols;
                  const leftPct = gapPct + ev.col * (widthPct + gapPct);
                  const h = (ev.end - ev.start) * pxPerMin - 3;
                  return (
                    <div
                      key={ev.id}
                      className="absolute rounded-[7px] overflow-hidden fade-up"
                      style={{
                        top: (ev.start - CAL_START) * pxPerMin + 1.5,
                        height: h,
                        left: `${leftPct}%`,
                        width: `${widthPct}%`,
                        background: bg,
                        borderLeft: `3px solid ${accent}`,
                        padding: "4px 5px",
                      }}
                      title={`${ev.subject} · ${ev.teacher} · ${ev.room}`}
                    >
                      <div className="flex items-center gap-1">
                        <span className="text-[9px] md:text-[10px] font-semibold truncate" style={{ color: accent }}>
                          {ev.time}
                        </span>
                        {ev.week !== "her" && (
                          <span className="text-[9px] font-bold flex-none" style={{ color: ev.week === "ust" ? "#b25000" : "#5856d6" }}>
                            {ev.week === "ust" ? "Ü" : "A"}
                          </span>
                        )}
                      </div>
                      <p className="text-[10px] md:text-[11px] font-semibold leading-tight line-clamp-3 mt-0.5" style={{ color: "#1d1d1f" }}>
                        {ev.subject}
                      </p>
                      {h > 64 && (
                        <p className="text-[10px] mt-0.5 leading-tight truncate" style={{ color: "#6e6e73" }}>
                          {ev.room}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            );
          })}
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
  const [view, setView] = useState<ViewMode>("list");
  const lessons = INITIAL_LESSONS;

  const filtered = filterLessons(lessons, activeTab);
  const grouped = groupByDay(filtered);
  let cardDelay = 0;

  const listContent = (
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

  const isCal = view === "calendar";

  return (
    <div style={{ minHeight: "100dvh", background: "#f5f5f7" }}>
      {/* Desktop Sidebar */}
      <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} />

      {/* Main area */}
      <div
        className="main-area"
        style={isCal ? { height: "100dvh", display: "flex", flexDirection: "column", overflow: "hidden" } : undefined}
      >
        {/* Mobile sticky header */}
        <header
          className="mobile-only flex-none sticky top-0 z-30 px-4 pt-12 pb-3"
          style={{ background: "rgba(245,245,247,0.92)", backdropFilter: "blur(20px)", borderBottom: "1px solid rgba(0,0,0,0.08)" }}
        >
          <div className="flex items-start justify-between mb-3">
            <div>
              <h1 className="text-[24px] font-bold" style={{ color: "#1d1d1f" }}>Dərs Cədvəli</h1>
              <p className="text-[13px]" style={{ color: "#6e6e73" }}>M416a1 · AZTU</p>
            </div>
            <ViewToggle view={view} setView={setView} />
          </div>
          {/* Week filter + current-week pill */}
          <div className="flex items-center gap-2">
            <div className="seg-wrap flex-1">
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
          </div>
          <div className="flex justify-center mt-2">
            <CurrentWeekBanner compact />
          </div>
        </header>

        {/* Desktop page header */}
        <div className="desktop-only flex-none px-8 pt-12 pb-3 flex items-end justify-between">
          <div>
            <p className="text-[12px] font-semibold uppercase tracking-widest mb-1" style={{ color: "#aeaeb2" }}>
              {activeTab === "butun" ? "Bütün dərslər" : activeTab === "ust" ? "Üst həftə" : "Alt həftə"}
            </p>
            <h1 className="text-[34px] font-bold" style={{ color: "#1d1d1f" }}>
              {activeTab === "butun" ? "Tam Cədvəl" : activeTab === "ust" ? "Üst Həftə" : "Alt Həftə"}
            </h1>
          </div>
          <div className="flex flex-col items-end gap-2 mb-2">
            <ViewToggle view={view} setView={setView} />
            <div className="flex items-center gap-3">
              <CurrentWeekBanner compact />
              <span className="text-[14px]" style={{ color: "#aeaeb2" }}>{filtered.length} dərs</span>
            </div>
          </div>
        </div>

        {isCal ? (
          /* Full-bleed calendar fills the remaining height */
          <div className="flex-1 min-h-0">
            <CalendarView lessons={filtered} tab={activeTab} />
          </div>
        ) : (
          <>
            {/* Scrollable content */}
            <div className="px-4 md:px-8 pt-4 pb-4">{listContent}</div>

            {/* Copyright footer — inline, not fixed */}
            <div className="flex justify-center items-center py-6 px-4 md:px-8">
              <span className="text-[11px] select-none text-center" style={{ color: "#aeaeb2" }}>
                © 2026 AZTU M416a1 · Samir Jumshudzada
              </span>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
