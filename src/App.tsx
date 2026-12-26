import { useEffect, useLayoutEffect, useRef, useState, type MouseEvent } from "react";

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

const DAY_MS = 86_400_000;
const UST_REF = Date.UTC(2026, 8, 14);
const CLASS_BREAK_START = Date.UTC(2026, 11, 28);
const EXAMS = [
  { date: Date.UTC(2027, 0, 5), subject: "Bərk sənaye tullantıları", teacher: "Mirzəyeva Gülnaz", assistant: "Şirinova Nəcibə" },
  { date: Date.UTC(2027, 0, 12), subject: "Rektifikasiya və adsorbsiya prosesləri", teacher: "Eyvazova Şüküfə", assistant: "Yarıyeva Aynurə" },
  { date: Date.UTC(2027, 0, 18), subject: "Tullantı sularının emalı və təkrar istifadəsi", teacher: "Şirinova Nəcibə", assistant: "Mirzəyeva Gülnaz" },
  { date: Date.UTC(2027, 0, 25), subject: "Tədqiqat metodları", teacher: "Əliyeva Həcər", assistant: "Həsənli Ramiz" },
  { date: Date.UTC(2027, 0, 29), subject: "Praktikum: Mühəndis hesablama və simulyasiya", teacher: "Əbilova Ülviyyə", assistant: "Kərimova Gülnarə" },
];
const examDateFormat = new Intl.DateTimeFormat("az-AZ", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
const bakuClock = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Baku", year: "numeric", month: "numeric", day: "numeric",
  hour: "2-digit", minute: "2-digit", hourCycle: "h23",
});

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
function getScheduleClock(now = new Date()) {
  const parts = Object.fromEntries(bakuClock.formatToParts(now).map(({ type, value }) => [type, Number(value)]));
  const date = Date.UTC(parts.year, parts.month - 1, parts.day);
  const weekday = new Date(date).getUTCDay();
  return { date, weekday, minute: parts.hour * 60 + parts.minute };
}

function getCurrentWeek(date: number): WeekFilter {
  const idx = Math.floor((date - UST_REF) / (7 * DAY_MS));
  return idx % 2 === 0 ? "ust" : "alt";
}

function getDisplayWeek(tab: WeekFilter, date: number) {
  const idx = Math.floor((date - UST_REF) / (7 * DAY_MS));
  const isCurrent = tab === getCurrentWeek(date);
  const monday = UST_REF + (idx + (isCurrent ? 0 : 1)) * 7 * DAY_MS;
  return { monday, isCurrent };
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
function getNextClass(week: WeekFilter, day: string, minute: number) {
  const next = filterLessons(LESSONS, week)
    .filter((lesson) => lesson.day === day)
    .map((lesson) => ({ lesson, ...parseRange(lesson.time) }))
    .sort((a, b) => a.start - b.start)
    .find(({ end }) => minute < end);
  return next ? { ...next, isNow: minute >= next.start } : null;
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

function isTouchActivation(event: MouseEvent<HTMLElement>) {
  return ("pointerType" in event.nativeEvent && event.nativeEvent.pointerType === "touch") ||
    (event.detail > 0 && window.matchMedia("(pointer: coarse)").matches);
}

function prepareLessonTrigger(event: MouseEvent<HTMLElement>) {
  if (isTouchActivation(event)) {
    event.currentTarget.blur();
  } else {
    event.currentTarget.focus({ preventScroll: true });
  }
}

// ── Schedule dock ────────────────────────────────────────────────
function ScheduleDock({ next, weekendWeek, activeTab, minute, onLesson, onWeek, onResize }: {
  next: ReturnType<typeof getNextClass>;
  weekendWeek: WeekFilter | null;
  activeTab: WeekFilter;
  minute: number;
  onLesson: (lesson: Lesson) => void;
  onWeek: (week: WeekFilter) => void;
  onResize: (height: number) => void;
}) {
  const dockRef = useRef<HTMLDivElement>(null);
  const visible = Boolean(next || weekendWeek);
  useLayoutEffect(() => {
    const dock = dockRef.current;
    if (!dock || !visible) {
      onResize(0);
      return;
    }
    const measure = () => onResize(dock.offsetHeight);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(dock);
    return () => observer.disconnect();
  }, [visible, onResize]);
  if (!visible) return null;
  const weekLabel = weekendWeek === "ust" ? "Üst həftə" : "Alt həftə";
  const status = next?.isNow ? "Dərs davam edir" : "Növbəti dərs";
  const remaining = next ? next.end - minute : 0;
  const when = next ? (next.isNow ? `${remaining} dəq` : fmtMin(next.start)) : "";
  return (
    <div ref={dockRef} className="pointer-events-none absolute inset-x-0 bottom-0 z-50 mx-auto w-full max-w-md px-3 pt-2 pb-[calc(--spacing(3)+env(safe-area-inset-bottom,0px))]">
      {next ? (
        <button type="button" aria-label={`${status} · ${when}${next.isNow ? " qalır" : ""} · ${next.lesson.subject} · Otaq: ${next.lesson.room}`} onClick={(event) => {
          prepareLessonTrigger(event);
          onLesson(next.lesson);
        }} className="pointer-events-auto flex w-full items-center gap-2.5 rounded-atelier-card border border-atelier-hairline bg-atelier-panel px-3 py-2 text-left shadow-lg hover:bg-atelier-elevated">
          <span aria-hidden="true" className="w-0.5 shrink-0 self-stretch rounded-full bg-atelier-glow" />
          <span className="min-w-0 flex-1">
            <span className="block text-sm leading-tight text-atelier-body">{status} · <span className="font-atelier-mono">{when}{next.isNow ? " qalır" : ""}</span></span>
            <span className="my-0.5 block text-sm leading-tight font-semibold">{next.lesson.subject}</span>
            <span className="block text-sm leading-tight text-atelier-body">Otaq: {next.lesson.room}</span>
          </span>
          <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="shrink-0 text-atelier-body"><path d="m9 6 6 6-6 6" /></svg>
        </button>
      ) : (
        <div className="flex min-h-12 flex-wrap items-center justify-between gap-x-3 rounded-atelier-card border border-atelier-hairline bg-atelier-panel px-3 py-2 shadow-lg">
          <p className="text-sm text-atelier-body">Növbəti həftə: <strong className="font-semibold text-atelier-ink">{weekLabel}</strong></p>
          {weekendWeek !== null && weekendWeek !== activeTab && (
            <button type="button" onClick={(event) => {
              if (isTouchActivation(event)) event.currentTarget.blur();
              onWeek(weekendWeek);
            }} className="pointer-events-auto min-h-11 rounded-atelier-control bg-atelier-elevated px-3 text-sm font-medium hover:bg-atelier-strong">Cədvəli göstər</button>
          )}
        </div>
      )}
    </div>
  );
}

// ── Lesson Detail Sheet ───────────────────────────────────────────
function DetailSheet({ lesson, onClose }: { lesson: Lesson | null; onClose: () => void }) {
  const open = lesson !== null;
  const dialogRef = useRef<HTMLDialogElement>(null);
  const dragStart = useRef<number | null>(null);
  const backdropPress = useRef(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!open || !dialog) return;
    const overflow = document.body.style.overflow;
    const trigger = document.activeElement;
    dragStart.current = null;
    backdropPress.current = false;
    dialog.showModal();
    document.body.style.overflow = "hidden";
    return () => {
      dialog.close();
      document.body.style.overflow = overflow;
      if (trigger instanceof HTMLElement && trigger !== document.body && trigger.isConnected) trigger.focus({ preventScroll: true });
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
        onPointerDown={(event) => {
          const { left, right, top, bottom } = event.currentTarget.getBoundingClientRect();
          backdropPress.current = event.target === event.currentTarget &&
            (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom);
        }}
        onClick={(event) => {
          const { left, right, top, bottom } = event.currentTarget.getBoundingClientRect();
          if (backdropPress.current && event.target === event.currentTarget &&
              (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom)) onClose();
          backdropPress.current = false;
        }}
      >
        {l && (
          <>
            <div className="shrink-0 border-b border-atelier-hairline">
              <div aria-hidden="true" className="flex h-6 touch-none select-none items-center justify-center md:hidden"
                onPointerDown={(event) => {
                  if (!event.isPrimary) return;
                  dragStart.current = event.clientY;
                  event.currentTarget.setPointerCapture(event.pointerId);
                }}
                onPointerMove={(event) => {
                  if (dragStart.current === null || !event.currentTarget.hasPointerCapture(event.pointerId)) return;
                  dialogRef.current?.style.setProperty("--sheet-offset", `${Math.max(0, event.clientY - dragStart.current)}px`);
                }}
                onPointerUp={(event) => {
                  const start = dragStart.current;
                  dragStart.current = null;
                  dialogRef.current?.style.removeProperty("--sheet-offset");
                  if (start !== null && event.clientY - start > 64) onClose();
                }}
                onLostPointerCapture={() => {
                  dragStart.current = null;
                  dialogRef.current?.style.removeProperty("--sheet-offset");
                }}
              >
                <span className="h-1 w-8 rounded-full bg-atelier-muted" />
              </div>
              <div className="mx-auto max-w-6xl px-4 pb-3 md:px-6 md:pt-4">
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
                  autoFocus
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
            </div>

            {/* Detail rows — MD3 List Items */}
            <div className="min-h-0 overflow-y-auto overscroll-contain">
              <div className="mx-auto grid max-w-6xl grid-cols-2 gap-3 p-4 max-[340px]:grid-cols-1 md:gap-4 md:p-6">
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
          </>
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
        prepareLessonTrigger(event);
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
function CalendarView({ lessons, tab, clock, overlayHeight, onEventTap }: {
  lessons: Lesson[]; tab: WeekFilter; clock: ReturnType<typeof getScheduleClock>; overlayHeight: number; onEventTap: (l: Lesson) => void;
}) {
  const isMobile = useIsMobile();
  const dayMeta  = isMobile ? DAY_META_MOBILE : DAY_META_ALL;
  const { monday, isCurrent } = getDisplayWeek(tab, clock.date);
  const span = CAL_END - CAL_START;

  const viewportRef = useRef<HTMLDivElement>(null);
  const headerHeight = 46;
  const [gridHeight, setGridHeight] = useState(span * 1.15);

  useLayoutEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const measure = () => setGridHeight(Math.max(0, el.clientHeight - headerHeight));
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [headerHeight]);

  // Keep the grid backdrop full-height and leave a stable dock lane below the times.
  const timeHeight = Math.max(0, gridHeight - Math.max(112, overlayHeight));
  const pxPerMin = timeHeight / span;
  const hourMarks: number[] = [];
  for (let m = Math.ceil(CAL_START / 60) * 60; m <= CAL_END; m += 60) hourMarks.push(m);

  const nowMin   = clock.minute;
  const todayAZ  = AZ_DAY_BY_JS[clock.weekday];
  const showNow  = isCurrent && nowMin >= CAL_START && nowMin <= CAL_END;

  return (
    <div ref={viewportRef} className="h-full overflow-clip" style={{ background: "var(--md-background)" }}>
      <div
        className="cal-grid"
        style={{ gridTemplateRows: `${headerHeight}px ${gridHeight}px` }}
      >
        {/* Corner */}
        <div className="cal-corner" />

        {/* Day headers */}
        {dayMeta.map((d) => {
          const date    = new Date(monday + d.offset * DAY_MS);
          const isToday = isCurrent && d.name === todayAZ;
          const hasClass = lessons.some((l) => l.day === d.name);
          return (
            <div
              key={`h-${d.name}`}
              aria-current={isToday ? "date" : undefined}
              className="cal-colhead flex flex-col items-center justify-center gap-0.5 px-1"
            >
              <div className="flex items-center gap-1">
                <span className={`font-atelier-mono text-xs font-medium uppercase ${isToday ? "text-atelier-ink" : "text-atelier-body"}`}>{d.short}</span>
                <time
                  dateTime={date.toISOString().slice(0, 10)}
                  className={`text-sm ${isToday ? "font-semibold text-atelier-ink" : hasClass ? "text-atelier-ink" : "text-atelier-muted"}`}
                >{date.getUTCDate()}</time>
                {hasClass && !isToday && (
                  <span className="size-1 rounded-full flex-none bg-atelier-muted" />
                )}
              </div>
              {isToday && <span className="rounded-full bg-atelier-blue/10 px-1.5 text-xs leading-4 font-medium text-atelier-active">Bu gün</span>}
            </div>
          );
        })}

        {/* Time gutter */}
        <div className="cal-gutter relative">
          {hourMarks.map((m) => (
            <div
              key={m}
              className="absolute right-1 text-xs font-medium font-atelier-mono text-atelier-body select-none"
              style={{ top: Math.max(0, Math.min(timeHeight - 16, (m - CAL_START) * pxPerMin - 6)) }}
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
              className={`cal-col relative ${isToday ? "bg-atelier-panel/45" : ""}`}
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
                const h       = Math.max(0, (ev.end - ev.start) * pxPerMin - 4);
                const tall    = h >= 62;
                const veryTall = h >= 96;
                return (
                  <div
                    key={ev.id}
                    className={`cal-event border px-1 sm:px-2 ${tall ? "py-1" : "flex items-center"} ${EVENT_TONE[ev.type]}`}
                    style={{
                      top: (ev.start - CAL_START) * pxPerMin + 2,
                      height: h,
                      left: leftOff,
                      width: colW,
                    }}
                    onClick={(event) => {
                      prepareLessonTrigger(event);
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
function WeekIndicator({ currentWeek }: { currentWeek: WeekFilter }) {
  return <Badge>{currentWeek === "ust" ? "Üst həftə" : "Alt həftə"}</Badge>;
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

// ── Week toggle ───────────────────────────────────────────────────
function WeekToggle({ currentWeek, activeTab, setActiveTab }: { currentWeek: WeekFilter; activeTab: WeekFilter; setActiveTab: (t: WeekFilter) => void }) {
  return (
    <div className="seg-wrap flex-1" role="group" aria-label="Həftə">
      {TABS.map((tab) => (
        <button
          key={tab.key}
          type="button"
          onClick={(event) => {
            if (isTouchActivation(event)) event.currentTarget.blur();
            setActiveTab(tab.key);
          }}
          className={`seg-btn flex-1 gap-1.5 ${activeTab === tab.key ? "active" : ""}`}
          aria-pressed={activeTab === tab.key}
          aria-current={tab.key === currentWeek ? "true" : undefined}
        >
          {tab.key === currentWeek && <span aria-hidden="true" className="size-1.5 shrink-0 rounded-full bg-current" />}
          {tab.label}
        </button>
      ))}
    </div>
  );
}

// ── Day section header ────────────────────────────────────────────
function DayHeader({ day, count, isToday }: { day: string; count: number; isToday: boolean }) {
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

function SemesterBreak() {
  return (
    <section aria-labelledby="break-title" className="grid min-h-0 flex-1 place-items-center overflow-y-auto px-4 py-6">
      <div className="w-full max-w-md rounded-atelier-frame border border-atelier-hairline bg-atelier-panel p-5 text-center">
        <Badge>28–31 dekabr 2026</Badge>
        <h2 id="break-title" className="mt-3 text-atelier-compact font-semibold">Bu həftə dərs yoxdur</h2>
        <p className="mt-2 text-sm text-atelier-body">Payız semestrinin dərsləri başa çatıb.</p>
        <p className="mt-4 border-t border-atelier-hairline pt-4 text-sm text-atelier-body">
          İlk imtahan · <time className="font-semibold text-atelier-ink" dateTime="2027-01-05">{examDateFormat.format(EXAMS[0].date)}</time>
        </p>
      </div>
    </section>
  );
}

export default function App() {
  useTick(1000);
  return <ExamSchedule {...getScheduleClock()} />;
}

// ── App ───────────────────────────────────────────────────────────
const SHOW_LIST_VIEW = false;
const todayDateFormat = new Intl.DateTimeFormat("az-AZ", { day: "numeric", month: "short", timeZone: "UTC" });

function ClassSchedule() {
  useTick(1000);
  const clock = getScheduleClock();
  const today = AZ_DAY_BY_JS[clock.weekday];
  const currentWeek = getCurrentWeek(clock.date);
  const [chosenTab, setActiveTab]     = useState<WeekFilter | null>(null);
  const activeTab = chosenTab ?? currentWeek;
  const [view, setView]               = useState<ViewMode>("calendar");
  const isCal = !SHOW_LIST_VIEW || view === "calendar";
  const [selected, setSelected]       = useState<Lesson | null>(null);
  const [overlayHeight, setOverlayHeight] = useState(0);

  const isBreakPreview = getDisplayWeek(activeTab, clock.date).monday >= CLASS_BREAK_START;
  const filtered = isBreakPreview ? [] : filterLessons(LESSONS, activeTab);
  const todayCaption = `Bu gün · ${today}, ${todayDateFormat.format(clock.date)}`;
  const isViewingCurrentWeek = activeTab === currentWeek;

  const isWeekend = clock.weekday === 0 || clock.weekday === 6;
  const upcomingMonday = clock.date + (clock.weekday === 6 ? 2 : 1) * DAY_MS;
  const weekendWeek = isWeekend && upcomingMonday < CLASS_BREAK_START ? getCurrentWeek(upcomingMonday) : null;
  const next = isWeekend ? null : getNextClass(currentWeek, today, clock.minute);

  let delay = 0;

  const grouped = isCal ? {} : groupByDay(filtered);
  const listContent = !isCal && (
    <div>
      {filtered.length === 0 ? (
        <EmptyState />
      ) : (
        DAY_ORDER.map((day) => {
          const dayLessons = grouped[day];
          if (!dayLessons?.length) return null;
          const sorted = dayLessons.slice().sort((a, b) => a.time.localeCompare(b.time));
          return (
            <section key={day} className="mb-3">
              <DayHeader day={day} count={sorted.length} isToday={activeTab === currentWeek && day === today} />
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


  return (
    <div className="min-h-dvh bg-atelier-canvas">
      <div data-calendar={isCal || undefined} className="mobile-safe-edges relative flex h-dvh flex-col overflow-hidden">
        {/* Mobile header — MD3 Top App Bar (Medium) */}
        <header
          className="mobile-only flex-none sticky top-0 z-30 bg-atelier-panel pt-[env(safe-area-inset-top,0px)]"
          style={{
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
            <WeekIndicator currentWeek={currentWeek} />
            {isCal && (!isViewingCurrentWeek || !DAY_META_MOBILE.some((day) => day.name === today)) && (
              <p className="w-full text-sm font-medium text-atelier-glow">{todayCaption}</p>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2 px-3 pb-2 pt-1">
            <WeekToggle currentWeek={currentWeek} activeTab={activeTab} setActiveTab={setActiveTab} />
            {SHOW_LIST_VIEW && <ViewToggle view={view} setView={setView} />}
          </div>
        </header>

        {/* Desktop header */}
        <header className="desktop-only flex w-full flex-none flex-wrap items-center justify-between gap-3 border-b border-atelier-hairline bg-atelier-panel px-5 py-2">
          <div className="flex items-center gap-3">
            <div>
              <h1 className="text-atelier-compact font-medium text-atelier-ink">Dərs Cədvəli</h1>
              <p className="text-sm text-atelier-body">M416a1 · AZTU</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            {isCal && !isViewingCurrentWeek && (
              <p className="text-sm font-medium text-atelier-glow">{todayCaption}</p>
            )}
            {filtered.length > 0 && (
              <span className="text-sm text-atelier-body">
                <span className="font-atelier-mono">{filtered.length}</span> dərs
              </span>
            )}
            <WeekToggle currentWeek={currentWeek} activeTab={activeTab} setActiveTab={setActiveTab} />
            {SHOW_LIST_VIEW && <ViewToggle view={view} setView={setView} />}
          </div>
        </header>

        {isBreakPreview ? <SemesterBreak /> : isCal ? (
          <div className="flex-1 min-h-0">
            <CalendarView lessons={filtered} tab={activeTab} clock={clock} overlayHeight={overlayHeight} onEventTap={setSelected} />
          </div>
        ) : (
          <div className="min-h-0 flex-1 overflow-y-auto" style={{ paddingBottom: overlayHeight, scrollPaddingBottom: overlayHeight }}>
            <div className="mx-auto max-w-6xl px-3 pt-2 md:px-5">{listContent}</div>
            <div className="flex justify-center px-3 pb-3">
              <span className="text-center text-sm text-atelier-body">
                © 2026 AZTU M416a1 · Samir Jumshudzada
              </span>
            </div>
          </div>
        )}
        {!isBreakPreview && <ScheduleDock next={next} weekendWeek={weekendWeek} activeTab={activeTab} minute={clock.minute} onLesson={setSelected} onWeek={setActiveTab} onResize={setOverlayHeight} />}
      </div>

      {/* Detail sheet */}
      <DetailSheet lesson={selected} onClose={() => setSelected(null)} />
    </div>
  );
}

const examTime = "18:30";

function ExamIcon({ name }: { name: "calendar" | "clock" | "down" }) {
  return (
    <svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      {name === "calendar" ? <><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 10h18"/></> :
        name === "clock" ? <><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></> : <path d="m6 9 6 6 6-6"/>}
    </svg>
  );
}

function ExamSchedule({ date, minute }: { date: number; minute: number }) {
  const next = EXAMS.find(exam => exam.date > date || (exam.date === date && minute <= toMin(examTime)));
  const days = next ? (next.date - date) / DAY_MS : 0;
  return (
    <main lang="az" className="h-dvh overflow-y-auto bg-[#090a0d] px-4 pt-[max(24px,env(safe-area-inset-top))] pb-[max(32px,env(safe-area-inset-bottom))] sm:px-6 sm:pt-12">
      <div className="mx-auto max-w-[880px]">
        <header className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-atelier-compact font-semibold sm:text-atelier-display">İmtahan cədvəli</h1>
          <div className="flex items-center gap-3 text-sm font-medium text-atelier-body">AZTU <span className="rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-white">M416a1</span></div>
        </header>
        <section className="relative isolate overflow-hidden rounded-[20px] border border-blue-300/25 bg-linear-to-r from-[#092659] via-[#103e92] to-[#1269ed] p-5 sm:p-8">
          <svg aria-hidden="true" viewBox="0 0 880 190" preserveAspectRatio="none" className="absolute inset-0 -z-10 size-full opacity-50 sm:opacity-90">
            {Array.from({length: 44}, (_, i) => <path key={i} d={`M 80 ${240+i} C 430 ${240-i*5} 475 ${-100+i*10} 681 ${90+i*2} S 900 ${-80+i*6} 980 ${-30+i*5}`} fill="none" stroke="#85d3ff" strokeWidth="0.9" opacity={0.12+i*0.009}/>)}
          </svg>
          {next ? <>
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="flex items-center gap-2 text-sm font-medium text-blue-100"><span className="size-2 rounded-full bg-sky-300 ring-4 ring-sky-300/15"/>Növbəti imtahan</h2>
              <span className="rounded-full bg-white/15 px-2.5 py-1 text-xs font-semibold">{days ? `${days} gün qalıb` : "Bu gün"}</span>
            </div>
            <p className="mt-4 text-xl font-semibold tracking-tight sm:max-w-[75%] sm:text-[28px] sm:leading-tight">{next.subject}</p>
            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 font-medium text-blue-50 sm:text-base">
              <span className="flex items-center gap-2"><ExamIcon name="calendar"/>{new Date(next.date).getUTCDate()} yanvar, {AZ_DAY_BY_JS[new Date(next.date).getUTCDay()]}</span>
              <span className="flex items-center gap-2 border-l border-white/30 pl-4"><ExamIcon name="clock"/>{examTime}</span>
            </div>
          </> : <h2 className="text-xl font-semibold">Qarşıda imtahan yoxdur</h2>}
        </section>
        <div className="mt-8 mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold tracking-tight sm:text-xl">Bütün imtahanlar <span className="ml-1 rounded-md bg-white/10 px-2 py-0.5 align-middle text-sm text-atelier-body">{EXAMS.length}</span></h2>
          <span className="text-atelier-muted">Yanvar 2027</span>
        </div>
        <ol className="divide-y divide-white/10 overflow-hidden rounded-[18px] border border-white/10 bg-[#17181d]">
          {EXAMS.map((exam, index) => {
            const day = new Date(exam.date);
            const active = exam === next;
            return (
              <li key={exam.date} className={active ? "bg-[#132038]" : ""}>
                <details className="group">
                  <summary className="flex cursor-pointer list-none items-center gap-3 px-3 py-4 transition-colors hover:bg-white/5 sm:gap-5 sm:px-6 [&::-webkit-details-marker]:hidden">
                    <time aria-label={examDateFormat.format(day)} dateTime={day.toISOString().slice(0,10)} className={`flex w-12 shrink-0 flex-col items-center rounded-xl py-1.5 sm:w-14 ${active ? "bg-[#2075ed]" : "bg-white/7"}`}>
                      <span className="text-xl leading-6 font-semibold">{String(day.getUTCDate()).padStart(2,"0")}</span>
                      <span className="text-xs font-medium">yan</span>
                    </time>
                    <span className="min-w-0 flex-1">
                      <span className="block leading-snug font-semibold sm:text-base">{exam.subject}</span>
                      <span className="mt-1 flex flex-wrap items-center gap-x-2 text-[13px] text-atelier-muted sm:text-sm">{AZ_DAY_BY_JS[day.getUTCDay()]}
                        <span className="sm:hidden">· {examTime}</span>
                        {active && <span className="font-medium text-blue-400">· Növbəti</span>}
                      </span>
                    </span>
                    <span className="hidden items-center gap-2 font-medium tabular-nums text-atelier-body sm:flex"><ExamIcon name="clock"/>{examTime}</span>
                    <span className="text-atelier-muted transition-transform group-open:rotate-180"><ExamIcon name="down"/></span>
                  </summary>
                  <dl className="grid gap-3 px-4 pb-5 text-sm sm:grid-cols-3 sm:pl-[100px]">
                    <div><dt className="text-atelier-muted">Müəllim</dt><dd>{exam.teacher}</dd></div>
                    <div><dt className="text-atelier-muted">Assistent</dt><dd>{exam.assistant}</dd></div>
                    <div><dt className="text-atelier-muted">Auditoriya</dt><dd>Göstərilməyib</dd></div>
                    {index > 0 && <div className="sm:col-span-3 text-atelier-body">Əvvəlki imtahandan sonra {(exam.date - EXAMS[index - 1].date) / DAY_MS - 1} gün fasilə</div>}
                  </dl>
                </details>
              </li>
            );
          })}
        </ol>
      </div>
    </main>
  );
}
