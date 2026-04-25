import { useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { format, differenceInDays, isToday, isBefore, parseISO } from 'date-fns'
import { useApp } from '../context/AppContext'
import { Trash2, ChevronDown, ChevronUp, Check, GripVertical, X } from 'lucide-react'

const SUBJECT_COLORS = [
  { dot: 'bg-primary',    badge: 'bg-primary/10 text-primary border-primary/20',       bar: 'bg-primary'    },
  { dot: 'bg-secondary',  badge: 'bg-secondary/10 text-secondary border-secondary/20', bar: 'bg-secondary'  },
  { dot: 'bg-tertiary',   badge: 'bg-tertiary/10 text-orange-700 border-tertiary/20',  bar: 'bg-tertiary'   },
  { dot: 'bg-quinary',    badge: 'bg-quinary/15 text-green-800 border-quinary/25',     bar: 'bg-quinary'    },
  { dot: 'bg-violet-400', badge: 'bg-violet-50 text-violet-700 border-violet-200',     bar: 'bg-violet-400' },
  { dot: 'bg-sky-400',    badge: 'bg-sky-50 text-sky-700 border-sky-200',              bar: 'bg-sky-400'    },
  { dot: 'bg-rose-400',   badge: 'bg-rose-50 text-rose-700 border-rose-200',           bar: 'bg-rose-400'   },
  { dot: 'bg-amber-400',  badge: 'bg-amber-50 text-amber-700 border-amber-200',        bar: 'bg-amber-400'  },
]

const categoryIcon = { test: '📝', assignment: '📚', project: '🎯', presentation: '🎤', other: '📌' }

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

export default function Tasks({ onAddTask }) {
  const { tasks, sessions, deleteTask, completeTask, moveSession } = useApp()
  const [expanded, setExpanded] = useState(null)
  const [filter, setFilter] = useState('all')
  const [movingSession, setMovingSession] = useState(null)

  // Subject → colour index map
  const subjectColorMap = useMemo(() => {
    const subjects = [...new Set(tasks.map(t => t.subject).filter(Boolean))]
    const map = {}
    subjects.forEach((s, i) => { map[s] = SUBJECT_COLORS[i % SUBJECT_COLORS.length] })
    return map
  }, [tasks])

  const enriched = useMemo(() => tasks.map(task => {
    const taskSessions = sessions.filter(s => s.task_id === task.id)
    const completed = taskSessions.filter(s => s.completed).length
    const progress = taskSessions.length > 0 ? Math.round((completed / taskSessions.length) * 100) : 0
    const daysLeft = task.target_date ? differenceInDays(new Date(task.target_date), new Date()) : null
    const overdue = daysLeft !== null && daysLeft < 0 && !task.completed
    return { ...task, taskSessions, progress, daysLeft, overdue }
  }), [tasks, sessions])

  const filtered = useMemo(() => {
    if (filter === 'tests') return enriched.filter(t => t.category === 'test')
    if (filter === 'assignments') return enriched.filter(t => t.category !== 'test')
    if (filter === 'overdue') return enriched.filter(t => t.overdue)
    if (filter === 'done') return enriched.filter(t => t.completed)
    return enriched.filter(t => !t.completed)
  }, [enriched, filter])

  const sorted = [...filtered].sort((a, b) => {
    if (a.completed && !b.completed) return 1
    if (!a.completed && b.completed) return -1
    if (!a.target_date) return 1
    if (!b.target_date) return -1
    return new Date(a.target_date) - new Date(b.target_date)
  })

  return (
    <div className="animate-fade-in space-y-6">
      <div className="flex items-end justify-between">
        <div>
          <h1 className="text-3xl font-display font-bold text-on-bg leading-tight">
            Define your next{' '}
            <em className="text-secondary italic">cognitive leap</em>
          </h1>
          <p className="text-stone-500 mt-1 text-sm">{tasks.filter(t => !t.completed).length} active · {tasks.length} total</p>
        </div>
        <button onClick={onAddTask} className="bg-primary text-white px-4 py-2 rounded-xl text-sm font-bold active:scale-95 transition-transform shrink-0 shadow-md shadow-primary/20">
          + Add
        </button>
      </div>

      {/* Filter tabs */}
      <div className="flex gap-2 overflow-x-auto scroll-hide pb-1">
        {[
          { id: 'all', label: 'Active' },
          { id: 'tests', label: 'Tests' },
          { id: 'assignments', label: 'Assignments' },
          { id: 'overdue', label: 'Overdue' },
          { id: 'done', label: 'Done' },
        ].map(f => (
          <button key={f.id} onClick={() => setFilter(f.id)}
            className={`px-4 py-2 rounded-full text-sm font-bold whitespace-nowrap transition-all ${filter === f.id ? 'bg-primary text-white shadow-sm' : 'bg-surface-container text-stone-500'}`}>
            {f.label}
          </button>
        ))}
      </div>

      {sorted.length === 0 ? (
        <div className="bg-surface-container rounded-2xl p-8 text-center">
          <p className="text-4xl mb-3">📭</p>
          <p className="font-bold text-on-bg">Nothing here</p>
          <p className="text-stone-500 text-sm mt-1">Add your first exam or assignment.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {sorted.map((task, i) => {
            const cs = subjectColorMap[task.subject] || SUBJECT_COLORS[0]
            const isExpanded = expanded === task.id
            return (
              <div key={task.id}
                className={`animate-slide-up bg-white border rounded-2xl overflow-hidden transition-all shadow-sm ${task.overdue ? 'border-secondary/40' : task.completed ? 'border-outline/20 opacity-70' : 'border-outline/30'}`}
                style={{ animationDelay: `${i * 0.04}s` }}>

                <button className="w-full p-4 flex items-start gap-3 text-left"
                  onClick={() => setExpanded(isExpanded ? null : task.id)}>
                  <div className={`w-1 self-stretch rounded-full shrink-0 ${cs.dot}`} style={{ minWidth: '3px' }} />
                  <span className="text-2xl shrink-0">{categoryIcon[task.category] || '📌'}</span>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start gap-2 flex-wrap">
                      <h3 className={`font-bold text-on-bg ${task.completed ? 'line-through text-stone-400' : ''}`}>{task.title}</h3>
                      <span className={`text-[9px] font-bold uppercase tracking-widest px-2 py-0.5 rounded-full border ${cs.badge}`}>
                        {task.subject || task.category}
                      </span>
                    </div>
                    <p className="text-xs text-stone-400 mt-0.5 capitalize">{task.category}</p>
                    {task.target_date && (
                      <p className={`text-xs font-bold mt-1 ${task.overdue ? 'text-secondary' : task.daysLeft <= 3 ? 'text-tertiary' : 'text-stone-400'}`}>
                        {task.completed ? format(parseISO(task.target_date), 'MMM d') :
                         task.overdue ? `Overdue by ${Math.abs(task.daysLeft)}d` :
                         task.daysLeft === 0 ? 'Due today' :
                         `${task.daysLeft}d remaining`}
                      </p>
                    )}
                    {task.taskSessions.length > 0 && (
                      <div className="mt-2 flex items-center gap-2">
                        <div className="flex-1 h-1.5 bg-surface-high rounded-full overflow-hidden">
                          <div className={`h-full ${cs.bar} rounded-full transition-all duration-700`} style={{ width: `${task.progress}%` }} />
                        </div>
                        <span className="text-[10px] text-stone-400 font-bold">{task.progress}%</span>
                      </div>
                    )}
                  </div>
                  {isExpanded ? <ChevronUp size={16} className="text-stone-400 shrink-0 mt-0.5" /> : <ChevronDown size={16} className="text-stone-400 shrink-0 mt-0.5" />}
                </button>

                {isExpanded && (
                  <div className="border-t border-outline/20 bg-surface-container p-4 space-y-3 animate-fade-in">
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <p className="text-xs font-bold uppercase tracking-widest text-stone-400">
                        {task.taskSessions.length} Scheduled Sessions
                      </p>
                      <div className="flex items-center gap-3">
                        {!task.completed && (
                          <button onClick={() => completeTask(task.id)}
                            className="text-green-700 flex items-center gap-1 text-xs font-bold active:scale-95 bg-quinary/20 px-2.5 py-1.5 rounded-lg">
                            <Check size={12} /> Complete
                          </button>
                        )}
                        <button onClick={() => deleteTask(task.id)}
                          className="text-secondary flex items-center gap-1 text-xs font-bold active:scale-95">
                          <Trash2 size={12} /> Delete
                        </button>
                      </div>
                    </div>

                    {task.taskSessions.length === 0 ? (
                      <p className="text-sm text-stone-400 italic">No sessions generated.</p>
                    ) : (
                      <div className="space-y-2">
                        {[...task.taskSessions].sort((a, b) => a.session_date.localeCompare(b.session_date)).map(s => {
                          const daysAway = differenceInDays(parseISO(s.session_date), new Date())
                          return (
                            <div key={s.id} className={`flex items-center gap-3 rounded-xl px-3 py-2.5 ${s.completed ? 'bg-quinary/15' : 'bg-white border border-outline/20'}`}>
                              <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${s.completed ? 'bg-quinary/40 text-green-800' : 'bg-surface-high text-stone-500'}`}>
                                {s.completed ? '✓' : `D${s.days_before_exam}`}
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className={`text-xs font-semibold ${s.completed ? 'text-stone-400 line-through' : 'text-on-bg'}`}>{s.session_type}</p>
                                <p className="text-[10px] text-stone-400">
                                  {format(parseISO(s.session_date), 'MMM d')}
                                  {!s.completed && daysAway >= 0 && ` · in ${daysAway}d`}
                                  {!s.completed && daysAway < 0 && ` · ${Math.abs(daysAway)}d ago`}
                                  {` · ${s.duration_minutes}min`}
                                </p>
                              </div>
                              {!s.completed && (
                                <button onClick={() => setMovingSession(s)}
                                  className="text-stone-300 hover:text-primary transition-colors p-1 active:scale-90 shrink-0">
                                  <GripVertical size={14} />
                                </button>
                              )}
                            </div>
                          )
                        })}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}

      {movingSession && (
        <MoveDateSheet
          session={movingSession}
          onClose={() => setMovingSession(null)}
          onMove={moveSession}
        />
      )}
    </div>
  )
}
