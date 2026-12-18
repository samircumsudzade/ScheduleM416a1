import { useEffect, useLayoutEffect, useRef, useState } from "react";

// ── Types ──────────────────────────────────────────────────────────
type WeekFilter = "ust" | "alt";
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

const LESSONS: Lesson[] = [
  { id: "1", day: "Çərşənbə axşamı", time: "19:00 – 20:20", week: "her",  subject: "Tullantı sularının emalı və təkrar istifadəsi",             type: "Mühazirə", teacher: "Şirinova Nəcibə",  room: "4-512" },
  { id: "2", day: "Çərşənbə axşamı", time: "20:30 – 21:50", week: "her",  subject: "Rektifikasiya və adsorbsiya prosesləri",                     type: "Mühazirə", teacher: "Eyvazova Şükufə", room: "3-508" },
  { id: "3", day: "Çərşənbə",        time: "19:00 – 20:20", week: "her",  subject: "Bərk sənaye tullantıları",                                   type: "Mühazirə", teacher: "Mirzəyeva Gülnaz", room: "4-508" },
  { id: "4", day: "Çərşənbə",        time: "20:30 – 21:50", week: "her",  subject: "Praktikum: Mühəndis hesablama və simulyasiya (MATLAB/Python)",type: "Seminar",  teacher: "Əbilova Ülviyyə",  room: "3-508" },
  { id: "5", day: "Cümə axşamı",     time: "19:00 – 20:20", week: "ust",  subject: "Tullantı sularının emalı və təkrar istifadəsi",             type: "Seminar",  teacher: "Şirinova Nəcibə",  room: "4-120" },
  { id: "6", day: "Cümə axşamı",     time: "19:00 – 20:20", week: "alt",  subject: "Bərk sənaye tullantıları",                                   type: "Seminar",  teacher: "Mirzəyeva Gülnaz", room: "4-118" },
  { id: "7", day: "Cümə axşamı",     time: "20:30 – 21:50", week: "ust",  subject: "Rektifikasiya və adsorbsiya prosesləri",                     type: "Seminar",  teacher: "Eyvazova Şükufə", room: "4-120" },
  { id: "8", day: "Cümə",            time: "19:00 – 20:20", week: "her",  subject: "RME1 – Tədqiqat metodları",                                  type: "Mühazirə", teacher: "Əliyeva Həcər",    room: "4-508 (online)" },
];

const TABS: { key: WeekFilter; label: string }[] = [
  { key: "ust", label: "Üst həftə" },
  { key: "alt", label: "Alt həftə" },
];

type ViewMode = "list" | "calendar";

// All 7 for desktop, Tue–Fri only for mobile (class days, no empty columns)
const DAY_META_ALL = [
  { name: "Bazar ertəsi",    short: "B.e", offset: 0 },
  { name: "Çərşənbə axşamı", short: "Ç.a", offset: 1 },
  { name: "Çərşənbə",        short: "Çər", offset: 2 },
  { name: "Cümə axşamı",     short: "C.a", offset: 3 },
  { name: "Cümə",            short: "Cüm", offset: 4 },
  { name: "Şənbə",           short: "Şən", offset: 5 },
  { name: "Bazar",           short: "Baz", offset: 6 },
];
const DAY_META_MOBILE = DAY_META_ALL.slice(1, 5); // Tue–Fri only (4 class days)

const CAL_START = 18 * 60 + 30;
const CAL_END   = 22 * 60 + 10;

const UST_REF = new Date("2026-09-14T00:00:00");

const AZ_DAY_BY_JS: Record<number, string> = {
  0: "Bazar", 1: "Bazar ertəsi", 2: "Çərşənbə axşamı",
  3: "Çərşənbə", 4: "Cümə axşamı", 5: "Cümə", 6: "Şənbə",
};

// ── Time utilities ─────────────────────────────────────────────────
function toMin(t: string): number {
  const [h, m] = t.trim().split(":").map(Number);
  return h * 60 + m;
}
function parseRange(time: string): { start: number; end: number } {
  const [a, b] = time.split("–").map((s) => s.trim());
  return { start: toMin(a), end: b ? toMin(b) : toMin(a) + 80 };
}
function fmtMin(m: number): string {
  return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, "0")}`;
}

// ── Week logic ─────────────────────────────────────────────────────
function getCurrentWeek(): "ust" | "alt" {
  const idx = Math.floor((Date.now() - UST_REF.getTime()) / (7 * 864e5));
  return idx % 2 === 0 ? "ust" : "alt";
}

function getDisplayWeek(tab: WeekFilter): { monday: Date; week: "ust" | "alt"; isCurrent: boolean } {
  const idx     = Math.floor((Date.now() - UST_REF.getTime()) / (7 * 864e5));
  const monday  = new Date(UST_REF.getTime() + idx * 7 * 864e5);
  const week: "ust" | "alt" = idx % 2 === 0 ? "ust" : "alt";
  if (tab === week) return { monday, week, isCurrent: true };
  return { monday: new Date(monday.getTime() + 7 * 864e5), week: tab, isCurrent: false };
}

function filterLessons(lessons: Lesson[], tab: WeekFilter): Lesson[] {
  return lessons.filter((l) => l.week === tab || l.week === "her");
}

function groupByDay(lessons: Lesson[]): Record<string, Lesson[]> {
  const map: Record<string, Lesson[]> = {};
  for (const d of DAY_ORDER) map[d] = [];
  for (const l of lessons) if (map[l.day]) map[l.day].push(l);
  return map;
}

// ── Next class ─────────────────────────────────────────────────────
interface NextClassResult {
  lesson: Lesson;
  isToday: boolean;
  isNow: boolean;
  dayName: string;
  startMin: number;
  endMin: number;
}
function getNextClass(lessons: Lesson[]): NextClassResult | null {
  const now     = new Date();
  const todayJS = now.getDay();
  const nowMin  = now.getHours() * 60 + now.getMinutes();

  for (let offset = 0; offset < 7; offset++) {
    const jsDay = (todayJS + offset) % 7;
    const azDay = AZ_DAY_BY_JS[jsDay];
    if (!azDay) continue;
    const dayLessons = lessons
      .filter((l) => l.day === azDay)
      .sort((a, b) => parseRange(a.time).start - parseRange(b.time).start);
    if (!dayLessons.length) continue;
    const upcoming = offset === 0
      ? dayLessons.filter((l) => parseRange(l.time).end > nowMin)
      : dayLessons;
    if (upcoming.length) {
      const l = upcoming[0];
      const { start, end } = parseRange(l.time);
      return { lesson: l, isToday: offset === 0, isNow: offset === 0 && nowMin >= start && nowMin < end, dayName: azDay, startMin: start, endMin: end };
    }
  }
  return null;
}

// ── Hooks ──────────────────────────────────────────────────────────
function useTick(ms: number) {
  const [, set] = useState(0);
  useEffect(() => {
    const id = setInterval(() => set((n) => n + 1), ms);
    return () => clearInterval(id);
  }, [ms]);
}

function useIsMobile() {
  const [mobile, setMobile] = useState(() => window.innerWidth < 768);
  useEffect(() => {
    const ro = () => setMobile(window.innerWidth < 768);
    window.addEventListener("resize", ro);
    return () => window.removeEventListener("resize", ro);
  }, []);
  return mobile;
}

// ── Color helpers ──────────────────────────────────────────────────
const EVENT_TONE = {
  Mühazirə: "bg-atelier-strong border-atelier-hairline",
  Seminar: "bg-atelier-panel border-atelier-hairline",
};

function Badge({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center rounded-full bg-atelier-elevated px-2 py-0.5 text-xs font-semibold text-atelier-ink">{children}</span>
  );
}

function TypeBadge({ type }: { type: ClassType }) {
  return <Badge>{type}</Badge>;
}

function WeekPill({ week }: { week: LessonWeek }) {
  if (week === "her") return null;
  return <Badge>{week === "ust" ? "Üst" : "Alt"}</Badge>;
}

// ── Countdown ─────────────────────────────────────────────────────
function Countdown({ startMin, endMin, isNow }: { startMin: number; endMin: number; isNow: boolean }) {
  useTick(30000);
  const now    = new Date();
  const nowMin = now.getHours() * 60 + now.getMinutes();

  if (isNow) {
    const elapsed  = nowMin - startMin;
    const total    = endMin - startMin;
    const pct      = Math.min(100, Math.round((elapsed / total) * 100));
    const remaining = endMin - nowMin;
    const remStr = remaining <= 0 ? "Bitir" : remaining < 60 ? `${remaining} dəq` : `${Math.floor(remaining/60)}s ${remaining%60}d`;
    return (
      <div className="mt-2">
        <div className="flex items-center justify-between mb-1.5">
          <span className="text-sm font-semibold">
            İndi davam edir
          </span>
          <span className="text-sm text-atelier-body">{remStr} qalır</span>
        </div>
        <div className="h-1 rounded-full overflow-hidden bg-atelier-strong">
          <div
            className="h-full rounded-full progress-stripe"
            style={{ width: `${pct}%`, background: "var(--md-tertiary)", transition: "width 1s ease" }}
          />
        </div>
      </div>
    );
  }

  const diff = startMin - nowMin;
  if (diff <= 0) return null;
  const h = Math.floor(diff / 60);
  const m = diff % 60;
  const label = h > 0 ? `${h} saat ${m} dəqiqə` : `${m} dəqiqə`;

  return (
    <div className="mt-1 flex items-center gap-2 text-sm text-atelier-body">
      <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0">
        <circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>
      </svg>
      <span>{label} qalır</span>
    </div>
  );
}

// ── Next class banner ─────────────────────────────────────────────
function NextClassBanner({ lessons }: { lessons: Lesson[] }) {
  useTick(60000);
  const next = getNextClass(lessons);
  if (!next) return null;
  const { lesson, isToday, isNow, dayName, startMin, endMin } = next;
  return (
    <section aria-label="Növbəti dərs" className="mb-4 grid gap-2 rounded-atelier-frame border border-atelier-hairline bg-atelier-terminal bg-[radial-gradient(ellipse_at_top_right,color-mix(in_srgb,var(--color-atelier-glow)_30%,transparent),transparent_65%)] p-2 text-atelier-ink sm:grid-cols-[minmax(0,1fr)_auto]">
      <div className="min-w-0 rounded-atelier-card border border-atelier-rule bg-atelier-panel p-3">
        <div className="mb-1 inline-flex items-center gap-2 rounded-full bg-atelier-elevated px-2 py-0.5 font-atelier-mono text-xs font-medium uppercase tracking-wide">
          <span aria-hidden="true" className="size-1.5 shrink-0 rounded-full bg-atelier-glow" />
          {isNow ? "İndi davam edir" : isToday ? "Bu gün növbəti" : `${dayName} — növbəti`}
        </div>
        <p className="text-base font-semibold leading-snug">{lesson.subject}</p>
        <p className="mt-0.5 text-sm text-atelier-body">{lesson.teacher} · {lesson.type}</p>
        {isToday && <Countdown startMin={startMin} endMin={endMin} isNow={isNow} />}
      </div>
      <div className="grid grid-cols-2 items-center gap-3 rounded-atelier-card border border-atelier-rule bg-atelier-panel p-3 sm:min-w-52">
        <div>
          <p className="text-sm text-atelier-body">Başlama vaxtı</p>
          <p className="font-atelier-mono text-base font-medium">{fmtMin(startMin)}</p>
        </div>
        <div>
          <p className="text-sm text-atelier-body">Otaq</p>
          <p className="font-atelier-mono text-base font-medium break-words">{lesson.room}</p>
        </div>
      </div>
    </section>
  );
}

// ── Lesson Detail Sheet ───────────────────────────────────────────
function DetailSheet({ lesson, onClose }: { lesson: Lesson | null; onClose: () => void }) {
  const open = lesson !== null;
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!open || !dialog) return;
    const overflow = document.body.style.overflow;
    const trigger = document.activeElement;
    dialog.showModal();
    document.body.style.overflow = "hidden";
    return () => {
      dialog.close();
      document.body.style.overflow = overflow;
      if (trigger instanceof HTMLElement && trigger.isConnected) trigger.focus({ preventScroll: true });
    };
  }, [open]);

  const l = lesson;
  if (!l && !open) return null;

  const { start, end } = l ? parseRange(l.time) : { start: 0, end: 0 };

  const rows = l ? [
    {
      icon: (
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>
        </svg>
      ),
      label: "Vaxt",
      value: l.time,
      mono: true,
    },
    {
      icon: (
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>
        </svg>
      ),
      label: "Müəllim",
      value: l.teacher,
      mono: false,
    },
    {
      icon: (
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/>
        </svg>
      ),
      label: "Otaq",
      value: l.room,
      mono: true,
    },
    {
      icon: (
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>
        </svg>
      ),
      label: "Gün",
      value: l.day,
      mono: false,
    },
  ] : [];

  const duration = l ? end - start : 0;

  return (
      <dialog
        ref={dialogRef}
        className="sheet-panel"
        aria-labelledby="lesson-title"
        onCancel={(event) => { event.preventDefault(); onClose(); }}
        onClick={(event) => {
          if (event.target !== event.currentTarget) return;
          const { left, right, top, bottom } = event.currentTarget.getBoundingClientRect();
          if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) onClose();
        }}
      >
        {l && (
          <div>
            {/* MD3 drag handle */}
            <div className="flex justify-center pt-2 md:hidden">
              <div className="w-8 rounded-full" style={{ height: 4, background: "var(--md-on-surface-variant)", opacity: 0.4 }} />
            </div>

            {/* Header */}
            <div className="border-b border-atelier-hairline px-4 pt-2 pb-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 flex-wrap">
                  <TypeBadge type={l.type} />
                  <WeekPill week={l.week} />
                  {l.week === "her" && (
                    <Badge>Hər həftə</Badge>
                  )}
                </div>
                {/* MD3 Icon Button */}
                <button
                  onClick={onClose}
                  className="size-11 rounded-atelier-control flex items-center justify-center flex-none"
                  style={{ background: "var(--md-surface-container-highest)", color: "var(--md-on-surface-variant)" }}
                  aria-label="Bağla"
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                    <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
                  </svg>
                </button>
              </div>
              {/* MD3 Headline Small */}
              <h2 id="lesson-title" className="text-lg leading-snug font-semibold text-atelier-ink">
                {l.subject}
              </h2>
              <p className="mt-1 text-sm text-atelier-body">
                {duration} dəqiqə · {l.type}
              </p>
            </div>

            {/* Detail rows — MD3 List Items */}
            <div className="grid grid-cols-2 gap-3 p-4">
              {rows.map((row) => (
                <div key={row.label} className="flex min-w-0 items-center gap-2">
                  <div
                    className="size-8 rounded-atelier-control flex items-center justify-center flex-none"
                    style={{ background: "var(--md-secondary-container)", color: "var(--md-on-secondary-container)" }}
                  >
                    {row.icon}
                  </div>
                  <div className="flex-1 min-w-0">
                    {/* MD3 Label Small */}
                    <p className="text-sm font-medium text-atelier-body">
                      {row.label}
                    </p>
                    {/* MD3 Body Large */}
                    <p
                      className={`break-words text-sm text-atelier-ink ${row.mono ? "font-atelier-mono" : ""}`}
                    >
                      {row.value}
                    </p>
                  </div>
                </div>
              ))}
            </div>

          </div>
        )}
      </dialog>
  );
}

// ── List lesson card ───────────────────────────────────────────────
function LessonCard({ lesson, delay = 0, onTap }: { lesson: Lesson; delay?: number; onTap: () => void }) {
  const { start } = parseRange(lesson.time);

  return (
    <div
      className="lesson-card fade-up"
      style={{ animationDelay: `${delay}ms` }}
      onClick={(event) => {
        event.currentTarget.focus({ preventScroll: true });
        onTap();
      }}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onTap();
        }
      }}
      aria-label={`${lesson.subject}, ${lesson.time}, ${lesson.room}`}
    >
      <div className="px-3 py-2">
        <div className="flex items-start gap-2 sm:gap-3">
          {/* Time column — MD3 Label Large */}
          <div className="w-12 flex-none border-r border-atelier-hairline pr-1 font-atelier-mono text-sm tabular-nums sm:w-14">
            <div
              className="font-medium text-atelier-ink"
            >
              {fmtMin(start)}
            </div>
            <div
              className="text-atelier-muted"
            >
              {lesson.time.split("–")[1]?.trim()}
            </div>
          </div>

          {/* Content */}
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-2">
              {/* MD3 Body Large */}
              <p className="min-w-0 flex-1 break-words text-sm leading-snug font-semibold">
                {lesson.subject}
              </p>
              {/* MD3 Label Medium — room chip */}
              <span
                className="flex-none rounded-atelier-control border border-atelier-hairline bg-atelier-elevated px-1.5 font-atelier-mono text-xs font-medium text-atelier-ink"
              >
                {lesson.room}
              </span>
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
              <TypeBadge type={lesson.type} />
              <WeekPill week={lesson.week} />
              <span className="text-sm text-atelier-body">{lesson.teacher}</span>
            </div>
          </div>
        </div>
      </div>

    </div>
  );
}

// ── Calendar layout ────────────────────────────────────────────────
interface Placed extends Lesson {
  start: number; end: number; col: number; cols: number;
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
        if (colEnds[i] <= ev.start) { ev.col = i; colEnds[i] = ev.end; placed = true; break; }
      }
      if (!placed) { ev.col = colEnds.length; colEnds.push(ev.end); }
    }
    for (const ev of cluster) ev.cols = colEnds.length;
    result.push(...cluster);
    cluster = [];
  };
  for (const ev of events) {
    if (cluster.length && ev.start >= clusterEnd) { flush(); clusterEnd = -1; }
    cluster.push(ev);
    clusterEnd = Math.max(clusterEnd, ev.end);
  }
  flush();
  return result;
}

// ── Calendar view ─────────────────────────────────────────────────
function CalendarView({ lessons, tab, onEventTap }: { lessons: Lesson[]; tab: WeekFilter; onEventTap: (l: Lesson) => void }) {
  const isMobile = useIsMobile();
  const dayMeta  = isMobile ? DAY_META_MOBILE : DAY_META_ALL;
  const { monday, isCurrent } = getDisplayWeek(tab);
  const span = CAL_END - CAL_START;

  const scrollRef = useRef<HTMLDivElement>(null);
  const headerHeight = 40;
  const [gridHeight, setGridHeight] = useState(span * 1.15);

  useLayoutEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const measure = () => setGridHeight(Math.max(el.clientHeight - headerHeight, span * 1.15));
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [span, headerHeight]);

  // Scroll to current time on mount
  useLayoutEffect(() => {
    const el = scrollRef.current;
    if (!el || !isCurrent) return;
    const now    = new Date();
    const nowMin = now.getHours() * 60 + now.getMinutes();
    if (nowMin < CAL_START || nowMin > CAL_END) return;
    const pxPerMin = gridHeight / span;
    const offset   = (nowMin - CAL_START) * pxPerMin - 80;
    const behavior = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
    const timer = setTimeout(() => el.scrollTo({ top: Math.max(0, offset), behavior }), 120);
    return () => clearTimeout(timer);
  }, [gridHeight, isCurrent, span]);

  const pxPerMin = gridHeight / span;
  const hourMarks: number[] = [];
  for (let m = Math.ceil(CAL_START / 60) * 60; m <= CAL_END; m += 60) hourMarks.push(m);

  useTick(60000); // re-render for now-line
  const now      = new Date();
  const nowMin   = now.getHours() * 60 + now.getMinutes();
  const todayAZ  = AZ_DAY_BY_JS[now.getDay()];
  const showNow  = isCurrent && nowMin >= CAL_START && nowMin <= CAL_END;

  return (
    <div ref={scrollRef} className="h-full overflow-auto no-scrollbar" style={{ background: "var(--md-background)" }}>
      <div
        className="cal-grid"
        style={{ gridTemplateRows: `${headerHeight}px ${gridHeight}px` }}
      >
        {/* Corner */}
        <div className="cal-corner" />

        {/* Day headers */}
        {dayMeta.map((d) => {
          const date    = new Date(monday.getTime() + d.offset * 864e5);
          const isToday = isCurrent && d.name === todayAZ;
          const hasClass = lessons.some((l) => l.day === d.name);
          return (
            <div key={`h-${d.name}`} className="cal-colhead flex items-center justify-center gap-1 px-1">
              <span
                className={`font-atelier-mono text-xs font-medium uppercase ${isToday ? "text-atelier-ink" : "text-atelier-body"}`}
              >
                {d.short}
              </span>
              <div className="flex items-center gap-1">
                <span
                  className="inline-flex items-center justify-center"
                  style={
                    isToday
                      ? { width: 24, height: 24, borderRadius: "var(--radius-atelier-control)", background: "var(--md-primary)", color: "var(--md-on-primary)", fontSize: 14, fontWeight: 500, fontFamily: "var(--md-font-plain)" }
                      : { fontSize: 14, fontWeight: 400, color: hasClass ? "var(--md-on-surface)" : "var(--md-outline)", fontFamily: "var(--md-font-plain)" }
                  }
                >
                  {date.getDate()}
                </span>
                {hasClass && !isToday && (
                  <span className="size-1 rounded-full flex-none bg-atelier-muted" />
                )}
              </div>
            </div>
          );
        })}

        {/* Time gutter */}
        <div className="cal-gutter relative">
          {hourMarks.map((m) => (
            <div
              key={m}
              className="absolute right-1 text-xs font-medium font-atelier-mono text-atelier-body select-none"
              style={{ top: (m - CAL_START) * pxPerMin - 6 }}
            >
              {fmtMin(m)}
            </div>
          ))}
        </div>

        {/* Day columns */}
        {dayMeta.map((d) => {
          const placed  = layoutDay(lessons.filter((l) => l.day === d.name));
          const isToday = isCurrent && d.name === todayAZ;
          return (
            <div
              key={d.name}
              className={`cal-col relative ${isToday ? "bg-atelier-panel" : ""}`}
            >
              {/* Hour grid lines */}
              {hourMarks.map((m) => (
                <div
                  key={m}
                  className="absolute left-0 right-0 pointer-events-none"
                  style={{ top: (m - CAL_START) * pxPerMin, borderTop: "1px solid var(--md-outline-variant)" }}
                />
              ))}

              {/* Half-hour lines */}
              {hourMarks.map((m) => {
                const half = m + 30;
                if (half > CAL_END) return null;
                return (
                  <div
                    key={`h${m}`}
                    className="absolute left-0 right-0 pointer-events-none"
                    style={{ top: (half - CAL_START) * pxPerMin, borderTop: "1px dashed var(--rule)" }}
                  />
                );
              })}

              {/* Now line */}
              {showNow && isToday && (
                <div
                  className="absolute left-0 right-0 z-20 pointer-events-none"
                  style={{ top: (nowMin - CAL_START) * pxPerMin }}
                >
                  <div
                    className="absolute"
                    style={{ left: -1, top: -3, width: 6, height: 6, borderRadius: 999, background: "var(--md-error)" }}
                  />
                  <div style={{ borderTop: `1.5px solid var(--md-error)`, marginLeft: 4 }} />
                </div>
              )}

              {/* Events */}
              {placed.map((ev) => {
                const gapPx   = 3;
                const colW    = `calc((100% - ${gapPx * (ev.cols + 1)}px) / ${ev.cols})`;
                const leftOff = `calc(${gapPx}px + ${ev.col} * (${colW} + ${gapPx}px))`;
                const h       = Math.max((ev.end - ev.start) * pxPerMin - 4, 44);
                const tall    = h >= 62;
                const veryTall = h >= 96;
                return (
                  <div
                    key={ev.id}
                    className={`cal-event border p-1 sm:px-2 ${EVENT_TONE[ev.type]}`}
                    style={{
                      top: (ev.start - CAL_START) * pxPerMin + 2,
                      height: h,
                      left: leftOff,
                      width: colW,
                    }}
                    onClick={(event) => {
                      event.currentTarget.focus({ preventScroll: true });
                      onEventTap(ev);
                    }}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        onEventTap(ev);
                      }
                    }}
                    aria-label={`${ev.subject}, ${ev.type}, ${ev.time}, ${ev.room}`}
                    title={`${ev.subject} · ${ev.teacher} · ${ev.room}`}
                  >
                    {tall && (
                      <div
                        className="mb-0.5 truncate font-atelier-mono text-sm font-medium text-atelier-body"
                      >
                        {fmtMin(ev.start)}
                        {ev.week !== "her" && (
                          <span className="ml-1 text-atelier-ink">
                            {ev.week === "ust" ? "Ü" : "A"}
                          </span>
                        )}
                      </div>
                    )}
                    <p
                      className="break-words text-sm leading-tight font-semibold"
                      style={{
                        display: "-webkit-box",
                        WebkitLineClamp: tall ? (veryTall ? 3 : 2) : 1,
                        WebkitBoxOrient: "vertical",
                        overflow: "hidden",
                      }}
                    >
                      {ev.subject}
                    </p>
                    {veryTall && (
                      <p
                        className="mt-0.5 truncate font-atelier-mono text-sm text-atelier-body"
                      >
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

// ── Week indicator pill ────────────────────────────────────────────
function WeekIndicator({ compact = false }: { compact?: boolean }) {
  const label = getCurrentWeek() === "ust" ? "Üst həftə" : "Alt həftə";
  return <Badge>{compact ? label : `Bu həftə: ${label}`}</Badge>;
}

// ── View toggle ───────────────────────────────────────────────────
function ViewToggle({ view, setView }: { view: ViewMode; setView: (v: ViewMode) => void }) {
  const items = [
    {
      key: "list" as ViewMode,
      label: "Siyahı",
      icon: (
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/>
          <line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/>
        </svg>
      ),
    },
    {
      key: "calendar" as ViewMode,
      label: "Cədvəl",
      icon: (
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>
        </svg>
      ),
    },
  ];
  return (
    <div className="seg-wrap" role="group" aria-label="Görünüş">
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
          <span className="ml-2 hidden lg:inline">{it.label}</span>
        </button>
      ))}
    </div>
  );
}

// ── Sidebar ───────────────────────────────────────────────────────
function Sidebar({ activeTab, setActiveTab }: { activeTab: WeekFilter; setActiveTab: (t: WeekFilter) => void }) {
  const currentWeek = getCurrentWeek();
  const icons: Record<WeekFilter, React.ReactNode> = {
    ust: (
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <polyline points="17 11 12 6 7 11"/><polyline points="17 18 12 13 7 18"/>
      </svg>
    ),
    alt: (
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <polyline points="7 13 12 18 17 13"/><polyline points="7 6 12 11 17 6"/>
      </svg>
    ),
  };
  return (
    <aside
      className="desktop-only fixed top-0 left-0 bottom-0 w-(--sidebar-width) flex flex-col z-30"
      style={{ background: "var(--md-surface-container-low)", borderRight: "1px solid var(--md-outline-variant)" }}
    >
      <div className="flex-1 overflow-y-auto px-2 pt-4 pb-3">
        {/* Brand — MD3 Navigation Drawer headline */}
        <div className="mb-4 flex items-center gap-2 px-2">
          <span aria-hidden="true" className="grid size-8 shrink-0 place-items-center rounded-atelier-control bg-atelier-blue font-atelier-mono text-sm font-medium text-atelier-ink">M</span>
          <div>
            <p className="font-atelier-mono text-sm font-medium text-atelier-ink">M416a1</p>
            <p className="text-sm text-atelier-body">AZTU</p>
          </div>
        </div>
        {/* Section label — MD3 Label Small */}
        <p className="px-2 mb-1 text-sm font-medium text-atelier-body">
          Həftə
        </p>
        <div className="space-y-1" role="group" aria-label="Həftə">
          {TABS.map((t) => (
            <button
              key={t.key}
              onClick={() => setActiveTab(t.key)}
              className={`side-item ${activeTab === t.key ? "active" : ""}`}
              aria-pressed={activeTab === t.key}
            >
              {icons[t.key]}
              <span className="flex-1">{t.label}</span>
              {t.key === currentWeek && (
                <span
                  className="w-1.5 h-1.5 rounded-full flex-none"
                  style={{ background: "currentColor" }}
                />
              )}
            </button>
          ))}
        </div>
      </div>
      <div className="border-t border-atelier-hairline p-3">
        <WeekIndicator />
      </div>
    </aside>
  );
}

// ── Day section header ────────────────────────────────────────────
function DayHeader({ day, count, current }: { day: string; count: number; current: boolean }) {
  const now     = new Date();
  const todayAZ = AZ_DAY_BY_JS[now.getDay()];
  const isToday = current && day === todayAZ;
  return (
    <div className="mb-1.5 flex flex-wrap items-center gap-2">
      {/* MD3 Title Small */}
      <h2
        className="text-base font-semibold text-atelier-ink"
      >
        {day}
      </h2>
      {isToday && (
        <Badge>Bu gün</Badge>
      )}
      <span className="ml-auto text-sm text-atelier-body"><span className="font-atelier-mono">{count}</span> dərs</span>
    </div>
  );
}

// ── Empty state ───────────────────────────────────────────────────
function EmptyState() {
  return (
    <div className="flex flex-col items-center py-8 text-center">
      {/* MD3 icon container */}
      <div
        className="mb-2 flex size-10 items-center justify-center rounded-atelier-control"
        style={{ background: "var(--md-secondary-container)" }}
      >
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--md-on-secondary-container)" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>
        </svg>
      </div>
      {/* MD3 Body Large */}
      <p style={{ fontSize: 16, fontWeight: 400, color: "var(--md-on-surface-variant)", fontFamily: "var(--md-font-plain)" }}>Bu həftə dərs yoxdur</p>
      {/* MD3 Body Medium */}
      <p className="mt-1" style={{ fontSize: 14, fontWeight: 400, color: "var(--md-outline)", fontFamily: "var(--md-font-plain)" }}>Seçilmiş filtrə görə cədvəl boşdur</p>
    </div>
  );
}

// ── App ───────────────────────────────────────────────────────────
export default function App() {
  const currentWeek = getCurrentWeek();
  const [activeTab, setActiveTab]     = useState<WeekFilter>(currentWeek);
  const [view, setView]               = useState<ViewMode>("list");
  const [selected, setSelected]       = useState<Lesson | null>(null);

  const filtered = filterLessons(LESSONS, activeTab);
  const grouped  = groupByDay(filtered);

  const showNextBanner = activeTab === currentWeek;

  let delay = 0;

  const listContent = (
    <div>
      {showNextBanner && <NextClassBanner lessons={filtered} />}
      {filtered.length === 0 ? (
        <EmptyState />
      ) : (
        DAY_ORDER.map((day) => {
          const dayLessons = grouped[day];
          if (!dayLessons?.length) return null;
          const sorted = dayLessons.slice().sort((a, b) => a.time.localeCompare(b.time));
          return (
            <section key={day} className="mb-3">
              <DayHeader day={day} count={sorted.length} current={showNextBanner} />
              <div className="overflow-hidden rounded-atelier-card border border-atelier-hairline bg-atelier-panel">
                {sorted.map((l) => {
                  const d = delay;
                  delay += 15;
                  return (
                    <LessonCard
                      key={l.id}
                      lesson={l}
                      delay={d}
                      onTap={() => setSelected(l)}
                    />
                  );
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
    <div className="min-h-dvh bg-atelier-canvas">
      <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} />

      <div
        className="main-area"
        style={isCal ? { height: "100dvh", display: "flex", flexDirection: "column", overflow: "hidden" } : undefined}
      >
        {/* Mobile header — MD3 Top App Bar (Medium) */}
        <header
          className="mobile-only flex-none sticky top-0 z-30"
          style={{
            background: "color-mix(in srgb, var(--md-surface-container-low) 96%, transparent)",
            backdropFilter: "blur(20px)",
            borderBottom: "1px solid var(--md-outline-variant)",
          }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 px-3 pt-2 pb-1">
            <div>
              {/* MD3 Headline Small */}
              <h1
                className="text-atelier-compact font-medium text-atelier-ink"
              >
                Dərs Cədvəli
              </h1>
              {/* MD3 Body Small */}
              <p className="text-sm text-atelier-body">
                M416a1 · AZTU
              </p>
            </div>
            <WeekIndicator compact />
          </div>
          <div className="flex flex-wrap items-center gap-2 px-3 pb-2 pt-1">
            <div className="seg-wrap flex-1" role="group" aria-label="Həftə">
              {TABS.map((t) => (
                <button
                  key={t.key}
                  onClick={() => setActiveTab(t.key)}
                  className={`seg-btn flex-1 ${activeTab === t.key ? "active" : ""}`}
                  aria-pressed={activeTab === t.key}
                >
                  <span className="flex items-center justify-center gap-1.5">
                    {t.key === currentWeek && (
                      <span
                        className="w-1.5 h-1.5 rounded-full flex-none"
                        style={{ background: "currentColor" }}
                      />
                    )}
                    {t.label}
                  </span>
                </button>
              ))}
            </div>
            <ViewToggle view={view} setView={setView} />
          </div>
        </header>

        {/* Desktop header */}
        <div className="desktop-only mx-auto flex w-full max-w-6xl flex-none items-center justify-between gap-3 px-5 py-3">
          <div>
            <div className="flex items-center gap-2">
              {/* MD3 Label Medium */}
              <p className="text-sm font-medium text-atelier-body">Dərs cədvəli</p>
              {activeTab === currentWeek && (
                <Badge>Bu həftə</Badge>
              )}
            </div>
            {/* MD3 Display Small */}
            <h1 className="text-atelier-display font-medium text-atelier-ink">
              {activeTab === "ust" ? "Üst Həftə" : "Alt Həftə"}
            </h1>
          </div>
          <div className="flex items-center gap-3">
            {filtered.length > 0 && (
              <span className="text-sm text-atelier-body">
                <span className="font-atelier-mono">{filtered.length}</span> dərs
              </span>
            )}
            <ViewToggle view={view} setView={setView} />
          </div>
        </div>

        {isCal ? (
          <div className="flex-1 min-h-0">
            <CalendarView lessons={filtered} tab={activeTab} onEventTap={(l) => setSelected(l)} />
          </div>
        ) : (
          <>
            <div className="mx-auto max-w-6xl px-3 pt-2 md:px-5">{listContent}</div>
            <div className="flex justify-center px-3 pb-3">
              <span className="text-center text-sm text-atelier-body">
                © 2026 AZTU M416a1 · Samir Jumshudzada
              </span>
            </div>
          </>
        )}
      </div>

      {/* Detail sheet */}
      <DetailSheet lesson={selected} onClose={() => setSelected(null)} />
    </div>
  );
}
