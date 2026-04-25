import { useState } from 'react'
import { supabase } from '../lib/supabase'

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

// Default training slot state for a day
const defaultSlot = () => ({ start: '16:00', end: '17:30' })

export default function Onboarding({ userId, onComplete }) {
  const [step, setStep] = useState(0)
  const [name, setName] = useState('')
  const [schoolStart, setSchoolStart] = useState('07:30')
  const [schoolEnd, setSchoolEnd] = useState('14:30')
  // Training: per-day schedule. { Mon: [{ start, end }, ...], Fri: [...] }
  const [trainingDays, setTrainingDays] = useState([])
  const [trainingSchedule, setTrainingSchedule] = useState({})
  const [freeFrom, setFreeFrom] = useState('15:00')
  const [saving, setSaving] = useState(false)

  const toggleTrainingDay = (day) => {
    setTrainingDays(prev => {
      if (prev.includes(day)) {
        const newSched = { ...trainingSchedule }
        delete newSched[day]
        setTrainingSchedule(newSched)
        return prev.filter(d => d !== day)
      } else {
        setTrainingSchedule(s => ({ ...s, [day]: [defaultSlot()] }))
        return [...prev, day]
      }
    })
  }

  const updateSlot = (day, idx, field, value) => {
    setTrainingSchedule(prev => ({
      ...prev,
      [day]: prev[day].map((slot, i) => i === idx ? { ...slot, [field]: value } : slot)
    }))
  }

  const addSlot = (day) => {
    setTrainingSchedule(prev => ({
      ...prev,
      [day]: [...(prev[day] || []), defaultSlot()]
    }))
  }

  const removeSlot = (day, idx) => {
    setTrainingSchedule(prev => {
      const slots = prev[day].filter((_, i) => i !== idx)
      if (slots.length === 0) {
        setTrainingDays(d => d.filter(x => x !== day))
        const newSched = { ...prev }
        delete newSched[day]
        return newSched
      }
      return { ...prev, [day]: slots }
    })
  }

  const handleFinish = async () => {
    setSaving(true)
    try {
      await supabase.from('profiles').upsert({
        id: userId,
        name,
        school_start: schoolStart,
        school_end: schoolEnd,
        training_schedule: trainingSchedule,
        free_from: freeFrom,
        game_dates: [],
        onboarded: true,
      })
      onComplete()
    } catch (e) {
      console.error(e)
    } finally {
      setSaving(false)
    }
  }

  const steps = [
    // Step 0: Name
    <div key={0} className="animate-slide-up space-y-8">
      <div>
        <p className="text-primary font-semibold uppercase tracking-widest text-sm mb-2">Welcome</p>
        <h1 className="text-4xl font-display font-bold text-on-bg leading-tight">
          What should we<br /><em className="text-primary">call you?</em>
        </h1>
        <p className="text-stone-500 mt-3">Your study sanctuary starts here.</p>
      </div>
      <input type="text" placeholder="e.g., Rohan" value={name}
        onChange={e => setName(e.target.value)}
        className="w-full border-b-2 border-outline bg-transparent py-3 text-2xl font-semibold text-on-bg placeholder-outline focus:border-primary transition-colors"
        autoFocus />
      <button onClick={() => name.trim() && setStep(1)} disabled={!name.trim()}
        className="w-full bg-primary text-white py-4 rounded-2xl font-bold text-lg disabled:opacity-40 transition-all active:scale-95">
        Continue →
      </button>
    </div>,

    // Step 1: School hours
    <div key={1} className="animate-slide-up space-y-8">
      <div>
        <p className="text-primary font-semibold uppercase tracking-widest text-sm mb-2">Schedule Setup</p>
        <h1 className="text-4xl font-display font-bold text-on-bg leading-tight">
          When are you<br /><em className="text-primary">at school?</em>
        </h1>
        <p className="text-stone-500 mt-3">We'll block these hours from study sessions.</p>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="text-xs font-bold uppercase tracking-widest text-stone-400 block mb-2">School Starts</label>
          <input type="time" value={schoolStart} onChange={e => setSchoolStart(e.target.value)}
            className="w-full border border-outline rounded-xl px-4 py-3 text-on-bg font-semibold focus:border-primary transition-colors bg-surface" />
        </div>
        <div>
          <label className="text-xs font-bold uppercase tracking-widest text-stone-400 block mb-2">School Ends</label>
          <input type="time" value={schoolEnd} onChange={e => setSchoolEnd(e.target.value)}
            className="w-full border border-outline rounded-xl px-4 py-3 text-on-bg font-semibold focus:border-primary transition-colors bg-surface" />
        </div>
      </div>
      <div className="flex gap-3">
        <button onClick={() => setStep(0)} className="flex-1 py-4 rounded-2xl border border-outline font-bold text-on-bg">← Back</button>
        <button onClick={() => setStep(2)} className="flex-[2] bg-primary text-white py-4 rounded-2xl font-bold text-lg active:scale-95">Continue →</button>
      </div>
    </div>,

    // Step 2: Training — per day, per slot
    <div key={2} className="animate-slide-up space-y-6">
      <div>
        <p className="text-primary font-semibold uppercase tracking-widest text-sm mb-2">Your Training</p>
        <h1 className="text-4xl font-display font-bold text-on-bg leading-tight">
          When do you<br /><em className="text-primary">train?</em>
        </h1>
        <p className="text-stone-500 mt-3">Select each training day. You can add multiple sessions per day (e.g. double-training days).</p>
      </div>

      {/* Day selector */}
      <div>
        <label className="text-xs font-bold uppercase tracking-widest text-stone-400 block mb-3">Training Days</label>
        <div className="flex gap-2 flex-wrap">
          {DAYS.map(d => (
            <button key={d} onClick={() => toggleTrainingDay(d)}
              className={`px-4 py-2 rounded-full font-bold text-sm transition-all ${trainingDays.includes(d) ? 'bg-primary text-white' : 'bg-surface-container text-on-bg border border-outline'}`}>
              {d}
            </button>
          ))}
        </div>
      </div>

      {/* Per-day time slots */}
      {trainingDays.map(day => (
        <div key={day} className="bg-surface-container rounded-2xl p-4 space-y-3 animate-fade-in">
          <div className="flex items-center justify-between">
            <p className="text-sm font-bold text-on-bg">{day} — Training Sessions</p>
            <button onClick={() => addSlot(day)}
              className="text-primary text-xs font-bold bg-primary/10 px-3 py-1 rounded-full active:scale-95">
              + Add Session
            </button>
          </div>
          {(trainingSchedule[day] || []).map((slot, idx) => (
            <div key={idx} className="grid grid-cols-[1fr_1fr_auto] gap-2 items-end animate-fade-in">
              <div>
                <label className="text-[10px] font-bold uppercase tracking-widest text-stone-400 block mb-1">From</label>
                <input type="time" value={slot.start} onChange={e => updateSlot(day, idx, 'start', e.target.value)}
                  className="w-full border border-outline rounded-xl px-3 py-2.5 text-on-bg font-semibold text-sm focus:border-primary transition-colors bg-white" />
              </div>
              <div>
                <label className="text-[10px] font-bold uppercase tracking-widest text-stone-400 block mb-1">Until</label>
                <input type="time" value={slot.end} onChange={e => updateSlot(day, idx, 'end', e.target.value)}
                  className="w-full border border-outline rounded-xl px-3 py-2.5 text-on-bg font-semibold text-sm focus:border-primary transition-colors bg-white" />
              </div>
              <button onClick={() => removeSlot(day, idx)}
                className="pb-1 text-stone-300 hover:text-secondary transition-colors text-xl font-bold">
                ×
              </button>
            </div>
          ))}
        </div>
      ))}

      <div className="flex gap-3">
        <button onClick={() => setStep(1)} className="flex-1 py-4 rounded-2xl border border-outline font-bold text-on-bg">← Back</button>
        <button onClick={() => setStep(3)} className="flex-[2] bg-primary text-white py-4 rounded-2xl font-bold text-lg active:scale-95">Continue →</button>
      </div>
    </div>,

    // Step 3: Free time
    <div key={3} className="animate-slide-up space-y-8">
      <div>
        <p className="text-primary font-semibold uppercase tracking-widest text-sm mb-2">Almost done</p>
        <h1 className="text-4xl font-display font-bold text-on-bg leading-tight">
          When does your<br /><em className="text-primary">free time start?</em>
        </h1>
        <p className="text-stone-500 mt-3">We'll schedule study sessions in this window.</p>
      </div>
      <div>
        <label className="text-xs font-bold uppercase tracking-widest text-stone-400 block mb-2">Free From</label>
        <input type="time" value={freeFrom} onChange={e => setFreeFrom(e.target.value)}
          className="w-full border border-outline rounded-xl px-4 py-3 text-on-bg font-semibold focus:border-primary transition-colors bg-surface" />
      </div>

      <div className="bg-surface-container rounded-2xl p-5 space-y-2">
        <p className="text-xs font-bold uppercase tracking-widest text-stone-400">Your Schedule Summary</p>
        <p className="font-semibold text-on-bg">👤 {name}</p>
        <p className="text-stone-600 text-sm">🏫 School: {schoolStart} – {schoolEnd}</p>
        {trainingDays.length > 0 && trainingDays.map(day => (
          <p key={day} className="text-stone-600 text-sm">🏐 {day}: {(trainingSchedule[day] || []).map(s => `${s.start}–${s.end}`).join(', ')}</p>
        ))}
        <p className="text-stone-600 text-sm">⏰ Free time from: {freeFrom}</p>
      </div>

      <div className="flex gap-3">
        <button onClick={() => setStep(2)} className="flex-1 py-4 rounded-2xl border border-outline font-bold text-on-bg">← Back</button>
        <button onClick={handleFinish} disabled={saving}
          className="flex-[2] bg-primary text-white py-4 rounded-2xl font-bold text-lg active:scale-95 disabled:opacity-70">
          {saving ? 'Setting up...' : 'Enter Sanctuary ✦'}
        </button>
      </div>
    </div>,
  ]

  return (
    <div className="min-h-screen bg-surface flex flex-col p-6">
      <div className="w-full max-w-md mx-auto flex-1 flex flex-col justify-center">
        <div className="flex gap-2 mb-10">
          {[0, 1, 2, 3].map(i => (
            <div key={i} className={`h-1.5 rounded-full transition-all duration-300 ${i === step ? 'bg-primary flex-[3]' : i < step ? 'bg-primary/40 flex-1' : 'bg-outline flex-1'}`} />
          ))}
        </div>
        <div className="overflow-y-auto pb-8">{steps[step]}</div>
      </div>
    </div>
  )
}
