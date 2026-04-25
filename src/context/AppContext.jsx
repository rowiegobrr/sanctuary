import { createContext, useContext, useEffect, useState, useCallback } from 'react'
import { supabase } from '../lib/supabase'
import { generateSpacedSessions, generateAssignmentSession } from '../lib/engine'
import { format } from 'date-fns'

const AppContext = createContext(null)

export function AppProvider({ children, userId }) {
  const [tasks,     setTasks]     = useState([])
  const [sessions,  setSessions]  = useState([])
  const [reminders, setReminders] = useState([])
  const [profile,   setProfile]   = useState(null)
  const [loading,   setLoading]   = useState(true)
  const [grades,    setGrades]    = useState(null)

  const loadData = useCallback(async () => {
    if (!userId) return
    setLoading(true)
    try {
      const [{ data: t }, { data: s }, { data: p }, { data: r }, { data: g }] = await Promise.all([
        supabase.from('tasks').select('*').eq('user_id', userId).order('created_at', { ascending: false }),
        supabase.from('study_sessions').select('*').eq('user_id', userId).order('session_date', { ascending: true }),
        supabase.from('profiles').select('*').eq('id', userId).single(),
        supabase.from('reminders').select('*').eq('user_id', userId).order('due_date', { ascending: true }),
        supabase.from('grades_data').select('*').eq('user_id', userId).single(),
      ])
      setTasks(t || [])
      setSessions(s || [])
      setProfile(p)
      setReminders(r || [])
      setGrades(g ? { subjects: g.subjects || [], marks: g.marks || [] } : { subjects: [], marks: [] })
    } finally {
      setLoading(false)
    }
  }, [userId])

  useEffect(() => { loadData() }, [loadData])

  // ── Tasks ──────────────────────────────────────────────
  const addTask = async (taskData) => {
    const { data: task, error } = await supabase
      .from('tasks')
      .insert({ ...taskData, user_id: userId })
      .select()
      .single()
    if (error) throw error

    if (task.target_date && task.category === 'test') {
      const newSessions = generateSpacedSessions(task, sessions, profile)
      if (newSessions.length > 0) {
        const { error: sErr } = await supabase
          .from('study_sessions')
          .insert(newSessions.map(s => ({ ...s, user_id: userId })))
        if (sErr) console.error('Session insert error:', sErr)
      }
    } else if (task.target_date) {
      const session = generateAssignmentSession(task, sessions, profile)
      if (session) {
        await supabase.from('study_sessions').insert({ ...session, user_id: userId })
      }
    }
    await loadData()
    return task
  }

  const deleteTask = async (taskId) => {
    await supabase.from('study_sessions').delete().eq('task_id', taskId)
    await supabase.from('tasks').delete().eq('id', taskId)
    await loadData()
  }

  const completeTask = async (taskId) => {
    await supabase.from('tasks').update({ completed: true }).eq('id', taskId)
    await loadData()
  }

  // ── Sessions ───────────────────────────────────────────
  const completeSession = async (sessionId) => {
    const { error } = await supabase
      .from('study_sessions')
      .update({ completed: true, completed_at: new Date().toISOString() })
      .eq('id', sessionId)
    if (error) throw error
    setSessions(prev => prev.map(s => s.id === sessionId ? { ...s, completed: true } : s))
  }

  const moveSession = async (sessionId, newDate) => {
    const { error } = await supabase
      .from('study_sessions')
      .update({ session_date: newDate })
      .eq('id', sessionId)
    if (error) throw error
    setSessions(prev => prev.map(s => s.id === sessionId ? { ...s, session_date: newDate } : s))
  }

  // ── Profile ────────────────────────────────────────────
  const updateProfile = async (updates) => {
    const { data, error } = await supabase
      .from('profiles')
      .upsert({ id: userId, ...updates })
      .select()
      .single()
    if (error) throw error
    setProfile(data)
  }

  const addGameDate = async (dateStr) => {
    const existing = profile?.game_dates || []
    if (existing.includes(dateStr)) return
    const newDates = [...existing, dateStr].sort()
    await updateProfile({ game_dates: newDates })
  }

  const removeGameDate = async (dateStr) => {
    const newDates = (profile?.game_dates || []).filter(d => d !== dateStr)
    await updateProfile({ game_dates: newDates })
  }

  // ── Reminders ──────────────────────────────────────────
  const addReminder = async (reminderData) => {
    const { data, error } = await supabase
      .from('reminders')
      .insert({ ...reminderData, user_id: userId })
      .select()
      .single()
    if (error) throw error
    setReminders(prev => [...prev, data].sort((a, b) => {
      if (!a.due_date) return 1
      if (!b.due_date) return -1
      return new Date(a.due_date) - new Date(b.due_date)
    }))
    return data
  }

  const toggleReminder = async (reminderId) => {
    const rem = reminders.find(r => r.id === reminderId)
    if (!rem) return
    const done = !rem.completed
    const { error } = await supabase
      .from('reminders')
      .update({ completed: done, completed_at: done ? new Date().toISOString() : null })
      .eq('id', reminderId)
    if (error) throw error
    setReminders(prev => prev.map(r => r.id === reminderId ? { ...r, completed: done } : r))
  }

  const deleteReminder = async (reminderId) => {
    await supabase.from('reminders').delete().eq('id', reminderId)
    setReminders(prev => prev.filter(r => r.id !== reminderId))
  }

  const updateReminder = async (reminderId, updates) => {
    const { data, error } = await supabase
      .from('reminders')
      .update(updates)
      .eq('id', reminderId)
      .select()
      .single()
    if (error) throw error
    setReminders(prev => prev.map(r => r.id === reminderId ? data : r))
  }

  // ── Grades ─────────────────────────────────────────────
  const updateGrades = async (data) => {
    // First try to update existing row
    const { data: existing } = await supabase
      .from('grades_data')
      .select('id')
      .eq('user_id', userId)
      .single()

    let error
    if (existing) {
      // Row exists — update it
      ;({ error } = await supabase
        .from('grades_data')
        .update({ subjects: data.subjects, marks: data.marks, updated_at: new Date().toISOString() })
        .eq('user_id', userId))
    } else {
      // No row yet — insert fresh
      ;({ error } = await supabase
        .from('grades_data')
        .insert({ user_id: userId, subjects: data.subjects, marks: data.marks, updated_at: new Date().toISOString() }))
    }

    if (error) throw error
    setGrades(data)
  }

  return (
    <AppContext.Provider value={{
      tasks, sessions, reminders, profile, loading, grades,
      addTask, completeSession, completeTask, updateProfile, deleteTask, moveSession,
      addReminder, toggleReminder, deleteReminder, updateReminder,
      addGameDate, removeGameDate,
      updateGrades,
      reload: loadData,
    }}>
      {children}
    </AppContext.Provider>
  )
}

export const useApp = () => useContext(AppContext)
