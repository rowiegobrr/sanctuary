import { CalendarDays, CheckSquare, Brain, BarChart2, Bell, GraduationCap } from 'lucide-react'

const tabs = [
  { id: 'today',     label: 'Today',     icon: CalendarDays  },
  { id: 'tasks',     label: 'Tasks',     icon: CheckSquare   },
  { id: 'review',    label: 'Review',    icon: Brain         },
  { id: 'grades',    label: 'Grades',    icon: GraduationCap },
  { id: 'stats',     label: 'Stats',     icon: BarChart2     },
]

export default function BottomNav({ active, onChange }) {
  return (
    <nav
      className="fixed bottom-0 left-0 w-full z-50 bg-white/80 backdrop-blur-xl border-t border-outline/20 flex justify-around items-center px-1"
      style={{ paddingBottom: 'max(env(safe-area-inset-bottom), 8px)', paddingTop: '10px' }}
    >
      {tabs.map(tab => {
        const isActive = active === tab.id
        const Icon = tab.icon
        return (
          <button
            key={tab.id}
            onClick={() => onChange(tab.id)}
            className={`flex flex-col items-center justify-center gap-0.5 px-2 py-1 rounded-2xl transition-all ${isActive ? 'text-primary' : 'text-stone-400'}`}
          >
            <div className={`p-1.5 rounded-xl transition-all ${isActive ? 'bg-primary/10' : ''}`}>
              <Icon size={19} strokeWidth={isActive ? 2.5 : 1.8} />
            </div>
            <span className={`text-[9px] font-bold uppercase tracking-widest ${isActive ? 'text-primary' : 'text-stone-400'}`}>
              {tab.label}
            </span>
          </button>
        )
      })}
    </nav>
  )
}
