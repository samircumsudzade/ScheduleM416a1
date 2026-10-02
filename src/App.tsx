import { useState, useEffect, useCallback } from "react";
import {
  AppShell,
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

const AZ_DAY_BY_JS: Record<number, string> = {
  0: "Bazar", 1: "Bazar ertəsi", 2: "Çərşənbə axşamı",
  3: "Çərşənbə", 4: "Cümə axşamı", 5: "Cümə", 6: "Şənbə",
};

// ── Time utilities ─────────────────────────────────────────────────────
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
interface NextClassResult { lesson: Lesson; isNow: boolean; minutesAway: number; }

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
      const { start } = parseRange(l.time);
      const isNow = offset === 0 && nowMin >= start;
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

// ── Badge variant helpers ──────────────────────────────────────────────
type BadgeVariant = "neutral" | "blue" | "green" | "orange" | "purple";

function typeBadgeVariant(type: LessonType): BadgeVariant {
  return type === "Mühazirə" ? "blue" : "green";
}

function weekLabel(week: LessonWeek): string {
  if (week === "her") return "Hər həftə";
  return week === "ust" ? "Üst həftə" : "Alt həftə";
}

// ── Calendar helpers ───────────────────────────────────────────────────
const SLOT_H   = 64;
const CAL_START = 18;
const CAL_END   = 22;
const HOURS = Array.from({ length: CAL_END - CAL_START + 1 }, (_, i) => CAL_START + i);

const DAY_META_ALL = [
  { name: "Bazar ertəsi",    short: "B.e" },
  { name: "Çərşənbə axşamı", short: "Ç.a" },
  { name: "Çərşənbə",        short: "Çər" },
  { name: "Cümə axşamı",     short: "C.a" },
  { name: "Cümə",            short: "Cüm" },
  { name: "Şənbə",           short: "Şən" },
  { name: "Bazar",           short: "Baz" },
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

// ── Lesson detail content ──────────────────────────────────────────────
function LessonDetail({ lesson }: { lesson: Lesson }) {
  return (
    <div style={{ padding: "var(--spacing-5)" }}>
      <VStack gap={5}>
        {/* Teacher + subject */}
        <HStack gap={3} style={{ alignItems: "flex-start" }}>
          <Avatar name={lesson.teacher} size={48} />
          <div style={{ flex: 1, minWidth: 0 }}>
            <Text type="label" style={{ lineHeight: 1.35, display: "block", marginBottom: "var(--spacing-2)" }}>
              {lesson.subject}
            </Text>
            <HStack gap={2} style={{ flexWrap: "wrap" }}>
              <Badge variant={typeBadgeVariant(lesson.type)} label={lesson.type} />
              <Badge variant={lesson.week === "ust" ? "orange" : lesson.week === "alt" ? "purple" : "neutral"} label={weekLabel(lesson.week)} />
            </HStack>
          </div>
        </HStack>

        <Divider />

        {/* Meta grid */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "var(--spacing-4)" }}>
          {[
            { label: "Vaxt", value: lesson.time },
            { label: "Otaq", value: lesson.room },
            { label: "Gün",  value: lesson.day  },
            { label: "Növ",  value: lesson.type },
          ].map(({ label, value }) => (
            <div key={label}>
              <Text type="supporting" style={{ display: "block", marginBottom: "var(--spacing-1)" }}>{label}</Text>
              <Text type="label">{value}</Text>
            </div>
          ))}
        </div>

        <Divider />

        {/* Teacher card */}
        <HStack gap={3} style={{ alignItems: "center", background: "var(--color-background-muted)", borderRadius: "var(--radius-container)", padding: "var(--spacing-3)" }}>
          <Avatar name={lesson.teacher} size={36} />
          <div>
            <Text type="supporting" style={{ display: "block", marginBottom: "var(--spacing-0-5)" }}>Müəllim</Text>
            <Text type="label">{lesson.teacher}</Text>
          </div>
        </HStack>
      </VStack>
    </div>
  );
}

// ── Next class banner ──────────────────────────────────────────────────
function NextClassBanner({ tab, onOpen }: { tab: WeekFilter; onOpen: (l: Lesson) => void }) {
  useTick(30000);
  const isMobile = useIsMobile();
  const nc = getNextClass(filterLessons(LESSONS, tab));
  if (!nc) return null;

  if (nc.isNow) {
    return (
      <div className="next-class-now" onClick={() => onOpen(nc.lesson)} role="button" tabIndex={0} onKeyDown={e => e.key === "Enter" && onOpen(nc.lesson)}>
        <HStack gap={3} style={{ alignItems: "center" }}>
          <div style={{ width: 44, height: 44, borderRadius: "var(--radius-full)", background: "rgba(255,255,255,0.2)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
            <div className="pulse-dot" style={{ width: 10, height: 10, borderRadius: "var(--radius-full)", background: "#fff" }} />
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <Text type="supporting" style={{ display: "block", color: "rgba(255,255,255,0.75)", textTransform: "uppercase", letterSpacing: "0.06em", fontSize: "var(--font-size-xs)", fontWeight: "var(--font-weight-semibold)", marginBottom: "var(--spacing-0-5)" }}>
              İndi gedir
            </Text>
            <Text type="label" style={{ color: "#fff", display: "block", overflow: "hidden", whiteSpace: "nowrap", textOverflow: "ellipsis" }}>
              {nc.lesson.subject}
            </Text>
            <Text type="supporting" style={{ color: "rgba(255,255,255,0.7)", display: "block" }}>
              {nc.lesson.time} · {nc.lesson.room}
            </Text>
          </div>
        </HStack>
      </div>
    );
  }

  if (isMobile) {
    return (
      <div className="next-class-upcoming" onClick={() => onOpen(nc.lesson)} role="button" tabIndex={0} onKeyDown={e => e.key === "Enter" && onOpen(nc.lesson)}>
        <div style={{ display: "flex", alignItems: "center", gap: "var(--spacing-2)", marginBottom: "var(--spacing-2)" }}>
          <Text type="supporting" style={{ color: "var(--color-accent)", textTransform: "uppercase", letterSpacing: "0.07em", fontSize: "var(--font-size-xs)", fontWeight: "var(--font-weight-bold)" }}>
            Növbəti dərs
          </Text>
          <Badge variant="orange" label={`${fmtCountdown(nc.minutesAway)} sonra`} />
        </div>
        <Text type="label" style={{ display: "block", overflow: "hidden", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", marginBottom: "var(--spacing-1-5)" } as React.CSSProperties}>
          {nc.lesson.subject}
        </Text>
        <div style={{ display: "flex", gap: "var(--spacing-2)", alignItems: "center" }}>
          <Text type="supporting" style={{ color: "var(--color-text-secondary)" }}>{nc.lesson.time}</Text>
          <Text type="supporting" style={{ color: "var(--color-text-disabled)" }}>·</Text>
          <Text type="supporting" style={{ color: "var(--color-text-secondary)" }}>{nc.lesson.room}</Text>
          <div style={{ marginLeft: "auto" }}>
            <Badge variant={typeBadgeVariant(nc.lesson.type)} label={nc.lesson.type} />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="next-class-upcoming" onClick={() => onOpen(nc.lesson)} role="button" tabIndex={0} onKeyDown={e => e.key === "Enter" && onOpen(nc.lesson)}>
      <HStack gap={3} style={{ alignItems: "flex-start" }}>
        <Avatar name={nc.lesson.teacher} size={48} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <HStack gap={2} style={{ alignItems: "center", marginBottom: "var(--spacing-1-5)" }}>
            <Text type="supporting" style={{ color: "var(--color-accent)", textTransform: "uppercase", letterSpacing: "0.07em", fontSize: "var(--font-size-xs)", fontWeight: "var(--font-weight-bold)" }}>
              Növbəti dərs
            </Text>
            <Badge variant="orange" label={`${fmtCountdown(nc.minutesAway)} sonra`} />
          </HStack>
          <Text type="label" style={{ display: "block", overflow: "hidden", whiteSpace: "nowrap", textOverflow: "ellipsis", marginBottom: "var(--spacing-1)" }}>
            {nc.lesson.subject}
          </Text>
          <HStack gap={2}>
            <Text type="supporting" style={{ color: "var(--color-text-secondary)" }}>
              {nc.lesson.time}
            </Text>
            <Text type="supporting" style={{ color: "var(--color-text-disabled)" }}>·</Text>
            <Text type="supporting" style={{ color: "var(--color-text-secondary)" }}>
              {nc.lesson.room}
            </Text>
            <Text type="supporting" style={{ color: "var(--color-text-disabled)" }}>·</Text>
            <Text type="supporting" style={{ color: "var(--color-text-secondary)" }}>
              {nc.lesson.teacher}
            </Text>
          </HStack>
        </div>
        <Badge variant={typeBadgeVariant(nc.lesson.type)} label={nc.lesson.type} />
      </HStack>
    </div>
  );
}

// ── Lesson card ────────────────────────────────────────────────────────
function LessonCard({ lesson, delay, onOpen, isMobile }: { lesson: Lesson; delay: number; onOpen: (l: Lesson) => void; isMobile: boolean }) {
  if (isMobile) {
    return (
      <div className="lesson-card-mobile fade-up" style={{ animationDelay: `${delay}s` }}
        onClick={() => onOpen(lesson)} role="button" tabIndex={0}
        onKeyDown={e => e.key === "Enter" && onOpen(lesson)}>
        <div className="lesson-card-mobile__stripe"
          style={{ background: lesson.type === "Mühazirə" ? "var(--color-background-blue)" : "var(--color-background-green)",
                   borderLeft: `4px solid ${lesson.type === "Mühazirə" ? "var(--color-border-blue)" : "var(--color-border-green)"}` }} />
        <div className="lesson-card-mobile__body">
          <div className="lesson-card-mobile__row1">
            <span className="lesson-card-mobile__time">{lesson.time}</span>
            <Badge variant={typeBadgeVariant(lesson.type)} label={lesson.type} />
          </div>
          <p className="lesson-card-mobile__subject">{lesson.subject}</p>
          <div className="lesson-card-mobile__row2">
            <span className="lesson-card-mobile__teacher">{lesson.teacher}</span>
            <span className="lesson-card-mobile__room">{lesson.room}</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fade-up lesson-card-anim" style={{ animationDelay: `${delay}s` }}>
      <ClickableCard label={lesson.subject} onClick={() => onOpen(lesson)} elevation="low" padding={3}>
        <HStack gap={3} style={{ alignItems: "center" }}>
          <Avatar name={lesson.teacher} size={40} />
          <div style={{ flex: 1, minWidth: 0 }}>
            <Text type="label" style={{ display: "-webkit-box", lineHeight: 1.35, marginBottom: "var(--spacing-1)", overflow: "hidden", WebkitLineClamp: 2, WebkitBoxOrient: "vertical" } as React.CSSProperties}>
              {lesson.subject}
            </Text>
            <Text type="supporting" style={{ display: "block", overflow: "hidden", whiteSpace: "nowrap", textOverflow: "ellipsis" }}>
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
  const isMobile = useIsMobile();
  const groups = groupByDay(filterLessons(LESSONS, tab));

  if (groups.length === 0) {
    return (
      <div style={{ textAlign: "center", padding: "var(--spacing-12) var(--spacing-6)", color: "var(--color-text-secondary)" }}>
        <div style={{ fontSize: 40, marginBottom: "var(--spacing-3)" }}>📭</div>
        <Text type="label">Bu həftə üçün dərs tapılmadı</Text>
      </div>
    );
  }

  let cardIndex = 0;
  return (
    <VStack gap={6}>
      {groups.map(({ day, items }) => (
        <div key={day}>
          <Text type="supporting" style={{ display: "block", fontWeight: "var(--font-weight-semibold)", letterSpacing: "0.06em", textTransform: "uppercase", marginBottom: "var(--spacing-3)" }}>
            {day}
          </Text>
          <VStack gap={2}>
            {items.map((lesson) => {
              const delay = cardIndex++ * 0.05;
              return <LessonCard key={lesson.id} lesson={lesson} delay={delay} onOpen={onOpen} isMobile={isMobile} />;
            })}
          </VStack>
        </div>
      ))}
    </VStack>
  );
}

// ── Calendar view ──────────────────────────────────────────────────────
function CalendarView({ tab, onOpen, isMobile }: { tab: WeekFilter; onOpen: (l: Lesson) => void; isMobile?: boolean }) {
  const days = isMobile ? DAY_META_MOBILE : DAY_META_ALL;
  const lessons = filterLessons(LESSONS, tab);
  const totalPx = (CAL_END - CAL_START + 1) * SLOT_H;

  const eventColors: Record<LessonType, { bg: string; border: string; text: string }> = {
    Mühazirə: { bg: "var(--color-background-blue)", border: "var(--color-border-blue)", text: "var(--color-text-blue)" },
    Seminar:  { bg: "var(--color-background-green)", border: "var(--color-border-green)", text: "var(--color-text-green)" },
  };

  return (
    <div className="cal-wrap">
      <div className="cal-grid" style={{ minWidth: isMobile ? 320 : 620 }}>
        {/* Header */}
        <div className="cal-corner" style={{ padding: "var(--spacing-2) 0" }} />
        {days.map(d => (
          <div key={d.name} className="cal-colhead">
            <Text type="supporting" style={{ fontWeight: "var(--font-weight-semibold)", fontSize: "var(--font-size-xs)", letterSpacing: "0.07em", textTransform: "uppercase" }}>
              {d.short}
            </Text>
          </div>
        ))}

        {/* Time gutter */}
        <div style={{ gridColumn: 1, gridRow: 2, position: "relative", height: totalPx }}>
          {HOURS.map(h => (
            <div key={h} className="cal-gutter" style={{ position: "absolute", top: (h - CAL_START) * SLOT_H, left: 0, right: 0, height: SLOT_H, display: "flex", alignItems: "flex-start", paddingTop: "var(--spacing-1)" }}>
              <span style={{ fontSize: "var(--font-size-xs)", color: "var(--color-text-disabled)", width: "100%", textAlign: "right", paddingRight: "var(--spacing-2)" }}>{h}:00</span>
            </div>
          ))}
        </div>

        {/* Day columns */}
        {days.map((d, di) => {
          const placed = layoutDay(lessons.filter(l => l.day === d.name));
          return (
            <div key={d.name} className="cal-col" style={{ gridColumn: di + 2, gridRow: 2, position: "relative", height: totalPx }}>
              {HOURS.map(h => (
                <div key={h} style={{ position: "absolute", top: (h - CAL_START) * SLOT_H, left: 0, right: 0, height: SLOT_H, borderBottom: "1px solid var(--color-border)" }} />
              ))}
              {placed.map((p, i) => {
                const c = eventColors[p.lesson.type];
                const w = 100 / p.cols;
                return (
                  <div key={i} className="cal-event" onClick={() => onOpen(p.lesson)} style={{
                    top: p.top, height: p.height - 2,
                    left: `${p.col * w + 1}%`, width: `calc(${w}% - 3px)`,
                    background: c.bg,
                    border: `1px solid ${c.border}`,
                    padding: "var(--spacing-1) var(--spacing-1-5)",
                  }}>
                    <p style={{ fontSize: "var(--font-size-xs)", fontWeight: "var(--font-weight-semibold)", color: c.text, lineHeight: 1.3, overflow: "hidden", display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical" }}>
                      {p.lesson.subject}
                    </p>
                    <p style={{ fontSize: "var(--font-size-xs)", color: c.text, opacity: 0.7, marginTop: 2 }}>{p.lesson.time}</p>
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

// ── Detail modal ───────────────────────────────────────────────────────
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
            <div style={{ padding: "0 var(--spacing-5) var(--spacing-6)" }}>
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
      aria-label={lesson?.subject ?? "Dərs detalları"}
    >
      {lesson && (
        <>
          <LessonDetail lesson={lesson} />
          <div style={{ padding: "0 var(--spacing-5) var(--spacing-6)", display: "flex", justifyContent: "flex-end", gap: "var(--spacing-2)" }}>
            <Button label="Bağla" variant="secondary" onClick={onClose} />
          </div>
        </>
      )}
    </Dialog>
  );
}

// ── Dark mode toggle ───────────────────────────────────────────────────
function DarkModeToggle({ isDark, onToggle }: { isDark: boolean; onToggle: () => void }) {
  return (
    <button
      onClick={onToggle}
      style={{
        display: "flex",
        alignItems: "center",
        gap: "var(--spacing-3)",
        width: "100%",
        padding: "var(--spacing-3) var(--spacing-4)",
        background: "none",
        border: "none",
        cursor: "pointer",
        color: "var(--color-text-secondary)",
        borderTop: "1px solid var(--color-border)",
      }}
      aria-label={isDark ? "Açıq rejimə keç" : "Tünd rejimə keç"}
    >
      <span style={{ fontSize: 16, lineHeight: 1, flexShrink: 0 }}>{isDark ? "○" : "●"}</span>
      <Text type="body" style={{ flex: 1, textAlign: "left" }}>
        {isDark ? "Açıq rejim" : "Tünd rejim"}
      </Text>
      {/* pill toggle */}
      <span style={{
        width: 36, height: 20, borderRadius: 10, flexShrink: 0,
        background: isDark ? "var(--color-accent)" : "var(--color-border-emphasized)",
        position: "relative", transition: "background 0.2s",
        display: "inline-block",
      }}>
        <span style={{
          position: "absolute", top: 2,
          left: isDark ? 18 : 2,
          width: 16, height: 16, borderRadius: "50%",
          background: "#fff", transition: "left 0.2s",
          boxShadow: "0 1px 3px rgba(0,0,0,0.2)",
        }} />
      </span>
    </button>
  );
}

// ── Sidebar nav content (shared between desktop + mobile drawer) ────────
function SideNavContent({ isDark, onToggleDark }: {
  isDark: boolean;
  onToggleDark: () => void;
}) {
  return (
    <SideNav
      header={
        <div style={{ padding: "var(--spacing-4) var(--spacing-4) var(--spacing-3)" }}>
          <Text type="supporting" style={{ display: "block", color: "var(--color-text-secondary)", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: "var(--spacing-1)", fontSize: "var(--font-size-xs)" }}>
            AZTU · M416a1
          </Text>
          <Text type="large" style={{ display: "block", color: "var(--color-text-primary)", fontWeight: "var(--font-weight-semibold)" }}>
            Dərs Cədvəli
          </Text>
        </div>
      }
      footer={<DarkModeToggle isDark={isDark} onToggle={onToggleDark} />}
    >
      <SideNavSection title="Semestr">
        <SideNavItem
          label="Semestr 1"
          isSelected={true}
          endContent={<Badge variant="blue" label="Aktiv" />}
          onClick={() => {/* future: semester navigation */}}
        />
      </SideNavSection>
    </SideNav>
  );
}

// ── SVG icon helpers ───────────────────────────────────────────────────
function IconList() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/>
      <circle cx="3" cy="6" r="1.2" fill="currentColor" stroke="none"/><circle cx="3" cy="12" r="1.2" fill="currentColor" stroke="none"/><circle cx="3" cy="18" r="1.2" fill="currentColor" stroke="none"/>
    </svg>
  );
}
function IconCal() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="4" width="18" height="18" rx="2.5"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>
    </svg>
  );
}
function IconSun() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="4"/><line x1="12" y1="2" x2="12" y2="4"/><line x1="12" y1="20" x2="12" y2="22"/>
      <line x1="4.93" y1="4.93" x2="6.34" y2="6.34"/><line x1="17.66" y1="17.66" x2="19.07" y2="19.07"/>
      <line x1="2" y1="12" x2="4" y2="12"/><line x1="20" y1="12" x2="22" y2="12"/>
      <line x1="4.93" y1="19.07" x2="6.34" y2="17.66"/><line x1="17.66" y1="6.34" x2="19.07" y2="4.93"/>
    </svg>
  );
}
function IconMoon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>
    </svg>
  );
}

// ── Mobile bottom navigation bar — two floating pills ─────────────────
function MobileBottomNav({
  tab, onTabChange, view, onViewChange, isDark, onToggleDark,
}: {
  tab: WeekFilter;
  onTabChange: (t: WeekFilter) => void;
  view: "list" | "cal";
  onViewChange: (v: "list" | "cal") => void;
  isDark: boolean;
  onToggleDark: () => void;
}) {
  const cw = getCurrentWeek();
  return (
    <nav className="fnav" aria-label="Alt naviqasiya">
      <div className="fnav__pill">
        {/* Section 1 — week selector */}
        {(["ust", "alt"] as WeekFilter[]).map(w => (
          <button
            key={w}
            className={`fnav__btn${tab === w ? " fnav__btn--active" : ""}`}
            onClick={() => onTabChange(w)}
            aria-pressed={tab === w}
          >
            <span className="fnav__label">{w === "ust" ? "Üst" : "Alt"}</span>
            {cw === w && <span className="fnav__dot" />}
          </button>
        ))}

        {/* Section divider */}
        <div className="fnav__sep" />

        {/* Section 2 — view + dark mode */}
        <button
          className={`fnav__btn fnav__btn--icon${view === "cal" ? " fnav__btn--active" : ""}`}
          onClick={() => onViewChange(view === "list" ? "cal" : "list")}
          aria-label={view === "list" ? "Cədvəl görünüşü" : "Siyahı görünüşü"}
        >
          {view === "list" ? <IconCal /> : <IconList />}
          <span className="fnav__label">{view === "list" ? "Cədvəl" : "Siyahı"}</span>
        </button>
        <div className="fnav__sep" />
        <button
          className="fnav__btn fnav__btn--icon"
          onClick={onToggleDark}
          aria-label={isDark ? "Açıq rejim" : "Tünd rejim"}
        >
          {isDark ? <IconSun /> : <IconMoon />}
          <span className="fnav__label">{isDark ? "Açıq" : "Tünd"}</span>
        </button>
      </div>
    </nav>
  );
}

// ── App ────────────────────────────────────────────────────────────────
export default function App() {
  const [tab, setTab]           = useState<WeekFilter>(getCurrentWeek);
  const [view, setView]         = useState<"list" | "cal">("list");
  const [selected, setSelected] = useState<Lesson | null>(null);
  const [isDark, setIsDark]     = useState(false);
  const isMobile                = useIsMobile();
  const cw                      = getCurrentWeek();

  const handleOpen  = useCallback((l: Lesson) => setSelected(l), []);
  const handleClose = useCallback(() => setSelected(null), []);

  const handleToggleDark = useCallback(() => {
    setIsDark(d => {
      const next = !d;
      const el = document.querySelector("[data-astryx-theme=\"neutral\"]");
      if (el instanceof HTMLElement) {
        el.classList.toggle("dark-mode", next);
      }
      return next;
    });
  }, []);

  const sideNavEl = (
    <SideNavContent isDark={isDark} onToggleDark={handleToggleDark} />
  );

  return (
    <AppShell
      sideNav={sideNavEl}
      mobileNav={isMobile ? undefined : { content: sideNavEl, hasToggle: true }}
      style={{ height: "100dvh" }}
    >
      <div className="app-content-column">
        {/* ── Sticky header ── */}
        <div className={isMobile ? "page-header page-header--mobile" : "page-header"}>
          {isMobile ? (
            /* Mobile: compact header — title + current week indicator only */
            <HStack gap={3} style={{ alignItems: "center", justifyContent: "space-between" }}>
              <div>
                <Text type="supporting" style={{ display: "block", color: "var(--color-text-secondary)", fontSize: "var(--font-size-xs)", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 2 }}>
                  {tab === "ust" ? "Üst həftə" : "Alt həftə"}
                  {cw === tab ? " · Cari" : ""}
                </Text>
                <Text type="large" style={{ display: "block", fontWeight: "var(--font-weight-semibold)" }}>
                  Semestr 1
                </Text>
              </div>
              <Badge variant={view === "list" ? "neutral" : "blue"} label={view === "list" ? "Siyahı" : "Cədvəl"} />
            </HStack>
          ) : (
            /* Desktop: full header with view toggle + week tabs */
            <>
              <HStack gap={4} style={{ alignItems: "center", justifyContent: "space-between", marginBottom: "var(--spacing-3)" }}>
                <div>
                  <Text type="large" style={{ display: "block", fontSize: "var(--font-size-xl)", fontWeight: "var(--font-weight-semibold)" }}>Semestr 1</Text>
                </div>
                <Button
                  label={view === "list" ? "Cədvəl" : "Siyahı"}
                  variant="secondary"
                  onClick={() => setView(v => v === "list" ? "cal" : "list")}
                />
              </HStack>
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
            </>
          )}
        </div>

        {/* ── Scrollable content ── */}
        <div className={
          view === "cal"
            ? "content-scroll content-scroll--cal"
            : isMobile
              ? "content-scroll content-scroll--mobile"
              : "content-scroll"
        }>
          {view === "list" ? (
            <>
              <NextClassBanner tab={tab} onOpen={handleOpen} />
              <ListView tab={tab} onOpen={handleOpen} />
            </>
          ) : (
            <CalendarView tab={tab} onOpen={handleOpen} isMobile={isMobile} />
          )}
        </div>

        {/* ── Mobile bottom nav ── */}
        {isMobile && (
          <MobileBottomNav
            tab={tab} onTabChange={setTab}
            view={view} onViewChange={setView}
            isDark={isDark} onToggleDark={handleToggleDark}
          />
        )}

        {/* ── Detail modal ── */}
        <DetailModal lesson={selected} onClose={handleClose} isMobile={isMobile} />
      </div>
    </AppShell>
  );
}
