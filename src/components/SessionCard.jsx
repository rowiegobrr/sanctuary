import { CheckCircle, Clock, BookOpen } from 'lucide-react'

const typeColors = {
  'Learn': { bg: 'bg-primary/10', border: 'border-primary/20', badge: 'bg-primary text-white', icon: 'text-primary' },
  'Review': { bg: 'bg-quinary/15', border: 'border-quinary/30', badge: 'bg-quinary/80 text-stone-800', icon: 'text-green-700' },
  'Active Recall': { bg: 'bg-tertiary/10', border: 'border-tertiary/30', badge: 'bg-tertiary text-stone-800', icon: 'text-orange-600' },
  'Final Review': { bg: 'bg-secondary/10', border: 'border-secondary/20', badge: 'bg-secondary text-white', icon: 'text-red-600' },
  'Complete': { bg: 'bg-surface-container', border: 'border-outline/30', badge: 'bg-on-bg text-white', icon: 'text-stone-600' },
}

export default function SessionCard({ session, onComplete, index = 0 }) {
  const colors = typeColors[session.session_type] || typeColors['Review']
  const delay = `${index * 0.07}s`

  if (session.completed) {
    return (
      <div className="flex items-center gap-3 bg-surface-container rounded-2xl p-4 opacity-60" style={{ animationDelay: delay }}>
        <CheckCircle size={20} className="text-quinary shrink-0" style={{ color: '#4a7a63' }} />
        <div className="flex-1">
          <p className="font-semibold text-on-bg line-through">{session.task_title}</p>
          <p className="text-xs text-stone-400">{session.session_type} · {session.duration_minutes} min</p>
        </div>
      </div>
    )
  }

  return (
    <div className={`animate-slide-up group border ${colors.bg} ${colors.border} rounded-2xl p-5 transition-all`}
      style={{ animationDelay: delay }}>
      <div className="flex items-start justify-between mb-3">
        <span className={`text-[10px] font-bold uppercase tracking-widest px-3 py-1 rounded-full ${colors.badge}`}>
          {session.session_type}
        </span>
        <BookOpen size={16} className={colors.icon} />
      </div>
      <h3 className="font-bold text-on-bg text-lg leading-snug mb-1">{session.task_title}</h3>
      <p className="text-stone-500 text-sm mb-4 leading-relaxed">{session.description}</p>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1 text-stone-400 text-sm font-medium">
          <Clock size={13} />
          <span>{session.duration_minutes} min</span>
        </div>
        <button onClick={onComplete}
          className="bg-primary text-white px-5 py-2 rounded-full text-sm font-bold active:scale-95 transition-transform hover:opacity-90">
          Mark Done
        </button>
      </div>
    </div>
  )
}
