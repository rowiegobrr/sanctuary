import { useState, useMemo } from 'react'
import { useApp } from '../context/AppContext'
import { Plus, ChevronDown } from 'lucide-react'

const CATEGORIES = ['test', 'assignment', 'project', 'presentation', 'other']
const PRIORITIES = [
  { value: 'high',   label: 'High Impact',  desc: 'Counts heavily toward grade' },
  { value: 'medium', label: 'Medium Flow',  desc: 'Standard importance' },
  { value: 'low',    label: 'Low Steady',   desc: 'Nice to get done' },
]
const COMPLEXITY_LABELS = ['', 'Quick review needed', 'Light research', 'Moderate research required', 'Deep study needed', 'Maximum effort — start early']

const DEFAULT_SUBJECTS = ['Mathematics', 'English', 'Physical Sciences', 'Life Sciences', 'Geography', 'History', 'Accounting', 'Business Studies', 'Life Orientation']

export default function AddTask({ onSuccess }) {
  const { addTask, grades } = useApp()
  const [form, setForm] = useState({
    title: '', category: 'test', subject: '', target_date: '', complexity: 3, priority: 'medium'
  })
  const [saving, setSaving] = useState(false)
  const [error, setError]   = useState('')

  // Use subjects from grades if available, else defaults
  const availableSubjects = useMemo(() => {
    const gradeSubjects = grades?.subjects || []
    return gradeSubjects.length > 0 ? gradeSubjects : DEFAULT_SUBJECTS
  }, [grades])

  const set = (key, val) => setForm(prev => ({ ...prev, [key]: val }))

  const handleSubmit = async () => {
    if (!form.title.trim()) return setError('Please add a task title')
    if (!form.subject.trim()) return setError('Please select a subject')
    if (!form.target_date) return setError('Please set a date')
    setSaving(true); setError('')
    try {
      await addTask(form)
      onSuccess?.()
    } catch (e) {
      setError(e.message || 'Something went wrong')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="animate-fade-in space-y-6 pb-6">
      <div>
        <p className="text-primary font-semibold uppercase tracking-widest text-xs mb-1">The Engine</p>
        <h1 className="text-3xl font-display font-bold text-on-bg leading-tight">
          Define Your Next<br /><em className="text-secondary italic">Cognitive Leap.</em>
        </h1>
      </div>

      {/* Title */}
      <div className="space-y-1.5">
        <label className="text-xs font-bold uppercase tracking-widest text-stone-400">Task / Exam Title</label>
        <input type="text" placeholder="e.g., Physics Mechanics Test" value={form.title}
          onChange={e => set('title', e.target.value)}
          className="w-full border border-outline rounded-xl px-4 py-3.5 text-on-bg font-medium placeholder-outline/70 focus:border-primary transition-colors bg-white" />
      </div>

      {/* Category */}
      <div className="space-y-1.5">
        <label className="text-xs font-bold uppercase tracking-widest text-stone-400">Category</label>
        <div className="relative">
          <select value={form.category} onChange={e => set('category', e.target.value)}
            className="w-full border border-outline rounded-xl px-4 py-3.5 text-on-bg font-medium capitalize appearance-none bg-white focus:border-primary transition-colors">
            {CATEGORIES.map(c => <option key={c} value={c}>{c.charAt(0).toUpperCase() + c.slice(1)}</option>)}
          </select>
          <ChevronDown size={16} className="absolute right-4 top-1/2 -translate-y-1/2 text-outline pointer-events-none" />
        </div>
      </div>

      {/* Subject — dropdown from grades subjects */}
      <div className="space-y-1.5">
        <label className="text-xs font-bold uppercase tracking-widest text-stone-400">Subject</label>
        <div className="relative">
          <select value={form.subject} onChange={e => set('subject', e.target.value)}
            className="w-full border border-outline rounded-xl px-4 py-3.5 text-on-bg font-medium appearance-none bg-white focus:border-primary transition-colors">
            <option value="">Select subject…</option>
            {availableSubjects.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
          <ChevronDown size={16} className="absolute right-4 top-1/2 -translate-y-1/2 text-outline pointer-events-none" />
        </div>
        {/* Custom subject fallback */}
        {form.subject === '' && (
          <input type="text" placeholder="Or type custom subject…"
            onChange={e => set('subject', e.target.value)}
            className="w-full border border-outline/50 rounded-xl px-4 py-3 text-on-bg text-sm font-medium placeholder-outline/50 focus:border-primary transition-colors bg-white mt-2" />
        )}
      </div>

      {/* Date */}
      <div className="space-y-1.5">
        <label className="text-xs font-bold uppercase tracking-widest text-stone-400">
          {form.category === 'test' ? 'Exam Date' : 'Deadline'}
        </label>
        <input type="date" value={form.target_date} onChange={e => set('target_date', e.target.value)}
          className="w-full border border-outline rounded-xl px-4 py-3.5 text-on-bg font-medium focus:border-primary transition-colors bg-white" />
      </div>

      {/* Complexity — only matters for tests */}
      {form.category === 'test' && (
        <div className="bg-white border border-outline/30 rounded-2xl p-5 space-y-3">
          <label className="text-xs font-bold uppercase tracking-widest text-stone-400">Complexity Depth</label>
          <div className="flex gap-2">
            {[1,2,3,4,5].map(n => (
              <button key={n} onClick={() => set('complexity', n)}
                className={`flex-1 aspect-square rounded-full font-bold text-sm transition-all ${form.complexity === n ? 'bg-primary text-white shadow-md shadow-primary/30 scale-110' : 'bg-surface-container border border-outline text-on-bg'}`}>
                {n}
              </button>
            ))}
          </div>
          <p className="text-xs text-stone-500 italic">{COMPLEXITY_LABELS[form.complexity]}</p>
        </div>
      )}

      {/* Priority */}
      <div className="bg-white border border-outline/30 rounded-2xl p-5 space-y-3">
        <label className="text-xs font-bold uppercase tracking-widest text-stone-400">Priority Level</label>
        <div className="space-y-2">
          {PRIORITIES.map(p => (
            <button key={p.value} onClick={() => set('priority', p.value)}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all border ${form.priority === p.value ? 'border-primary bg-primary/5 shadow-sm' : 'border-transparent bg-surface-container'}`}>
              <div className={`w-4 h-4 rounded-full border-2 shrink-0 flex items-center justify-center ${form.priority === p.value ? 'border-primary bg-primary' : 'border-outline'}`}>
                {form.priority === p.value && <div className="w-1.5 h-1.5 rounded-full bg-white" />}
              </div>
              <div className="text-left">
                <p className={`font-bold text-sm ${form.priority === p.value ? 'text-primary' : 'text-on-bg'}`}>{p.label}</p>
                <p className="text-xs text-stone-400">{p.desc}</p>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Spaced repetition info */}
      <div className="bg-primary/6 border border-primary/15 rounded-xl px-4 py-3">
        <p className="text-xs text-stone-600 leading-relaxed">
          {form.category === 'test'
            ? '🧠 Spaced repetition sessions will be auto-scheduled at optimal intervals leading up to your exam.'
            : '📋 A work session will be scheduled early so this is out of the way before the deadline.'}
        </p>
      </div>

      {error && <p className="text-secondary text-sm font-medium">{error}</p>}

      <button onClick={handleSubmit} disabled={saving}
        className="w-full bg-primary text-white py-4 rounded-2xl font-bold text-lg flex items-center justify-center gap-2 shadow-lg shadow-primary/25 active:scale-95 transition-transform disabled:opacity-70">
        <Plus size={20} />
        {saving ? 'Adding to Engine...' : 'Add to Engine'}
      </button>
      <p className="text-center text-xs text-stone-400 font-medium">Schedule will be automatically recalibrated.</p>
      <div style={{ height: 'max(env(safe-area-inset-bottom), 8px)' }} />
    </div>
  )
}
