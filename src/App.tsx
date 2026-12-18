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
  Mühazirə: "bg-cb-strong border-cb-hairline",
  Seminar: "bg-cb-soft border-cb-hairline",
};

function Badge({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center rounded-cb-pill bg-cb-strong px-3 py-1 text-xs font-semibold text-cb-ink">{children}</span>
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
      <div className="mt-3">
        <div className="flex items-center justify-between mb-1.5">
          <span className="text-sm font-semibold">
            İndi davam edir
          </span>
          <span className="text-sm text-cb-on-dark-soft">{remStr} qalır</span>
        </div>
        <div className="h-1.5 rounded-full overflow-hidden bg-cb-elevated">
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
    <div className="mt-3 flex items-center gap-2 text-sm text-cb-on-dark-soft">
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
    <section aria-label="Növbəti dərs" className="mb-8 grid gap-5 rounded-cb-card bg-cb-ink p-6 text-cb-canvas sm:p-8 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center">
      <div className="min-w-0">
        <div className="mb-4 inline-flex items-center gap-2 rounded-cb-pill bg-cb-elevated px-3 py-1 text-xs font-semibold uppercase">
          <span aria-hidden="true" className="size-2 shrink-0 rounded-full bg-cb-blue" />
          {isNow ? "İndi davam edir" : isToday ? "Bu gün növbəti" : `${dayName} — növbəti`}
        </div>
        <p className="max-w-2xl text-2xl leading-tight font-normal tracking-tight sm:text-3xl">{lesson.subject}</p>
        <p className="mt-2 text-base text-cb-on-dark-soft">{lesson.teacher} · {lesson.type}</p>
        {isToday && <Countdown startMin={startMin} endMin={endMin} isNow={isNow} />}
      </div>
      <div className="grid grid-cols-2 gap-4 rounded-cb-card bg-cb-elevated p-5 lg:min-w-64">
        <div>
          <p className="text-sm text-cb-on-dark-soft">Başlama vaxtı</p>
          <p className="mt-1 font-cb-mono text-lg font-medium">{fmtMin(startMin)}</p>
        </div>
        <div>
          <p className="text-sm text-cb-on-dark-soft">Otaq</p>
          <p className="mt-1 font-cb-mono text-lg font-medium break-words">{lesson.room}</p>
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
            <div className="flex justify-center pt-4 pb-2">
              <div className="w-8 rounded-full" style={{ height: 4, background: "var(--md-on-surface-variant)", opacity: 0.4 }} />
            </div>

            {/* Header */}
            <div className="px-5 pt-3 pb-5" style={{ borderBottom: "1px solid var(--md-outline-variant)" }}>
              <div className="flex items-start justify-between gap-3 mb-3">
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
                  className="size-11 rounded-cb-pill flex items-center justify-center flex-none"
                  style={{ background: "var(--md-surface-container-highest)", color: "var(--md-on-surface-variant)" }}
                  aria-label="Bağla"
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                    <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
                  </svg>
                </button>
              </div>
              {/* MD3 Headline Small */}
              <h2 id="lesson-title" className="text-2xl leading-tight font-normal text-cb-ink">
                {l.subject}
              </h2>
              <p className="mt-2 text-sm text-cb-body">
                {duration} dəqiqə · {l.type}
              </p>
            </div>

            {/* Detail rows — MD3 List Items */}
            <div className="px-5 py-4 space-y-4">
              {rows.map((row) => (
                <div key={row.label} className="flex items-center gap-3">
                  <div
                    className="w-10 h-10 rounded-full flex items-center justify-center flex-none"
                    style={{ background: "var(--md-secondary-container)", color: "var(--md-on-secondary-container)" }}
                  >
                    {row.icon}
                  </div>
                  <div className="flex-1 min-w-0">
                    {/* MD3 Label Small */}
                    <p className="text-sm font-medium text-cb-body">
                      {row.label}
                    </p>
                    {/* MD3 Body Large */}
                    <p
                      className="mt-0.5"
                      style={{
                        fontSize: 16,
                        fontWeight: 400,
                        color: "var(--md-on-surface)",
                        fontFamily: row.mono ? "var(--md-font-mono)" : "var(--md-font-plain)",
                      }}
                    >
                      {row.value}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            {/* Bottom safe area buffer */}
            <div className="h-4" />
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
      <div className="px-4 py-4 sm:px-6">
        <div className="flex items-start gap-3">
          {/* Time column — MD3 Label Large */}
          <div className="flex-none w-14 pt-0.5">
            <div
              className="tabular-nums leading-none"
              style={{ fontSize: 16, fontWeight: 500, fontFamily: "var(--md-font-mono)", color: "var(--color-cb-ink)" }}
            >
              {fmtMin(start)}
            </div>
            <div
              className="mt-1 tabular-nums"
              style={{ fontSize: 12, fontFamily: "var(--md-font-mono)", color: "var(--md-outline)" }}
            >
              {lesson.time.split("–")[1]?.trim()}
            </div>
          </div>

          {/* MD3 divider */}
          <div className="w-px self-stretch flex-none" style={{ background: "var(--md-outline-variant)", marginTop: 2, marginBottom: 2 }} />

          {/* Content */}
          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
              {/* MD3 Body Large */}
              <p className="w-full text-base leading-snug font-semibold sm:w-auto sm:flex-1">
                {lesson.subject}
              </p>
              {/* MD3 Label Medium — room chip */}
              <span
                className="flex-none mt-0.5 tabular-nums"
                style={{
                  fontSize: 12,
                  fontWeight: 500,
                  padding: "2px 8px",
                  borderRadius: "var(--md-shape-full)",
                  background: "var(--md-surface-container-high)",
                  color: "var(--md-on-surface-variant)",
                  fontFamily: "var(--md-font-mono)",
                  border: "1px solid var(--md-outline-variant)",
                }}
              >
                {lesson.room}
              </span>
            </div>
            <div className="flex items-center gap-1.5 mt-2 flex-wrap">
              <TypeBadge type={lesson.type} />
              <WeekPill week={lesson.week} />
              <span className="ml-1 text-sm text-cb-body">{lesson.teacher}</span>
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
  const [gridHeight, setGridHeight] = useState(580);

  useLayoutEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const measure = () => setGridHeight(Math.max(el.clientHeight - 50, span * 2));
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [span]);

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
        style={{ gridTemplateRows: `50px ${gridHeight}px` }}
      >
        {/* Corner */}
        <div className="cal-corner" />

        {/* Day headers */}
        {dayMeta.map((d) => {
          const date    = new Date(monday.getTime() + d.offset * 864e5);
          const isToday = isCurrent && d.name === todayAZ;
          const hasClass = lessons.some((l) => l.day === d.name);
          return (
            <div key={`h-${d.name}`} className="cal-colhead flex flex-col items-center justify-center py-2 px-1">
              <span
                className="uppercase"
                style={{ fontSize: 12, fontWeight: 500, color: isToday ? "var(--md-primary)" : "var(--md-on-surface-variant)", fontFamily: "var(--md-font-plain)" }}
              >
                {d.short}
              </span>
              <div className="mt-0.5 flex items-center gap-1">
                <span
                  className="inline-flex items-center justify-center"
                  style={
                    isToday
                      ? { width: 28, height: 28, borderRadius: 9999, background: "var(--md-primary)", color: "var(--md-on-primary)", fontSize: 14, fontWeight: 500, fontFamily: "var(--md-font-plain)" }
                      : { fontSize: 14, fontWeight: 400, color: hasClass ? "var(--md-on-surface)" : "var(--md-outline)", fontFamily: "var(--md-font-plain)" }
                  }
                >
                  {date.getDate()}
                </span>
                {hasClass && !isToday && (
                  <span className="w-1 h-1 rounded-full flex-none" style={{ background: "var(--md-primary)", opacity: 0.5 }} />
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
              className="absolute right-1 text-xs font-medium font-cb-mono text-cb-body select-none"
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
              className={`cal-col relative ${isToday ? "bg-cb-soft" : ""}`}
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
                const h       = Math.max((ev.end - ev.start) * pxPerMin - 4, 28);
                const tall    = h > 52;
                const veryTall = h > 80;
                return (
                  <div
                    key={ev.id}
                    className={`cal-event border p-1 sm:p-2 ${EVENT_TONE[ev.type]}`}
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
                        className="mb-1 truncate font-cb-mono text-xs font-medium text-cb-body"
                      >
                        {fmtMin(ev.start)}
                        {ev.week !== "her" && (
                          <span className="ml-1 text-cb-ink">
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
                        className="mt-1 truncate font-cb-mono text-xs text-cb-body"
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
      className="desktop-only fixed top-0 left-0 bottom-0 w-[220px] flex flex-col z-30"
      style={{ background: "var(--md-surface-container-low)", borderRight: "1px solid var(--md-outline-variant)" }}
    >
      <div className="flex-1 overflow-y-auto px-4 pt-12 pb-6">
        {/* Brand — MD3 Navigation Drawer headline */}
        <div className="px-4 mb-6">
          <p className="text-2xl leading-none font-semibold tracking-tight text-cb-blue">M416a1</p>
          <p className="mt-2 text-sm text-cb-body">AZTU · Dərs Cədvəli</p>
        </div>
        {/* Section label — MD3 Label Small */}
        <p className="px-4 mb-2 text-sm font-semibold text-cb-body">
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
      <div className="px-4 py-4" style={{ borderTop: "1px solid var(--md-outline-variant)" }}>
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
    <div className="flex flex-wrap items-center gap-3 mb-3">
      {/* MD3 Title Small */}
      <h2
        className="text-lg font-semibold text-cb-ink"
      >
        {day}
      </h2>
      {isToday && (
        <Badge>Bu gün</Badge>
      )}
      <span className="ml-auto text-sm text-cb-body"><span className="font-cb-mono">{count}</span> dərs</span>
    </div>
  );
}

// ── Empty state ───────────────────────────────────────────────────
function EmptyState() {
  return (
    <div className="flex flex-col items-center py-16 text-center">
      {/* MD3 icon container */}
      <div
        className="w-14 h-14 rounded-full flex items-center justify-center mb-4"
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
            <section key={day} className="mb-6">
              <DayHeader day={day} count={sorted.length} current={showNextBanner} />
              <div className="overflow-hidden rounded-cb-card border border-cb-hairline bg-cb-canvas">
                {sorted.map((l) => {
                  const d = delay;
                  delay += 35;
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
    <div className="min-h-dvh bg-cb-canvas">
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
          <div className="flex flex-wrap items-center justify-between gap-2 px-4 pt-6 pb-3">
            <div>
              {/* MD3 Headline Small */}
              <h1
                className="text-cb-compact-display font-normal text-cb-ink"
              >
                Dərs Cədvəli
              </h1>
              {/* MD3 Body Small */}
              <p className="mt-1 text-sm text-cb-body">
                M416a1 · AZTU
              </p>
            </div>
            <WeekIndicator compact />
          </div>
          <div className="flex flex-wrap items-center gap-2 px-4 pb-3 pt-1">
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
        <div className="desktop-only mx-auto w-full max-w-7xl flex-none px-8 pt-12 pb-4 flex items-end justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-2">
              {/* MD3 Label Medium */}
              <p className="text-sm font-medium text-cb-body">Dərs cədvəli</p>
              {activeTab === currentWeek && (
                <Badge>Bu həftə</Badge>
              )}
            </div>
            {/* MD3 Display Small */}
            <h1 className="text-cb-display font-normal text-cb-ink">
              {activeTab === "ust" ? "Üst Həftə" : "Alt Həftə"}
            </h1>
          </div>
          <div className="flex flex-col items-end gap-2 mb-0.5">
            <ViewToggle view={view} setView={setView} />
            {filtered.length > 0 && (
              <span className="text-sm text-cb-body">
                <span className="font-cb-mono">{filtered.length}</span> dərs
              </span>
            )}
          </div>
        </div>

        {isCal ? (
          <div className="flex-1 min-h-0">
            <CalendarView lessons={filtered} tab={activeTab} onEventTap={(l) => setSelected(l)} />
          </div>
        ) : (
          <>
            <div className="mx-auto max-w-7xl px-4 pt-4 pb-4 md:px-8">{listContent}</div>
            <div className="flex justify-center py-6 px-4">
              <span className="text-center text-sm text-cb-body">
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
