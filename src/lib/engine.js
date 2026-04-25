import { addDays, subDays, format, isBefore, startOfDay, parseISO, getDay } from 'date-fns'

export const SPACED_INTERVALS = [15, 11, 7, 5, 3, 2, 1]

export const sessionType = (daysBeforeExam) => {
  if (daysBeforeExam === 15 || daysBeforeExam === 11) return 'Learn'
  if (daysBeforeExam === 7 || daysBeforeExam === 5) return 'Review'
  if (daysBeforeExam === 3 || daysBeforeExam === 2) return 'Active Recall'
  if (daysBeforeExam === 1) return 'Final Review'
  return 'Review'
}

export const sessionDuration = (daysBeforeExam, complexity = 3) => {
  const base = { 15: 90, 11: 75, 7: 60, 5: 45, 3: 45, 2: 30, 1: 30 }[daysBeforeExam] || 45
  const scale = 0.6 + (complexity / 5) * 0.8
  return Math.round((base * scale) / 15) * 15
}

export const sessionDescription = (daysBeforeExam, subject) => {
  const d = {
    15: `Deep focus session: Fundamental concepts of ${subject}.`,
    11: `Extended learning: Core principles and frameworks for ${subject}.`,
    7: `Active recall: Flashcards and key concept review for ${subject}.`,
    5: `Mixed practice: Problems and concept connections in ${subject}.`,
    3: `Active recall: Quick-fire questions and weak spot targeting for ${subject}.`,
    2: `Consolidation: Summary notes and pattern recognition for ${subject}.`,
    1: `Final review: Quick scan of key formulas and concepts for ${subject}.`,
  }
  return d[daysBeforeExam] || `Study session for ${subject}.`
}

// Day name → 0-indexed (Mon=0..Sun=6) matching profile.training_schedule keys
const DAY_MAP = { Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6, Sun: 0 }

// Score a date for placement — lower is better
// 0 = free day, 10 = training day, Infinity = game day / past
function scoreDate(date, profile, accumulated) {
  const today = startOfDay(new Date())
  if (isBefore(date, today)) return Infinity

  const ds = format(date, 'yyyy-MM-dd')
  // Already used in this batch
  if (accumulated.some(s => s.session_date === ds)) return Infinity

  // Game days: hard block
  const gameDays = profile?.game_dates || []
  if (gameDays.includes(ds)) return Infinity

  // Training — soft penalty (still usable, just deprioritised)
  const dayOfWeek = getDay(date) // 0=Sun..6=Sat
  const trainingSchedule = profile?.training_schedule || {}
  // trainingSchedule is { Mon: { start, end }, Fri: { start, end } … }
  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
  const dayName = dayNames[dayOfWeek]
  if (trainingSchedule[dayName]) return 10

  return 0
}

/**
 * Generate spaced-repetition sessions for a TEST task.
 * Fixes:
 *  1. Scans shift=0 first (closest to ideal) and only goes earlier if clashing
 *  2. Appends to `accumulated` immediately so later sessions see earlier placements
 *  3. Training days score 10 (soft) not Infinity (hard block)
 *  4. Critical sessions (D5/D3/D2/D1) have max 1-day early shift
 */
export function generateSpacedSessions(task, existingSessions = [], profile = null) {
  const examDate = startOfDay(parseISO(task.target_date))
  const today = startOfDay(new Date())
  const sessions = []
  const accumulated = [...existingSessions]

  for (const interval of SPACED_INTERVALS) {
    const idealDate = subDays(examDate, interval)
    if (isBefore(idealDate, today)) continue

    const isCritical = interval <= 5  // D5,D3,D2,D1 — protect tightly
    const maxShift = isCritical ? 1 : 6

    // Scan from idealDate backwards (shift=0 = ideal, shift=1 = 1 day earlier, …)
    let placed = null
    for (let shift = 0; shift <= maxShift; shift++) {
      const candidate = subDays(idealDate, shift)
      const score = scoreDate(candidate, profile, accumulated)
      if (score < Infinity) {
        placed = candidate
        break
      }
    }

    // If couldn't place going back, try going forward (up to 2 days)
    if (!placed) {
      for (let shift = 1; shift <= 2; shift++) {
        const candidate = addDays(idealDate, shift)
        if (isBefore(candidate, examDate)) {
          const score = scoreDate(candidate, profile, accumulated)
          if (score < Infinity) { placed = candidate; break }
        }
      }
    }

    if (!placed) continue

    const type = sessionType(interval)
    const duration = sessionDuration(interval, task.complexity || 3)
    const description = sessionDescription(interval, task.subject)
    const daysFromNow = Math.ceil((placed - today) / (1000 * 60 * 60 * 24))

    const session = {
      task_id: task.id,
      task_title: task.title,
      subject: task.subject,
      session_date: format(placed, 'yyyy-MM-dd'),
      duration_minutes: duration,
      session_type: type,
      description,
      days_before_exam: interval,
      days_from_now: daysFromNow,
      completed: false,
      priority: task.priority || 'medium',
      subject_color: task.subject_color || null,
    }

    sessions.push(session)
    accumulated.push(session)
  }

  return sessions
}

/**
 * Generate a single early session for assignments/projects.
 * Places it as far in advance as possible, avoiding training/game days.
 */
export function generateAssignmentSession(task, existingSessions = [], profile = null) {
  if (!task.target_date) return null
  const deadline = startOfDay(parseISO(task.target_date))
  const today = startOfDay(new Date())
  const accumulated = [...existingSessions]

  // Try to place 5→3→2→1 days before deadline
  const offsets = [5, 4, 3, 2, 1]
  for (const offset of offsets) {
    const candidate = subDays(deadline, offset)
    if (isBefore(candidate, today)) continue
    const score = scoreDate(candidate, profile, accumulated)
    if (score < Infinity) {
      return {
        task_id: task.id,
        task_title: task.title,
        subject: task.subject,
        session_date: format(candidate, 'yyyy-MM-dd'),
        duration_minutes: 60,
        session_type: 'Complete',
        description: `Work on: ${task.title}`,
        days_before_exam: offset,
        completed: false,
        priority: task.priority || 'medium',
        subject_color: task.subject_color || null,
      }
    }
  }

  // Fallback: day before
  const fallback = subDays(deadline, 1)
  if (!isBefore(fallback, today)) {
    return {
      task_id: task.id,
      task_title: task.title,
      subject: task.subject,
      session_date: format(fallback, 'yyyy-MM-dd'),
      duration_minutes: 60,
      session_type: 'Complete',
      description: `Work on: ${task.title}`,
      days_before_exam: 1,
      completed: false,
      priority: task.priority || 'medium',
      subject_color: task.subject_color || null,
    }
  }
  return null
}

export function getDailyProgress(sessions) {
  const today = format(new Date(), 'yyyy-MM-dd')
  const todaySessions = sessions.filter(s => s.session_date === today)
  const completed = todaySessions.filter(s => s.completed).length
  return {
    total: todaySessions.length,
    completed,
    percentage: todaySessions.length > 0 ? Math.round((completed / todaySessions.length) * 100) : 0,
  }
}

export function getRetentionRate(sessions) {
  const past = sessions.filter(s => isBefore(new Date(s.session_date), new Date()))
  if (past.length === 0) return 100
  return Math.round((past.filter(s => s.completed).length / past.length) * 100)
}

export function getStreak(sessions) {
  let streak = 0
  let date = startOfDay(new Date())
  for (let i = 0; i < 60; i++) {
    const dateStr = format(date, 'yyyy-MM-dd')
    const daySessions = sessions.filter(s => s.session_date === dateStr)
    const hasCompleted = daySessions.some(s => s.completed)
    if (i === 0 && !hasCompleted) { date = subDays(date, 1); continue }
    if (hasCompleted) { streak++; date = subDays(date, 1) }
    else break
  }
  return streak
}
