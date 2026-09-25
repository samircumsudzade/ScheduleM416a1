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
  { id: "7", day: "Cümə axşamı", time: "20:30 – 21:50", week: "ust", subject: "Rektifikasiya və adsorbsiya prosesləri", type: "Seminar", teacher: "Eyvazova Şükufə", room: "4-120" },
  { id: "8", day: "Cümə", time: "19:00 – 20:20", week: "her", subject: "RME1 – Tədqiqat metodları", type: "Mühazirə", teacher: "Əliyeva Həcər", room: "4-508" },
];

const TABS: { key: WeekFilter; label: string }[] = [
  { key: "butun", label: "Bütün" },
  { key: "ust", label: "Üst həftə" },
  { key: "alt", label: "Alt həftə" },
];

type ViewMode = "list" | "calendar";

const DAY_META: { name: string; short: string; offset: number }[] = [
  { name: "Bazar ertəsi", short: "B.e", offset: 0 },
  { name: "Çərşənbə axşamı", short: "Ç.a", offset: 1 },
  { name: "Çərşənbə", short: "Çər", offset: 2 },
  { name: "Cümə axşamı", short: "C.a", offset: 3 },
  { name: "Cümə", short: "Cüm", offset: 4 },
  { name: "Şənbə", short: "Şən", offset: 5 },
  { name: "Bazar", short: "Baz", offset: 6 },
];

const CAL_START = 18 * 60 + 30;
const CAL_END = 22 * 60;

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
  0: "Bazar",
  1: "Bazar ertəsi",
  2: "Çərşənbə axşamı",
  3: "Çərşənbə",
  4: "Cümə axşamı",
  5: "Cümə",
  6: "Şənbə",
};

function filterLessons(lessons: Lesson[], tab: WeekFilter): Lesson[] {
  if (tab === "butun") return lessons;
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

const UST_REF = new Date("2026-09-14T00:00:00");

function getCurrentWeek(): "ust" | "alt" {
  const now = new Date();
  const msPerWeek = 7 * 24 * 60 * 60 * 1000;
  const weekIndex = Math.floor((now.getTime() - UST_REF.getTime()) / msPerWeek);
  return weekIndex % 2 === 0 ? "ust" : "alt";
}

// ── Next class detection ───────────────────────────────────────────
function getNextClass(lessons: Lesson[]): { lesson: Lesson; isToday: boolean; dayName: string } | null {
  const now = new Date();
  const todayJS = now.getDay();
  const nowMin = now.getHours() * 60 + now.getMinutes();

  for (let offset = 0; offset < 7; offset++) {
    const jsDay = (todayJS + offset) % 7;
    const azDay = AZ_DAY_BY_JS[jsDay];
    if (!azDay) continue;

    const dayLessons = lessons
      .filter((l) => l.day === azDay)
      .sort((a, b) => parseRange(a.time).start - parseRange(b.time).start);

    if (dayLessons.length === 0) continue;

    const upcoming =
      offset === 0
        ? dayLessons.filter((l) => parseRange(l.time).end > nowMin)
        : dayLessons;

    if (upcoming.length > 0) {
      return { lesson: upcoming[0], isToday: offset === 0, dayName: azDay };
    }
  }

  return null;
}

// ── Badges ────────────────────────────────────────────────────────
function TypeBadge({ type }: { type: ClassType }) {
  return (
    <span
      className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold tracking-wide"
      style={
        type === "Mühazirə"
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
      className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-semibold"
      style={
        week === "ust"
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

// ── Next Class Banner ─────────────────────────────────────────────
function NextClassBanner({ lessons }: { lessons: Lesson[] }) {
  const next = getNextClass(lessons);
  if (!next) return null;

  const { lesson, isToday, dayName } = next;
  const { start } = parseRange(lesson.time);
  const isLecture = lesson.type === "Mühazirə";
  const accentColor = isLecture ? "#0071e3" : "#248a3d";
  const accentBg = isLecture ? "rgba(0,113,227,0.07)" : "rgba(52,199,89,0.08)";
  const borderColor = isLecture ? "rgba(0,113,227,0.25)" : "rgba(52,199,89,0.3)";

  return (
    <div
      className="rounded-2xl p-4 mb-5 fade-up"
      style={{
        background: accentBg,
        border: `1px solid ${borderColor}`,
      }}
    >
      <div className="flex items-center gap-2 mb-2.5">
        <span
          className="w-1.5 h-1.5 rounded-full flex-none animate-pulse-dot"
          style={{ background: accentColor }}
        />
        <span className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: accentColor }}>
          {isToday ? "Bu gün növbəti dərs" : `${dayName} — növbəti dərs`}
        </span>
      </div>
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <p className="text-[15px] font-semibold leading-snug" style={{ color: "#1d1d1f" }}>
            {lesson.subject}
          </p>
          <div className="flex items-center gap-2 mt-1.5 flex-wrap">
            <span className="text-[13px] font-bold" style={{ color: accentColor }}>
              {fmtMin(start)}
            </span>
            <span className="text-[13px]" style={{ color: "#6e6e73" }}>{lesson.teacher}</span>
          </div>
        </div>
        <div className="flex flex-col items-end gap-1.5 flex-shrink-0">
          <span
            className="text-[13px] font-mono font-semibold px-2.5 py-1 rounded-lg"
            style={{ background: "rgba(0,0,0,0.06)", color: "#1d1d1f" }}
          >
            {lesson.room}
          </span>
          <TypeBadge type={lesson.type} />
        </div>
      </div>
    </div>
  );
}

// ── Lesson Card — time-column layout ─────────────────────────────
function LessonCard({ lesson, delay = 0 }: { lesson: Lesson; delay?: number }) {
  const { start } = parseRange(lesson.time);
  const isLecture = lesson.type === "Mühazirə";
  const timeColor = isLecture ? "#0071e3" : "#248a3d";

  return (
    <div
      className="apple-card px-4 py-3.5 fade-up flex items-start gap-4"
      style={{ animationDelay: `${delay}ms` }}
    >
      {/* Time column */}
      <div className="flex-none w-[46px] pt-0.5">
        <div className="text-[15px] font-bold tabular-nums" style={{ color: timeColor, letterSpacing: "-0.3px" }}>
          {fmtMin(start)}
        </div>
        <div className="text-[11px] font-medium mt-0.5" style={{ color: "#aeaeb2" }}>
          {lesson.time.split("–")[1]?.trim()}
        </div>
      </div>

      {/* Divider */}
      <div className="w-px self-stretch flex-none mt-0.5" style={{ background: "rgba(0,0,0,0.07)" }} />

      {/* Info */}
      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between gap-2">
          <p className="text-[14px] font-semibold leading-snug flex-1" style={{ color: "#1d1d1f" }}>
            {lesson.subject}
          </p>
          {lesson.room && (
            <span
              className="text-[11px] font-mono font-semibold px-2 py-0.5 rounded-md flex-none mt-0.5"
              style={{ background: "rgba(0,0,0,0.05)", color: "#6e6e73" }}
            >
              {lesson.room}
            </span>
          )}
        </div>
        <div className="flex items-center gap-1.5 mt-1.5 flex-wrap">
          <TypeBadge type={lesson.type} />
          <WeekPill week={lesson.week} />
          <span className="text-[12px]" style={{ color: "#aeaeb2" }}>·</span>
          <span className="text-[12px]" style={{ color: "#6e6e73" }}>{lesson.teacher}</span>
        </div>
      </div>
    </div>
  );
}

// ── View Toggle ───────────────────────────────────────────────────
function ViewToggle({ view, setView }: { view: ViewMode; setView: (v: ViewMode) => void }) {
  const items: { key: ViewMode; label: string; icon: React.ReactNode }[] = [
    {
      key: "list",
      label: "Siyahı",
      icon: (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <line x1="8" y1="6" x2="21" y2="6" /><line x1="8" y1="12" x2="21" y2="12" /><line x1="8" y1="18" x2="21" y2="18" />
          <line x1="3" y1="6" x2="3.01" y2="6" /><line x1="3" y1="12" x2="3.01" y2="12" /><line x1="3" y1="18" x2="3.01" y2="18" />
        </svg>
      ),
    },
    {
      key: "calendar",
      label: "Təqvim",
      icon: (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="3" y="4" width="18" height="18" rx="2" /><line x1="16" y1="2" x2="16" y2="6" /><line x1="8" y1="2" x2="8" y2="6" /><line x1="3" y1="10" x2="21" y2="10" />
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

// ── Calendar (Google-style time-grid) ─────────────────────────────
function CalendarView({ lessons, tab }: { lessons: Lesson[]; tab: WeekFilter }) {
  const { monday, isCurrent } = getDisplayWeek(tab);
  const span = CAL_END - CAL_START;

  const scrollRef = useRef<HTMLDivElement>(null);
  const [gridHeight, setGridHeight] = useState(560);

  useLayoutEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const measure = () => setGridHeight(Math.max(el.clientHeight - 46, span * 1.9));
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [span]);

  const pxPerMin = gridHeight / span;

  const hourMarks: number[] = [];
  for (let m = Math.ceil(CAL_START / 60) * 60; m <= CAL_END; m += 60) hourMarks.push(m);

  const now = new Date();
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const todayName = AZ_DAY_BY_JS[now.getDay()];
  const showNow = isCurrent && nowMin >= CAL_START && nowMin <= CAL_END;

  return (
    <div ref={scrollRef} className="h-full overflow-auto no-scrollbar" style={{ background: "#fff" }}>
      <div className="cal-grid" style={{ gridTemplateRows: `auto ${gridHeight}px` }}>
        <div className="cal-corner" />
        {DAY_META.map((d) => {
          const date = new Date(monday.getTime() + d.offset * 86400000);
          const isToday = isCurrent && d.name === todayName;
          return (
            <div key={`h-${d.name}`} className="cal-colhead flex flex-col items-center justify-center py-2 px-0.5">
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
        <div className="cal-gutter relative">
          {hourMarks.map((m) => (
            <div key={m} className="absolute right-1.5 text-[10px] font-medium" style={{ top: (m - CAL_START) * pxPerMin - 6, color: "#aeaeb2" }}>
              {fmtMin(m)}
            </div>
          ))}
        </div>
        {DAY_META.map((d) => {
          const placed = layoutDay(lessons.filter((l) => l.day === d.name));
          const isToday = isCurrent && d.name === todayName;
          return (
            <div key={d.name} className="cal-col relative" style={{ background: isToday ? "rgba(0,113,227,0.03)" : undefined }}>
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
        <div className="px-3 mb-6">
          <h2 className="text-[22px] font-bold" style={{ color: "#1d1d1f" }}>M416a1</h2>
          <p className="text-[13px]" style={{ color: "#6e6e73" }}>AZTU · Dərs Cədvəli</p>
        </div>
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
      <div className="px-4 py-4" style={{ borderTop: "1px solid rgba(0,0,0,0.07)" }}>
        <CurrentWeekBanner />
      </div>
    </aside>
  );
}

// ── Empty state ───────────────────────────────────────────────────
function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center py-16 px-8 text-center">
      <div
        className="w-12 h-12 rounded-2xl flex items-center justify-center mb-4"
        style={{ background: "rgba(0,0,0,0.05)" }}
      >
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#aeaeb2" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
          <rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>
        </svg>
      </div>
      <p className="text-[15px] font-semibold" style={{ color: "#6e6e73" }}>Bu həftə dərs yoxdur</p>
      <p className="text-[13px] mt-1" style={{ color: "#aeaeb2" }}>Seçilmiş həftə filtrinə görə cədvəl boşdur</p>
    </div>
  );
}

// ── Day section header ────────────────────────────────────────────
function DayHeader({ day, count }: { day: string; count: number }) {
  return (
    <div className="flex items-center gap-3 mb-3">
      <h2 className="text-[13px] font-semibold" style={{ color: "#6e6e73" }}>{day}</h2>
      <div className="flex-1 h-px" style={{ background: "rgba(0,0,0,0.07)" }} />
      <span className="text-[11px] font-medium" style={{ color: "#aeaeb2" }}>{count} dərs</span>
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
  const hasLessons = filtered.length > 0;
  let cardDelay = 0;

  // Show next-class banner only for current-relevant tabs
  const currentWeek = getCurrentWeek();
  const showNextClass = activeTab === "butun" || activeTab === currentWeek;

  const listContent = (
    <div>
      {showNextClass && <NextClassBanner lessons={filtered} />}
      {!hasLessons ? (
        <EmptyState />
      ) : (
        DAY_ORDER.map((day) => {
          const dayLessons = grouped[day];
          if (!dayLessons || dayLessons.length === 0) return null;
          const sorted = dayLessons.slice().sort((a, b) => a.time.localeCompare(b.time));
          return (
            <section key={day} className="mb-6">
              <DayHeader day={day} count={sorted.length} />
              <div className="flex flex-col gap-2">
                {sorted.map((l) => {
                  const d = cardDelay;
                  cardDelay += 40;
                  return <LessonCard key={l.id} lesson={l} delay={d} />;
                })}
              </div>
            </section>
          );
        })
      )}
    </div>
  );

  const isCal = view === "calendar";

  return (
    <div style={{ minHeight: "100dvh", background: "#f5f5f7" }}>
      <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} />

      <div
        className="main-area"
        style={isCal ? { height: "100dvh", display: "flex", flexDirection: "column", overflow: "hidden" } : undefined}
      >
        {/* Mobile sticky header */}
        <header
          className="mobile-only flex-none sticky top-0 z-30"
          style={{
            background: "rgba(245,245,247,0.94)",
            backdropFilter: "blur(24px)",
            borderBottom: "1px solid rgba(0,0,0,0.08)",
          }}
        >
          {/* Title row */}
          <div className="flex items-center justify-between px-4 pt-12 pb-2">
            <div>
              <h1 className="text-[20px] font-bold leading-tight" style={{ color: "#1d1d1f" }}>Dərs Cədvəli</h1>
              <p className="text-[12px]" style={{ color: "#aeaeb2" }}>M416a1 · AZTU</p>
            </div>
            <CurrentWeekBanner compact />
          </div>
          {/* Tabs + view toggle */}
          <div className="flex items-center gap-2 px-4 pb-3">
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
            <ViewToggle view={view} setView={setView} />
          </div>
        </header>

        {/* Desktop page header */}
        <div className="desktop-only flex-none px-8 pt-12 pb-4 flex items-end justify-between">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-widest mb-1" style={{ color: "#aeaeb2" }}>
              {activeTab === "butun" ? "Bütün dərslər" : activeTab === "ust" ? "Üst həftə" : "Alt həftə"}
            </p>
            <h1 className="text-[32px] font-bold" style={{ color: "#1d1d1f" }}>
              {activeTab === "butun" ? "Tam Cədvəl" : activeTab === "ust" ? "Üst Həftə" : "Alt Həftə"}
            </h1>
          </div>
          <div className="flex flex-col items-end gap-2 mb-1">
            <ViewToggle view={view} setView={setView} />
            {hasLessons && (
              <span className="text-[13px]" style={{ color: "#aeaeb2" }}>{filtered.length} dərs</span>
            )}
          </div>
        </div>

        {isCal ? (
          <div className="flex-1 min-h-0">
            <CalendarView lessons={filtered} tab={activeTab} />
          </div>
        ) : (
          <>
            <div className="px-4 md:px-8 pt-4 pb-4">{listContent}</div>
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
