import { useMemo, useState } from 'react'
import { format, addDays, subDays, isToday, isBefore, startOfDay, differenceInDays, parseISO } from 'date-fns'
import { useApp } from '../context/AppContext'
import { getRetentionRate, getStreak } from '../lib/engine'
import { ChevronLeft, ChevronRight, CheckCircle, Clock, BookOpen, Zap } from 'lucide-react'

const SUBJECT_COLORS_HEX = ['#937BA6','#99D4BA','#FAB78C','#E57983','#FFDEAB','#7BB8D4','#B4A7D6','#A8D8A8']

const SESSION_TYPE_STYLES = {
  'Learn':        { bg: '#937BA6', light: 'rgba(147,123,166,0.10)', border: 'rgba(147,123,166,0.25)' },
  'Review':       { bg: '#99D4BA', light: 'rgba(153,212,186,0.15)', border: 'rgba(153,212,186,0.30)' },
  'Active Recall':{ bg: '#FAB78C', light: 'rgba(250,183,140,0.12)', border: 'rgba(250,183,140,0.30)' },
  'Final Review': { bg: '#E57983', light: 'rgba(229,121,131,0.10)', border: 'rgba(229,121,131,0.25)' },
  'Complete':     { bg: '#6D6475', light: 'rgba(109,100,117,0.08)', border: 'rgba(109,100,117,0.20)' },
}

export default function Review() {
  const { sessions, tasks, completeSession } = useApp()
  const [selectedDate, setSelectedDate] = useState(new Date())

  const dateStr = format(selectedDate, 'yyyy-MM-dd')
  const daySessions = useMemo(() => sessions.filter(s => s.session_date === dateStr), [sessions, dateStr])
  const retention = useMemo(() => getRetentionRate(sessions), [sessions])
  const streak = useMemo(() => getStreak(sessions), [sessions])

  const activeTasks = useMemo(() => {
    return tasks
      .filter(t => t.target_date && !t.completed)
      .map(task => {
        const taskSessions = sessions.filter(s => s.task_id === task.id)
        const completedCount = taskSessions.filter(s => s.completed).length
        const progress = taskSessions.length > 0 ? Math.round((completedCount / taskSessions.length) * 100) : 0
        const daysLeft = differenceInDays(parseISO(task.target_date), new Date())
        return { ...task, taskSessions, completedCount, progress, daysLeft }
      })
      .sort((a, b) => new Date(a.target_date) - new Date(b.target_date))
  }, [tasks, sessions])

  const dateWindow = Array.from({ length: 5 }, (_, i) => addDays(subDays(selectedDate, 2), i))

  const totalStudyHours = useMemo(() => {
    const mins = sessions.filter(s => s.completed).reduce((acc, s) => acc + s.duration_minutes, 0)
    return (mins / 60).toFixed(1)
  }, [sessions])

  const nextSession = useMemo(() =>
    sessions.find(s => !s.completed && !isBefore(new Date(s.session_date), startOfDay(new Date())))
  , [sessions])

  // Subject → colour map
  const subjectColorMap = useMemo(() => {
    const subjects = [...new Set(tasks.map(t => t.subject).filter(Boolean))]
    const map = {}
    subjects.forEach((s, i) => { map[s] = SUBJECT_COLORS_HEX[i % SUBJECT_COLORS_HEX.length] })
    return map
  }, [tasks])

  return (
    <div className="animate-fade-in space-y-6">

      {/* Header */}
      <div>
        <p className="text-[10px] font-bold uppercase tracking-widest text-primary mb-1">Study Engine</p>
        <h1 className="text-3xl font-display font-bold text-on-bg">Your Study<br /><em className="text-primary">Engine</em></h1>
        <p className="text-stone-500 mt-1 text-sm">Science-backed intervals, automated for your schedule.</p>
      </div>

      {/* Stats strip */}
      <div className="grid grid-cols-4 gap-2">
        {[
          { label: 'Study Hours', value: `${totalStudyHours}h`, color: '#937BA6' },
          { label: 'Retention', value: `${retention}%`, color: '#99D4BA' },
          { label: 'Next', value: nextSession ? format(new Date(nextSession.session_date), 'MMM d') : '—', color: '#2D2633' },
          { label: 'Streak', value: streak > 0 ? `${streak}d 🔥` : '—', color: '#E57983' },
        ].map(stat => (
          <div key={stat.label} className="bg-white border border-outline/20 rounded-2xl p-3 text-center shadow-sm">
            <p className="text-[8px] font-bold uppercase tracking-widest text-stone-400 mb-1">{stat.label}</p>
            <p className="text-base font-bold" style={{ color: stat.color }}>{stat.value}</p>
          </div>
        ))}
      </div>

      {/* Timeline date picker */}
      <div className="bg-white border border-outline/20 rounded-2xl p-4 space-y-3 shadow-sm">
        <div className="flex items-center justify-between">
          <p className="text-[10px] font-bold uppercase tracking-widest text-stone-400">Active Learning Windows</p>
          <div className="flex gap-1">
            <button onClick={() => setSelectedDate(d => subDays(d, 1))}
              className="w-8 h-8 rounded-full bg-surface-container flex items-center justify-center active:scale-90 transition-transform">
              <ChevronLeft size={14} className="text-stone-500" />
            </button>
            <button onClick={() => setSelectedDate(d => addDays(d, 1))}
              className="w-8 h-8 rounded-full bg-surface-container flex items-center justify-center active:scale-90 transition-transform">
              <ChevronRight size={14} className="text-stone-500" />
            </button>
          </div>
        </div>
        <div className="flex gap-2">
          {dateWindow.map(date => {
            const ds = format(date, 'yyyy-MM-dd')
            const hasSessions = sessions.some(s => s.session_date === ds)
            const isSelected = ds === dateStr
            const isT = isToday(date)
            return (
              <button key={ds} onClick={() => setSelectedDate(date)}
                className={`flex-1 flex flex-col items-center py-3 rounded-2xl transition-all ${isSelected ? 'bg-primary text-white shadow-md shadow-primary/25' : 'bg-surface-container text-on-bg'}`}>
                <span className={`text-[9px] font-bold uppercase tracking-widest ${isSelected ? 'text-white/70' : isT ? 'text-primary' : 'text-stone-400'}`}>
                  {isT ? 'Today' : format(date, 'EEE')}
                </span>
                <span className="text-lg font-bold mt-0.5">{format(date, 'd')}</span>
                {hasSessions && <div className={`w-1.5 h-1.5 rounded-full mt-1 ${isSelected ? 'bg-white/70' : 'bg-primary/50'}`} />}
              </button>
            )
          })}
        </div>
      </div>

      {/* Sessions for selected day */}
      {daySessions.length > 0 ? (
        <section className="space-y-3">
          <h2 className="font-bold text-on-bg text-base">
            {isToday(selectedDate) ? "Today's Sessions" : `Sessions — ${format(selectedDate, 'MMM d')}`}
          </h2>
          {daySessions.map((s, i) => {
            const style = SESSION_TYPE_STYLES[s.session_type] || SESSION_TYPE_STYLES['Review']
            const subjectColor = subjectColorMap[s.subject] || '#937BA6'
            if (s.completed) {
              return (
                <div key={s.id} className="flex items-center gap-3 rounded-2xl p-4 opacity-60"
                  style={{ backgroundColor: 'rgba(153,212,186,0.12)', border: '1px solid rgba(153,212,186,0.25)' }}>
                  <CheckCircle size={18} style={{ color: '#4a7a63', flexShrink: 0 }} />
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-on-bg line-through text-sm">{s.task_title}</p>
                    <p className="text-xs text-stone-400">{s.session_type} · {s.duration_minutes} min</p>
                  </div>
                </div>
              )
            }
            return (
              <div key={s.id} className="rounded-2xl p-5 space-y-3 animate-slide-up"
                style={{ backgroundColor: style.light, border: `1px solid ${style.border}`, animationDelay: `${i * 0.06}s` }}>
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-[9px] font-bold uppercase tracking-widest px-3 py-1.5 rounded-full text-white"
                      style={{ backgroundColor: style.bg }}>
                      {s.session_type}
                    </span>
                    {s.subject && (
                      <span className="text-[9px] font-bold uppercase tracking-widest px-2 py-1 rounded-full border"
                        style={{ color: subjectColor, borderColor: subjectColor + '40', backgroundColor: subjectColor + '15' }}>
                        {s.subject}
                      </span>
                    )}
                  </div>
                  <BookOpen size={15} style={{ color: style.bg, flexShrink: 0 }} />
                </div>
                <div>
                  <h3 className="font-bold text-on-bg text-lg leading-snug">{s.task_title}</h3>
                  <p className="text-stone-500 text-sm mt-0.5 leading-relaxed">{s.description}</p>
                </div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-stone-400 text-sm font-medium">
                    <Clock size={13} />{s.duration_minutes} min
                  </span>
                  <button onClick={() => completeSession(s.id)}
                    className="text-white px-5 py-2.5 rounded-full text-sm font-bold active:scale-95 transition-transform shadow-md"
                    style={{ backgroundColor: style.bg, boxShadow: `0 4px 12px ${style.bg}40` }}>
                    Mark Done
                  </button>
                </div>
              </div>
            )
          })}
        </section>
      ) : (
        <div className="bg-surface-container rounded-2xl p-6 text-center">
          <p className="text-stone-400 font-medium text-sm">No sessions for {format(selectedDate, 'MMMM d')}.</p>
          <p className="text-stone-300 text-xs mt-1">All clear — or add a task to fill this slot.</p>
        </div>
      )}

      {/* Active Tasks — Optimised Intervals */}
      {activeTasks.length > 0 && (
        <section className="space-y-4">
          <h2 className="font-bold text-on-bg text-xl">Optimized Intervals</h2>
          {activeTasks.map((task, ti) => {
            const subjectColor = subjectColorMap[task.subject] || '#937BA6'
            const isUrgent = task.daysLeft <= 7
            return (
              <div key={task.id} className="rounded-2xl p-5 space-y-4 border"
                style={{
                  backgroundColor: isUrgent ? 'rgba(229,121,131,0.06)' : 'rgba(147,123,166,0.06)',
                  borderColor: isUrgent ? 'rgba(229,121,131,0.20)' : 'rgba(147,123,166,0.15)',
                }}>
                <div className="flex items-start gap-3">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <span className="text-[9px] font-bold uppercase tracking-widest px-2 py-0.5 rounded-full"
                        style={{ color: isUrgent ? '#E57983' : '#937BA6', backgroundColor: isUrgent ? 'rgba(229,121,131,0.12)' : 'rgba(147,123,166,0.10)' }}>
                        {isUrgent ? '⚡ High Priority' : 'Scheduled'}
                      </span>
                      {task.subject && (
                        <span className="text-[9px] font-bold uppercase tracking-widest px-2 py-0.5 rounded-full border"
                          style={{ color: subjectColor, borderColor: subjectColor + '40', backgroundColor: subjectColor + '15' }}>
                          {task.subject}
                        </span>
                      )}
                    </div>
                    <h3 className="font-bold text-on-bg text-xl leading-tight">
                      {task.title}
                    </h3>
                    <p className="text-stone-500 text-sm mt-0.5">
                      {task.category === 'test' ? 'Exam' : 'Due'} {format(parseISO(task.target_date), 'MMM d')}
                      {task.daysLeft >= 0 ? ` · ${task.daysLeft}d away` : ' · Past due'}
                    </p>
                  </div>
                </div>

                {/* Progress bar */}
                <div>
                  <div className="flex justify-between items-center mb-1.5">
                    <span className="text-[9px] font-bold uppercase tracking-widest text-stone-400">Progress</span>
                    <span className="text-sm font-bold" style={{ color: isUrgent ? '#E57983' : '#937BA6' }}>{task.progress}%</span>
                  </div>
                  <div className="h-2 rounded-full overflow-hidden" style={{ backgroundColor: isUrgent ? 'rgba(229,121,131,0.15)' : 'rgba(147,123,166,0.12)' }}>
                    <div className="h-full rounded-full transition-all duration-700"
                      style={{ width: `${task.progress}%`, backgroundColor: isUrgent ? '#E57983' : '#937BA6' }} />
                  </div>
                </div>

                {/* Sessions timeline */}
                <div className="relative space-y-4">
                  <div className="absolute left-[19px] top-3 bottom-3 w-px bg-outline/30" />
                  {task.taskSessions.slice(0, 5).map((s, i) => {
                    const sStyle = SESSION_TYPE_STYLES[s.session_type] || SESSION_TYPE_STYLES['Review']
                    const daysAway = differenceInDays(parseISO(s.session_date), new Date())
                    return (
                      <div key={s.id} className="relative flex items-start gap-4">
                        <div className="z-10 w-10 h-10 rounded-full flex items-center justify-center shrink-0 text-[10px] font-bold border-2"
                          style={s.completed
                            ? { backgroundColor: 'rgba(153,212,186,0.30)', borderColor: '#99D4BA', color: '#4a7a63' }
                            : i === 0 ? { backgroundColor: sStyle.bg, borderColor: sStyle.bg, color: 'white' }
                            : { backgroundColor: 'white', borderColor: '#B6A6C1', color: '#6D6475' }
                          }>
                          {s.completed ? '✓' : `D${s.days_before_exam}`}
                        </div>
                        <div className="flex-1 bg-white rounded-xl p-3.5 border border-outline/20 shadow-sm">
                          <div className="flex justify-between items-start mb-1">
                            <h5 className="font-bold text-on-bg text-sm">{s.session_type}</h5>
                            <span className="text-[8px] font-bold uppercase px-2 py-0.5 rounded"
                              style={{ backgroundColor: sStyle.light, color: sStyle.bg }}>
                              {s.duration_minutes} MIN
                            </span>
                          </div>
                          <p className="text-stone-500 text-xs leading-relaxed">{s.description}</p>
                          <p className="text-[10px] text-stone-400 font-medium mt-1.5">
                            {format(parseISO(s.session_date), 'EEE, MMM d')}
                            {!s.completed && daysAway >= 0 && ` · in ${daysAway}d`}
                            {!s.completed && daysAway < 0 && ` · ${Math.abs(daysAway)}d ago`}
                          </p>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            )
          })}
        </section>
      )}

      {activeTasks.length === 0 && sessions.length === 0 && (
        <div className="bg-surface-container rounded-2xl p-8 text-center space-y-3">
          <Zap size={28} className="text-primary mx-auto" />
          <p className="font-bold text-on-bg">Engine ready</p>
          <p className="text-stone-500 text-sm">Add a test from the Today or Tasks tab and the engine will build your study plan here.</p>
        </div>
      )}

      <div className="h-2" />
    </div>
  )
}
