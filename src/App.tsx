import { useState, useEffect, useCallback } from "react";
import {
  Avatar,
  Badge,
  Button,
  ClickableCard,
  BottomSheet,
  Dialog,
  SideNav,
  SideNavItem,
  SideNavSection,
  TabList,
  Tab,
  Text,
  Divider,
  HStack,
  VStack,
  Section,
} from "@astryxdesign/core";

// ── Types ──────────────────────────────────────────────────────────────
type WeekFilter = "ust" | "alt";
type LessonWeek = "her" | "ust" | "alt";
type LessonType = "Mühazirə" | "Seminar";

interface Lesson {
  id: string;
  day: string;
  time: string;
  week: LessonWeek;
  subject: string;
  type: LessonType;
  teacher: string;
  room: string;
}

// ── Data ───────────────────────────────────────────────────────────────
const DAY_ORDER = ["Çərşənbə axşamı", "Çərşənbə", "Cümə axşamı", "Cümə"];

const LESSONS: Lesson[] = [
  { id: "1", day: "Çərşənbə axşamı", time: "19:00 – 20:20", week: "her",  subject: "Tullantı sularının emalı və təkrar istifadəsi",              type: "Mühazirə", teacher: "Şirinova Nəcibə",  room: "4-512" },
  { id: "2", day: "Çərşənbə axşamı", time: "20:30 – 21:50", week: "her",  subject: "Rektifikasiya və adsorbsiya prosesləri",                      type: "Mühazirə", teacher: "Eyvazova Şükufə", room: "3-508" },
  { id: "3", day: "Çərşənbə",        time: "19:00 – 20:20", week: "her",  subject: "Bərk sənaye tullantıları",                                    type: "Mühazirə", teacher: "Mirzəyeva Gülnaz", room: "4-508" },
  { id: "4", day: "Çərşənbə",        time: "20:30 – 21:50", week: "her",  subject: "Praktikum: Mühəndis hesablama və simulyasiya (MATLAB/Python)", type: "Seminar",  teacher: "Əbilova Ülviyyə",  room: "3-508" },
  { id: "5", day: "Cümə axşamı",     time: "19:00 – 20:20", week: "ust",  subject: "Tullantı sularının emalı və təkrar istifadəsi",              type: "Seminar",  teacher: "Şirinova Nəcibə",  room: "3-508" },
  { id: "6", day: "Cümə axşamı",     time: "19:00 – 20:20", week: "alt",  subject: "Bərk sənaye tullantıları",                                    type: "Seminar",  teacher: "Mirzəyeva Gülnaz", room: "3-512" },
  { id: "7", day: "Cümə axşamı",     time: "20:30 – 21:50", week: "ust",  subject: "Rektifikasiya və adsorbsiya prosesləri",                      type: "Seminar",  teacher: "Eyvazova Şükufə", room: "4-120" },
  { id: "8", day: "Cümə",            time: "19:00 – 20:20", week: "her",  subject: "RME1 – Tədqiqat metodları",                                   type: "Mühazirə", teacher: "Əliyeva Həcər",    room: "4-508" },
];

// ── Week logic ─────────────────────────────────────────────────────────
const UST_REF = new Date("2026-09-14T00:00:00");

function getCurrentWeek(): WeekFilter {
  const idx = Math.floor((Date.now() - UST_REF.getTime()) / (7 * 864e5));
  return idx % 2 === 0 ? "ust" : "alt";
}

// ── AZ day from JS day index ───────────────────────────────────────────
const AZ_DAY_BY_JS: Record<number, string> = {
  0: "Bazar", 1: "Bazar ertəsi", 2: "Çərşənbə axşamı",
  3: "Çərşənbə", 4: "Cümə axşamı", 5: "Cümə", 6: "Şənbə",
};

// ── Lesson utilities ───────────────────────────────────────────────────
function toMin(t: string): number {
  const [h, m] = t.trim().split(":").map(Number);
  return h * 60 + m;
}
function parseRange(time: string): { start: number; end: number } {
  const [a, b] = time.split("–").map(s => s.trim());
  return { start: toMin(a), end: b ? toMin(b) : toMin(a) + 80 };
}

function filterLessons(lessons: Lesson[], tab: WeekFilter): Lesson[] {
  return lessons.filter(l => l.week === tab || l.week === "her");
}

function groupByDay(lessons: Lesson[]): { day: string; items: Lesson[] }[] {
  const map: Record<string, Lesson[]> = {};
  for (const d of DAY_ORDER) map[d] = [];
  for (const l of lessons) if (map[l.day] != null) map[l.day].push(l);
  return DAY_ORDER
    .filter(d => map[d].length > 0)
    .map(d => ({ day: d, items: map[d].sort((a, b) => parseRange(a.time).start - parseRange(b.time).start) }));
}

// ── Next class ─────────────────────────────────────────────────────────
interface NextClassResult {
  lesson: Lesson;
  isNow: boolean;
  minutesAway: number;
}

function getNextClass(lessons: Lesson[]): NextClassResult | null {
  const now = new Date();
  const todayJS = now.getDay();
  const nowMin = now.getHours() * 60 + now.getMinutes();

  for (let offset = 0; offset < 7; offset++) {
    const jsDay = (todayJS + offset) % 7;
    const azDay = AZ_DAY_BY_JS[jsDay];
    const dayLessons = lessons
      .filter(l => l.day === azDay)
      .sort((a, b) => parseRange(a.time).start - parseRange(b.time).start);
    const upcoming = offset === 0
      ? dayLessons.filter(l => parseRange(l.time).end > nowMin)
      : dayLessons;
    if (upcoming.length) {
      const l = upcoming[0];
      const { start, end } = parseRange(l.time);
      const isNow = offset === 0 && nowMin >= start && nowMin < end;
      const minutesAway = isNow ? 0 : offset === 0 ? start - nowMin : offset * 1440 - nowMin + start;
      return { lesson: l, isNow, minutesAway };
    }
  }
  return null;
}

function fmtCountdown(mins: number): string {
  if (mins < 60) return `${mins} dəq`;
  const h = Math.floor(mins / 60), m = mins % 60;
  return m ? `${h} s ${m} dəq` : `${h} saat`;
}

// ── Hooks ──────────────────────────────────────────────────────────────
function useTick(ms: number) {
  const [, set] = useState(0);
  useEffect(() => {
    const id = setInterval(() => set(n => n + 1), ms);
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

// ── Badge helpers ──────────────────────────────────────────────────────
type AstryxBadgeVariant = "neutral" | "blue" | "green" | "orange" | "purple" | "red" | "cyan" | "teal" | "yellow" | "pink";

function typeBadgeVariant(type: LessonType): AstryxBadgeVariant {
  return type === "Mühazirə" ? "blue" : "green";
}

function weekBadgeVariant(week: LessonWeek): AstryxBadgeVariant {
  if (week === "her") return "neutral";
  return week === "ust" ? "orange" : "purple";
}

function weekLabel(week: LessonWeek): string {
  if (week === "her") return "Hər həftə";
  return week === "ust" ? "Üst həftə" : "Alt həftə";
}

// ── Calendar helpers ───────────────────────────────────────────────────
const SLOT_H  = 60;
const CAL_START = 18;
const CAL_END   = 22;
const HOURS = Array.from({ length: CAL_END - CAL_START + 1 }, (_, i) => CAL_START + i);

const DAY_META_ALL = [
  { name: "Bazar ertəsi",    short: "B.e", offset: 0 },
  { name: "Çərşənbə axşamı", short: "Ç.a", offset: 1 },
  { name: "Çərşənbə",        short: "Çər", offset: 2 },
  { name: "Cümə axşamı",     short: "C.a", offset: 3 },
  { name: "Cümə",            short: "Cüm", offset: 4 },
  { name: "Şənbə",           short: "Şən", offset: 5 },
  { name: "Bazar",           short: "Baz", offset: 6 },
];
const DAY_META_MOBILE = DAY_META_ALL.slice(1, 5);

interface Placed { lesson: Lesson; col: number; cols: number; top: number; height: number; }

function layoutDay(lessons: Lesson[]): Placed[] {
  const parsed = lessons.map(l => {
    const { start, end } = parseRange(l.time);
    return { lesson: l, start: start / 60, end: end / 60 };
  }).sort((a, b) => a.start - b.start);
  const placed: Placed[] = [];
  const colEnds: number[][] = [];
  for (const ev of parsed) {
    let col = 0;
    while (colEnds[col] && colEnds[col].some(e => e > ev.start)) col++;
    (colEnds[col] ??= []).push(ev.end);
    placed.push({ lesson: ev.lesson, col, cols: 0, top: (ev.start - CAL_START) * SLOT_H, height: (ev.end - ev.start) * SLOT_H });
  }
  const totalCols = colEnds.length || 1;
  return placed.map(p => ({ ...p, cols: totalCols }));
}

// ── Lesson detail sheet ────────────────────────────────────────────────
function LessonDetail({ lesson }: { lesson: Lesson }) {
  return (
    <div style={{ padding: "var(--spacing-5)" }}>
      <VStack gap={4}>
        {/* header */}
        <HStack gap={3} style={{ alignItems: "flex-start" }}>
          <Avatar name={lesson.teacher} size={48} />
          <div style={{ flex: 1, minWidth: 0 }}>
            <Text size="lg" weight="semibold" style={{ lineHeight: 1.3, marginBottom: "var(--spacing-2)" }}>
              {lesson.subject}
            </Text>
            <HStack gap={2} style={{ flexWrap: "wrap" }}>
              <Badge variant={typeBadgeVariant(lesson.type)} label={lesson.type} />
              <Badge variant={weekBadgeVariant(lesson.week)} label={weekLabel(lesson.week)} />
            </HStack>
          </div>
        </HStack>

        <Divider />

        {/* details */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "var(--spacing-4)" }}>
          <div>
            <Text size="sm" color="secondary" style={{ marginBottom: "var(--spacing-1)" }}>Vaxt</Text>
            <Text weight="semibold">{lesson.time}</Text>
          </div>
          <div>
            <Text size="sm" color="secondary" style={{ marginBottom: "var(--spacing-1)" }}>Otaq</Text>
            <Text weight="semibold">{lesson.room}</Text>
          </div>
          <div>
            <Text size="sm" color="secondary" style={{ marginBottom: "var(--spacing-1)" }}>Gün</Text>
            <Text weight="semibold">{lesson.day}</Text>
          </div>
          <div>
            <Text size="sm" color="secondary" style={{ marginBottom: "var(--spacing-1)" }}>Növ</Text>
            <Text weight="semibold">{lesson.type}</Text>
          </div>
        </div>

        <Divider />

        {/* teacher */}
        <div>
          <Text size="sm" color="secondary" style={{ marginBottom: "var(--spacing-2)" }}>Müəllim</Text>
          <HStack gap={3} style={{ alignItems: "center" }}>
            <Avatar name={lesson.teacher} size={36} />
            <Text weight="semibold">{lesson.teacher}</Text>
          </HStack>
        </div>
      </VStack>
    </div>
  );
}

// ── Next class banner ──────────────────────────────────────────────────
function NextClassBanner({ tab, onOpen }: { tab: WeekFilter; onOpen: (l: Lesson) => void }) {
  useTick(30000);
  const nc = getNextClass(filterLessons(LESSONS, tab));
  if (!nc) return null;

  return (
    <ClickableCard
      label={nc.lesson.subject}
      onClick={() => onOpen(nc.lesson)}
      elevation="low"
      padding={4}
      style={{ marginBottom: "var(--spacing-5)" }}
    >
      <HStack gap={3} style={{ alignItems: "center" }}>
        <Avatar name={nc.lesson.teacher} size={40} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <Text size="sm" color="secondary" style={{ marginBottom: "var(--spacing-1)", textTransform: "uppercase", letterSpacing: "0.06em", fontSize: "var(--font-size-xs)", fontWeight: "var(--font-weight-semibold)" }}>
            {nc.isNow ? "İndi gedir" : "Növbəti dərs"}
          </Text>
          <Text weight="semibold" style={{ overflow: "hidden", whiteSpace: "nowrap", textOverflow: "ellipsis" }}>
            {nc.lesson.subject}
          </Text>
          <Text size="sm" color="secondary">
            {nc.isNow ? nc.lesson.time : `${fmtCountdown(nc.minutesAway)} sonra · ${nc.lesson.time}`}
          </Text>
        </div>
        {nc.isNow
          ? <div className="pulse-dot" style={{ width: 10, height: 10, borderRadius: 999, background: "var(--color-success)", flexShrink: 0 }} />
          : <Badge variant="neutral" label={nc.lesson.room} />
        }
      </HStack>
    </ClickableCard>
  );
}

// ── Single lesson card ─────────────────────────────────────────────────
function LessonCard({ lesson, delay, onOpen }: { lesson: Lesson; delay: number; onOpen: (l: Lesson) => void }) {
  return (
    <div className="fade-up" style={{ animationDelay: `${delay}s` }}>
      <ClickableCard label={lesson.subject} onClick={() => onOpen(lesson)} elevation="low" padding={3}>
        <HStack gap={3} style={{ alignItems: "center" }}>
          <Avatar name={lesson.teacher} size={40} />
          <div style={{ flex: 1, minWidth: 0 }}>
            <Text weight="semibold" style={{ lineHeight: 1.35, marginBottom: "var(--spacing-1)", overflow: "hidden", display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical" }}>
              {lesson.subject}
            </Text>
            <Text size="sm" color="secondary" style={{ overflow: "hidden", whiteSpace: "nowrap", textOverflow: "ellipsis" }}>
              {lesson.time} · {lesson.teacher}
            </Text>
          </div>
          <div style={{ flexShrink: 0, display: "flex", flexDirection: "column", alignItems: "flex-end", gap: "var(--spacing-1-5)" }}>
            <Badge variant="neutral" label={lesson.room} />
            <Badge variant={typeBadgeVariant(lesson.type)} label={lesson.type} />
          </div>
        </HStack>
      </ClickableCard>
    </div>
  );
}

// ── List view ──────────────────────────────────────────────────────────
function ListView({ tab, onOpen }: { tab: WeekFilter; onOpen: (l: Lesson) => void }) {
  const groups = groupByDay(filterLessons(LESSONS, tab));

  if (groups.length === 0) {
    return (
      <div style={{ textAlign: "center", padding: "var(--spacing-12) var(--spacing-6)" }}>
        <Text size="xl" style={{ marginBottom: "var(--spacing-2)" }}>📭</Text>
        <Text color="secondary">Bu həftə üçün dərs tapılmadı</Text>
      </div>
    );
  }

  let cardIndex = 0;
  return (
    <VStack gap={6}>
      {groups.map(({ day, items }) => (
        <Section key={day}>
          <Text size="sm" color="secondary" style={{ fontWeight: "var(--font-weight-semibold)", letterSpacing: "0.06em", textTransform: "uppercase", marginBottom: "var(--spacing-3)" }}>
            {day}
          </Text>
          <VStack gap={2}>
            {items.map((lesson) => {
              const delay = cardIndex++ * 0.05;
              return <LessonCard key={lesson.id} lesson={lesson} delay={delay} onOpen={onOpen} />;
            })}
          </VStack>
        </Section>
      ))}
    </VStack>
  );
}

// ── Calendar view ──────────────────────────────────────────────────────
function CalendarView({ tab, onOpen }: { tab: WeekFilter; onOpen: (l: Lesson) => void }) {
  const isMobile = useIsMobile();
  const days = isMobile ? DAY_META_MOBILE : DAY_META_ALL;
  const lessons = filterLessons(LESSONS, tab);
  const totalPx = (CAL_END - CAL_START + 1) * SLOT_H;

  const TYPE_COLOR: Record<LessonType, { bg: string; text: string }> = {
    Mühazirə: { bg: "var(--color-background-blue)", text: "var(--color-text-blue)" },
    Seminar:  { bg: "var(--color-background-green)", text: "var(--color-text-green)" },
  };

  return (
    <div style={{ overflowX: "auto", background: "var(--color-background-surface)", borderRadius: "var(--radius-container)", boxShadow: "var(--shadow-low)", border: "1px solid var(--color-border)" }}>
      <div className="cal-grid" style={{ minWidth: isMobile ? 340 : 660 }}>
        {/* header row */}
        <div className="cal-corner" style={{ padding: "var(--spacing-2) 0" }} />
        {days.map(d => (
          <div key={d.name} className="cal-colhead" style={{ textAlign: "center", padding: "var(--spacing-2) var(--spacing-1)" }}>
            <Text size="sm" color="secondary" style={{ fontWeight: "var(--font-weight-semibold)", fontSize: "var(--font-size-xs)", letterSpacing: "0.06em", textTransform: "uppercase" }}>
              {d.short}
            </Text>
          </div>
        ))}

        {/* gutter + event columns */}
        <div style={{ gridColumn: 1, gridRow: 2, position: "relative", height: totalPx }}>
          {HOURS.map(h => (
            <div key={h} className="cal-gutter" style={{ position: "absolute", top: (h - CAL_START) * SLOT_H, left: 0, right: 0, height: SLOT_H, display: "flex", alignItems: "flex-start", paddingTop: "var(--spacing-1)" }}>
              <span style={{ fontSize: "var(--font-size-xs)", color: "var(--color-text-disabled)", textAlign: "right", width: "100%", paddingRight: "var(--spacing-2)" }}>{h}:00</span>
            </div>
          ))}
        </div>
        {days.map((d, di) => {
          const placed = layoutDay(lessons.filter(l => l.day === d.name));
          return (
            <div key={d.name} className="cal-col" style={{ gridColumn: di + 2, gridRow: 2, position: "relative", height: totalPx }}>
              {HOURS.map(h => (
                <div key={h} style={{ position: "absolute", top: (h - CAL_START) * SLOT_H, left: 0, right: 0, height: SLOT_H, borderBottom: "1px solid var(--color-border)" }} />
              ))}
              {placed.map((p, i) => {
                const c = TYPE_COLOR[p.lesson.type];
                const w = 100 / p.cols;
                return (
                  <div key={i} className="cal-event" onClick={() => onOpen(p.lesson)} style={{
                    top: p.top, height: p.height - 2,
                    left: `${p.col * w}%`, width: `calc(${w}% - 3px)`,
                    background: c.bg,
                    border: `1px solid var(--color-border-${p.lesson.type === "Mühazirə" ? "blue" : "green"})`,
                    padding: "var(--spacing-1) var(--spacing-1-5)",
                  }}>
                    <p style={{ fontSize: "var(--font-size-xs)", fontWeight: "var(--font-weight-semibold)", color: c.text, lineHeight: 1.3, overflow: "hidden", display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical" }}>
                      {p.lesson.subject}
                    </p>
                    <p style={{ fontSize: "var(--font-size-xs)", color: c.text, opacity: 0.75, marginTop: "var(--spacing-0-5)" }}>{p.lesson.time}</p>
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

// ── Detail modal (BottomSheet on mobile, Dialog on desktop) ────────────
function DetailModal({ lesson, onClose, isMobile }: { lesson: Lesson | null; onClose: () => void; isMobile: boolean }) {
  const isOpen = lesson !== null;

  if (isMobile) {
    return (
      <BottomSheet
        isOpen={isOpen}
        onOpenChange={open => { if (!open) onClose(); }}
        label={lesson?.subject ?? "Dərs detalları"}
      >
        {lesson && (
          <>
            <LessonDetail lesson={lesson} />
            <div style={{ padding: "0 var(--spacing-5) var(--spacing-5)" }}>
              <Button label="Bağla" variant="secondary" width="fill" onClick={onClose} />
            </div>
          </>
        )}
      </BottomSheet>
    );
  }

  return (
    <Dialog
      isOpen={isOpen}
      onOpenChange={open => { if (!open) onClose(); }}
      width={480}
    >
      {lesson && (
        <>
          <LessonDetail lesson={lesson} />
          <div style={{ padding: "0 var(--spacing-5) var(--spacing-5)", display: "flex", justifyContent: "flex-end" }}>
            <Button label="Bağla" variant="secondary" onClick={onClose} />
          </div>
        </>
      )}
    </Dialog>
  );
}

// ── Desktop sidebar ────────────────────────────────────────────────────
function DesktopSidebar({ tab, onTabChange, view, onViewChange }: {
  tab: WeekFilter;
  onTabChange: (t: WeekFilter) => void;
  view: "list" | "cal";
  onViewChange: (v: "list" | "cal") => void;
}) {
  const cw = getCurrentWeek();

  return (
    <SideNav
      header={
        <div style={{ padding: "var(--spacing-4) var(--spacing-3)" }}>
          <Text size="sm" color="secondary" style={{ marginBottom: "var(--spacing-1)", fontSize: "var(--font-size-xs)", textTransform: "uppercase", letterSpacing: "0.08em", fontWeight: "var(--font-weight-semibold)" }}>
            AZTU · M416a1
          </Text>
          <Text size="xl" weight="semibold">Dərs Cədvəli</Text>
        </div>
      }
      style={{ width: 220, position: "fixed", top: 0, left: 0, bottom: 0, zIndex: 50 }}
    >
      <SideNavSection title="Görünüş">
        <SideNavItem
          label="Siyahı"
          isSelected={view === "list"}
          onClick={() => onViewChange("list")}
        />
        <SideNavItem
          label="Cədvəl"
          isSelected={view === "cal"}
          onClick={() => onViewChange("cal")}
        />
      </SideNavSection>

      <SideNavSection title="Həftə">
        <SideNavItem
          label="Üst həftə"
          isSelected={tab === "ust"}
          endContent={cw === "ust" ? <Badge variant="orange" label="Cari" /> : undefined}
          onClick={() => onTabChange("ust")}
        />
        <SideNavItem
          label="Alt həftə"
          isSelected={tab === "alt"}
          endContent={cw === "alt" ? <Badge variant="purple" label="Cari" /> : undefined}
          onClick={() => onTabChange("alt")}
        />
      </SideNavSection>
    </SideNav>
  );
}

// ── App ────────────────────────────────────────────────────────────────
export default function App() {
  const [tab, setTab]           = useState<WeekFilter>(getCurrentWeek);
  const [view, setView]         = useState<"list" | "cal">("list");
  const [selected, setSelected] = useState<Lesson | null>(null);
  const isMobile                = useIsMobile();
  const cw                      = getCurrentWeek();

  const handleOpen   = useCallback((l: Lesson) => setSelected(l), []);
  const handleClose  = useCallback(() => setSelected(null), []);

  return (
    <>
      {/* Desktop sidebar */}
      <div className="desktop-only">
        <DesktopSidebar tab={tab} onTabChange={setTab} view={view} onViewChange={setView} />
      </div>

      {/* Main content */}
      <div style={{ marginLeft: isMobile ? 0 : 220, minHeight: "100dvh", display: "flex", flexDirection: "column" }}>

        {/* Top header */}
        <div style={{ background: "var(--color-background-surface)", borderBottom: "1px solid var(--color-border)", padding: "var(--spacing-4) var(--spacing-5)" }}>
          <HStack gap={3} style={{ alignItems: "center", justifyContent: "space-between", marginBottom: isMobile ? "var(--spacing-4)" : 0 }}>
            <div>
              <Text size="sm" color="secondary" style={{ fontSize: "var(--font-size-xs)", textTransform: "uppercase", letterSpacing: "0.08em", fontWeight: "var(--font-weight-semibold)" }}>
                AZTU · M416a1
              </Text>
              <Text size="xl" weight="semibold">Dərs Cədvəli</Text>
            </div>
            <div className="desktop-only">
              <Button
                label={view === "list" ? "Cədvəl görünüşü" : "Siyahı görünüşü"}
                variant="secondary"
                onClick={() => setView(v => v === "list" ? "cal" : "list")}
              />
            </div>
            <div className="mobile-only">
              <Button
                label={view === "list" ? "Cədvəl" : "Siyahı"}
                variant="secondary"
                onClick={() => setView(v => v === "list" ? "cal" : "list")}
              />
            </div>
          </HStack>

          {/* Week tab filter */}
          <TabList value={tab} onChange={v => setTab(v as WeekFilter)} layout="hug">
            <Tab
              value="ust"
              label="Üst həftə"
              endContent={cw === "ust" ? <Badge variant="orange" label="Cari" /> : undefined}
            />
            <Tab
              value="alt"
              label="Alt həftə"
              endContent={cw === "alt" ? <Badge variant="purple" label="Cari" /> : undefined}
            />
          </TabList>
        </div>

        {/* Content area */}
        <div style={{ flex: 1, padding: "var(--spacing-5)", maxWidth: 860, width: "100%" }}>
          {view === "list" ? (
            <>
              <NextClassBanner tab={tab} onOpen={handleOpen} />
              <ListView tab={tab} onOpen={handleOpen} />
            </>
          ) : (
            <CalendarView tab={tab} onOpen={handleOpen} />
          )}
        </div>
      </div>

      {/* Detail modal */}
      <DetailModal lesson={selected} onClose={handleClose} isMobile={isMobile} />
    </>
  );
}
