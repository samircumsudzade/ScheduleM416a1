import { useState, useEffect } from "react";

// ── Types ──────────────────────────────────────────────────────────────
type WeekFilter = "ust" | "alt";
type LessonWeek = "ust" | "alt" | "hər";
interface ClassType { subject: string; teacher: string; room: string; time: string; day: string; type: "Mühazirə" | "Seminar"; week: LessonWeek; }

// ── Data ───────────────────────────────────────────────────────────────
const LESSONS: ClassType[] = [
  { subject: "Ümumi kimya texnologiyası",              teacher: "Bəhrəmov Aydın",     room: "3-508", time: "08:00–09:20", day: "Çərşənbə axşamı", type: "Mühazirə", week: "hər" },
  { subject: "Ümumi kimya texnologiyası",              teacher: "Abbasova Sevinc",    room: "3-508", time: "09:30–10:50", day: "Çərşənbə axşamı", type: "Seminar",  week: "hər" },
  { subject: "Proseslərin modelləşdirilməsi",          teacher: "Əliyev Elnur",       room: "3-315", time: "11:00–12:20", day: "Çərşənbə axşamı", type: "Mühazirə", week: "hər" },
  { subject: "Proseslərin modelləşdirilməsi",          teacher: "Abbasova Sevinc",    room: "3-508", time: "12:30–13:50", day: "Çərşənbə axşamı", type: "Seminar",  week: "ust" },
  { subject: "Avtomatlaşdırma",                        teacher: "İsmayılova Ülviyyə", room: "3-118", time: "08:00–09:20", day: "Cümə axşamı",     type: "Mühazirə", week: "hər" },
  { subject: "Avtomatlaşdırma",                        teacher: "Şirinova Nəcibə",    room: "3-508", time: "09:30–10:50", day: "Cümə axşamı",     type: "Seminar",  week: "ust" },
  { subject: "Rektifikasiya və adsorbsiya prosesləri", teacher: "Həsənov Tural",      room: "4-120", time: "11:00–12:20", day: "Cümə axşamı",     type: "Mühazirə", week: "ust" },
  { subject: "İstehsalatın iqtisadiyyatı",             teacher: "Musayeva Könül",     room: "3-316", time: "08:00–09:20", day: "Cümə",            type: "Mühazirə", week: "hər" },
];

const AZ_DAYS = ["Bazar ertəsi","Çərşənbə axşamı","Çərşənbə","Cümə axşamı","Cümə","Şənbə","Bazar"];
const DAY_JS_TO_AZ: Record<number, string> = { 1:"Bazar ertəsi",2:"Çərşənbə axşamı",3:"Çərşənbə",4:"Cümə axşamı",5:"Cümə",6:"Şənbə",0:"Bazar" };
const CLASS_DAYS = ["Çərşənbə axşamı","Cümə axşamı","Cümə"];
const CLASS_DAY_SHORT = ["Çax","C.ax","Cüm"];

// ── Week logic ─────────────────────────────────────────────────────────
const UST_REF = new Date("2026-09-14T00:00:00");
function getCurrentWeek(): WeekFilter {
  return Math.floor((Date.now() - UST_REF.getTime()) / (7 * 864e5)) % 2 === 0 ? "ust" : "alt";
}
function getMondayOf(date: Date): Date {
  const d = new Date(date);
  const day = d.getDay();
  d.setDate(d.getDate() + (day === 0 ? -6 : 1 - day));
  d.setHours(0,0,0,0);
  return d;
}

// ── Hooks ──────────────────────────────────────────────────────────────
function useTick(ms = 1000) {
  const [, setT] = useState(0);
  useEffect(() => { const id = setInterval(() => setT(t => t+1), ms); return () => clearInterval(id); }, [ms]);
}
function useIsMobile() {
  const [m, setM] = useState(() => window.innerWidth < 768);
  useEffect(() => {
    const fn = () => setM(window.innerWidth < 768);
    window.addEventListener("resize", fn);
    return () => window.removeEventListener("resize", fn);
  }, []);
  return m;
}

// ── Filter ─────────────────────────────────────────────────────────────
function filterLessons(lessons: ClassType[], week: WeekFilter, day?: string): ClassType[] {
  return lessons.filter(l => {
    const weekOk = l.week === "hər" || l.week === week;
    const dayOk = !day || l.day === day;
    return weekOk && dayOk;
  });
}
function groupByDay(lessons: ClassType[]): { day: string; items: ClassType[] }[] {
  const map: Record<string, ClassType[]> = {};
  for (const l of lessons) { (map[l.day] ??= []).push(l); }
  return AZ_DAYS.filter(d => map[d]).map(d => ({ day: d, items: map[d].sort((a,b) => a.time.localeCompare(b.time)) }));
}

// ── Next class ─────────────────────────────────────────────────────────
interface NextClass { lesson: ClassType; minutesAway: number; isNow: boolean; }
function getNextClass(week: WeekFilter): NextClass | null {
  const now = new Date();
  const todayAZ = DAY_JS_TO_AZ[now.getDay()];
  const hhmm = now.getHours() * 60 + now.getMinutes();
  const pool = filterLessons(LESSONS, week);
  const parseTime = (t: string) => { const [h,m] = t.split(":").map(Number); return h*60+m; };
  const todays = pool.filter(l => l.day === todayAZ).sort((a,b) => a.time.localeCompare(b.time));
  for (const l of todays) {
    const [start, end] = l.time.split("–").map(parseTime);
    if (hhmm < end) return { lesson:l, minutesAway: Math.max(0, start-hhmm), isNow: hhmm >= start };
  }
  for (let offset = 1; offset <= 6; offset++) {
    const az = DAY_JS_TO_AZ[(now.getDay() + offset) % 7];
    const day = pool.filter(l => l.day === az).sort((a,b) => a.time.localeCompare(b.time));
    if (day.length) return { lesson:day[0], minutesAway: offset*1440 - hhmm + parseTime(day[0].time.split("–")[0]), isNow: false };
  }
  return null;
}
function fmtCountdown(mins: number): string {
  if (mins < 60) return `${mins} dəq`;
  const h = Math.floor(mins/60), m = mins%60;
  return m ? `${h} s ${m} dəq` : `${h} saat`;
}

// ── Avatar helpers ─────────────────────────────────────────────────────
function initials(teacher: string) { return teacher.split(" ").map(w=>w[0]).join("").slice(0,2).toUpperCase(); }
function typeColors(type: ClassType["type"]) {
  return type === "Mühazirə"
    ? { bg:"#e4e9fb", fg:"#1f3fc4" }
    : { bg:"#d0f3e8", fg:"#0a7e5a" };
}

// ── Calendar ────────────────────────────────────────────────────────────
const SLOT_H = 56;
const CAL_START = 7;
const CAL_END = 21;
const HOURS = Array.from({ length: CAL_END - CAL_START }, (_,i) => CAL_START + i);
const DAY_META_ALL = AZ_DAYS.map((az,i) => ({ az, short:["B.e","Çax","Çər","C.ax","Cüm","Şnb","Baz"][i] }));
const DAY_META_MOBILE = DAY_META_ALL.slice(1,5);

interface Placed { lesson: ClassType; col: number; cols: number; top: number; height: number; }
function layoutDay(lessons: ClassType[]): Placed[] {
  const parsed = lessons.map(l => {
    const [s,e] = l.time.split("–").map(t => { const [h,m]=t.split(":").map(Number); return h+m/60; });
    return { lesson:l, start:s, end:e };
  }).sort((a,b) => a.start - b.start);
  const placed: Placed[] = [];
  const cols: number[][] = [];
  for (const ev of parsed) {
    let col = 0;
    while (cols[col] && cols[col].some(e => e > ev.start)) col++;
    (cols[col] ??= []).push(ev.end);
    placed.push({ lesson:ev.lesson, col, cols:0, top:(ev.start-CAL_START)*SLOT_H, height:(ev.end-ev.start)*SLOT_H });
  }
  const totalCols = cols.length || 1;
  return placed.map(p => ({ ...p, cols: totalCols }));
}

// ── Avatar ────────────────────────────────────────────────────────────
function Avatar({ lesson, size=48 }: { lesson: ClassType; size?: number }) {
  const c = typeColors(lesson.type);
  return (
    <div style={{ width:size, height:size, borderRadius:999, background:c.bg, display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0 }}>
      <span style={{ color:c.fg, fontSize:size*0.28, fontWeight:800 }}>{initials(lesson.teacher)}</span>
    </div>
  );
}

// ── TypeBadge ────────────────────────────────────────────────────────
function TypeBadge({ type }: { type: ClassType["type"] }) {
  const c = typeColors(type);
  return (
    <span style={{ fontSize:11, fontWeight:700, letterSpacing:"0.04em", padding:"3px 9px", borderRadius:999, background:c.bg, color:c.fg }}>
      {type}
    </span>
  );
}

// ── Detail Sheet ──────────────────────────────────────────────────────
function DetailSheet({ lesson, onClose }: { lesson: ClassType | null; onClose: () => void }) {
  const open = lesson !== null;
  useEffect(() => {
    const fn = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", fn);
    return () => window.removeEventListener("keydown", fn);
  }, [onClose]);

  const av = lesson ? { ...typeColors(lesson.type), text: initials(lesson.teacher) } : { bg:"#e4e9fb", fg:"#1f3fc4", text:"" };

  return (
    <>
      <div className={`sheet-overlay ${open ? "open" : ""}`} onClick={onClose} />
      <div className={`sheet-panel ${open ? "open" : ""}`}>
        {lesson && (
          <>
            <div style={{ background:"var(--grad)", borderRadius:"24px 24px 0 0", padding:"32px 24px 28px", position:"relative" }}>
              <button onClick={onClose} style={{ position:"absolute", top:16, right:16, width:34, height:34, borderRadius:999, background:"rgba(255,255,255,0.18)", border:"none", cursor:"pointer", display:"flex", alignItems:"center", justifyContent:"center" }}>
                <svg width="13" height="13" viewBox="0 0 13 13" fill="none"><path d="M1 1l11 11M12 1L1 12" stroke="white" strokeWidth="2" strokeLinecap="round"/></svg>
              </button>
              <div style={{ width:68, height:68, borderRadius:999, background:"rgba(255,255,255,0.2)", border:"2px solid rgba(255,255,255,0.38)", display:"flex", alignItems:"center", justifyContent:"center", marginBottom:16 }}>
                <span style={{ color:"#fff", fontSize:22, fontWeight:800 }}>{av.text}</span>
              </div>
              <h2 style={{ color:"#fff", fontSize:19, fontWeight:900, lineHeight:1.3, marginBottom:12 }}>{lesson.subject}</h2>
              <div style={{ display:"flex", gap:8, flexWrap:"wrap" }}>
                <span style={{ background:"rgba(255,255,255,0.18)", color:"#fff", fontSize:12, fontWeight:700, padding:"4px 12px", borderRadius:999 }}>{lesson.type}</span>
                <span style={{ background:"rgba(255,255,255,0.18)", color:"#fff", fontSize:12, fontWeight:700, padding:"4px 12px", borderRadius:999 }}>
                  {lesson.week === "hər" ? "Hər həftə" : lesson.week === "ust" ? "Üst həftə" : "Alt həftə"}
                </span>
              </div>
            </div>

            <div style={{ padding:"4px 24px 12px" }}>
              {[
                { icon:"🕐", label:"Vaxt",    value:lesson.time },
                { icon:"📅", label:"Gün",     value:lesson.day  },
                { icon:"📍", label:"Otaq",    value:lesson.room },
              ].map(r => (
                <div key={r.label} style={{ display:"flex", alignItems:"center", gap:14, padding:"14px 0", borderBottom:"1px solid rgba(0,0,0,0.06)" }}>
                  <span style={{ fontSize:20 }}>{r.icon}</span>
                  <div>
                    <p style={{ fontSize:11, color:"var(--ink-3)", fontWeight:600, marginBottom:2 }}>{r.label}</p>
                    <p style={{ fontSize:14, fontWeight:700, color:"var(--ink)" }}>{r.value}</p>
                  </div>
                </div>
              ))}
              <div style={{ background:"#f5f5fa", borderRadius:14, padding:"14px 16px", marginTop:14, display:"flex", alignItems:"center", gap:14 }}>
                <div style={{ width:44, height:44, borderRadius:999, background:av.bg, display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0 }}>
                  <span style={{ color:av.fg, fontSize:14, fontWeight:800 }}>{av.text}</span>
                </div>
                <div>
                  <p style={{ fontSize:11, color:"var(--ink-3)", fontWeight:600, marginBottom:2 }}>Müəllim</p>
                  <p style={{ fontSize:15, fontWeight:700, color:"var(--ink)" }}>{lesson.teacher}</p>
                </div>
              </div>
            </div>

            <div style={{ padding:"8px 24px 28px" }}>
              <button onClick={onClose} style={{ width:"100%", padding:"16px", borderRadius:16, background:"var(--chip-dark)", color:"#fff", border:"none", fontSize:16, fontWeight:700, cursor:"pointer" }}>
                Bağla
              </button>
            </div>
          </>
        )}
      </div>
    </>
  );
}

// ── Next Class Banner ─────────────────────────────────────────────────
function NextClassBanner({ week, onTap }: { week: WeekFilter; onTap: (l: ClassType) => void }) {
  useTick(30000);
  const nc = getNextClass(week);
  if (!nc) return null;
  const c = typeColors(nc.lesson.type);
  const isNow = nc.isNow;

  return (
    <div onClick={() => onTap(nc.lesson)} style={{
      background: isNow ? "var(--grad)" : "var(--surface)",
      borderRadius:18, boxShadow:"0 2px 14px rgba(0,0,0,0.09)",
      padding:"16px", cursor:"pointer", marginBottom:20,
      border: isNow ? "none" : "1.5px solid rgba(0,0,0,0.07)",
      display:"flex", gap:14, alignItems:"center",
    }}>
      <div style={{ width:48, height:48, borderRadius:999, background: isNow ? "rgba(255,255,255,0.2)" : c.bg, display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0 }}>
        <span style={{ color: isNow ? "#fff" : c.fg, fontSize:14, fontWeight:800 }}>{initials(nc.lesson.teacher)}</span>
      </div>
      <div style={{ flex:1, minWidth:0 }}>
        <p style={{ fontSize:11, fontWeight:700, letterSpacing:"0.06em", color: isNow ? "rgba(255,255,255,0.7)" : "var(--ink-3)", marginBottom:3, textTransform:"uppercase" }}>
          {isNow ? "İndi gedir" : "Növbəti dərs"}
        </p>
        <p style={{ fontSize:15, fontWeight:800, color: isNow ? "#fff" : "var(--ink)", whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>
          {nc.lesson.subject}
        </p>
        <p style={{ fontSize:13, color: isNow ? "rgba(255,255,255,0.7)" : "var(--ink-3)", marginTop:2 }}>
          {isNow ? nc.lesson.time : `${fmtCountdown(nc.minutesAway)} sonra · ${nc.lesson.time}`}
        </p>
      </div>
      {isNow
        ? <div className="pulse-dot" style={{ width:10, height:10, borderRadius:999, background:"rgba(255,255,255,0.8)", flexShrink:0 }} />
        : <span style={{ fontSize:12, fontWeight:700, color:"var(--lec)", background:"var(--lec-bg)", borderRadius:10, padding:"6px 10px", flexShrink:0 }}>{nc.lesson.room}</span>
      }
    </div>
  );
}

// ── List View ─────────────────────────────────────────────────────────
function ListView({ week, selectedDay, onTap }: { week: WeekFilter; selectedDay: string | null; onTap: (l: ClassType) => void }) {
  const lessons = filterLessons(LESSONS, week, selectedDay || undefined);
  const groups = groupByDay(lessons);

  if (groups.length === 0) {
    return (
      <div style={{ textAlign:"center", padding:"64px 24px", color:"var(--ink-3)" }}>
        <div style={{ fontSize:48, marginBottom:12 }}>📭</div>
        <p style={{ fontSize:16, fontWeight:600 }}>Bu gün üçün dərs yoxdur</p>
        <p style={{ fontSize:13, marginTop:6 }}>Başqa gün seçin</p>
      </div>
    );
  }

  return (
    <div style={{ display:"flex", flexDirection:"column", gap:28 }}>
      {groups.map(({ day, items }) => (
        <div key={day}>
          <p style={{ fontSize:11, fontWeight:700, letterSpacing:"0.08em", textTransform:"uppercase", color:"var(--ink-3)", marginBottom:10 }}>{day}</p>
          <div style={{ display:"flex", flexDirection:"column", gap:10 }}>
            {items.map((l, i) => (
              <div key={i} className="lesson-card fade-up" style={{ animationDelay:`${i*0.04}s` }} onClick={() => onTap(l)}>
                <Avatar lesson={l} />
                <div style={{ flex:1, minWidth:0 }}>
                  <p style={{ fontSize:15, fontWeight:800, color:"var(--ink)", lineHeight:1.3, marginBottom:4 }}>{l.subject}</p>
                  <p style={{ fontSize:13, color:"var(--ink-3)", whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>{l.time} · {l.teacher}</p>
                </div>
                <div style={{ flexShrink:0, display:"flex", flexDirection:"column", alignItems:"flex-end", gap:6 }}>
                  <span style={{ fontSize:12, fontWeight:700, color:"var(--ink-2)", background:"#f0f0f8", borderRadius:8, padding:"4px 10px" }}>{l.room}</span>
                  <TypeBadge type={l.type} />
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

// ── Calendar View ─────────────────────────────────────────────────────
function CalendarView({ week, onTap }: { week: WeekFilter; onTap: (l: ClassType) => void }) {
  const isMobile = useIsMobile();
  const days = isMobile ? DAY_META_MOBILE : DAY_META_ALL;
  const lessons = filterLessons(LESSONS, week);
  const totalPx = (CAL_END - CAL_START) * SLOT_H;

  return (
    <div style={{ overflowX:"auto", borderRadius:18, background:"var(--surface)", boxShadow:"0 2px 14px rgba(0,0,0,0.07)" }}>
      <div className="cal-grid" style={{ minWidth: isMobile ? 340 : 680 }}>
        <div className="cal-corner" style={{ padding:"10px 0" }} />
        {days.map(d => (
          <div key={d.az} className="cal-colhead" style={{ textAlign:"center", padding:"10px 4px" }}>
            <p style={{ fontSize:10, fontWeight:700, color:"var(--ink-3)", letterSpacing:"0.06em", textTransform:"uppercase" }}>{d.short}</p>
          </div>
        ))}
        <div style={{ gridColumn:1, gridRow:2, position:"relative", height:totalPx }}>
          {HOURS.map(h => (
            <div key={h} className="cal-gutter" style={{ position:"absolute", top:(h-CAL_START)*SLOT_H, left:0, right:0, height:SLOT_H, display:"flex", alignItems:"flex-start", paddingTop:4 }}>
              <span style={{ fontSize:9, fontWeight:600, color:"var(--ink-4)", textAlign:"right", width:"100%", paddingRight:6 }}>{h}:00</span>
            </div>
          ))}
        </div>
        {days.map((d, di) => {
          const placed = layoutDay(lessons.filter(l => l.day === d.az));
          return (
            <div key={d.az} className="cal-col" style={{ gridColumn:di+2, gridRow:2, position:"relative", height:totalPx }}>
              {HOURS.map(h => (
                <div key={h} style={{ position:"absolute", top:(h-CAL_START)*SLOT_H, left:0, right:0, height:SLOT_H, borderBottom:"1px solid rgba(0,0,0,0.04)" }} />
              ))}
              {placed.map((p,i) => {
                const c = typeColors(p.lesson.type);
                const w = 100/p.cols;
                return (
                  <div key={i} className="cal-event" onClick={() => onTap(p.lesson)} style={{
                    top:p.top, height:p.height-2,
                    left:`${p.col*w}%`, width:`${w}%`,
                    background: p.lesson.type === "Mühazirə" ? "var(--lec)" : "var(--sem)",
                    padding:"6px 8px",
                  }}>
                    <p style={{ fontSize:10, fontWeight:800, color:"rgba(255,255,255,0.9)", lineHeight:1.3, overflow:"hidden", display:"-webkit-box", WebkitLineClamp:2, WebkitBoxOrient:"vertical" }}>{p.lesson.subject}</p>
                    <p style={{ fontSize:9, color:"rgba(255,255,255,0.65)", marginTop:2 }}>{p.lesson.time}</p>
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

// ── Date Strip ────────────────────────────────────────────────────────
function DateStrip({ selectedDay, onSelect }: { selectedDay: string | null; onSelect: (day: string | null) => void }) {
  const today = new Date();
  const todayAZ = DAY_JS_TO_AZ[today.getDay()];
  const monday = getMondayOf(today);
  const offsets: Record<string, number> = { "Çərşənbə axşamı":1, "Cümə axşamı":3, "Cümə":4 };

  const days = CLASS_DAYS.map((az, i) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + (offsets[az] ?? i));
    return { az, short:CLASS_DAY_SHORT[i], date:d.getDate() };
  });

  return (
    <div style={{ display:"flex", gap:4, justifyContent:"center" }}>
      {days.map(d => {
        const isToday = d.az === todayAZ;
        const isSelected = d.az === selectedDay;
        return (
          <button key={d.az}
            className={`day-btn ${isToday ? "today" : ""} ${isSelected ? "selected" : ""}`}
            onClick={() => onSelect(isSelected ? null : d.az)}
            style={{ background:"none", border:"none" }}
          >
            <span style={{ fontSize:10, fontWeight:600, color:"rgba(255,255,255,0.65)", letterSpacing:"0.04em", textTransform:"uppercase" }}>{d.short}</span>
            <span className="day-num" style={{
              fontSize:15, fontWeight: isToday ? 800 : 600,
              color:"rgba(255,255,255,0.9)", lineHeight:1,
              ...(!(isToday || isSelected) && { display:"flex", alignItems:"center", justifyContent:"center", width:32, height:32 })
            }}>{d.date}</span>
          </button>
        );
      })}
    </div>
  );
}

// ── Week Chips ────────────────────────────────────────────────────────
function WeekChips({ active, onChange }: { active: WeekFilter; onChange: (w: WeekFilter) => void }) {
  const cw = getCurrentWeek();
  return (
    <div style={{ display:"flex", gap:10, padding:"16px 20px 0" }}>
      {(["ust","alt"] as WeekFilter[]).map(w => (
        <button key={w} className={`chip ${active===w ? "active" : ""}`} onClick={() => onChange(w)}>
          {w === "ust" ? "Üst həftə" : "Alt həftə"}
          {w === cw && <span style={{ marginLeft:6, fontSize:9 }}>●</span>}
        </button>
      ))}
    </div>
  );
}

// ── Sidebar ───────────────────────────────────────────────────────────
function Sidebar({ active, onChange, view, onViewChange }: {
  active: WeekFilter; onChange: (w: WeekFilter) => void;
  view: "list"|"cal"; onViewChange: (v:"list"|"cal") => void;
}) {
  const cw = getCurrentWeek();
  return (
    <aside style={{ position:"fixed", top:0, left:0, bottom:0, width:220, background:"var(--surface)", boxShadow:"1px 0 0 rgba(0,0,0,0.07)", display:"flex", flexDirection:"column", zIndex:50, overflowY:"auto" }}>
      <div style={{ background:"var(--grad)", padding:"28px 20px 22px" }}>
        <p style={{ fontSize:10, fontWeight:700, color:"rgba(255,255,255,0.6)", letterSpacing:"0.1em", textTransform:"uppercase", marginBottom:4 }}>AZTU · M416a1</p>
        <h1 style={{ fontSize:18, fontWeight:900, color:"#fff", letterSpacing:"-0.02em", lineHeight:1.25 }}>Dərs<br/>Cədvəli</h1>
      </div>
      <div style={{ padding:"16px 12px", flex:1 }}>
        <p style={{ fontSize:10, fontWeight:700, letterSpacing:"0.08em", textTransform:"uppercase", color:"var(--ink-4)", marginBottom:8, paddingLeft:12 }}>Görünüş</p>
        <button className={`side-item ${view==="list"?"active":""}`} onClick={() => onViewChange("list")}>
          <svg width="16" height="16" fill="none" viewBox="0 0 16 16"><rect x="1" y="2" width="14" height="2" rx="1" fill="currentColor"/><rect x="1" y="7" width="14" height="2" rx="1" fill="currentColor"/><rect x="1" y="12" width="14" height="2" rx="1" fill="currentColor"/></svg>
          Siyahı
        </button>
        <button className={`side-item ${view==="cal"?"active":""}`} onClick={() => onViewChange("cal")}>
          <svg width="16" height="16" fill="none" viewBox="0 0 16 16"><rect x="1" y="1" width="6" height="6" rx="1.5" fill="currentColor"/><rect x="9" y="1" width="6" height="6" rx="1.5" fill="currentColor"/><rect x="1" y="9" width="6" height="6" rx="1.5" fill="currentColor"/><rect x="9" y="9" width="6" height="6" rx="1.5" fill="currentColor"/></svg>
          Cədvəl
        </button>
        <p style={{ fontSize:10, fontWeight:700, letterSpacing:"0.08em", textTransform:"uppercase", color:"var(--ink-4)", margin:"20px 0 8px", paddingLeft:12 }}>Həftə</p>
        {(["ust","alt"] as WeekFilter[]).map(w => (
          <button key={w} className={`side-item ${active===w?"active":""}`} onClick={() => onChange(w)}>
            <span style={{ width:8, height:8, borderRadius:999, background: w==="ust" ? "var(--lec)" : "var(--alt)", flexShrink:0 }} />
            {w === "ust" ? "Üst həftə" : "Alt həftə"}
            {w === cw && <span style={{ marginLeft:"auto", fontSize:10, color:"var(--ink-4)" }}>●</span>}
          </button>
        ))}
      </div>
      <div style={{ padding:"0 12px 24px" }}>
        <p style={{ fontSize:10, color:"var(--ink-4)", textAlign:"center", lineHeight:1.5 }}>
          {new Date().toLocaleDateString("az-AZ", { weekday:"long", day:"numeric", month:"long" })}
        </p>
      </div>
    </aside>
  );
}

// ── App ───────────────────────────────────────────────────────────────
export default function App() {
  const [tab, setTab]           = useState<WeekFilter>(getCurrentWeek);
  const [view, setView]         = useState<"list"|"cal">("list");
  const [selected, setSelected] = useState<ClassType | null>(null);
  const [selectedDay, setSelectedDay] = useState<string | null>(null);

  const handleDaySelect = (day: string | null) => setSelectedDay(day);
  const handleTabChange = (w: WeekFilter) => { setTab(w); setSelectedDay(null); };

  return (
    <>
      <div className="desktop-only">
        <Sidebar active={tab} onChange={handleTabChange} view={view} onViewChange={setView} />
      </div>

      <div className="main-area" style={{ minHeight:"100dvh", display:"flex", flexDirection:"column" }}>
        {/* Mobile header */}
        <div className="mobile-only">
          <div style={{ background:"var(--grad)", padding:"20px 20px 24px" }}>
            <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:20 }}>
              <div>
                <p style={{ fontSize:10, fontWeight:600, color:"rgba(255,255,255,0.6)", letterSpacing:"0.08em", textTransform:"uppercase", marginBottom:2 }}>AZTU · M416a1</p>
                <h1 style={{ fontSize:24, fontWeight:900, color:"#fff", letterSpacing:"-0.02em" }}>Dərs Cədvəli</h1>
              </div>
              <button onClick={() => setView(v => v==="list"?"cal":"list")} style={{ width:40, height:40, borderRadius:12, background:"rgba(255,255,255,0.16)", border:"none", cursor:"pointer", display:"flex", alignItems:"center", justifyContent:"center" }}>
                {view === "list"
                  ? <svg width="18" height="18" fill="none" viewBox="0 0 18 18"><rect x="1" y="1" width="7" height="7" rx="2" fill="white"/><rect x="10" y="1" width="7" height="7" rx="2" fill="white"/><rect x="1" y="10" width="7" height="7" rx="2" fill="white"/><rect x="10" y="10" width="7" height="7" rx="2" fill="white"/></svg>
                  : <svg width="18" height="18" fill="none" viewBox="0 0 18 18"><rect x="1" y="2" width="16" height="2.5" rx="1.25" fill="white"/><rect x="1" y="7.75" width="16" height="2.5" rx="1.25" fill="white"/><rect x="1" y="13.5" width="16" height="2.5" rx="1.25" fill="white"/></svg>
                }
              </button>
            </div>
            <DateStrip selectedDay={selectedDay} onSelect={handleDaySelect} />
          </div>
          <WeekChips active={tab} onChange={handleTabChange} />
        </div>

        {/* Desktop header */}
        <div className="desktop-only" style={{ background:"var(--grad)", padding:"24px 32px 28px" }}>
          <div style={{ display:"flex", alignItems:"flex-start", justifyContent:"space-between" }}>
            <div>
              <p style={{ fontSize:11, fontWeight:600, color:"rgba(255,255,255,0.6)", letterSpacing:"0.1em", textTransform:"uppercase", marginBottom:4 }}>
                {new Date().toLocaleDateString("az-AZ", { day:"numeric", month:"long", year:"numeric" })}
              </p>
              <p style={{ fontSize:28, fontWeight:900, color:"#fff", letterSpacing:"-0.02em" }}>Dərs Cədvəli</p>
            </div>
            <button onClick={() => setView(v => v==="list"?"cal":"list")} style={{ padding:"10px 20px", borderRadius:12, background:"rgba(255,255,255,0.16)", border:"none", cursor:"pointer", color:"#fff", fontSize:13, fontWeight:700 }}>
              {view === "list" ? "Cədvəl" : "Siyahı"}
            </button>
          </div>
          <div style={{ marginTop:20 }}>
            <DateStrip selectedDay={selectedDay} onSelect={handleDaySelect} />
          </div>
        </div>

        {/* Content */}
        <div style={{ flex:1, padding:"20px 20px 48px" }}>
          {view === "list" ? (
            <>
              <NextClassBanner week={tab} onTap={setSelected} />
              <ListView week={tab} selectedDay={selectedDay} onTap={setSelected} />
            </>
          ) : (
            <CalendarView week={tab} onTap={setSelected} />
          )}
        </div>
      </div>

      <DetailSheet lesson={selected} onClose={() => setSelected(null)} />
    </>
  );
}
