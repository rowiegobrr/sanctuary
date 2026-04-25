import { useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  format, isToday, isTomorrow, differenceInDays, addDays, subDays,
  startOfMonth, endOfMonth, eachDayOfInterval, getDay, isSameDay,
  addMonths, subMonths, parseISO,
} from 'date-fns'
import { useApp } from '../context/AppContext'
import { getDailyProgress, getStreak } from '../lib/engine'
import {
  BookOpen, Zap, ChevronLeft, ChevronRight, Clock, Check,
  Calendar, GripVertical, X, AlertCircle, Plus,
} from 'lucide-react'

const SUBJECT_COLORS = [
  { bg: 'bg-primary/10',   border: 'border-primary/25',   dot: 'bg-primary',    badge: 'bg-primary text-white',       text: 'text-primary'    },
  { bg: 'bg-secondary/10', border: 'border-secondary/25', dot: 'bg-secondary',  badge: 'bg-secondary text-white',     text: 'text-secondary'  },
  { bg: 'bg-tertiary/10',  border: 'border-tertiary/30',  dot: 'bg-tertiary',   badge: 'bg-tertiary text-stone-800',  text: 'text-orange-600' },
  { bg: 'bg-quinary/15',   border: 'border-quinary/30',   dot: 'bg-quinary',    badge: 'bg-quinary text-stone-800',   text: 'text-green-700'  },
  { bg: 'bg-violet-100',   border: 'border-violet-200',   dot: 'bg-violet-400', badge: 'bg-violet-400 text-white',    text: 'text-violet-600' },
  { bg: 'bg-sky-100',      border: 'border-sky-200',      dot: 'bg-sky-400',    badge: 'bg-sky-400 text-white',       text: 'text-sky-600'    },
  { bg: 'bg-rose-50',      border: 'border-rose-200',     dot: 'bg-rose-400',   badge: 'bg-rose-400 text-white',      text: 'text-rose-600'   },
  { bg: 'bg-amber-50',     border: 'border-amber-200',    dot: 'bg-amber-400',  badge: 'bg-amber-400 text-stone-800', text: 'text-amber-700'  },
]

function useSubjectColorMap(sessions, tasks) {
  return useMemo(() => {
    const subjects = [...new Set([
      ...sessions.map(s => s.subject),
      ...tasks.map(t => t.subject),
    ].filter(Boolean))]
    const map = {}
    subjects.forEach((s, i) => { map[s] = SUBJECT_COLORS[i % SUBJECT_COLORS.length] })
    return map
  }, [sessions, tasks])
}

function MoveDateSheet({ session, onClose, onMove }) {
  const [date, setDate] = useState(session.session_date)
  const [saving, setSaving] = useState(false)

  return createPortal(
    <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, zIndex: 9999, display: 'flex', flexDirection: 'column', background: '#fff' }}>
      <div style={{ flex: 1, overflowY: 'auto', padding: '20px', paddingTop: 'max(env(safe-area-inset-top, 0px) + 16px, 16px)', display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <h2 style={{ margin: 0, fontSize: 20, fontWeight: 700, color: '#2d2438' }}>Move Session</h2>
          <button onClick={onClose} style={{ width: 32, height: 32, borderRadius: '50%', border: 'none', background: '#f0ece8', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <X size={16} color="#888" />
          </button>
        </div>
        <p style={{ margin: 0, fontSize: 14, color: '#78716c' }}>{session.task_title} — {session.session_type}</p>
        <div>
          <label style={{ display: 'block', fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.1em', color: '#a09ab0', marginBottom: 8 }}>New Date</label>
          <input type="date" value={date} onChange={e => setDate(e.target.value)}
            style={{ width: '100%', boxSizing: 'border-box', border: '1.5px solid #e0d9ec', borderRadius: 12, padding: '12px 16px', fontSize: 14, fontWeight: 600, background: '#faf8fc', color: '#2d2438', outline: 'none' }} />
        </div>
      </div>
      <div style={{ flexShrink: 0, padding: '12px 20px', paddingBottom: 'max(env(safe-area-inset-bottom, 0px) + 16px, 20px)', background: '#fff', borderTop: '1px solid rgba(0,0,0,0.06)', display: 'flex', gap: 12 }}>
        <button onClick={onClose} style={{ flex: 1, padding: '14px 0', borderRadius: 16, border: '1.5px solid #ddd', background: '#fff', fontWeight: 700, fontSize: 15, color: '#888', cursor: 'pointer' }}>Cancel</button>
        <button onClick={async () => { setSaving(true); await onMove(session.id, date); onClose() }}
          disabled={saving || !date}
          style={{ flex: 2, padding: '14px 0', borderRadius: 16, border: 'none', background: '#937BA6', fontWeight: 700, fontSize: 15, color: '#fff', cursor: 'pointer', opacity: (saving || !date) ? 0.6 : 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
          <Check size={16} color="#fff" />{saving ? 'Moving…' : 'Move Session'}
        </button>
      </div>
    </div>,
    document.getElementById('modal-root') || document.body
  )
}

function PriorityCard({ session, colorScheme, onComplete, index }) {
  const [showMove, setShowMove] = useState(false)
  const { moveSession } = useApp()
  const cs = colorScheme || SUBJECT_COLORS[0]

  if (session.completed) {
    return (
      <div className="flex items-center gap-3 bg-white/60 border border-outline/20 rounded-2xl p-4 opacity-60">
        <div className="w-8 h-8 rounded-full bg-quinary/30 flex items-center justify-center shrink-0">
          <Check size={14} className="text-green-700" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-semibold text-on-bg line-through text-sm">{session.task_title}</p>
          <p className="text-xs text-stone-400">{session.session_type} · {session.duration_minutes} min</p>
        </div>
      </div>
    )
  }

  return (
    <>
      <div className={`bg-white border ${cs.border} rounded-2xl p-4 space-y-3 animate-slide-up shadow-sm`}
        style={{ animationDelay: `${index * 0.07}s` }}>
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2 flex-wrap flex-1">
            <span className={`text-[9px] font-bold uppercase tracking-widest px-2.5 py-1 rounded-full ${cs.badge}`}>
              {session.session_type}
            </span>
            {session.priority === 'high' && <AlertCircle size={12} className="text-secondary shrink-0" />}
          </div>
          <button onClick={() => setShowMove(true)}
            className="text-stone-300 hover:text-primary transition-colors p-1 shrink-0 active:scale-90">
            <GripVertical size={15} />
          </button>
        </div>
        <div>
          <h3 className="font-bold text-on-bg leading-snug">{session.task_title}</h3>
          <p className="text-stone-500 text-xs mt-0.5 leading-relaxed">{session.description}</p>
        </div>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className={`flex items-center gap-1 text-xs font-medium ${cs.text}`}>
              <Clock size={11} />{session.duration_minutes} min
            </span>
            {session.subject && <span className="text-xs text-stone-400 capitalize">{session.subject}</span>}
          </div>
          <button onClick={() => onComplete(session.id)}
            className="bg-primary text-white px-4 py-2 rounded-full text-xs font-bold active:scale-95 transition-transform shadow-sm shadow-primary/20">
            Mark Done
          </button>
        </div>
      </div>
      {showMove && (
        <MoveDateSheet session={session} onClose={() => setShowMove(false)} onMove={moveSession} />
      )}
    </>
  )
}

function MiniCalendar({ tasks, sessions, colorMap }) {
  const [month, setMonth] = useState(new Date())
  const [selected, setSelected] = useState(new Date())

  const events = useMemo(() => {
    const map = {}
    const push = (ds, ev) => { if (!map[ds]) map[ds] = []; map[ds].push(ev) }
    tasks.forEach(t => { if (t.target_date) push(t.target_date, { type: t.category === 'test' ? 'exam' : 'deadline', subject: t.subject, label: t.title }) })
    sessions.forEach(s => push(s.session_date, { type: s.completed ? 'done' : 'session', subject: s.subject, label: s.task_title }))
    return map
  }, [tasks, sessions])

  const days = useMemo(() => eachDayOfInterval({ start: startOfMonth(month), end: endOfMonth(month) }), [month])
  const startPad = getDay(startOfMonth(month))
  const selectedStr = format(selected, 'yyyy-MM-dd')
  const selectedEvents = events[selectedStr] || []

  return (
    <div className="bg-white/80 rounded-2xl overflow-hidden border border-outline/20 shadow-sm">
      <div className="flex items-center justify-between px-4 py-3 border-b border-outline/10">
        <button onClick={() => setMonth(m => subMonths(m, 1))} className="w-8 h-8 rounded-xl bg-surface-container flex items-center justify-center active:scale-90 transition-transform">
          <ChevronLeft size={14} className="text-stone-500" />
        </button>
        <p className="font-bold text-on-bg text-sm">{format(month, 'MMMM yyyy')}</p>
        <button onClick={() => setMonth(m => addMonths(m, 1))} className="w-8 h-8 rounded-xl bg-surface-container flex items-center justify-center active:scale-90 transition-transform">
          <ChevronRight size={14} className="text-stone-500" />
        </button>
      </div>
      <div className="grid grid-cols-7 px-2 pt-2">
        {['S','M','T','W','T','F','S'].map((d, i) => (
          <div key={i} className="text-center text-[9px] font-bold text-stone-400 uppercase tracking-widest py-1">{d}</div>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-px px-2 pb-3">
        {Array.from({ length: startPad }).map((_, i) => <div key={`pad-${i}`} />)}
        {days.map(day => {
          const ds = format(day, 'yyyy-MM-dd')
          const evs = events[ds] || []
          const isSel = isSameDay(day, selected)
          const isTod = isToday(day)
          const subjects = [...new Set(evs.map(e => e.subject).filter(Boolean))]
          const hasExam = evs.some(e => e.type === 'exam')
          return (
            <button key={ds} onClick={() => setSelected(day)}
              className={`flex flex-col items-center justify-start pt-1.5 pb-1 rounded-xl mx-0.5 my-0.5 transition-all relative
                ${isSel ? 'bg-primary shadow-md shadow-primary/25' : isTod ? 'bg-primary/10 ring-1 ring-primary/40' : 'hover:bg-surface-container'}`}
              style={{ minHeight: '40px' }}>
              {hasExam && !isSel && <div className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-secondary" />}
              <span className={`text-[11px] font-bold leading-none ${isSel ? 'text-white' : isTod ? 'text-primary' : 'text-on-bg'}`}>{format(day, 'd')}</span>
              {subjects.length > 0 && (
                <div className="flex gap-0.5 mt-1">
                  {subjects.slice(0, 3).map((subj, i) => {
                    const cs = colorMap[subj] || SUBJECT_COLORS[0]
                    return <div key={i} className={`w-1.5 h-1.5 rounded-full ${isSel ? 'bg-white/70' : cs.dot}`} />
                  })}
                </div>
              )}
            </button>
          )
        })}
      </div>
      <div className="flex items-center gap-3 px-4 py-2 border-t border-outline/10 bg-surface-container/40 flex-wrap">
        {[['bg-secondary','Exam'],['bg-tertiary','Due'],['bg-primary','Study'],['bg-quinary','Done']].map(([c,l]) => (
          <div key={l} className="flex items-center gap-1">
            <div className={`w-1.5 h-1.5 rounded-full ${c}`} />
            <span className="text-[9px] text-stone-400 font-medium">{l}</span>
          </div>
        ))}
      </div>
      {selectedEvents.length > 0 && (
        <div className="border-t border-outline/10 px-4 py-3 space-y-2">
          <p className="text-[9px] font-bold uppercase tracking-widest text-stone-400">
            {isToday(selected) ? 'Today' : format(selected, 'EEEE, MMM d')}
          </p>
          {selectedEvents.map((ev, i) => {
            const cs = colorMap[ev.subject] || SUBJECT_COLORS[0]
            return (
              <div key={i} className={`flex items-center gap-2 rounded-xl px-3 py-2 border ${cs.bg} ${cs.border}`}>
                <div className={`w-1.5 h-1.5 rounded-full shrink-0 ${cs.dot}`} />
                <p className="text-xs font-semibold text-on-bg flex-1 truncate">{ev.label}</p>
                <span className="text-[9px] text-stone-400 font-bold uppercase">{ev.type}</span>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

function AgendaStrip({ sessions, tasks, colorMap, onCompleteSession }) {
  const [selectedDate, setSelectedDate] = useState(new Date())
  const window5 = Array.from({ length: 5 }, (_, i) => addDays(subDays(selectedDate, 2), i))
  const selectedStr = format(selectedDate, 'yyyy-MM-dd')

  const daySessions = sessions.filter(s => s.session_date === selectedStr)
  const dayTasks = tasks.filter(t => t.target_date === selectedStr)

  const agendaItems = [...daySessions.map(s => ({ kind: 'session', ...s })), ...dayTasks.map(t => ({ kind: 'task', ...t }))]

  return (
    <div className="space-y-3">
      <div className="flex gap-2 overflow-x-auto scroll-hide pb-1">
        {window5.map(date => {
          const ds = format(date, 'yyyy-MM-dd')
          const hasSessions = sessions.some(s => s.session_date === ds)
          const isSelected = ds === selectedStr
          const isT = isToday(date)
          return (
            <button key={ds} onClick={() => setSelectedDate(date)}
              className={`flex-shrink-0 w-16 flex flex-col items-center py-3 rounded-2xl transition-all ${isSelected ? 'bg-primary text-white shadow-md shadow-primary/25' : 'bg-white/80 text-on-bg border border-outline/20'}`}>
              <span className={`text-[9px] font-bold uppercase tracking-widest ${isSelected ? 'text-white/70' : isT ? 'text-primary' : 'text-stone-400'}`}>
                {isT ? 'Today' : format(date, 'EEE')}
              </span>
              <span className="text-lg font-bold mt-0.5">{format(date, 'd')}</span>
              {hasSessions && <div className={`w-1.5 h-1.5 rounded-full mt-1 ${isSelected ? 'bg-white/70' : 'bg-primary/50'}`} />}
            </button>
          )
        })}
      </div>
      {agendaItems.length === 0 ? (
        <div className="bg-white/60 border border-outline/20 rounded-2xl p-5 text-center">
          <p className="text-stone-400 text-sm font-medium">Nothing for {format(selectedDate, 'MMM d')}.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {agendaItems.map((item, i) => {
            const cs = colorMap[item.subject] || SUBJECT_COLORS[0]
            if (item.kind === 'session') {
              return (
                <div key={item.id} className={`flex items-center gap-3 rounded-2xl px-4 py-3.5 border bg-white/80 ${cs.border}`}>
                  <div className={`w-1 self-stretch rounded-full ${cs.dot} shrink-0`} />
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-on-bg text-sm truncate">{item.task_title}</p>
                    <p className={`text-xs mt-0.5 font-medium ${cs.text}`}>{item.session_type} · {item.duration_minutes} min</p>
                  </div>
                  {item.completed
                    ? <span className="text-[10px] font-bold text-green-700 bg-quinary/20 px-2 py-1 rounded-full shrink-0">✓ Done</span>
                    : <button onClick={() => onCompleteSession(item.id)}
                        className="bg-primary text-white text-xs font-bold px-3 py-1.5 rounded-full active:scale-95 transition-transform shrink-0">Done</button>
                  }
                </div>
              )
            }
            return (
              <div key={item.id} className="flex items-center gap-3 rounded-2xl px-4 py-3.5 border bg-white/80 border-secondary/25">
                <div className="w-1 self-stretch rounded-full bg-secondary shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-on-bg text-sm truncate">{item.title}</p>
                  <p className="text-xs text-secondary font-bold mt-0.5 uppercase tracking-widest">{item.category === 'test' ? 'EXAM' : 'DUE'}</p>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

export default function Today({ onAddTask }) {
  const { sessions, tasks, profile, completeSession, addGameDate, removeGameDate } = useApp()
  const [showGameDate, setShowGameDate] = useState(false)
  const [newGameDate, setNewGameDate] = useState('')

  const todayStr = format(new Date(), 'yyyy-MM-dd')
  const colorMap = useSubjectColorMap(sessions, tasks)

  const todaySessions = useMemo(() =>
    sessions.filter(s => s.session_date === todayStr).sort((a, b) => {
      const p = { high: 0, medium: 1, low: 2 }
      return (p[a.priority] ?? 1) - (p[b.priority] ?? 1)
    }), [sessions, todayStr])

  const progress = useMemo(() => getDailyProgress(sessions), [sessions])
  const streak = useMemo(() => getStreak(sessions), [sessions])
  const todayMins = useMemo(() => todaySessions.filter(s => s.completed).reduce((a, s) => a + s.duration_minutes, 0), [todaySessions])

  const upcomingDeadlines = useMemo(() =>
    tasks.filter(t => t.target_date && !t.completed).sort((a, b) => new Date(a.target_date) - new Date(b.target_date)).slice(0, 4)
  , [tasks])

  const hour = new Date().getHours()
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening'

  const circumference = 2 * Math.PI * 52
  const dashOffset = circumference - (progress.percentage / 100) * circumference
  const gameDates = profile?.game_dates || []

  const deadlineBadge = (dateStr) => {
    const date = new Date(dateStr)
    const days = differenceInDays(date, new Date())
    if (isToday(date)) return { label: 'Due today', color: 'text-secondary' }
    if (isTomorrow(date)) return { label: 'Due tomorrow', color: 'text-tertiary' }
    return { label: `In ${days} days`, color: 'text-stone-400' }
  }

  return (
    <div className="animate-fade-in space-y-6">

      {/* Hero */}
      <section className="pt-2">
        <p className="text-[10px] font-bold uppercase tracking-widest text-primary mb-1">Study Rhythm</p>
        <h1 className="text-4xl font-display font-bold text-on-bg leading-tight">
          {greeting},<br /><span className="text-primary">{profile?.name || 'Scholar'}.</span>
        </h1>
        <p className="text-stone-600 mt-1.5 font-medium text-sm">
          {todaySessions.length > 0
            ? `Today's focus: ${todaySessions.length} session${todaySessions.length > 1 ? 's' : ''} · ${upcomingDeadlines.length} deadline${upcomingDeadlines.length !== 1 ? 's' : ''} ahead.`
            : 'Your intellectual journey, organised by focus and intention.'}
        </p>
      </section>

      {/* Focus Goal ring */}
      <div className="bg-primary rounded-3xl p-5 flex items-center gap-5 shadow-lg shadow-primary/20">
        <div className="relative w-24 h-24 shrink-0">
          <svg className="w-full h-full -rotate-90" viewBox="0 0 120 120">
            <circle cx="60" cy="60" r="52" fill="none" stroke="white" strokeOpacity="0.2" strokeWidth="10" />
            <circle cx="60" cy="60" r="52" fill="none" stroke="#FFDEAB" strokeWidth="11"
              strokeDasharray={circumference} strokeDashoffset={dashOffset}
              strokeLinecap="round" className="transition-all duration-1000" />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-xl font-bold text-white">{progress.percentage}%</span>
            <span className="text-[8px] uppercase tracking-widest text-white/70 font-bold">Daily Goal</span>
          </div>
        </div>
        <div className="flex-1">
          <p className="text-[9px] font-bold uppercase tracking-widest text-white/60 mb-1">Focus Goal</p>
          <p className="text-white font-bold text-base leading-snug">
            {progress.percentage === 100 ? 'You crushed it! 🔥' :
             progress.percentage >= 50 ? "You're in the flow zone." : "Let's get focused."}
          </p>
          <p className="text-white/70 text-xs mt-1">
            {todayMins}min studied · {progress.completed}/{progress.total} sessions
            {streak > 0 && ` · 🔥 ${streak}d streak`}
          </p>
          <p className="text-white/50 text-[10px] mt-1">Complete 2 more sessions to hit your cognitive peak.</p>
        </div>
      </div>

      {/* Daily Action Plan */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-on-bg">Daily Action Plan</h2>
            <p className="text-[10px] font-bold uppercase tracking-widest text-primary">Priority Sequence</p>
          </div>
          <button onClick={onAddTask}
            className="flex items-center gap-1.5 bg-primary text-white px-4 py-2 rounded-xl text-xs font-bold shadow-md shadow-primary/20 active:scale-95 transition-transform">
            <Plus size={13} /> Add
          </button>
        </div>

        {todaySessions.length === 0 ? (
          <div className="bg-white/70 border border-outline/20 rounded-2xl p-7 text-center">
            <BookOpen size={24} className="text-primary mx-auto mb-3" />
            <p className="font-bold text-on-bg mb-1">Nothing scheduled today</p>
            <p className="text-stone-500 text-sm">Add a test or assignment and the engine plans your sessions.</p>
          </div>
        ) : (
          todaySessions.map((session, i) => (
            <PriorityCard key={session.id} session={session} colorScheme={colorMap[session.subject]} onComplete={completeSession} index={i} />
          ))
        )}
      </section>

      {/* Deadlines */}
      {upcomingDeadlines.length > 0 && (
        <section className="bg-white/70 border border-outline/20 rounded-2xl p-5 space-y-3">
          <h2 className="font-bold text-on-bg flex items-center gap-2 text-base">
            <Calendar size={15} className="text-secondary" /> Upcoming Deadlines
          </h2>
          {upcomingDeadlines.map(task => {
            const badge = deadlineBadge(task.target_date)
            const cs = colorMap[task.subject] || SUBJECT_COLORS[0]
            const daysLeft = differenceInDays(new Date(task.target_date), new Date())
            return (
              <div key={task.id} className={`flex items-start gap-3 pl-3 border-l-2 ${cs.dot.replace('bg-', 'border-l-[') + ']'}`}
                style={{ borderLeftColor: undefined }}>
                <div className={`w-0.5 self-stretch rounded-full shrink-0 ${cs.dot}`} style={{ width: '3px', marginLeft: '-1px' }} />
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-on-bg text-sm">{task.title}</p>
                  <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                    <p className={`text-xs font-bold uppercase tracking-widest ${badge.color}`}>{badge.label}</p>
                    {task.category === 'test' && daysLeft > 0 && (
                      <span className="text-[9px] font-bold bg-secondary/10 text-secondary px-1.5 py-0.5 rounded-full uppercase">{daysLeft}d · Exam</span>
                    )}
                  </div>
                </div>
                <span className="text-xs text-stone-400 font-medium capitalize shrink-0">{task.subject}</span>
              </div>
            )
          })}
        </section>
      )}

      {/* Calendar */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-on-bg">Study Calendar</h2>
          <button onClick={() => setShowGameDate(v => !v)}
            className="text-xs font-bold text-primary bg-primary/10 px-3 py-1.5 rounded-full active:scale-95 transition-transform">
            🏐 Game Date
          </button>
        </div>

        {showGameDate && (
          <div className="bg-white/80 border border-outline/20 rounded-2xl p-4 space-y-3 animate-fade-in">
            <p className="text-xs font-bold uppercase tracking-widest text-stone-400">Block a Game / Match</p>
            <div className="flex gap-2">
              <input type="date" value={newGameDate} onChange={e => setNewGameDate(e.target.value)}
                className="flex-1 border border-outline/50 rounded-xl px-3 py-2.5 text-on-bg text-sm font-medium focus:border-primary bg-white" />
              <button onClick={async () => { if (newGameDate) { await addGameDate(newGameDate); setNewGameDate(''); setShowGameDate(false) } }}
                className="bg-primary text-white px-4 py-2.5 rounded-xl font-bold text-sm active:scale-95 transition-transform">Add</button>
            </div>
            {gameDates.length > 0 && (
              <div className="space-y-1.5">
                <p className="text-[9px] font-bold uppercase tracking-widest text-stone-400">Blocked Game Dates</p>
                {gameDates.map(d => (
                  <div key={d} className="flex items-center justify-between bg-secondary/8 rounded-xl px-3 py-2">
                    <span className="text-sm font-medium text-on-bg">{format(parseISO(d), 'EEE, MMM d')}</span>
                    <button onClick={() => removeGameDate(d)} className="text-stone-300 hover:text-secondary transition-colors p-1">
                      <X size={14} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        <MiniCalendar tasks={tasks} sessions={sessions} colorMap={colorMap} />
      </section>

      {/* Agenda */}
      <section className="space-y-3">
        <h2 className="text-lg font-bold text-on-bg">Agenda</h2>
        <AgendaStrip sessions={sessions} tasks={tasks} colorMap={colorMap} onCompleteSession={completeSession} />
      </section>

      {/* Stats teasers */}
      <div className="grid grid-cols-2 gap-3">
        <div className="bg-white/70 border border-outline/20 rounded-2xl p-4">
          <p className="text-[9px] font-bold uppercase tracking-widest text-stone-400 mb-1">Tasks Tracked</p>
          <p className="text-2xl font-bold text-on-bg">{tasks.length}</p>
          <p className="text-xs text-stone-500 mt-0.5">in engine</p>
        </div>
        <div className="bg-primary/8 border border-primary/20 rounded-2xl p-4">
          <p className="text-[9px] font-bold uppercase tracking-widest text-stone-400 mb-1">Sessions Done</p>
          <p className="text-2xl font-bold text-primary">{sessions.filter(s => s.completed).length}</p>
          <p className="text-xs text-stone-500 mt-0.5">total completed</p>
        </div>
      </div>

      {/* FAB */}
      <button onClick={onAddTask}
        className="w-full bg-primary text-white py-4 rounded-2xl font-bold text-base shadow-lg shadow-primary/25 flex items-center justify-center gap-2 active:scale-95 transition-transform">
        <Zap size={18} /> What should I do today?
      </button>

      <div className="h-2" />
    </div>
  )
}
