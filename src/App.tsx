type Lesson = {
  subject: string
  format: "Mühazirə" | "Seminar"
  teacher: string
  room: string
}

type ScheduleDay = {
  day: string
  slots: [Lesson[], Lesson[]]
}

const TIMES = ["19:00–20:20", "20:30–21:50"]

const SCHEDULE: ScheduleDay[] = [
  {
    day: "Çərşənbə axşamı",
    slots: [
      [
        {
          subject: "Tullantı sularının emalı və təkrar istifadəsi",
          format: "Mühazirə",
          teacher: "Şirinova N.",
          room: "4-512",
        },
      ],
      [
        {
          subject: "Rektifikasiya və adsorbsiya prosesləri",
          format: "Mühazirə",
          teacher: "Eyvazova Ş.",
          room: "3-508",
        },
      ],
    ],
  },
  {
    day: "Çərşənbə",
    slots: [
      [
        {
          subject: "Bərk sənaye tullantıları",
          format: "Mühazirə",
          teacher: "Mirzəyeva G.",
          room: "4-508",
        },
      ],
      [
        {
          subject: "Praktikum: Mühəndis hesablama və simulyasiya",
          format: "Seminar",
          teacher: "Əbilova Ü.",
          room: "3-502",
        },
      ],
    ],
  },
  {
    day: "Cümə axşamı",
    slots: [
      [
        {
          subject: "Tullantı sularının emalı və təkrar istifadəsi",
          format: "Seminar",
          teacher: "Şirinova N.",
          room: "4-120",
        },
        {
          subject: "Bərk sənaye tullantıları",
          format: "Seminar",
          teacher: "Mirzəyeva G.",
          room: "4-118",
        },
      ],
      [
        {
          subject: "Rektifikasiya və adsorbsiya prosesləri",
          format: "Seminar",
          teacher: "Eyvazova Ş.",
          room: "4-120",
        },
      ],
    ],
  },
  {
    day: "Cümə",
    slots: [
      [
        {
          subject: "RME1 – Tədqiqat metodları",
          format: "Mühazirə",
          teacher: "Əliyeva H.",
          room: "4-508 (onlayn)",
        },
      ],
      [],
    ],
  },
]

function FormatMark({ format }: { format: Lesson["format"] }) {
  return (
    <span
      className={`format-mark format-mark--${
        format === "Mühazirə" ? "lecture" : "seminar"
      }`}
    >
      {format === "Mühazirə" ? "M" : "S"}
    </span>
  )
}

function LessonItem({ lesson }: { lesson: Lesson }) {
  return (
    <div className="lesson">
      <div className="lesson__title-row">
        <p className="lesson__title">{lesson.subject}</p>
        <FormatMark format={lesson.format} />
      </div>
      <p className="lesson__meta">
        {lesson.teacher}
        <span aria-hidden="true"> · </span>
        {lesson.room}
      </p>
    </div>
  )
}

function ScheduleCell({ lessons }: { lessons: Lesson[] }) {
  return (
    <div
      className={`schedule-cell${
        lessons.length === 0 ? " schedule-cell--empty" : ""
      }`}
    >
      {lessons.map((lesson) => (
        <LessonItem
          key={`${lesson.subject}-${lesson.teacher}`}
          lesson={lesson}
        />
      ))}
    </div>
  )
}

function DesktopSchedule() {
  return (
    <div
      className="schedule-table"
      role="table"
      aria-label="M416a1 dərs cədvəli"
    >
      <div className="schedule-row schedule-row--header" role="row">
        <div className="day-cell day-cell--header" role="columnheader">
          <p>Həftəlik plan</p>
        </div>
        {TIMES.map((time) => (
          <div className="time-cell" role="columnheader" key={time}>
            <p>{time}</p>
          </div>
        ))}
      </div>

      {SCHEDULE.map((scheduleDay, dayIndex) => (
        <div className="schedule-row" role="row" key={scheduleDay.day}>
          <div className="day-cell" role="rowheader">
            <span className="day-number">
              {String(dayIndex + 1).padStart(2, "0")}
            </span>
            <p>{scheduleDay.day}</p>
          </div>
          {scheduleDay.slots.map((lessons, slotIndex) => (
            <ScheduleCell key={TIMES[slotIndex]} lessons={lessons} />
          ))}
        </div>
      ))}
    </div>
  )
}

function MobileSchedule() {
  return (
    <div className="mobile-schedule">
      {SCHEDULE.map((scheduleDay, dayIndex) => (
        <section className="day-card" key={scheduleDay.day}>
          <div className="day-card__header">
            <span className="day-number">
              {String(dayIndex + 1).padStart(2, "0")}
            </span>
            <p>{scheduleDay.day}</p>
          </div>
          <div className="day-card__body">
            {scheduleDay.slots.map((lessons, slotIndex) => (
              <div className="mobile-slot" key={TIMES[slotIndex]}>
                <p className="mobile-slot__time">{TIMES[slotIndex]}</p>
                {lessons.length > 0 ? (
                  lessons.map((lesson) => (
                    <LessonItem
                      key={`${lesson.subject}-${lesson.teacher}`}
                      lesson={lesson}
                    />
                  ))
                ) : (
                  <p className="mobile-slot__empty">Dərs yoxdur</p>
                )}
              </div>
            ))}
          </div>
        </section>
      ))}
    </div>
  )
}

export default function App() {
  return (
    <main className="app-shell">
      <header className="page-header">
        <div>
          <p className="eyebrow">Magistr · I kurs</p>
          <p className="page-title">M416a1 · Dərs cədvəli</p>
          <p className="page-subtitle">Payız semestri · Axşam qrupu</p>
        </div>
        <div className="legend" aria-label="Dərs növləri">
          <div className="legend__item">
            <FormatMark format="Mühazirə" />
            <span>Mühazirə</span>
          </div>
          <div className="legend__item">
            <FormatMark format="Seminar" />
            <span>Seminar</span>
          </div>
        </div>
      </header>

      <DesktopSchedule />
      <MobileSchedule />

      <footer className="page-footer">
        <p>
          Auditoriya dəyişiklikləri müəllim tərəfindən əvvəlcədən bildirilir.
        </p>
      </footer>
    </main>
  )
}
