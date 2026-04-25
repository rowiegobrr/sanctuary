import { useMemo } from 'react'
import { format, subDays, startOfDay, isBefore, isAfter } from 'date-fns'
import { useApp } from '../context/AppContext'
import { getStreak, getRetentionRate } from '../lib/engine'
import { TrendingUp, Flame, Target, BookOpen } from 'lucide-react'

export default function Stats() {
  const { sessions, tasks, profile } = useApp()

  const streak = useMemo(() => getStreak(sessions), [sessions])
  const retention = useMemo(() => getRetentionRate(sessions), [sessions])

  const completionRate = useMemo(() => {
    const past = sessions.filter(s => isBefore(new Date(s.session_date), new Date()))
    if (past.length === 0) return 0
    return Math.round((past.filter(s => s.completed).length / past.length) * 100)
  }, [sessions])

  // Weekly bar chart data
  const weekData = useMemo(() => {
    return Array.from({ length: 7 }, (_, i) => {
      const date = subDays(new Date(), 6 - i)
      const ds = format(date, 'yyyy-MM-dd')
      const daySessions = sessions.filter(s => s.session_date === ds)
      const mins = daySessions.filter(s => s.completed).reduce((a, s) => a + s.duration_minutes, 0)
      return { label: format(date, 'EEE'), mins, hours: (mins / 60).toFixed(1), isToday: i === 6 }
    })
  }, [sessions])

  const maxMins = Math.max(...weekData.map(d => d.mins), 1)

  // Subject distribution
  const subjectData = useMemo(() => {
    const map = {}
    sessions.filter(s => s.completed).forEach(s => {
      const subj = s.subject || 'Other'
      map[subj] = (map[subj] || 0) + s.duration_minutes
    })
    const total = Object.values(map).reduce((a, b) => a + b, 0) || 1
    return Object.entries(map)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 5)
      .map(([name, mins]) => ({ name, mins, pct: Math.round((mins / total) * 100) }))
  }, [sessions])

  const totalHours = useMemo(() => {
    const mins = sessions.filter(s => s.completed).reduce((a, s) => a + s.duration_minutes, 0)
    return (mins / 60).toFixed(1)
  }, [sessions])

  const SUBJECT_COLORS = ['#937BA6', '#99D4BA', '#FAB78C', '#E57983', '#FFDEAB']

  // Donut chart
  const donutRadius = 48
  const donutCircumference = 2 * Math.PI * donutRadius
  let cumulativeOffset = 0

  return (
    <div className="animate-fade-in space-y-6">
      <div>
        <h1 className="text-3xl font-display font-bold text-on-bg">Cognitive<br />
          <span className="text-primary">Performance</span>
        </h1>
        <p className="text-stone-500 mt-1 text-sm">The architecture of your learning. Week by week.</p>
      </div>

      {/* Streak */}
      <div className="animate-slide-up stagger-1 bg-surface-container rounded-2xl p-5 flex items-center gap-4">
        <div className="w-14 h-14 bg-orange-50 rounded-2xl flex items-center justify-center text-2xl">🔥</div>
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-stone-400">Current Momentum</p>
          <p className="text-3xl font-display font-bold text-on-bg">{streak}-Day Streak</p>
          {streak >= 3 && <p className="text-quinary text-sm font-bold" style={{ color: '#4a7a63' }}>↑ Keep it going</p>}
        </div>
      </div>

      {/* Key metrics */}
      <div className="animate-slide-up stagger-2 grid grid-cols-2 gap-3">
        <div className="bg-primary rounded-2xl p-5">
          <p className="text-[10px] font-bold uppercase tracking-widest text-white/60 mb-1">Success Metric</p>
          <p className="text-4xl font-bold text-white">{completionRate}%</p>
          <p className="text-white/80 text-sm mt-1">Completion rate</p>
          <div className="mt-3 h-1.5 bg-white/20 rounded-full overflow-hidden">
            <div className="h-full bg-quinary rounded-full" style={{ width: `${completionRate}%` }} />
          </div>
        </div>
        <div className="bg-secondary/90 rounded-2xl p-5">
          <p className="text-[10px] font-bold uppercase tracking-widest text-white/60 mb-1">Retention Rate</p>
          <p className="text-4xl font-bold text-white">{retention}%</p>
          <p className="text-white/80 text-sm mt-1">Sessions recalled</p>
        </div>
      </div>

      {/* Insight card */}
      {completionRate >= 70 && (
        <div className="animate-slide-up stagger-3 bg-secondary/15 border border-secondary/25 rounded-2xl p-5">
          <div className="w-8 h-8 bg-secondary/20 rounded-full flex items-center justify-center mb-3">
            <Target size={16} className="text-secondary" />
          </div>
          <p className="font-bold text-on-bg text-sm leading-relaxed">
            Focus is a muscle. Your consistency is placing you in the top tier of learners.
            {completionRate >= 80 ? ' Morning sessions show your peak performance window.' : ''}
          </p>
        </div>
      )}

      {/* Subject donut */}
      {subjectData.length > 0 && (
        <div className="animate-slide-up stagger-3 bg-surface-container rounded-2xl p-5 space-y-4">
          <p className="text-xs font-bold uppercase tracking-widest text-stone-400">Subject Focus</p>
          <div className="flex items-center gap-6">
            <div className="relative shrink-0">
              <svg width="120" height="120" viewBox="0 0 120 120">
                {subjectData.map((s, i) => {
                  const dashLen = (s.pct / 100) * donutCircumference
                  const offset = donutCircumference - cumulativeOffset
                  cumulativeOffset += dashLen
                  return (
                    <circle key={i} cx="60" cy="60" r={donutRadius}
                      fill="none" stroke={SUBJECT_COLORS[i]}
                      strokeWidth="18"
                      strokeDasharray={`${dashLen} ${donutCircumference - dashLen}`}
                      strokeDashoffset={offset}
                      className="-rotate-90 origin-center"
                      style={{ transform: 'rotate(-90deg)', transformOrigin: 'center' }}
                    />
                  )
                })}
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <p className="text-xl font-bold text-on-bg">{totalHours}</p>
                <p className="text-[9px] uppercase tracking-widest text-stone-400 font-bold">hours</p>
              </div>
            </div>
            <div className="flex-1 space-y-2">
              {subjectData.map((s, i) => (
                <div key={s.name} className="flex items-center gap-2">
                  <div className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: SUBJECT_COLORS[i] }} />
                  <span className="text-sm text-stone-600 flex-1 capitalize truncate">{s.name}</span>
                  <span className="text-sm font-bold text-on-bg">{s.pct}%</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Weekly bar chart */}
      <div className="animate-slide-up stagger-4 bg-surface-container rounded-2xl p-5 space-y-4">
        <div className="flex items-center justify-between">
          <p className="text-xs font-bold uppercase tracking-widest text-stone-400">Study Hours</p>
          <span className="text-xs font-bold text-primary">Weekly</span>
        </div>
        {/* Highlight max value */}
        {weekData.some(d => d.mins > 0) && (
          <p className="text-sm text-stone-500">
            Peak day: <span className="font-bold text-on-bg">{weekData.reduce((max, d) => d.mins > max.mins ? d : max, weekData[0]).label}</span> at <span className="font-bold text-primary">{(weekData.reduce((max, d) => d.mins > max.mins ? d : max, weekData[0]).mins / 60).toFixed(1)}h</span>
          </p>
        )}
        <div className="flex items-end gap-2 h-28">
          {weekData.map((d, i) => (
            <div key={i} className="flex-1 flex flex-col items-center gap-1">
              <div className="w-full flex flex-col justify-end" style={{ height: '88px' }}>
                <div
                  className={`w-full rounded-lg transition-all duration-700 ${d.isToday ? 'bg-primary' : d.mins > 0 ? 'bg-primary/40' : 'bg-outline/30'}`}
                  style={{ height: `${Math.max((d.mins / maxMins) * 88, d.mins > 0 ? 8 : 4)}px` }}
                />
              </div>
              {d.isToday && d.mins > 0 && (
                <span className="text-[9px] font-bold text-primary">{d.hours}h</span>
              )}
              <span className={`text-[10px] font-bold ${d.isToday ? 'text-primary' : 'text-stone-400'}`}>{d.label}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Flow state CTA */}
      <div className="animate-slide-up stagger-5 bg-surface-high rounded-2xl p-6 text-center space-y-3">
        <p className="font-display font-bold text-on-bg text-xl">You're in the flow state.</p>
        <p className="text-stone-500 text-sm leading-relaxed">Consistency bridges goals and accomplishment. You've completed {sessions.filter(s => s.completed).length} sessions total.</p>
        <div className="pt-1">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-primary uppercase tracking-widest">
            <TrendingUp size={13} /> Keep building momentum
          </span>
        </div>
      </div>
    </div>
  )
}
