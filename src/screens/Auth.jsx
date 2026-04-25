import { useState } from 'react'
import { supabase } from '../lib/supabase'

export default function Auth() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [mode, setMode] = useState('login') // 'login' | 'signup'
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')

  const handleSubmit = async () => {
    if (!email || !password) return setMessage('Please fill in all fields')
    setLoading(true)
    setMessage('')
    try {
      if (mode === 'signup') {
        const { error } = await supabase.auth.signUp({ email, password })
        if (error) throw error
        setMessage('Check your email to confirm your account!')
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password })
        if (error) throw error
      }
    } catch (e) {
      setMessage(e.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-surface flex items-center justify-center p-6">
      <div className="w-full max-w-sm space-y-8 animate-fade-in">
        {/* Logo */}
        <div className="text-center">
          <div className="w-16 h-16 bg-primary/10 rounded-3xl flex items-center justify-center mx-auto mb-4">
            <span className="text-3xl">✦</span>
          </div>
          <h1 className="text-3xl font-display font-bold text-on-bg">Sanctuary</h1>
          <p className="text-stone-500 mt-2">Your smart study engine</p>
        </div>

        <div className="space-y-4">
          <div>
            <label className="text-xs font-bold uppercase tracking-widest text-stone-400 block mb-1.5">Email</label>
            <input type="email" placeholder="you@school.com" value={email} onChange={e => setEmail(e.target.value)}
              className="w-full border border-outline rounded-xl px-4 py-3.5 text-on-bg font-medium placeholder-outline/70 focus:border-primary transition-colors bg-white"
              onKeyDown={e => e.key === 'Enter' && handleSubmit()} />
          </div>
          <div>
            <label className="text-xs font-bold uppercase tracking-widest text-stone-400 block mb-1.5">Password</label>
            <input type="password" placeholder="••••••••" value={password} onChange={e => setPassword(e.target.value)}
              className="w-full border border-outline rounded-xl px-4 py-3.5 text-on-bg font-medium placeholder-outline/70 focus:border-primary transition-colors bg-white"
              onKeyDown={e => e.key === 'Enter' && handleSubmit()} />
          </div>

          {message && (
            <p className={`text-sm font-medium ${message.includes('Check') ? 'text-green-600' : 'text-secondary'}`}>{message}</p>
          )}

          <button onClick={handleSubmit} disabled={loading}
            className="w-full bg-primary text-white py-4 rounded-2xl font-bold text-base active:scale-95 transition-transform disabled:opacity-70">
            {loading ? 'Loading...' : mode === 'login' ? 'Enter Sanctuary' : 'Create Account'}
          </button>

          <button onClick={() => { setMode(m => m === 'login' ? 'signup' : 'login'); setMessage('') }}
            className="w-full text-center text-stone-500 text-sm font-medium">
            {mode === 'login' ? "Don't have an account? Sign up" : 'Already have an account? Log in'}
          </button>
        </div>
      </div>
    </div>
  )
}
