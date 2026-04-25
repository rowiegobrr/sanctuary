import { useState, useMemo, useCallback } from 'react'
import { createPortal } from 'react-dom'
import { format, parseISO } from 'date-fns'
import { useApp } from '../context/AppContext'
import {
  Plus, Trash2, ChevronDown, ChevronUp, TrendingUp, TrendingDown,
  BookOpen, Calculator, AlertTriangle, Zap, Target, BarChart2,
  Edit3, X, Check, Award
} from 'lucide-react'

// ── APS conversion ─────────────────────────────────────────────────────────
function toAPS(pct) {
  if (pct >= 80) return 7
  if (pct >= 70) return 6
  if (pct >= 60) return 5
  if (pct >= 50) return 4
  if (pct >= 40) return 3
  if (pct >= 30) return 2
  return 1
}

const APS_LABELS = { 7: 'Outstanding', 6: 'Meritorious', 5: 'Substantial', 4: 'Adequate', 3: 'Moderate', 2: 'Elementary', 1: 'Not Achieved' }
const APS_COLORS = { 7: '#4a7a63', 6: '#3d9970', 5: '#937BA6', 4: '#FAB78C', 3: '#F5A623', 2: '#E57983', 1: '#cc3340' }

const SUBJECT_COLORS = ['#937BA6', '#99D4BA', '#FAB78C', '#E57983', '#FFDEAB', '#7BB8D4', '#B4A7D6', '#A8D8A8']

const DEFAULT_SUBJECTS = [
  'Mathematics', 'English Home Language', 'Physical Sciences',
  'Life Sciences', 'Geography', 'History', 'Accounting', 'Business Studies', 'Life Orientation'
]

function avg(arr) {
  if (!arr.length) return null
  return arr.reduce((a, b) => a + b, 0) / arr.length
}

// ── Weighted calc: exams 60%, tests 40% ────────────────────────────────────
function calcSubjectStats(marks) {
  const exams = marks.filter(m => m.type === 'exam').map(m => m.override_weight != null ? m.override_weight : m.percentage)
  const tests = marks.filter(m => m.type === 'test').map(m => m.override_weight != null ? m.override_weight : m.percentage)
  const examAvg = avg(exams)
  const testAvg = avg(tests)
  let weighted = null
  if (examAvg != null && testAvg != null) weighted = examAvg * 0.6 + testAvg * 0.4
  else if (examAvg != null) weighted = examAvg
  else if (testAvg != null) weighted = testAvg
  const current = avg(marks.map(m => m.override_weight != null ? m.override_weight : m.percentage))
  return { examAvg, testAvg, weighted, current }
}

// ── Mini bar ───────────────────────────────────────────────────────────────
function PctBar({ pct, color }) {
  return (
    <div className="h-1.5 bg-surface-high rounded-full overflow-hidden">
      <div className="h-full rounded-full transition-all duration-700"
        style={{ width: `${Math.min(pct, 100)}%`, backgroundColor: color || '#937BA6' }} />
    </div>
  )
}

// ── AddMark Sheet ──────────────────────────────────────────────────────────
function AddMarkSheet({ subjects, onClose, onSave, editMark = null }) {
  const [subject,  setSubject]  = useState(editMark?.subject || subjects[0] || '')
  const [name,     setName]     = useState(editMark?.name || '')
  const [type,     setType]     = useState(editMark?.type || 'test')
  const [pct,      setPct]      = useState(editMark?.percentage != null ? String(editMark.percentage) : '')
  const [date,     setDate]     = useState(editMark?.date || format(new Date(), 'yyyy-MM-dd'))
  const [override, setOverride] = useState(editMark?.override_weight != null ? String(editMark.override_weight) : '')
  const [saving,   setSaving]   = useState(false)
  const [err,      setErr]      = useState('')

  const handleSave = async () => {
    if (!subject) return setErr('Choose a subject')
    if (!name.trim()) return setErr('Enter assessment name')
    const p = parseFloat(pct)
    if (isNaN(p) || p < 0 || p > 100) return setErr('Enter a valid percentage (0–100)')
    setSaving(true); setErr('')
    try {
      await onSave({
        id: editMark?.id,
        subject,
        name: name.trim(),
        type,
        percentage: p,
        date,
        override_weight: override !== '' ? parseFloat(override) : null,
      })
      onClose()
    } catch (e) {
      setErr(e.message || 'Error saving')
    } finally {
      setSaving(false)
    }
  }

  // Shared input style
  const inputStyle = {
    width: '100%', boxSizing: 'border-box',
    border: '1.5px solid #e0d9ec', borderRadius: 12,
    padding: '12px 16px', fontSize: 14, fontWeight: 500,
    background: '#faf8fc', color: '#2d2438', outline: 'none',
  }
  const labelStyle = {
    display: 'block', fontSize: 10, fontWeight: 700,
    textTransform: 'uppercase', letterSpacing: '0.1em',
    color: '#a09ab0', marginBottom: 8,
  }

  const modalContent = (
    <div style={{
      position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
      zIndex: 9999, display: 'flex', flexDirection: 'column',
      background: '#ffffff',
    }}>
      {/* Scrollable form area */}
      <div style={{
        flex: 1, overflowY: 'auto', overflowX: 'hidden',
        padding: '0 20px 16px',
        paddingTop: 'max(env(safe-area-inset-top, 0px) + 16px, 16px)',
      }}>
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
          <h2 style={{ margin: 0, fontSize: 20, fontWeight: 700, color: '#2d2438' }}>
            {editMark ? 'Edit Mark' : 'Log Mark'}
          </h2>
          <button onClick={onClose} style={{
            width: 32, height: 32, borderRadius: '50%', border: 'none',
            background: '#f0ece8', cursor: 'pointer', display: 'flex',
            alignItems: 'center', justifyContent: 'center', flexShrink: 0,
          }}>
            <X size={16} color="#888" />
          </button>
        </div>

        {/* Subject */}
        <div style={{ marginBottom: 16 }}>
          <label style={labelStyle}>Subject</label>
          <div style={{ position: 'relative' }}>
            <select value={subject} onChange={e => setSubject(e.target.value)}
              style={{ ...inputStyle, appearance: 'none', paddingRight: 36 }}>
              {subjects.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
            <ChevronDown size={15} style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', color: '#a09ab0', pointerEvents: 'none' }} />
          </div>
        </div>

        {/* Assessment Name */}
        <div style={{ marginBottom: 16 }}>
          <label style={labelStyle}>Assessment Name</label>
          <input type="text" placeholder="e.g., June Exam, Term 2 Test 1"
            value={name} onChange={e => setName(e.target.value)}
            style={inputStyle} />
        </div>

        {/* Assessment Type */}
        <div style={{ marginBottom: 16 }}>
          <label style={labelStyle}>Assessment Type</label>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            {[
              { id: 'exam', label: '📋 Exam', sub: '60% weight' },
              { id: 'test', label: '📝 Test / Assignment', sub: '40% weight' },
            ].map(t => (
              <button key={t.id} onClick={() => setType(t.id)} style={{
                padding: '12px', borderRadius: 12, textAlign: 'left', cursor: 'pointer',
                border: type === t.id ? '2px solid #937BA6' : '1.5px solid #e0d9ec',
                background: type === t.id ? 'rgba(147,123,166,0.08)' : '#faf8fc',
              }}>
                <p style={{ margin: 0, fontSize: 13, fontWeight: 700, color: type === t.id ? '#937BA6' : '#2d2438' }}>{t.label}</p>
                <p style={{ margin: '2px 0 0', fontSize: 10, color: '#a09ab0' }}>{t.sub}</p>
              </button>
            ))}
          </div>
        </div>

        {/* Percentage + Date */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 16 }}>
          <div>
            <label style={labelStyle}>Percentage</label>
            <div style={{ position: 'relative' }}>
              <input type="number" min="0" max="100" placeholder="e.g., 78"
                value={pct} onChange={e => setPct(e.target.value)}
                style={{ ...inputStyle, paddingRight: 32 }} />
              <span style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', fontSize: 13, fontWeight: 700, color: '#a09ab0' }}>%</span>
            </div>
          </div>
          <div>
            <label style={labelStyle}>Date Written</label>
            <input type="date" value={date} onChange={e => setDate(e.target.value)}
              style={inputStyle} />
          </div>
        </div>

        {/* Custom Weight Override */}
        <div style={{ marginBottom: 8 }}>
          <label style={labelStyle}>
            Custom Weight Override <span style={{ textTransform: 'none', fontWeight: 400 }}>(optional)</span>
          </label>
          <p style={{ margin: '0 0 8px', fontSize: 10, color: '#a09ab0' }}>
            Use if teacher applies special weighting. Leave blank to use standard 60/40 split.
          </p>
          <div style={{ position: 'relative' }}>
            <input type="number" min="0" max="100" placeholder="Override %"
              value={override} onChange={e => setOverride(e.target.value)}
              style={{ ...inputStyle, paddingRight: 32 }} />
            <span style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', fontSize: 13, fontWeight: 700, color: '#a09ab0' }}>%</span>
          </div>
        </div>

        {err && <p style={{ margin: '8px 0 0', fontSize: 13, color: '#E57983', fontWeight: 600 }}>{err}</p>}
      </div>

      {/* Footer — always visible, never scrolls away */}
      <div style={{
        flexShrink: 0,
        padding: '12px 20px',
        paddingBottom: 'max(env(safe-area-inset-bottom, 0px) + 16px, 20px)',
        background: '#ffffff',
        borderTop: '1px solid rgba(0,0,0,0.06)',
        display: 'flex',
        gap: 12,
      }}>
        <button onClick={onClose} style={{
          flex: 1, padding: '14px 0', borderRadius: 16,
          border: '1.5px solid #ddd', background: '#fff',
          fontWeight: 700, fontSize: 15, color: '#888', cursor: 'pointer',
        }}>
          Cancel
        </button>
        <button onClick={handleSave} disabled={saving} style={{
          flex: 2, padding: '14px 0', borderRadius: 16,
          border: 'none', background: '#937BA6',
          fontWeight: 700, fontSize: 15, color: '#fff', cursor: 'pointer',
          opacity: saving ? 0.6 : 1,
          display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
        }}>
          <Check size={16} color="#fff" />
          {saving ? 'Saving…' : editMark ? 'Update Mark' : 'Log Mark'}
        </button>
      </div>
    </div>
  )

  return createPortal(modalContent, document.getElementById('modal-root') || document.body)
}

// ── Exam Impact Simulator ──────────────────────────────────────────────────
function SimulatorSheet({ subject, stats, marks, onClose }) {
  const [hypothetical, setHypothetical] = useState('')
  const [type, setType] = useState('exam')

  const simResult = useMemo(() => {
    const h = parseFloat(hypothetical)
    if (isNaN(h) || h < 0 || h > 100) return null
    const newMarks = [...marks, { type, percentage: h, override_weight: null }]
    const exams = newMarks.filter(m => m.type === 'exam').map(m => m.override_weight ?? m.percentage)
    const tests = newMarks.filter(m => m.type === 'test').map(m => m.override_weight ?? m.percentage)
    const eA = avg(exams), tA = avg(tests)
    let w = null
    if (eA != null && tA != null) w = eA * 0.6 + tA * 0.4
    else if (eA != null) w = eA
    else if (tA != null) w = tA
    return { weighted: w, delta: w != null && stats.weighted != null ? w - stats.weighted : null }
  }, [hypothetical, type, marks, stats])

  return createPortal(
    <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, zIndex: 9999, display: 'flex', flexDirection: 'column', background: '#fff' }}>
      <div style={{ flex: 1, overflowY: 'auto', padding: '20px', paddingTop: 'max(env(safe-area-inset-top, 0px) + 16px, 16px)', display: 'flex', flexDirection: 'column', gap: 20 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <p style={{ margin: 0, fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.1em', color: '#937BA6' }}>Exam Impact</p>
            <h2 style={{ margin: '2px 0 0', fontSize: 20, fontWeight: 700, color: '#2d2438' }}>"What If" Simulator</h2>
            <p style={{ margin: '4px 0 0', fontSize: 13, color: '#78716c' }}>See how a future mark affects your {subject} average.</p>
          </div>
          <button onClick={onClose} style={{ width: 32, height: 32, borderRadius: '50%', border: 'none', background: '#f0ece8', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <X size={16} color="#888" />
          </button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
          {[{ id: 'exam', label: '📋 Exam', sub: '60% weight' }, { id: 'test', label: '📝 Test', sub: '40% weight' }].map(t => (
            <button key={t.id} onClick={() => setType(t.id)} style={{ padding: 12, borderRadius: 12, textAlign: 'left', cursor: 'pointer', border: type === t.id ? '2px solid #937BA6' : '1.5px solid #e0d9ec', background: type === t.id ? 'rgba(147,123,166,0.08)' : '#faf8fc' }}>
              <p style={{ margin: 0, fontSize: 13, fontWeight: 700, color: type === t.id ? '#937BA6' : '#2d2438' }}>{t.label}</p>
              <p style={{ margin: '2px 0 0', fontSize: 10, color: '#a09ab0' }}>{t.sub}</p>
            </button>
          ))}
        </div>

        <div>
          <p style={{ margin: '0 0 8px', fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.1em', color: '#a09ab0' }}>Hypothetical Mark</p>
          <div style={{ position: 'relative' }}>
            <input type="number" min="0" max="100" placeholder="e.g., 82"
              value={hypothetical} onChange={e => setHypothetical(e.target.value)}
              style={{ width: '100%', boxSizing: 'border-box', border: '1.5px solid #937BA6', borderRadius: 12, padding: '14px 40px 14px 16px', fontSize: 18, fontWeight: 700, background: '#faf8fc', color: '#2d2438', outline: 'none' }} />
            <span style={{ position: 'absolute', right: 14, top: '50%', transform: 'translateY(-50%)', fontSize: 16, fontWeight: 700, color: '#a09ab0' }}>%</span>
          </div>
        </div>

        {simResult && (
          <div style={{ borderRadius: 16, padding: 20, border: `1px solid ${simResult.delta >= 0 ? 'rgba(74,122,99,0.25)' : 'rgba(229,121,131,0.2)'}`, background: simResult.delta >= 0 ? 'rgba(74,122,99,0.08)' : 'rgba(229,121,131,0.06)' }}>
            <p style={{ margin: '0 0 12px', fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.1em', color: '#a09ab0' }}>Projected Result</p>
            <div style={{ display: 'flex', alignItems: 'flex-end', gap: 12 }}>
              <div>
                <p style={{ margin: '0 0 2px', fontSize: 11, color: '#a09ab0' }}>New weighted avg</p>
                <p style={{ margin: 0, fontSize: 36, fontWeight: 700, color: '#2d2438' }}>{simResult.weighted?.toFixed(1)}%</p>
              </div>
              {simResult.delta != null && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 4, paddingBottom: 4, fontWeight: 700, fontSize: 13, color: simResult.delta >= 0 ? '#4a7a63' : '#E57983' }}>
                  {simResult.delta >= 0 ? <TrendingUp size={16} /> : <TrendingDown size={16} />}
                  {simResult.delta >= 0 ? '+' : ''}{simResult.delta.toFixed(1)}%
                </div>
              )}
            </div>
            <p style={{ margin: '8px 0 0', fontSize: 12, color: '#78716c' }}>APS: {toAPS(simResult.weighted)} — {APS_LABELS[toAPS(simResult.weighted)]}</p>
          </div>
        )}
      </div>
      <div style={{ flexShrink: 0, padding: '12px 20px', paddingBottom: 'max(env(safe-area-inset-bottom, 0px) + 16px, 20px)', background: '#fff', borderTop: '1px solid rgba(0,0,0,0.06)' }}>
        <button onClick={onClose} style={{ width: '100%', padding: '14px 0', borderRadius: 16, border: '1.5px solid #ddd', background: '#fff', fontWeight: 700, fontSize: 15, color: '#888', cursor: 'pointer' }}>Close</button>
      </div>
    </div>,
    document.getElementById('modal-root') || document.body
  )
}

// ── Manage Subjects Sheet ──────────────────────────────────────────────────
function ManageSubjectsSheet({ subjects, onClose, onSave }) {
  const [list, setList]   = useState([...subjects])
  const [input, setInput] = useState('')

  const add = () => {
    const trimmed = input.trim()
    if (!trimmed || list.includes(trimmed)) return
    setList(prev => [...prev, trimmed])
    setInput('')
  }
  const remove = (s) => setList(prev => prev.filter(x => x !== s))

  return createPortal(
    <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, zIndex: 9999, display: 'flex', flexDirection: 'column', background: '#fff' }}>
      <div style={{ flex: 1, overflowY: 'auto', padding: '20px', paddingTop: 'max(env(safe-area-inset-top, 0px) + 16px, 16px)', display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <h2 style={{ margin: 0, fontSize: 20, fontWeight: 700, color: '#2d2438' }}>Manage Subjects</h2>
          <button onClick={onClose} style={{ width: 32, height: 32, borderRadius: '50%', border: 'none', background: '#f0ece8', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <X size={16} color="#888" />
          </button>
        </div>

        {/* Add subject */}
        <div style={{ display: 'flex', gap: 8 }}>
          <input type="text" placeholder="Add subject…"
            value={input} onChange={e => setInput(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && add()}
            style={{ flex: 1, border: '1.5px solid #e0d9ec', borderRadius: 12, padding: '12px 16px', fontSize: 14, fontWeight: 500, background: '#faf8fc', color: '#2d2438', outline: 'none' }} />
          <button onClick={add} style={{ padding: '12px 16px', borderRadius: 12, border: 'none', background: '#937BA6', color: '#fff', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Plus size={16} color="#fff" />
          </button>
        </div>

        {/* Subject list */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {list.map((s, i) => (
            <div key={s} style={{ display: 'flex', alignItems: 'center', gap: 12, background: '#f5f2f8', borderRadius: 12, padding: '12px 16px' }}>
              <div style={{ width: 8, height: 8, borderRadius: '50%', flexShrink: 0, backgroundColor: SUBJECT_COLORS[i % SUBJECT_COLORS.length] }} />
              <span style={{ flex: 1, fontSize: 14, fontWeight: 500, color: '#2d2438' }}>{s}</span>
              <button onClick={() => remove(s)} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 4, color: '#ccc', display: 'flex', alignItems: 'center' }}>
                <X size={14} color="#ccc" />
              </button>
            </div>
          ))}
        </div>
      </div>
      <div style={{ flexShrink: 0, padding: '12px 20px', paddingBottom: 'max(env(safe-area-inset-bottom, 0px) + 16px, 20px)', background: '#fff', borderTop: '1px solid rgba(0,0,0,0.06)', display: 'flex', gap: 12 }}>
        <button onClick={onClose} style={{ flex: 1, padding: '14px 0', borderRadius: 16, border: '1.5px solid #ddd', background: '#fff', fontWeight: 700, fontSize: 15, color: '#888', cursor: 'pointer' }}>Cancel</button>
        <button onClick={async () => { await onSave(list); onClose() }}
          style={{ flex: 2, padding: '14px 0', borderRadius: 16, border: 'none', background: '#937BA6', fontWeight: 700, fontSize: 15, color: '#fff', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
          <Check size={16} color="#fff" /> Save Subjects
        </button>
      </div>
    </div>,
    document.getElementById('modal-root') || document.body
  )
}

// ── Subject Card ───────────────────────────────────────────────────────────
function SubjectCard({ subjectName, marks, colorIdx, onAddMark, onDeleteMark, onSimulate }) {
  const [expanded, setExpanded] = useState(false)
  const stats = useMemo(() => calcSubjectStats(marks), [marks])
  const aps = stats.weighted != null ? toAPS(stats.weighted) : null
  const color = SUBJECT_COLORS[colorIdx % SUBJECT_COLORS.length]

  const displayPct = stats.weighted ?? stats.current
  const warning = displayPct != null && displayPct < 50

  return (
    <div className={`bg-white border rounded-2xl overflow-hidden transition-all ${warning ? 'border-secondary/40' : 'border-outline/25 shadow-sm'}`}>
      <button className="w-full px-4 py-4 flex items-center gap-3 text-left" onClick={() => setExpanded(v => !v)}>
        <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 text-white text-sm font-bold"
          style={{ backgroundColor: color }}>
          {subjectName.charAt(0)}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <p className="font-bold text-on-bg text-sm truncate">{subjectName}</p>
            {warning && <AlertTriangle size={12} className="text-secondary shrink-0" />}
          </div>
          {displayPct != null ? (
            <div className="mt-1.5 space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-xs text-stone-400 font-medium">
                  {stats.weighted != null ? 'Weighted avg' : 'Current avg'}
                </span>
                <span className={`text-sm font-bold ${warning ? 'text-secondary' : 'text-on-bg'}`}>
                  {displayPct.toFixed(1)}%
                </span>
              </div>
              <PctBar pct={displayPct} color={color} />
            </div>
          ) : (
            <p className="text-xs text-stone-400 mt-0.5">No marks yet</p>
          )}
        </div>
        <div className="flex flex-col items-end gap-1 shrink-0">
          {aps && (
            <div className="w-7 h-7 rounded-lg flex items-center justify-center text-white text-xs font-bold"
              style={{ backgroundColor: APS_COLORS[aps] }}>
              {aps}
            </div>
          )}
          {expanded ? <ChevronUp size={14} className="text-stone-400" /> : <ChevronDown size={14} className="text-stone-400" />}
        </div>
      </button>

      {expanded && (
        <div className="border-t border-outline/15 bg-surface-container p-4 space-y-4 animate-fade-in">
          {/* Stats breakdown */}
          {marks.length > 0 && (
            <div className="grid grid-cols-3 gap-2">
              {[
                { label: 'Exam avg', val: stats.examAvg, note: '60%' },
                { label: 'Test avg', val: stats.testAvg, note: '40%' },
                { label: 'Weighted', val: stats.weighted, note: 'Final', highlight: true },
              ].map(({ label, val, note, highlight }) => (
                <div key={label} className={`rounded-xl p-3 text-center ${highlight ? 'bg-primary/10 border border-primary/20' : 'bg-white border border-outline/20'}`}>
                  <p className="text-[9px] font-bold uppercase tracking-widest text-stone-400 mb-1">{label}</p>
                  <p className={`text-lg font-bold ${highlight ? 'text-primary' : 'text-on-bg'}`}>
                    {val != null ? `${val.toFixed(1)}%` : '—'}
                  </p>
                  <p className="text-[9px] text-stone-400">{note}</p>
                </div>
              ))}
            </div>
          )}

          {/* Marks list */}
          {marks.length > 0 && (
            <div className="space-y-2">
              <p className="text-[10px] font-bold uppercase tracking-widest text-stone-400">Mark History</p>
              {[...marks].sort((a, b) => (b.date || '').localeCompare(a.date || '')).map(m => (
                <div key={m.id} className="flex items-center gap-3 bg-white rounded-xl px-3 py-2.5 border border-outline/15">
                  <div className={`w-2 h-2 rounded-full shrink-0 ${m.type === 'exam' ? 'bg-secondary' : 'bg-primary'}`} />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-on-bg truncate">{m.name}</p>
                    <p className="text-[10px] text-stone-400 capitalize">
                      {m.type === 'exam' ? 'Exam' : 'Test/Assignment'}
                      {m.date ? ` · ${format(parseISO(m.date), 'MMM d')}` : ''}
                      {m.override_weight != null ? ` · override: ${m.override_weight}%` : ''}
                    </p>
                  </div>
                  <span className={`text-sm font-bold shrink-0 ${m.percentage >= 70 ? 'text-green-700' : m.percentage >= 50 ? 'text-primary' : 'text-secondary'}`}>
                    {m.percentage}%
                  </span>
                  <button onClick={() => onDeleteMark(m.id)}
                    className="text-stone-300 hover:text-secondary transition-colors p-1 active:scale-90 shrink-0">
                    <Trash2 size={13} />
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Actions */}
          <div className="flex gap-2">
            <button onClick={() => onAddMark(subjectName)}
              className="flex-1 flex items-center justify-center gap-1.5 bg-primary text-white py-2.5 rounded-xl text-xs font-bold active:scale-95 transition-transform">
              <Plus size={13} /> Add Mark
            </button>
            {marks.length > 0 && (
              <button onClick={() => onSimulate(subjectName)}
                className="flex-1 flex items-center justify-center gap-1.5 bg-surface-high border border-outline/30 text-on-bg py-2.5 rounded-xl text-xs font-bold active:scale-95 transition-transform">
                <Zap size={13} /> Simulate
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

// ── APS Summary ────────────────────────────────────────────────────────────
function APSSummary({ subjectStats }) {
  const apsData = subjectStats.map(({ name, stats }) => ({
    name,
    pct: stats.weighted ?? stats.current,
    aps: stats.weighted != null ? toAPS(stats.weighted) : (stats.current != null ? toAPS(stats.current) : null),
  })).filter(d => d.aps != null)

  const total = apsData.reduce((a, d) => a + d.aps, 0)
  const max   = apsData.length * 7

  if (apsData.length === 0) return null

  return (
    <div className="bg-surface-container rounded-2xl p-5 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-widest text-stone-400">APS Score</p>
          <p className="text-3xl font-display font-bold text-on-bg mt-0.5">{total} <span className="text-stone-400 text-lg">/ {max}</span></p>
        </div>
        <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center">
          <Award size={24} className="text-primary" />
        </div>
      </div>

      <PctBar pct={(total / max) * 100} color="#937BA6" />
      <p className="text-xs text-stone-500">
        Based on {apsData.length} subject{apsData.length !== 1 ? 's' : ''} · South African APS scale
      </p>

      <div className="space-y-2">
        {apsData.map(({ name, pct, aps }) => (
          <div key={name} className="flex items-center gap-3">
            <div className="w-6 h-6 rounded-lg flex items-center justify-center text-white text-[10px] font-bold shrink-0"
              style={{ backgroundColor: APS_COLORS[aps] }}>
              {aps}
            </div>
            <span className="flex-1 text-xs font-medium text-on-bg truncate">{name}</span>
            <span className="text-xs text-stone-400 font-medium">{pct?.toFixed(1)}%</span>
            <span className="text-[10px] text-stone-400 w-20 text-right">{APS_LABELS[aps]}</span>
          </div>
        ))}
      </div>

      {/* APS scale legend */}
      <div className="pt-1 border-t border-outline/15">
        <p className="text-[10px] font-bold uppercase tracking-widest text-stone-400 mb-2">APS Scale</p>
        <div className="grid grid-cols-4 gap-1">
          {Object.entries(APS_LABELS).reverse().map(([pts, label]) => (
            <div key={pts} className="flex items-center gap-1">
              <div className="w-4 h-4 rounded text-white text-[9px] font-bold flex items-center justify-center shrink-0"
                style={{ backgroundColor: APS_COLORS[pts] }}>
                {pts}
              </div>
              <span className="text-[9px] text-stone-400 truncate">{pts === '7' ? '80–100' : pts === '6' ? '70–79' : pts === '5' ? '60–69' : pts === '4' ? '50–59' : pts === '3' ? '40–49' : pts === '2' ? '30–39' : '0–29'}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

// ── Progress chart ─────────────────────────────────────────────────────────
function ProgressChart({ allMarks }) {
  const sorted = [...allMarks]
    .filter(m => m.date)
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(-12)

  if (sorted.length < 2) return null

  const max = 100
  const pts = sorted.map((m, i) => {
    const x = (i / (sorted.length - 1)) * 260
    const y = 70 - ((m.percentage / max) * 60)
    return { x, y, m }
  })
  const d = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x},${p.y}`).join(' ')

  return (
    <div className="bg-surface-container rounded-2xl p-5 space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-[10px] font-bold uppercase tracking-widest text-stone-400">Mark Progression</p>
        <span className="text-[10px] text-primary font-bold">Last {sorted.length} marks</span>
      </div>
      <svg width="100%" viewBox="0 0 270 80" className="overflow-visible">
        {/* Grid lines */}
        {[25, 50, 75].map(y => (
          <line key={y} x1="0" y1={70 - (y / 100) * 60} x2="260" y2={70 - (y / 100) * 60}
            stroke="#e5e0e8" strokeWidth="0.8" strokeDasharray="4,3" />
        ))}
        {/* Gradient fill */}
        <defs>
          <linearGradient id="gradeGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#937BA6" stopOpacity="0.25" />
            <stop offset="100%" stopColor="#937BA6" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d={`${d} L${pts[pts.length - 1].x},70 L0,70 Z`} fill="url(#gradeGrad)" />
        <path d={d} fill="none" stroke="#937BA6" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        {pts.map((p, i) => (
          <circle key={i} cx={p.x} cy={p.y} r="3" fill="#937BA6" stroke="white" strokeWidth="1.5" />
        ))}
        {/* Y labels */}
        {[50, 75, 100].map(v => (
          <text key={v} x="-4" y={70 - (v / 100) * 60 + 3} fontSize="7" fill="#a8a0b0" textAnchor="end">{v}</text>
        ))}
      </svg>
    </div>
  )
}

// ── Main Grades Screen ─────────────────────────────────────────────────────
export default function Grades({ gradesData, onUpdate }) {
  // gradesData = { subjects: string[], marks: Mark[] }
  const subjects = gradesData?.subjects ?? DEFAULT_SUBJECTS.slice(0, 6)
  const marks    = gradesData?.marks    ?? []

  const [showAdd,        setShowAdd]        = useState(false)
  const [addForSubject,  setAddForSubject]  = useState(null)
  const [showManage,     setShowManage]     = useState(false)
  const [simulateFor,    setSimulateFor]    = useState(null)
  const [activeTab,      setActiveTab]      = useState('subjects') // subjects | aps | chart

  const handleAddMark = (subject = null) => {
    setAddForSubject(subject)
    setShowAdd(true)
  }

  const handleSaveMark = useCallback(async (mark) => {
    if (mark.id) {
      // edit
      const newMarks = marks.map(m => m.id === mark.id ? { ...m, ...mark } : m)
      await onUpdate({ subjects, marks: newMarks })
    } else {
      const newMark = { ...mark, id: crypto.randomUUID() }
      await onUpdate({ subjects, marks: [...marks, newMark] })
    }
  }, [marks, subjects, onUpdate])

  const handleDeleteMark = useCallback(async (id) => {
    await onUpdate({ subjects, marks: marks.filter(m => m.id !== id) })
  }, [marks, subjects, onUpdate])

  const handleSaveSubjects = useCallback(async (newSubjects) => {
    await onUpdate({ subjects: newSubjects, marks })
  }, [marks, onUpdate])

  const subjectStats = useMemo(() => subjects.map(name => ({
    name,
    marks: marks.filter(m => m.subject === name),
    stats: calcSubjectStats(marks.filter(m => m.subject === name)),
  })), [subjects, marks])

  const overallAvg = useMemo(() => {
    const avgs = subjectStats.map(s => s.stats.weighted ?? s.stats.current).filter(v => v != null)
    return avg(avgs)
  }, [subjectStats])

  const warnings = subjectStats.filter(s => {
    const v = s.stats.weighted ?? s.stats.current
    return v != null && v < 50
  })

  const simulateSub = simulateFor ? subjectStats.find(s => s.name === simulateFor) : null

  return (
    <div className="animate-fade-in space-y-5">
      {/* Header */}
      <div className="flex items-end justify-between">
        <div>
          <p className="text-primary font-semibold uppercase tracking-widest text-xs mb-1">Academic</p>
          <h1 className="text-3xl font-display font-bold text-on-bg leading-tight">
            Performance<br /><em className="text-secondary">Tracker</em>
          </h1>
        </div>
        <div className="flex gap-2">
          <button onClick={() => setShowManage(true)}
            className="p-2.5 rounded-xl bg-surface-container text-stone-500 active:scale-95 transition-transform">
            <Edit3 size={15} />
          </button>
          <button onClick={() => handleAddMark(null)}
            className="flex items-center gap-1.5 bg-primary text-white px-4 py-2.5 rounded-2xl font-bold text-sm shadow-lg shadow-primary/25 active:scale-95 transition-transform">
            <Plus size={15} /> Mark
          </button>
        </div>
      </div>

      {/* Overall summary */}
      {overallAvg != null && (
        <div className="bg-primary rounded-2xl p-5 flex items-center gap-4">
          <div className="relative w-16 h-16 shrink-0">
            <svg className="w-full h-full -rotate-90" viewBox="0 0 64 64">
              <circle cx="32" cy="32" r="26" fill="none" stroke="white" strokeOpacity="0.2" strokeWidth="6" />
              <circle cx="32" cy="32" r="26" fill="none" stroke="#FFDEAB" strokeWidth="6.5"
                strokeDasharray={`${(overallAvg / 100) * 163.4} 163.4`}
                strokeLinecap="round" className="transition-all duration-1000" />
            </svg>
            <div className="absolute inset-0 flex items-center justify-center">
              <span className="text-white font-bold text-sm">{overallAvg.toFixed(0)}%</span>
            </div>
          </div>
          <div className="flex-1">
            <p className="text-white/70 text-xs font-bold uppercase tracking-widest">Overall Average</p>
            <p className="text-white font-bold text-lg mt-0.5">
              {overallAvg >= 80 ? 'Outstanding! 🔥' : overallAvg >= 70 ? 'Meritorious 🎯' : overallAvg >= 60 ? 'Substantial ✦' : overallAvg >= 50 ? 'Keep pushing 💪' : 'Needs attention ⚠️'}
            </p>
            <p className="text-white/70 text-xs mt-0.5">{subjects.length} subjects · APS {Math.round(subjectStats.map(s => s.stats.weighted ?? s.stats.current).filter(v => v != null).reduce((a, v) => a + toAPS(v), 0))} total</p>
          </div>
        </div>
      )}

      {/* Warnings */}
      {warnings.length > 0 && (
        <div className="bg-secondary/8 border border-secondary/20 rounded-2xl p-4">
          <div className="flex items-center gap-2 mb-2">
            <AlertTriangle size={14} className="text-secondary shrink-0" />
            <p className="text-xs font-bold uppercase tracking-widest text-secondary">At-Risk Subjects</p>
          </div>
          <p className="text-sm text-stone-600">
            {warnings.map(w => w.name).join(', ')} {warnings.length === 1 ? 'is' : 'are'} below 50%. Focus needed.
          </p>
        </div>
      )}

      {/* Tab bar */}
      <div className="flex gap-2">
        {[
          { id: 'subjects', label: 'Subjects', icon: BookOpen },
          { id: 'aps',      label: 'APS',      icon: Award },
          { id: 'chart',    label: 'Progress',  icon: BarChart2 },
        ].map(({ id, label, icon: Icon }) => (
          <button key={id} onClick={() => setActiveTab(id)}
            className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-bold transition-all ${activeTab === id ? 'bg-primary text-white shadow-md shadow-primary/20' : 'bg-surface-container text-stone-500'}`}>
            <Icon size={13} />{label}
          </button>
        ))}
      </div>

      {/* Subjects tab */}
      {activeTab === 'subjects' && (
        <div className="space-y-3">
          {subjects.length === 0 && (
            <div className="bg-surface-container rounded-2xl p-8 text-center">
              <p className="text-stone-400 text-sm">No subjects yet. Tap the edit icon to add.</p>
            </div>
          )}
          {subjectStats.map(({ name, marks: sm, stats }, i) => (
            <SubjectCard key={name} subjectName={name} marks={sm} colorIdx={i}
              onAddMark={handleAddMark}
              onDeleteMark={handleDeleteMark}
              onSimulate={setSimulateFor} />
          ))}
          {/* Grade Predictions section */}
          {marks.length >= 2 && (
            <div className="bg-surface-container rounded-2xl p-5 space-y-3 mt-2">
              <p className="text-[10px] font-bold uppercase tracking-widest text-stone-400">Grade Predictions</p>
              {subjectStats.filter(s => s.marks.length >= 1).map(({ name, stats }) => {
                const current = stats.weighted ?? stats.current
                if (current == null) return null
                const needed80 = stats.examAvg != null
                  ? ((0.8 - stats.testAvg * 0.4) / 0.6).toFixed(1)
                  : null
                return (
                  <div key={name} className="flex items-center gap-3">
                    <div className="flex-1">
                      <p className="text-xs font-bold text-on-bg">{name}</p>
                      {needed80 && parseFloat(needed80) <= 100 && parseFloat(needed80) >= 0 && (
                        <p className="text-[10px] text-stone-400 mt-0.5">
                          Need <span className="font-bold text-primary">{needed80}%</span> in exam for 80%+ weighted
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-1">
                      <span className="text-sm font-bold text-on-bg">{current.toFixed(1)}%</span>
                      {current >= 80 ? <TrendingUp size={13} className="text-green-600" /> : current < 50 ? <TrendingDown size={13} className="text-secondary" /> : null}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      )}

      {/* APS tab */}
      {activeTab === 'aps' && (
        <APSSummary subjectStats={subjectStats} />
      )}

      {/* Progress chart tab */}
      {activeTab === 'chart' && (
        <div className="space-y-4">
          <ProgressChart allMarks={marks} />
          {marks.length < 2 && (
            <div className="bg-surface-container rounded-2xl p-8 text-center">
              <BarChart2 size={24} className="text-stone-300 mx-auto mb-3" />
              <p className="text-stone-400 text-sm">Log at least 2 marks to see your progress chart.</p>
            </div>
          )}
          {/* Per-subject trend */}
          {subjectStats.filter(s => s.marks.length >= 2).map(({ name, marks: sm }, i) => {
            const sorted = [...sm].filter(m => m.date).sort((a, b) => a.date.localeCompare(b.date))
            if (sorted.length < 2) return null
            const first = sorted[0].percentage, last = sorted[sorted.length - 1].percentage
            const trend = last - first
            return (
              <div key={name} className="bg-white border border-outline/20 rounded-2xl px-4 py-3 flex items-center gap-3">
                <div className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: SUBJECT_COLORS[i % SUBJECT_COLORS.length] }} />
                <span className="flex-1 text-sm font-bold text-on-bg">{name}</span>
                <span className="text-xs text-stone-400">{first}% → {last}%</span>
                <div className={`flex items-center gap-1 text-xs font-bold ${trend >= 0 ? 'text-green-700' : 'text-secondary'}`}>
                  {trend >= 0 ? <TrendingUp size={13} /> : <TrendingDown size={13} />}
                  {trend >= 0 ? '+' : ''}{trend.toFixed(1)}%
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Modals */}
      {showAdd && (
        <AddMarkSheet
          subjects={addForSubject ? [addForSubject, ...subjects.filter(s => s !== addForSubject)] : subjects}
          onClose={() => { setShowAdd(false); setAddForSubject(null) }}
          onSave={handleSaveMark}
        />
      )}
      {showManage && (
        <ManageSubjectsSheet subjects={subjects} onClose={() => setShowManage(false)} onSave={handleSaveSubjects} />
      )}
      {simulateSub && (
        <SimulatorSheet
          subject={simulateFor}
          stats={simulateSub.stats}
          marks={simulateSub.marks}
          onClose={() => setSimulateFor(null)}
        />
      )}

      <div className="h-2" />
    </div>
  )
}
