import { useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { format, isToday, isTomorrow, isPast, parseISO, differenceInDays, startOfDay } from 'date-fns'
import { useApp } from '../context/AppContext'
import { Plus, Trash2, Bell, BellOff, Calendar, Flag, ChevronDown, ChevronUp, CheckCircle2, Circle, X } from 'lucide-react'

// ── constants ──────────────────────────────────────────────────────────────
const CATEGORIES = [
  { id: 'study',    label: 'Study',    color: 'bg-primary/10 text-primary border-primary/20',   dot: 'bg-primary'   },
  { id: 'personal', label: 'Personal', color: 'bg-quinary/15 text-green-800 border-quinary/25', dot: 'bg-quinary'   },
  { id: 'health',   label: 'Health',   color: 'bg-secondary/10 text-secondary border-secondary/20', dot: 'bg-secondary' },
  { id: 'errands',  label: 'Errands',  color: 'bg-tertiary/10 text-orange-700 border-tertiary/25',  dot: 'bg-tertiary'  },
  { id: 'other',    label: 'Other',    color: 'bg-surface-high text-stone-500 border-outline/30',   dot: 'bg-outline'   },
]
const PRIORITIES = [
  { id: 'high',   label: '🔴 High'   },
  { id: 'medium', label: '🟡 Medium' },
  { id: 'low',    label: '🟢 Low'    },
]

function catStyle(catId) {
  return CATEGORIES.find(c => c.id === catId) || CATEGORIES[4]
}

function dueLabel(dateStr) {
  if (!dateStr) return null
  const d = parseISO(dateStr)
  const today = startOfDay(new Date())
  if (isPast(d) && !isToday(d)) return { text: 'Overdue', cls: 'text-secondary font-bold' }
  if (isToday(d))                return { text: 'Due today', cls: 'text-secondary font-bold' }
  if (isTomorrow(d))             return { text: 'Tomorrow', cls: 'text-tertiary font-bold' }
  const days = differenceInDays(d, today)
  return { text: `In ${days}d`, cls: 'text-stone-400 font-medium' }
}

// ── AddReminderSheet ───────────────────────────────────────────────────────
function AddReminderSheet({ onClose, onSave }) {
  const [title,    setTitle]    = useState('')
  const [note,     setNote]     = useState('')
  const [cat,      setCat]      = useState('study')
  const [priority, setPriority] = useState('medium')
  const [dueDate,  setDueDate]  = useState('')
  const [dueTime,  setDueTime]  = useState('')
  const [saving,   setSaving]   = useState(false)
  const [err,      setErr]      = useState('')

  const handleSave = async () => {
    if (!title.trim()) return setErr('Please add a title')
    setSaving(true); setErr('')
    try {
      let due_date = null
      if (dueDate) {
        due_date = dueTime ? `${dueDate}T${dueTime}:00` : dueDate
      }
      await onSave({ title: title.trim(), note: note.trim() || null, category: cat, priority, due_date, completed: false })
      onClose()
    } catch (e) {
      setErr(e.message || 'Error saving')
    } finally {
      setSaving(false)
    }
  }

  const inputStyle = { width: '100%', boxSizing: 'border-box', border: '1.5px solid #e0d9ec', borderRadius: 12, padding: '12px 16px', fontSize: 14, fontWeight: 500, background: '#faf8fc', color: '#2d2438', outline: 'none' }
  const labelStyle = { margin: '0 0 8px', fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.1em', color: '#a09ab0', display: 'block' }

  return createPortal(
    <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, zIndex: 9999, display: 'flex', flexDirection: 'column', background: '#fff' }}>
      {/* Scrollable form */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '20px', paddingTop: 'max(env(safe-area-inset-top, 0px) + 16px, 16px)', display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <h2 style={{ margin: 0, fontSize: 20, fontWeight: 700, color: '#2d2438' }}>New Reminder</h2>
          <button onClick={onClose} style={{ width: 32, height: 32, borderRadius: '50%', border: 'none', background: '#f0ece8', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <X size={16} color="#888" />
          </button>
        </div>

        {/* Title */}
        <input type="text" placeholder="e.g., Buy textbook, Take vitamins…"
          value={title} onChange={e => setTitle(e.target.value)} autoFocus
          style={{ ...inputStyle, fontSize: 15 }} />

        {/* Note */}
        <textarea rows={2} placeholder="Add a note (optional)"
          value={note} onChange={e => setNote(e.target.value)}
          style={{ ...inputStyle, resize: 'none', fontFamily: 'inherit' }} />

        {/* Category */}
        <div>
          <label style={labelStyle}>Category</label>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {CATEGORIES.map(c => (
              <button key={c.id} onClick={() => setCat(c.id)} style={{
                padding: '6px 12px', borderRadius: 999, fontSize: 12, fontWeight: 700, cursor: 'pointer',
                border: cat === c.id ? '1.5px solid #937BA6' : '1.5px solid transparent',
                background: cat === c.id ? 'rgba(147,123,166,0.12)' : '#f0ece8',
                color: cat === c.id ? '#937BA6' : '#78716c',
              }}>{c.label}</button>
            ))}
          </div>
        </div>

        {/* Priority */}
        <div>
          <label style={labelStyle}>Priority</label>
          <div style={{ display: 'flex', gap: 8 }}>
            {PRIORITIES.map(p => (
              <button key={p.id} onClick={() => setPriority(p.id)} style={{
                flex: 1, padding: '8px 0', borderRadius: 12, fontSize: 12, fontWeight: 700, cursor: 'pointer',
                border: 'none',
                background: priority === p.id ? '#937BA6' : '#f0ece8',
                color: priority === p.id ? '#fff' : '#78716c',
              }}>{p.label}</button>
            ))}
          </div>
        </div>

        {/* Due date + time */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <div>
            <label style={labelStyle}>Due Date</label>
            <input type="date" value={dueDate} onChange={e => setDueDate(e.target.value)} style={inputStyle} />
          </div>
          <div>
            <label style={labelStyle}>Time (optional)</label>
            <input type="time" value={dueTime} onChange={e => setDueTime(e.target.value)} style={inputStyle} />
          </div>
        </div>

        {err && <p style={{ margin: 0, fontSize: 13, color: '#E57983', fontWeight: 600 }}>{err}</p>}
      </div>

      {/* Footer */}
      <div style={{ flexShrink: 0, padding: '12px 20px', paddingBottom: 'max(env(safe-area-inset-bottom, 0px) + 16px, 20px)', background: '#fff', borderTop: '1px solid rgba(0,0,0,0.06)', display: 'flex', gap: 12 }}>
        <button onClick={onClose} style={{ flex: 1, padding: '14px 0', borderRadius: 16, border: '1.5px solid #ddd', background: '#fff', fontWeight: 700, fontSize: 15, color: '#888', cursor: 'pointer' }}>Cancel</button>
        <button onClick={handleSave} disabled={saving}
          style={{ flex: 2, padding: '14px 0', borderRadius: 16, border: 'none', background: '#937BA6', fontWeight: 700, fontSize: 15, color: '#fff', cursor: 'pointer', opacity: saving ? 0.6 : 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
          <Plus size={16} color="#fff" />{saving ? 'Saving…' : 'Add Reminder'}
        </button>
      </div>
    </div>,
    document.getElementById('modal-root') || document.body
  )
}

// ── ReminderRow ────────────────────────────────────────────────────────────
function ReminderRow({ reminder, onToggle, onDelete }) {
  const cat  = catStyle(reminder.category)
  const due  = dueLabel(reminder.due_date)
  const done = reminder.completed
  const dateDisplay = reminder.due_date
    ? format(parseISO(reminder.due_date), reminder.due_date.includes('T') ? 'MMM d, h:mm a' : 'MMM d')
    : null

  return (
    <div className={`flex items-start gap-3 bg-white border rounded-2xl px-4 py-3.5 transition-all ${done ? 'opacity-50 border-outline/20' : 'border-outline/25 shadow-sm'}`}>
      <button onClick={() => onToggle(reminder.id)} className="mt-0.5 flex-shrink-0 active:scale-90 transition-transform">
        {done
          ? <CheckCircle2 size={20} className="text-quinary" style={{ color: '#4a7a63' }} />
          : <Circle size={20} className="text-outline" />
        }
      </button>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <p className={`font-bold text-sm ${done ? 'line-through text-stone-400' : 'text-on-bg'}`}>{reminder.title}</p>
          <span className={`text-[9px] font-bold uppercase tracking-widest px-2 py-0.5 rounded-full border ${cat.color}`}>
            {reminder.category}
          </span>
        </div>
        {reminder.note && (
          <p className="text-xs text-stone-400 mt-0.5 leading-relaxed">{reminder.note}</p>
        )}
        <div className="flex items-center gap-3 mt-1.5 flex-wrap">
          {dateDisplay && (
            <span className="text-xs flex items-center gap-1 text-stone-400">
              <Calendar size={10} /> {dateDisplay}
            </span>
          )}
          {due && <span className={`text-xs ${due.cls}`}>{due.text}</span>}
          {reminder.priority === 'high' && (
            <span className="text-xs flex items-center gap-1 text-secondary font-bold">
              <Flag size={10} /> High
            </span>
          )}
        </div>
      </div>
      <button onClick={() => onDelete(reminder.id)}
        className="text-stone-300 hover:text-secondary transition-colors p-1 flex-shrink-0 active:scale-90">
        <Trash2 size={14} />
      </button>
    </div>
  )
}

// ── Main Screen ────────────────────────────────────────────────────────────
export default function RemindersScreen() {
  const { reminders, addReminder, toggleReminder, deleteReminder } = useApp()
  const [showAdd,       setShowAdd]       = useState(false)
  const [filter,        setFilter]        = useState('all')   // all | today | upcoming | done
  const [showCompleted, setShowCompleted] = useState(false)

  const today = startOfDay(new Date())

  const active    = reminders.filter(r => !r.completed)
  const completed = reminders.filter(r =>  r.completed)

  const overdue  = active.filter(r => r.due_date && isPast(parseISO(r.due_date)) && !isToday(parseISO(r.due_date)))
  const dueToday = active.filter(r => r.due_date && isToday(parseISO(r.due_date)))
  const upcoming = active.filter(r => !r.due_date || (!isPast(parseISO(r.due_date)) && !isToday(parseISO(r.due_date))))

  // Filtered view
  const filtered = useMemo(() => {
    if (filter === 'today')    return dueToday
    if (filter === 'upcoming') return upcoming
    if (filter === 'done')     return completed
    return active
  }, [filter, active, completed, dueToday, upcoming])

  // Group by category when showing all
  const grouped = useMemo(() => {
    if (filter !== 'all') return null
    const map = {}
    filtered.forEach(r => {
      const k = r.category || 'other'
      if (!map[k]) map[k] = []
      map[k].push(r)
    })
    return map
  }, [filter, filtered])

  const completedThisWeek = completed.filter(r => {
    if (!r.completed_at) return false
    return differenceInDays(new Date(), new Date(r.completed_at)) <= 7
  }).length

  return (
    <div className="animate-fade-in space-y-5">
      {/* Header */}
      <div className="flex items-end justify-between">
        <div>
          <h1 className="text-3xl font-display font-bold text-on-bg leading-tight">Reminders</h1>
          <p className="text-stone-500 mt-1 text-sm">
            {active.length} active · {completedThisWeek} done this week
          </p>
        </div>
        <button
          onClick={() => setShowAdd(true)}
          className="flex items-center gap-1.5 bg-primary text-white px-4 py-2.5 rounded-2xl font-bold text-sm shadow-lg shadow-primary/25 active:scale-95 transition-transform"
        >
          <Plus size={15} />
          New
        </button>
      </div>

      {/* Summary chips */}
      {(overdue.length > 0 || dueToday.length > 0) && (
        <div className="flex gap-2 flex-wrap">
          {overdue.length > 0 && (
            <div className="flex items-center gap-1.5 bg-secondary/10 border border-secondary/20 text-secondary px-3 py-1.5 rounded-xl">
              <Bell size={12} className="animate-pulse" />
              <span className="text-xs font-bold">{overdue.length} overdue</span>
            </div>
          )}
          {dueToday.length > 0 && (
            <div className="flex items-center gap-1.5 bg-tertiary/10 border border-tertiary/20 text-orange-700 px-3 py-1.5 rounded-xl">
              <Calendar size={12} />
              <span className="text-xs font-bold">{dueToday.length} due today</span>
            </div>
          )}
        </div>
      )}

      {/* Filter tabs */}
      <div className="flex gap-2 overflow-x-auto scroll-hide pb-1">
        {[
          { id: 'all',      label: 'All',      count: active.length },
          { id: 'today',    label: 'Today',    count: dueToday.length },
          { id: 'upcoming', label: 'Upcoming', count: upcoming.length },
          { id: 'done',     label: 'Done',     count: completed.length },
        ].map(f => (
          <button key={f.id} onClick={() => setFilter(f.id)}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold whitespace-nowrap flex-shrink-0 transition-all ${filter === f.id ? 'bg-primary text-white shadow-md shadow-primary/20' : 'bg-surface-container text-stone-500'}`}>
            {f.label}
            {f.count > 0 && (
              <span className={`w-4 h-4 rounded-full text-[9px] flex items-center justify-center font-bold ${filter === f.id ? 'bg-white/25' : 'bg-outline/40'}`}>
                {f.count}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Content */}
      {filtered.length === 0 && filter !== 'done' && (
        <div className="bg-surface-container rounded-2xl p-8 text-center">
          <div className="w-12 h-12 bg-primary/10 rounded-2xl flex items-center justify-center mx-auto mb-3">
            <BellOff size={20} className="text-primary" />
          </div>
          <p className="font-bold text-on-bg">No reminders here</p>
          <p className="text-stone-400 text-sm mt-1">Tap <strong>New</strong> to create your first reminder.</p>
        </div>
      )}

      {/* Grouped (All tab) */}
      {filter === 'all' && grouped && Object.keys(grouped).length > 0 && (
        <div className="space-y-5">
          {/* Overdue section */}
          {overdue.length > 0 && (
            <section className="space-y-2">
              <p className="text-[10px] font-bold uppercase tracking-widest text-secondary">Overdue</p>
              {overdue.map(r => (
                <ReminderRow key={r.id} reminder={r} onToggle={toggleReminder} onDelete={deleteReminder} />
              ))}
            </section>
          )}

          {/* Due today section */}
          {dueToday.length > 0 && (
            <section className="space-y-2">
              <p className="text-[10px] font-bold uppercase tracking-widest text-tertiary">Today</p>
              {dueToday.map(r => (
                <ReminderRow key={r.id} reminder={r} onToggle={toggleReminder} onDelete={deleteReminder} />
              ))}
            </section>
          )}

          {/* By category */}
          {CATEGORIES.map(cat => {
            const items = (grouped[cat.id] || []).filter(
              r => !overdue.includes(r) && !dueToday.includes(r)
            )
            if (items.length === 0) return null
            return (
              <section key={cat.id} className="space-y-2">
                <div className="flex items-center gap-2">
                  <div className={`w-2 h-2 rounded-full ${cat.dot}`} />
                  <p className="text-[10px] font-bold uppercase tracking-widest text-stone-400">{cat.label}</p>
                </div>
                {items.map(r => (
                  <ReminderRow key={r.id} reminder={r} onToggle={toggleReminder} onDelete={deleteReminder} />
                ))}
              </section>
            )
          })}
        </div>
      )}

      {/* Flat list for other filters */}
      {filter !== 'all' && filter !== 'done' && (
        <div className="space-y-2">
          {filtered.map(r => (
            <ReminderRow key={r.id} reminder={r} onToggle={toggleReminder} onDelete={deleteReminder} />
          ))}
        </div>
      )}

      {/* Completed section */}
      {filter === 'done' && (
        <div className="space-y-2">
          {completed.length === 0 ? (
            <div className="bg-surface-container rounded-2xl p-6 text-center">
              <p className="text-stone-400 text-sm">Nothing completed yet.</p>
            </div>
          ) : (
            completed.map(r => (
              <ReminderRow key={r.id} reminder={r} onToggle={toggleReminder} onDelete={deleteReminder} />
            ))
          )}
        </div>
      )}

      {/* Completed toggle when on All tab */}
      {filter === 'all' && completed.length > 0 && (
        <div>
          <button
            onClick={() => setShowCompleted(v => !v)}
            className="flex items-center gap-2 text-stone-400 text-sm font-bold py-2"
          >
            {showCompleted ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            {completed.length} completed
          </button>
          {showCompleted && (
            <div className="space-y-2 mt-2 animate-fade-in">
              {completed.map(r => (
                <ReminderRow key={r.id} reminder={r} onToggle={toggleReminder} onDelete={deleteReminder} />
              ))}
            </div>
          )}
        </div>
      )}

      {/* Bottom spacer */}
      <div className="h-2" />

      {/* Add sheet */}
      {showAdd && (
        <AddReminderSheet onClose={() => setShowAdd(false)} onSave={addReminder} />
      )}
    </div>
  )
}
