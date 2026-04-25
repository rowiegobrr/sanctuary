import { useState, useEffect } from 'react'
import { supabase } from './lib/supabase'
import { AppProvider, useApp } from './context/AppContext'
import Auth from './screens/Auth'
import Onboarding from './screens/Onboarding'
import Today from './screens/Today'
import Tasks from './screens/Tasks'
import Review from './screens/Review'
import Stats from './screens/Stats'
import AddTask from './screens/AddTask'
import RemindersScreen from './screens/Reminders'
import Grades from './screens/Grades'
import BottomNav from './components/BottomNav'
import { Bell, LogOut } from 'lucide-react'

function GradesInner() {
  const { grades, updateGrades } = useApp()
  return <Grades gradesData={grades} onUpdate={updateGrades} />
}

function AppShell({ userId }) {
  const [tab, setTab] = useState('today')
  const [showAddTask, setShowAddTask] = useState(false)
  const [profile, setProfile] = useState(null)
  const [checkingOnboard, setCheckingOnboard] = useState(true)

  useEffect(() => {
    supabase.from('profiles').select('*').eq('id', userId).single()
      .then(({ data }) => { setProfile(data); setCheckingOnboard(false) })
  }, [userId])

  const handleOnboardComplete = async () => {
    const { data } = await supabase.from('profiles').select('*').eq('id', userId).single()
    setProfile(data)
  }

  if (checkingOnboard) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: '#FFF8EC' }}>
        <div className="flex flex-col items-center gap-3">
          <div className="w-12 h-12 bg-primary/10 rounded-2xl flex items-center justify-center">
            <span className="text-2xl animate-pulse">✦</span>
          </div>
          <p className="text-stone-400 text-sm font-medium">Loading your sanctuary...</p>
        </div>
      </div>
    )
  }

  if (!profile?.onboarded) {
    return <Onboarding userId={userId} onComplete={handleOnboardComplete} />
  }

  const handleAddTaskSuccess = () => { setShowAddTask(false); setTab('today') }

  return (
    <AppProvider userId={userId}>
      {/* Cream yellow background for whole app */}
      <div className="min-h-screen" style={{ background: 'linear-gradient(160deg, #FFF8EC 0%, #FDF5FF 60%, #FFF8EC 100%)' }}>

        {/* Top bar */}
        <header className="fixed top-0 left-0 w-full z-50 backdrop-blur-xl border-b border-outline/10 flex justify-between items-center px-5 py-3.5"
          style={{ backgroundColor: 'rgba(255,248,236,0.85)' }}>
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 bg-primary/10 rounded-xl flex items-center justify-center">
              <span className="text-base">✦</span>
            </div>
            <span className="text-xl font-display font-bold text-on-bg">Sanctuary</span>
          </div>
          <div className="flex items-center gap-1">
            <button className="p-2 rounded-xl hover:bg-white/60 transition-colors">
              <Bell size={18} className="text-stone-400" />
            </button>
            <button onClick={() => supabase.auth.signOut()} className="p-2 rounded-xl hover:bg-white/60 transition-colors">
              <LogOut size={18} className="text-stone-400" />
            </button>
          </div>
        </header>

        {/* Main content */}
        <main className="pt-16 pb-28 px-5 max-w-lg mx-auto">
          {showAddTask ? (
            <div className="pt-4">
              <button onClick={() => setShowAddTask(false)}
                className="flex items-center gap-1.5 text-stone-400 text-sm font-medium mb-6 active:opacity-70">
                ← Back
              </button>
              <AddTask onSuccess={handleAddTaskSuccess} />
            </div>
          ) : (
            <div className="pt-4">
              {tab === 'today'     && <Today     onAddTask={() => setShowAddTask(true)} />}
              {tab === 'tasks'     && <Tasks      onAddTask={() => setShowAddTask(true)} />}
              {tab === 'review'    && <Review />}
              {tab === 'grades'    && <GradesInner />}
              {tab === 'reminders' && <RemindersScreen />}
              {tab === 'stats'     && <Stats />}
            </div>
          )}
        </main>

        {!showAddTask && <BottomNav active={tab} onChange={setTab} />}
      </div>
    </AppProvider>
  )
}

export default function App() {
  const [session, setSession] = useState(undefined)

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => setSession(session))
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => subscription.unsubscribe()
  }, [])

  if (session === undefined) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: '#FFF8EC' }}>
        <div className="flex flex-col items-center gap-4 animate-fade-in">
          <div className="w-16 h-16 bg-primary/10 rounded-3xl flex items-center justify-center">
            <span className="text-3xl animate-pulse">✦</span>
          </div>
          <p className="text-stone-400 text-sm font-medium">Entering your sanctuary...</p>
        </div>
      </div>
    )
  }

  if (!session) return <Auth />
  return <AppShell userId={session.user.id} />
}
