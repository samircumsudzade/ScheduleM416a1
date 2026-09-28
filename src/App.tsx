import { useEffect, useLayoutEffect, useRef, useState } from "react";

// ── Types ──────────────────────────────────────────────────────────
type WeekFilter = "ust" | "alt";
type ClassType  = "Mühazirə" | "Seminar";
type LessonWeek = "her" | "ust" | "alt";

interface Lesson {
  id: string; day: string; time: string; week: LessonWeek;
  subject: string; type: ClassType; teacher: string; room: string;
}

// ── Data ───────────────────────────────────────────────────────────
const DAY_ORDER = ["Çərşənbə axşamı", "Çərşənbə", "Cümə axşamı", "Cümə"];

const LESSONS: Lesson[] = [
  { id:"1", day:"Çərşənbə axşamı", time:"19:00 – 20:20", week:"her",  subject:"Tullantı sularının emalı və təkrar istifadəsi",              type:"Mühazirə", teacher:"Şirinova Nəcibə",  room:"4-512" },
  { id:"2", day:"Çərşənbə axşamı", time:"20:30 – 21:50", week:"her",  subject:"Rektifikasiya və adsorbsiya prosesləri",                      type:"Mühazirə", teacher:"Eyvazova Şükufə",  room:"3-508" },
  { id:"3", day:"Çərşənbə",        time:"19:00 – 20:20", week:"her",  subject:"Bərk sənaye tullantıları",                                    type:"Mühazirə", teacher:"Mirzəyeva Gülnaz", room:"4-508" },
  { id:"4", day:"Çərşənbə",        time:"20:30 – 21:50", week:"her",  subject:"Praktikum: Mühəndis hesablama və simulyasiya (MATLAB/Python)", type:"Seminar",  teacher:"Əbilova Ülviyyə",  room:"3-508" },
  { id:"5", day:"Cümə axşamı",     time:"19:00 – 20:20", week:"ust",  subject:"Tullantı sularının emalı və təkrar istifadəsi",              type:"Seminar",  teacher:"Şirinova Nəcibə",  room:"3-508" },
  { id:"6", day:"Cümə axşamı",     time:"19:00 – 20:20", week:"alt",  subject:"Bərk sənaye tullantıları",                                    type:"Seminar",  teacher:"Mirzəyeva Gülnaz", room:"3-512" },
  { id:"7", day:"Cümə axşamı",     time:"20:30 – 21:50", week:"ust",  subject:"Rektifikasiya və adsorbsiya prosesləri",                      type:"Seminar",  teacher:"Eyvazova Şükufə",  room:"4-120" },
  { id:"8", day:"Cümə",            time:"19:00 – 20:20", week:"her",  subject:"RME1 – Tədqiqat metodları",                                   type:"Mühazirə", teacher:"Əliyeva Həcər",    room:"4-508" },
];

const TABS: { key: WeekFilter; label: string }[] = [
  { key:"ust", label:"Üst həftə" },
  { key:"alt", label:"Alt həftə" },
];

type ViewMode = "list" | "calendar";

const DAY_META_ALL = [
  { name:"Bazar ertəsi",    short:"B.e", offset:0 },
  { name:"Çərşənbə axşamı", short:"Ç.a", offset:1 },
  { name:"Çərşənbə",        short:"Çər", offset:2 },
  { name:"Cümə axşamı",     short:"C.a", offset:3 },
  { name:"Cümə",            short:"Cüm", offset:4 },
  { name:"Şənbə",           short:"Şən", offset:5 },
  { name:"Bazar",           short:"Baz", offset:6 },
];
const DAY_META_MOBILE = DAY_META_ALL.slice(1, 5);

const CAL_START = 18 * 60 + 30;
const CAL_END   = 22 * 60 + 10;
const UST_REF   = new Date("2026-09-14T00:00:00");

const AZ_DAY_BY_JS: Record<number, string> = {
  0:"Bazar", 1:"Bazar ertəsi", 2:"Çərşənbə axşamı",
  3:"Çərşənbə", 4:"Cümə axşamı", 5:"Cümə", 6:"Şənbə",
};

// ── Helpers ────────────────────────────────────────────────────────
function toMin(t: string) { const [h,m]=t.trim().split(":").map(Number); return h*60+m; }
function parseRange(time: string) {
  const [a,b] = time.split("–").map(s=>s.trim());
  return { start: toMin(a), end: b ? toMin(b) : toMin(a)+80 };
}
function fmtMin(m: number) { return `${Math.floor(m/60)}:${String(m%60).padStart(2,"0")}`; }

function getCurrentWeek(): "ust"|"alt" {
  const idx = Math.floor((Date.now()-UST_REF.getTime())/(7*864e5));
  return idx%2===0 ? "ust" : "alt";
}
function getDisplayWeek(tab: WeekFilter) {
  const idx    = Math.floor((Date.now()-UST_REF.getTime())/(7*864e5));
  const monday = new Date(UST_REF.getTime()+idx*7*864e5);
  const week: "ust"|"alt" = idx%2===0 ? "ust" : "alt";
  if (tab===week) return { monday, week, isCurrent:true };
  return { monday: new Date(monday.getTime()+7*864e5), week:tab, isCurrent:false };
}
function filterLessons(lessons: Lesson[], tab: WeekFilter) {
  return lessons.filter(l=>l.week===tab||l.week==="her");
}
function groupByDay(lessons: Lesson[]) {
  const map: Record<string,Lesson[]> = {};
  for (const d of DAY_ORDER) map[d]=[];
  for (const l of lessons) if (map[l.day]) map[l.day].push(l);
  return map;
}

// ── Next class ─────────────────────────────────────────────────────
interface NextInfo { lesson:Lesson; isToday:boolean; isNow:boolean; dayName:string; startMin:number; endMin:number; }
function getNextClass(lessons: Lesson[]): NextInfo|null {
  const now=new Date(), todayJS=now.getDay(), nowMin=now.getHours()*60+now.getMinutes();
  for (let off=0; off<7; off++) {
    const jsDay=(todayJS+off)%7;
    const azDay=AZ_DAY_BY_JS[jsDay];
    if (!azDay) continue;
    const sorted=lessons.filter(l=>l.day===azDay).sort((a,b)=>parseRange(a.time).start-parseRange(b.time).start);
    if (!sorted.length) continue;
    const upcoming = off===0 ? sorted.filter(l=>parseRange(l.time).end>nowMin) : sorted;
    if (upcoming.length) {
      const l=upcoming[0], {start,end}=parseRange(l.time);
      return { lesson:l, isToday:off===0, isNow:nowMin>=start&&nowMin<end, dayName:azDay, startMin:start, endMin:end };
    }
  }
  return null;
}

// ── Hooks ──────────────────────────────────────────────────────────
function useTick(ms: number) {
  const [,set]=useState(0);
  useEffect(()=>{ const id=setInterval(()=>set(n=>n+1),ms); return ()=>clearInterval(id); },[ms]);
}
function useIsMobile() {
  const [m,setM]=useState(()=>window.innerWidth<768);
  useEffect(()=>{ const h=()=>setM(window.innerWidth<768); window.addEventListener("resize",h); return()=>window.removeEventListener("resize",h); },[]);
  return m;
}

// ── Type color ─────────────────────────────────────────────────────
const TC = {
  Mühazirə: { fg:"var(--lec)", dim:"var(--lec-dim)" },
  Seminar:  { fg:"var(--sem)", dim:"var(--sem-dim)" },
};

// ── Countdown ─────────────────────────────────────────────────────
function Countdown({ startMin, endMin, isNow }: { startMin:number; endMin:number; isNow:boolean }) {
  useTick(30000);
  const nowMin = new Date().getHours()*60+new Date().getMinutes();
  if (isNow) {
    const pct = Math.min(100, Math.round(((nowMin-startMin)/(endMin-startMin))*100));
    const rem = endMin-nowMin;
    const remStr = rem<=0 ? "Bitir" : rem<60 ? `${rem} dəq` : `${Math.floor(rem/60)}s ${rem%60}d`;
    return (
      <div className="mt-4">
        <div className="flex justify-between mb-1.5">
          <span style={{ fontSize:11, fontWeight:600, color:"rgba(255,255,255,0.5)", textTransform:"uppercase", letterSpacing:"0.08em" }}>
            İndi davam edir
          </span>
          <span style={{ fontSize:11, color:"rgba(255,255,255,0.45)" }}>{remStr} qalır</span>
        </div>
        <div style={{ height:3, borderRadius:99, background:"rgba(255,255,255,0.12)" }}>
          <div className="stripe-anim" style={{ height:"100%", width:`${pct}%`, borderRadius:99, background:"rgba(255,255,255,0.5)", transition:"width 1s ease" }} />
        </div>
      </div>
    );
  }
  const diff = startMin - nowMin;
  if (diff<=0) return null;
  const h=Math.floor(diff/60), m=diff%60;
  const label = h>0 ? `${h} saat ${m} dəqiqə qalır` : `${m} dəqiqə qalır`;
  return (
    <p style={{ fontSize:12, color:"rgba(255,255,255,0.4)", marginTop:8 }}>{label}</p>
  );
}

// ── Next class hero ────────────────────────────────────────────────
function NextClassHero({ lessons }: { lessons:Lesson[] }) {
  useTick(60000);
  const next = getNextClass(lessons);
  if (!next) return null;
  const { lesson, isToday, isNow, dayName, startMin, endMin } = next;
  const dayLabel = isNow ? "İndi davam edir" : isToday ? "Bu gün növbəti dərs" : `${dayName} — növbəti dərs`;
  return (
    <div className="hero-next fade-up">
      <p className="h-label">
        <span className="pulse-dot" style={{ display:"inline-block", width:6, height:6, borderRadius:999, background:"rgba(255,255,255,0.4)", marginRight:6, verticalAlign:"middle" }} />
        {dayLabel}
      </p>
      <div style={{ display:"flex", alignItems:"flex-start", justifyContent:"space-between", gap:12 }}>
        <div style={{ flex:1, minWidth:0 }}>
          <div className="h-time">{fmtMin(startMin)}</div>
          <p className="h-subject">{lesson.subject}</p>
          <p className="h-meta">{lesson.teacher} · {lesson.type}</p>
        </div>
        <div style={{ flexShrink:0, paddingTop:4 }}>
          <span className="h-room">{lesson.room}</span>
        </div>
      </div>
      <Countdown startMin={startMin} endMin={endMin} isNow={isNow} />
    </div>
  );
}

// ── Lesson row ─────────────────────────────────────────────────────
function LessonRow({ lesson, delay=0, onTap }: { lesson:Lesson; delay?:number; onTap:()=>void }) {
  const { start } = parseRange(lesson.time);
  const c = TC[lesson.type];
  const endStr = lesson.time.split("–")[1]?.trim() ?? "";
  return (
    <div
      className="row-item fade-up"
      style={{ animationDelay:`${delay}ms` }}
      onClick={onTap}
      role="button"
      tabIndex={0}
      onKeyDown={e=>e.key==="Enter"&&onTap()}
    >
      {/* Time */}
      <div style={{ flexShrink:0, width:52, paddingTop:1 }}>
        <div style={{ fontFamily:"var(--mono)", fontSize:17, fontWeight:600, lineHeight:1, color:c.fg, letterSpacing:"-0.3px" }}>
          {fmtMin(start)}
        </div>
        <div style={{ fontFamily:"var(--mono)", fontSize:11, color:"var(--ink-4)", marginTop:3 }}>
          {endStr}
        </div>
      </div>

      {/* Content */}
      <div style={{ flex:1, minWidth:0 }}>
        <p style={{ fontSize:14, fontWeight:600, lineHeight:1.35, color:"var(--ink)" }}>
          {lesson.subject}
        </p>
        <div style={{ display:"flex", alignItems:"center", gap:6, marginTop:4, flexWrap:"wrap" }}>
          <span style={{ fontSize:12, color:"var(--ink-3)" }}>{lesson.teacher}</span>
          {lesson.week!=="her" && (
            <>
              <span style={{ color:"var(--ink-4)", fontSize:11 }}>·</span>
              <span style={{ fontSize:11, fontWeight:600, color: lesson.week==="ust" ? "var(--ust)" : "var(--alt)" }}>
                {lesson.week==="ust" ? "Üst həftə" : "Alt həftə"}
              </span>
            </>
          )}
        </div>
      </div>

      {/* Room */}
      <div style={{ flexShrink:0, paddingTop:2 }}>
        <span style={{
          fontFamily:"var(--mono)", fontSize:12, fontWeight:500,
          color:"var(--ink-3)", background:"rgba(0,0,0,0.05)",
          borderRadius:5, padding:"2px 7px",
        }}>
          {lesson.room}
        </span>
      </div>
    </div>
  );
}

// ── Detail sheet ───────────────────────────────────────────────────
function DetailSheet({ lesson, onClose }: { lesson:Lesson|null; onClose:()=>void }) {
  const open = lesson!==null;
  useEffect(()=>{ document.body.style.overflow=open?"hidden":""; return()=>{ document.body.style.overflow=""; }; },[open]);

  const l = lesson;
  const { start, end } = l ? parseRange(l.time) : { start:0, end:0 };
  const c = l ? TC[l.type] : TC["Mühazirə"];

  return (
    <>
      <div className={`sheet-overlay ${open?"open":""}`} onClick={onClose} />
      <div className={`sheet-panel ${open?"open":""}`} role="dialog" aria-modal="true">
        {l && (
          <div>
            {/* Handle */}
            <div style={{ display:"flex", justifyContent:"center", paddingTop:12, paddingBottom:4 }}>
              <div style={{ width:36, height:4, borderRadius:99, background:"rgba(0,0,0,0.1)" }} />
            </div>

            {/* Type bar */}
            <div style={{ height:3, background:c.fg, margin:"8px 20px 0" }} />

            {/* Subject */}
            <div style={{ padding:"16px 20px 0" }}>
              <p style={{ fontSize:11, fontWeight:700, letterSpacing:"0.09em", textTransform:"uppercase", color:"var(--ink-4)", marginBottom:6 }}>
                {l.type}
                {l.week!=="her" && (
                  <span style={{ marginLeft:8, color: l.week==="ust" ? "var(--ust)" : "var(--alt)" }}>
                    · {l.week==="ust" ? "Üst həftə" : "Alt həftə"}
                  </span>
                )}
              </p>
              <h2 style={{ fontSize:20, fontWeight:700, lineHeight:1.3, color:"var(--ink)" }}>{l.subject}</h2>
              <p style={{ fontSize:13, color:"var(--ink-3)", marginTop:4 }}>{end-start} dəqiqəlik dərs</p>
            </div>

            {/* Detail rows */}
            <div style={{ margin:"20px 20px 0", borderTop:"1px solid var(--rule)" }}>
              {[
                { label:"Vaxt",    value:l.time,    mono:true  },
                { label:"Müəllim", value:l.teacher, mono:false },
                { label:"Otaq",    value:l.room,    mono:true  },
                { label:"Gün",     value:l.day,     mono:false },
              ].map(row=>(
                <div key={row.label} style={{ display:"flex", alignItems:"baseline", justifyContent:"space-between", padding:"13px 0", borderBottom:"1px solid var(--rule)" }}>
                  <span style={{ fontSize:12, color:"var(--ink-4)", fontWeight:500 }}>{row.label}</span>
                  <span style={{
                    fontSize:14, fontWeight:600, color:"var(--ink)",
                    fontFamily: row.mono ? "var(--mono)" : undefined,
                  }}>
                    {row.label==="Vaxt"
                      ? <span style={{ color:c.fg }}>{row.value}</span>
                      : row.value
                    }
                  </span>
                </div>
              ))}
            </div>

            {/* Close */}
            <div style={{ padding:"16px 20px", display:"flex", justifyContent:"center" }}>
              <button
                onClick={onClose}
                style={{
                  background:"rgba(0,0,0,0.06)", color:"var(--ink-2)",
                  borderRadius:99, fontSize:14, fontWeight:500,
                  padding:"9px 28px", cursor:"pointer",
                }}
              >
                Bağla
              </button>
            </div>
            <div style={{ height:"env(safe-area-inset-bottom, 8px)" }} />
          </div>
        )}
      </div>
    </>
  );
}

// ── Calendar event packing ─────────────────────────────────────────
interface Placed extends Lesson { start:number; end:number; col:number; cols:number; }
function layoutDay(lessons: Lesson[]): Placed[] {
  const events=lessons.map(l=>({...l,...parseRange(l.time),col:0,cols:1} as Placed)).sort((a,b)=>a.start-b.start||a.end-b.end);
  const result:Placed[]=[];
  let cluster:Placed[]=[], clusterEnd=-1;
  const flush=()=>{
    const colEnds:number[]=[];
    for (const ev of cluster) {
      let placed=false;
      for (let i=0;i<colEnds.length;i++) { if(colEnds[i]<=ev.start){ev.col=i;colEnds[i]=ev.end;placed=true;break;} }
      if(!placed){ev.col=colEnds.length;colEnds.push(ev.end);}
    }
    for (const ev of cluster) ev.cols=colEnds.length;
    result.push(...cluster); cluster=[];
  };
  for (const ev of events) {
    if(cluster.length&&ev.start>=clusterEnd){flush();clusterEnd=-1;}
    cluster.push(ev); clusterEnd=Math.max(clusterEnd,ev.end);
  }
  flush(); return result;
}

// ── Calendar ───────────────────────────────────────────────────────
function CalendarView({ lessons, tab, onEventTap }: { lessons:Lesson[]; tab:WeekFilter; onEventTap:(l:Lesson)=>void }) {
  const isMobile=useIsMobile();
  const dayMeta=isMobile?DAY_META_MOBILE:DAY_META_ALL;
  const { monday, isCurrent }=getDisplayWeek(tab);
  const span=CAL_END-CAL_START;
  const scrollRef=useRef<HTMLDivElement>(null);
  const [gridHeight,setGridHeight]=useState(580);

  useLayoutEffect(()=>{
    const el=scrollRef.current; if(!el) return;
    const measure=()=>setGridHeight(Math.max(el.clientHeight-50,span*2));
    measure();
    const ro=new ResizeObserver(measure); ro.observe(el);
    return()=>ro.disconnect();
  },[span]);

  useLayoutEffect(()=>{
    const el=scrollRef.current; if(!el||!isCurrent) return;
    const now=new Date(), nowMin=now.getHours()*60+now.getMinutes();
    if(nowMin<CAL_START||nowMin>CAL_END) return;
    const off=(nowMin-CAL_START)*(gridHeight/span)-80;
    setTimeout(()=>el.scrollTo({top:Math.max(0,off),behavior:"smooth"}),150);
  },[gridHeight,isCurrent,span]);

  useTick(60000);
  const pxPerMin=gridHeight/span;
  const hourMarks:number[]=[];
  for(let m=Math.ceil(CAL_START/60)*60;m<=CAL_END;m+=60) hourMarks.push(m);
  const now=new Date();
  const nowMin=now.getHours()*60+now.getMinutes();
  const todayAZ=AZ_DAY_BY_JS[now.getDay()];
  const showNow=isCurrent&&nowMin>=CAL_START&&nowMin<=CAL_END;

  return (
    <div ref={scrollRef} className="h-full overflow-auto no-scrollbar" style={{ background:"var(--bg)" }}>
      <div className="cal-grid" style={{ gridTemplateRows:`50px ${gridHeight}px` }}>
        <div className="cal-corner" />

        {dayMeta.map(d=>{
          const date=new Date(monday.getTime()+d.offset*864e5);
          const isToday=isCurrent&&d.name===todayAZ;
          const hasCls=lessons.some(l=>l.day===d.name);
          return (
            <div key={`h-${d.name}`} className="cal-colhead" style={{ display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", padding:"6px 2px" }}>
              <span style={{ fontSize:10, fontWeight:700, textTransform:"uppercase", letterSpacing:"0.07em", color: isToday ? "var(--lec)" : "var(--ink-4)" }}>
                {d.short}
              </span>
              <span style={isToday
                ? { display:"inline-flex",alignItems:"center",justifyContent:"center",width:26,height:26,borderRadius:999,background:"var(--lec)",color:"#fff",fontSize:14,fontWeight:700,marginTop:2 }
                : { fontSize:14, fontWeight:600, color: hasCls ? "var(--ink)" : "var(--ink-4)", marginTop:2 }
              }>
                {date.getDate()}
              </span>
            </div>
          );
        })}

        <div className="cal-gutter" style={{ position:"sticky",left:0,zIndex:25 }}>
          {hourMarks.map(m=>(
            <div key={m} style={{
              position:"absolute", right:8, top:(m-CAL_START)*pxPerMin-6,
              fontSize:9, fontFamily:"var(--mono)", color:"var(--ink-4)", userSelect:"none",
            }}>
              {fmtMin(m)}
            </div>
          ))}
        </div>

        {dayMeta.map(d=>{
          const placed=layoutDay(lessons.filter(l=>l.day===d.name));
          const isToday=isCurrent&&d.name===todayAZ;
          return (
            <div key={d.name} className="cal-col" style={{ position:"relative", background: isToday ? "rgba(26,79,207,0.02)" : undefined }}>
              {hourMarks.map(m=>(
                <div key={m} style={{ position:"absolute",left:0,right:0,top:(m-CAL_START)*pxPerMin,borderTop:"1px solid var(--rule)",pointerEvents:"none" }} />
              ))}
              {hourMarks.map(m=>{
                const half=m+30; if(half>CAL_END) return null;
                return <div key={`hh${m}`} style={{ position:"absolute",left:0,right:0,top:(half-CAL_START)*pxPerMin,borderTop:"1px dashed rgba(0,0,0,0.04)",pointerEvents:"none" }} />;
              })}
              {showNow&&isToday&&(
                <div style={{ position:"absolute",left:0,right:0,top:(nowMin-CAL_START)*pxPerMin,zIndex:20,pointerEvents:"none" }}>
                  <div style={{ position:"absolute",left:-2,top:-3,width:6,height:6,borderRadius:999,background:"var(--red)" }} />
                  <div style={{ borderTop:"1.5px solid var(--red)",marginLeft:3 }} />
                </div>
              )}
              {placed.map(ev=>{
                const c=TC[ev.type];
                const gap=3, cols=ev.cols;
                const w=`calc((100% - ${gap*(cols+1)}px) / ${cols})`;
                const l=`calc(${gap}px + ${ev.col} * (${w} + ${gap}px))`;
                const h=Math.max((ev.end-ev.start)*pxPerMin-4,26);
                const tall=h>48, vTall=h>80;
                return (
                  <div
                    key={ev.id}
                    className="cal-event"
                    style={{
                      top:(ev.start-CAL_START)*pxPerMin+2, height:h,
                      left:l, width:w,
                      background: c.dim,
                      borderLeft:`2.5px solid ${c.fg}`,
                      padding: tall ? "5px 6px" : "3px 5px",
                    }}
                    onClick={()=>onEventTap(ev)}
                    title={`${ev.subject} · ${ev.room}`}
                  >
                    {tall && (
                      <div style={{ fontFamily:"var(--mono)", fontSize:9, fontWeight:600, color:c.fg, marginBottom:2 }}>
                        {fmtMin(ev.start)}
                        {ev.week!=="her" && (
                          <span style={{ marginLeft:4, color: ev.week==="ust" ? "var(--ust)" : "var(--alt)" }}>
                            {ev.week==="ust" ? "Ü" : "A"}
                          </span>
                        )}
                      </div>
                    )}
                    <p style={{
                      fontSize: isMobile ? 9 : 10, fontWeight:600, color:"var(--ink)",
                      lineHeight:1.3,
                      display:"-webkit-box", WebkitLineClamp: tall?(vTall?3:2):1,
                      WebkitBoxOrient:"vertical", overflow:"hidden",
                    }}>
                      {ev.subject}
                    </p>
                    {vTall && (
                      <p style={{ fontSize:9, color:"var(--ink-3)", marginTop:3, fontFamily:"var(--mono)", overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>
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

// ── View toggle ───────────────────────────────────────────────────
function ViewToggle({ view, setView }: { view:ViewMode; setView:(v:ViewMode)=>void }) {
  const items = [
    { key:"list" as ViewMode, label:"Siyahı", icon:(
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/>
        <line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/>
      </svg>
    )},
    { key:"calendar" as ViewMode, label:"Cədvəl", icon:(
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>
      </svg>
    )},
  ];
  return (
    <div style={{ display:"inline-flex", background:"rgba(0,0,0,0.05)", borderRadius:7, padding:3 }}>
      {items.map(it=>(
        <button
          key={it.key}
          onClick={()=>setView(it.key)}
          style={{
            display:"inline-flex", alignItems:"center", justifyContent:"center",
            padding:"6px 10px", borderRadius:5, cursor:"pointer",
            background: view===it.key ? "var(--surface)" : "transparent",
            color: view===it.key ? "var(--ink)" : "var(--ink-3)",
            boxShadow: view===it.key ? "0 1px 3px rgba(0,0,0,0.10)" : undefined,
            transition:"all 0.15s",
          }}
          aria-label={it.label}
          aria-pressed={view===it.key}
          title={it.label}
        >
          {it.icon}
        </button>
      ))}
    </div>
  );
}

// ── Sidebar ───────────────────────────────────────────────────────
function Sidebar({ activeTab, setActiveTab }: { activeTab:WeekFilter; setActiveTab:(t:WeekFilter)=>void }) {
  const currentWeek = getCurrentWeek();
  return (
    <aside className="desktop-only" style={{
      position:"fixed", top:0, left:0, bottom:0, width:210,
      display:"flex", flexDirection:"column", zIndex:30,
      background:"rgba(246,245,242,0.94)", backdropFilter:"blur(20px)",
      borderRight:"1px solid var(--rule-strong)",
    }}>
      <div style={{ flex:1, overflowY:"auto", padding:"56px 12px 24px" }}>
        {/* Brand */}
        <div style={{ padding:"0 8px", marginBottom:28 }}>
          <p style={{ fontSize:22, fontWeight:700, color:"var(--ink)", lineHeight:1 }}>M416a1</p>
          <p style={{ fontSize:12, color:"var(--ink-3)", marginTop:5, fontWeight:500 }}>AZTU · Dərs Cədvəli</p>
        </div>
        <p style={{ fontSize:10, fontWeight:700, letterSpacing:"0.1em", textTransform:"uppercase", color:"var(--ink-4)", padding:"0 8px", marginBottom:6 }}>
          Həftə
        </p>
        <div style={{ display:"flex", flexDirection:"column", gap:2 }}>
          {TABS.map(t=>(
            <button key={t.key} onClick={()=>setActiveTab(t.key)} className={`side-item ${activeTab===t.key?"active":""}`}>
              <span style={{ flex:1 }}>{t.label}</span>
              {t.key===currentWeek && (
                <span className="pulse-dot" style={{ width:6, height:6, borderRadius:999, background: activeTab===t.key ? "var(--ink)" : "var(--ink-4)", flexShrink:0 }} />
              )}
            </button>
          ))}
        </div>
      </div>
      {/* Week indicator */}
      <div style={{ padding:"12px 16px", borderTop:"1px solid var(--rule)" }}>
        <p style={{ fontSize:11, fontWeight:600, color:"var(--ink-3)" }}>
          Bu həftə:
          <span style={{ marginLeft:5, color:"var(--ink)", fontWeight:700 }}>
            {currentWeek==="ust" ? "Üst həftə" : "Alt həftə"}
          </span>
        </p>
      </div>
    </aside>
  );
}

// ── App ───────────────────────────────────────────────────────────
export default function App() {
  const currentWeek = getCurrentWeek();
  const [activeTab, setActiveTab] = useState<WeekFilter>(currentWeek);
  const [view, setView]           = useState<ViewMode>("list");
  const [selected, setSelected]   = useState<Lesson|null>(null);

  const filtered = filterLessons(LESSONS, activeTab);
  const grouped  = groupByDay(filtered);
  const isCal    = view==="calendar";
  let delay = 0;

  return (
    <div style={{ minHeight:"100dvh", background:"var(--bg)" }}>
      <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} />

      <div
        className="main-area"
        style={isCal ? { height:"100dvh", display:"flex", flexDirection:"column", overflow:"hidden" } : undefined}
      >
        {/* ── Mobile header ── */}
        <header className="mobile-only" style={{
          position:"sticky", top:0, zIndex:30, flexShrink:0,
          background:"rgba(246,245,242,0.95)", backdropFilter:"blur(20px)",
          borderBottom:"1px solid var(--rule-strong)",
        }}>
          {/* Top row */}
          <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", padding:"48px 16px 8px" }}>
            <div>
              <p style={{ fontSize:20, fontWeight:700, color:"var(--ink)", lineHeight:1 }}>Dərs Cədvəli</p>
              <p style={{ fontSize:11, color:"var(--ink-3)", marginTop:3, fontWeight:500 }}>M416a1 · AZTU</p>
            </div>
            <ViewToggle view={view} setView={setView} />
          </div>
          {/* Week tabs */}
          <div className="week-tabs">
            {TABS.map(t=>(
              <button
                key={t.key}
                onClick={()=>setActiveTab(t.key)}
                className={`week-tab ${activeTab===t.key?"active":""}`}
              >
                <span style={{ display:"inline-flex", alignItems:"center", gap:6 }}>
                  {t.key===currentWeek && (
                    <span className="pulse-dot" style={{
                      display:"inline-block", width:6, height:6, borderRadius:999,
                      background: activeTab===t.key ? "var(--ink)" : "var(--ink-4)",
                    }} />
                  )}
                  {t.label}
                </span>
              </button>
            ))}
          </div>
        </header>

        {/* ── Desktop header ── */}
        <div className="desktop-only" style={{ flexShrink:0, padding:"48px 40px 20px", display:"flex", alignItems:"flex-end", justifyContent:"space-between" }}>
          <div>
            <div style={{ display:"flex", alignItems:"center", gap:10, marginBottom:4 }}>
              <p style={{ fontSize:11, fontWeight:700, letterSpacing:"0.1em", textTransform:"uppercase", color:"var(--ink-4)" }}>
                {activeTab==="ust" ? "Üst həftə" : "Alt həftə"}
              </p>
              {activeTab===currentWeek && (
                <span style={{ fontSize:11, fontWeight:600, color:"var(--ink-3)", background:"rgba(0,0,0,0.06)", borderRadius:4, padding:"1px 7px" }}>
                  Bu həftə
                </span>
              )}
            </div>
            <h1 style={{ fontSize:30, fontWeight:700, color:"var(--ink)", lineHeight:1 }}>
              {activeTab==="ust" ? "Üst Həftə" : "Alt Həftə"}
            </h1>
          </div>
          <ViewToggle view={view} setView={setView} />
        </div>

        {/* ── Calendar ── */}
        {isCal ? (
          <div style={{ flex:1, minHeight:0 }}>
            <CalendarView lessons={filtered} tab={activeTab} onEventTap={l=>setSelected(l)} />
          </div>
        ) : (
          <>
            <div style={{ padding:"0 16px 16px" }} className="md:px-10">
              <div style={{ maxWidth:680 }}>
                {/* Next class hero */}
                {activeTab===currentWeek && <NextClassHero lessons={filtered} />}

                {/* Day sections */}
                {filtered.length===0 ? (
                  <div style={{ textAlign:"center", padding:"48px 0" }}>
                    <p style={{ fontSize:15, fontWeight:600, color:"var(--ink-3)" }}>Bu həftə dərs yoxdur</p>
                    <p style={{ fontSize:13, color:"var(--ink-4)", marginTop:6 }}>Seçilmiş filtrə görə cədvəl boşdur</p>
                  </div>
                ) : (
                  DAY_ORDER.map(day=>{
                    const dayLessons=grouped[day];
                    if(!dayLessons?.length) return null;
                    const sorted=dayLessons.slice().sort((a,b)=>a.time.localeCompare(b.time));
                    const nowAZ=AZ_DAY_BY_JS[new Date().getDay()];
                    const isToday=day===nowAZ;
                    return (
                      <section key={day} style={{ marginBottom:32 }}>
                        {/* Day header */}
                        <div style={{ display:"flex", alignItems:"baseline", gap:10, marginBottom:2, paddingBottom:8, borderBottom:"1.5px solid var(--rule-strong)" }}>
                          <h2 style={{ fontSize:13, fontWeight:700, color: isToday ? "var(--lec)" : "var(--ink-2)", letterSpacing:"0.01em" }}>
                            {day}
                          </h2>
                          {isToday && (
                            <span style={{ fontSize:10, fontWeight:700, textTransform:"uppercase", letterSpacing:"0.08em", color:"var(--lec)", background:"var(--lec-dim)", borderRadius:4, padding:"1px 6px" }}>
                              Bu gün
                            </span>
                          )}
                        </div>
                        {/* Rows */}
                        {sorted.map(l=>{
                          const d=delay; delay+=35;
                          return <LessonRow key={l.id} lesson={l} delay={d} onTap={()=>setSelected(l)} />;
                        })}
                      </section>
                    );
                  })
                )}
              </div>
            </div>

            <div style={{ textAlign:"center", padding:"16px 0 32px" }}>
              <p style={{ fontSize:11, color:"var(--ink-4)" }}>© 2026 AZTU M416a1 · Samir Jumshudzada</p>
            </div>
          </>
        )}
      </div>

      <DetailSheet lesson={selected} onClose={()=>setSelected(null)} />
    </div>
  );
}
