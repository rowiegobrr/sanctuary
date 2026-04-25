import { useMemo, useState } from 'react'
import {
  format, startOfMonth, endOfMonth, eachDayOfInterval, getDay,
  isSameDay, isSameMonth, isToday, addMonths, subMonths,
  differenceInDays, isBefore, startOfDay, parseISO,
} from 'date-fns'
import { useApp } from '../context/AppContext'
import { ChevronLeft, ChevronRight, Clock, BookOpen, AlertCircle } from 'lucide-react'

// colour per event type
const EVENT_COLORS = {
  exam:         { dot: 'bg-secondary',         pill: 'bg-secondary/10 text-secondary border-secondary/25',         bar: 'bg-secondary'  },
  deadline:     { dot: 'bg-tertiary',           pill: 'bg-tertiary/10 text-orange-700 border-tertiary/30',          bar: 'bg-tertiary'   },
  session:      { dot: 'bg-primary',            pill: 'bg-primary/10 text-primary border-primary/25',              bar: 'bg-primary'    },
  'session-done':{ dot: 'bg-quinary',           pill: 'bg-quinary/20 text-green-800 border-quinary/30',            bar: 'bg-quinary'    },
}

function buildCalendarEvents(tasks, sessions) {
  const events = {}

  const push = (dateStr, ev) => {
    if (!events[dateStr]) events[dateStr] = []
    events[dateStr].push(ev)
  }

  // tasks → exam day + deadline
  tasks.forEach(t => {
    if (!t.target_date) return
    const ds = t.target_date
    const type = t.category === 'test' ? 'exam' : 'deadline'
    push(ds, { type, label: t.title, subject: t.subject, id: t.id, taskId: t.id, priority: t.priority })
  })

  // study sessions
  sessions.forEach(s => {
    const ds = s.session_date
    const type = s.completed ? 'session-done' : 'session'
    push(ds, {
      type,
      label: s.task_title,
      subject: s.subject,
      duration: s.duration_minutes,
      sessionType: s.session_type,
      id: s.id,
      completed: s.completed,
    })
  })

  return events
}

// max 3 dots visible on calendar cell
function CalendarDots({ evs }) {
  const unique = [...new Set(evs.map(e => e.type))].slice(0, 3)
  return (
    <div className="flex gap-0.5 justify-center mt-0.5">
      {unique.map((t, i) => (
        <div key={i} className={`w-1.5 h-1.5 rounded-full ${EVENT_COLORS[t]?.dot || 'bg-outline'}`} />
      ))}
    </div>
  )
}

export default function CalendarScreen() {
  const { tasks, sessions } = useApp()
  const [month, setMonth] = useState(new Date())
  const [selected, setSelected] = useState(new Date())

  const events = useMemo(() => buildCalendarEvents(tasks, sessions), [tasks, sessions])

  // build grid
  const days = useMemo(() => {
    const start = startOfMonth(month)
    const end   = endOfMonth(month)
    return eachDayOfInterval({ start, end })
  }, [month])

  const startPad = getDay(startOfMonth(month)) // 0 = Sun

  const selectedStr = format(selected, 'yyyy-MM-dd')
  const selectedEvents = events[selectedStr] || []

  // upcoming deadlines/exams for "this month" summary strip
  const monthExams = useMemo(() => {
    const start = startOfMonth(month)
    const end   = endOfMonth(month)
    return tasks
      .filter(t => {
        if (!t.target_date) return false
        const d = parseISO(t.target_date)
        return !isBefore(d, start) && !isBefore(end, d)
      })
      .sort((a, b) => new Date(a.target_date) - new Date(b.target_date))
  }, [tasks, month])

  const typeLabel = { exam: 'Exam', deadline: 'Due', session: 'Study', 'session-done': 'Done' }
  const today = startOfDay(new Date())

  return (
    <div className="animate-fade-in space-y-5">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-display font-bold text-on-bg leading-tight">
          Calendar
        </h1>
        <p className="text-stone-500 mt-1 text-sm">Your full academic month at a glance.</p>
      </div>

      {/* Month navigator */}
      <div className="bg-white border border-outline/20 rounded-2xl shadow-sm overflow-hidden">
        {/* Month header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-outline/15">
          <button
            onClick={() => setMonth(m => subMonths(m, 1))}
            className="w-9 h-9 rounded-xl bg-surface-container flex items-center justify-center active:scale-90 transition-transform"
          >
            <ChevronLeft size={16} className="text-stone-500" />
          </button>
          <div className="text-center">
            <p className="text-lg font-bold text-on-bg">{format(month, 'MMMM')}</p>
            <p className="text-xs text-stone-400 font-medium">{format(month, 'yyyy')}</p>
          </div>
          <button
            onClick={() => setMonth(m => addMonths(m, 1))}
            className="w-9 h-9 rounded-xl bg-surface-container flex items-center justify-center active:scale-90 transition-transform"
          >
            <ChevronRight size={16} className="text-stone-500" />
          </button>
        </div>

        {/* Day-of-week headers */}
        <div className="grid grid-cols-7 px-3 pt-3 pb-1">
          {['S','M','T','W','T','F','S'].map((d, i) => (
            <div key={i} className="text-center text-[10px] font-bold text-stone-400 uppercase tracking-widest py-1">
              {d}
            </div>
          ))}
        </div>

        {/* Calendar grid */}
        <div className="grid grid-cols-7 gap-px px-3 pb-4">
          {/* leading blank cells */}
          {Array.from({ length: startPad }).map((_, i) => <div key={`pad-${i}`} />)}

          {days.map(day => {
            const ds     = format(day, 'yyyy-MM-dd')
            const evs    = events[ds] || []
            const isSel  = isSameDay(day, selected)
            const isTod  = isToday(day)
            const hasExam = evs.some(e => e.type === 'exam')
            const hasDead = evs.some(e => e.type === 'deadline')

            return (
              <button
                key={ds}
                onClick={() => setSelected(day)}
                className={`flex flex-col items-center justify-start pt-1.5 pb-1 rounded-xl mx-0.5 my-0.5 transition-all relative
                  ${isSel
                    ? 'bg-primary shadow-lg shadow-primary/30'
                    : isTod
                    ? 'bg-primary/10 ring-1 ring-primary/40'
                    : 'hover:bg-surface-container'
                  }`}
                style={{ minHeight: '44px' }}
              >
                {/* urgency ring for exams */}
                {hasExam && !isSel && (
                  <div className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-secondary" />
                )}
                <span className={`text-sm font-bold leading-none
                  ${isSel ? 'text-white' : isTod ? 'text-primary' : 'text-on-bg'}`}>
                  {format(day, 'd')}
                </span>
                {evs.length > 0 && (
                  <div className="flex gap-0.5 mt-1">
                    {[...new Set(evs.map(e => e.type))].slice(0, 3).map((t, i) => (
                      <div
                        key={i}
                        className={`w-1.5 h-1.5 rounded-full ${isSel ? 'bg-white/70' : EVENT_COLORS[t]?.dot || 'bg-outline'}`}
                      />
                    ))}
                  </div>
                )}
              </button>
            )
          })}
        </div>

        {/* Legend */}
        <div className="flex items-center gap-4 px-5 py-3 border-t border-outline/15 bg-surface-container/50">
          {[['bg-secondary','Exam'], ['bg-tertiary','Deadline'], ['bg-primary','Study'], ['bg-quinary','Done']].map(([c,l]) => (
            <div key={l} className="flex items-center gap-1.5">
              <div className={`w-2 h-2 rounded-full ${c}`} />
              <span className="text-[10px] text-stone-400 font-medium">{l}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Selected day panel */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-bold text-on-bg text-base">
            {isToday(selected) ? 'Today' : format(selected, 'EEEE, MMM d')}
          </h2>
          <span className="text-xs text-stone-400 font-medium">
            {selectedEvents.length} event{selectedEvents.length !== 1 ? 's' : ''}
          </span>
        </div>

        {selectedEvents.length === 0 ? (
          <div className="bg-surface-container rounded-2xl p-6 text-center">
            <p className="text-stone-400 text-sm font-medium">Nothing scheduled.</p>
            <p className="text-stone-300 text-xs mt-1">Add a task to populate this day.</p>
          </div>
        ) : (
          selectedEvents.map((ev, i) => {
            const colors = EVENT_COLORS[ev.type] || EVENT_COLORS.session
            return (
              <div
                key={i}
                className={`flex items-start gap-3 border rounded-2xl p-4 ${colors.pill} animate-slide-up`}
                style={{ animationDelay: `${i * 0.05}s` }}
              >
                <div className={`w-1 self-stretch rounded-full flex-shrink-0 ${colors.bar}`} />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[9px] font-bold uppercase tracking-widest opacity-70">
                      {typeLabel[ev.type]}
                    </span>
                    {ev.priority === 'high' && (
                      <AlertCircle size={11} className="text-secondary" />
                    )}
                  </div>
                  <p className="font-bold text-sm mt-0.5 truncate">{ev.label}</p>
                  <div className="flex items-center gap-3 mt-1 flex-wrap">
                    {ev.subject && (
                      <span className="text-xs opacity-70 capitalize">{ev.subject}</span>
                    )}
                    {ev.duration && (
                      <span className="text-xs opacity-70 flex items-center gap-1">
                        <Clock size={10} /> {ev.duration} min
                      </span>
                    )}
                    {ev.sessionType && (
                      <span className="text-xs opacity-70">{ev.sessionType}</span>
                    )}
                  </div>
                </div>
                {ev.completed && (
                  <div className="text-[10px] font-bold text-green-700 bg-quinary/20 px-2 py-1 rounded-full flex-shrink-0">
                    ✓ Done
                  </div>
                )}
              </div>
            )
          })
        )}
      </div>

      {/* Month summary strip */}
      {monthExams.length > 0 && (
        <div className="space-y-3">
          <h2 className="font-bold text-on-bg text-base">
            {format(month, 'MMMM')} Deadlines & Exams
          </h2>
          {monthExams.map(task => {
            const daysLeft = differenceInDays(parseISO(task.target_date), today)
            const past = daysLeft < 0
            const type = task.category === 'test' ? 'exam' : 'deadline'
            const colors = EVENT_COLORS[type]
            return (
              <div
                key={task.id}
                className={`flex items-center gap-3 bg-white border rounded-2xl px-4 py-3.5 ${colors.pill}`}
              >
                <div className={`w-2 h-10 rounded-full flex-shrink-0 ${colors.bar} ${past ? 'opacity-30' : ''}`} />
                <div className="flex-1 min-w-0">
                  <p className={`font-bold text-sm ${past ? 'opacity-40 line-through' : ''}`}>{task.title}</p>
                  <p className="text-xs opacity-60 capitalize mt-0.5">{task.subject} · {task.category}</p>
                </div>
                <div className="text-right flex-shrink-0">
                  <p className="text-[11px] font-bold">
                    {format(parseISO(task.target_date), 'MMM d')}
                  </p>
                  <p className={`text-[10px] font-bold mt-0.5 ${past ? 'opacity-40' : daysLeft <= 3 ? 'text-secondary' : 'opacity-60'}`}>
                    {past ? 'Passed' : daysLeft === 0 ? 'Today' : `${daysLeft}d left`}
                  </p>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Bottom spacer so last card clears nav */}
      <div className="h-2" />
    </div>
  )
}
