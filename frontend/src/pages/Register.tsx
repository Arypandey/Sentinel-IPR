// src/pages/Register.tsx — User registration page (modern glassmorphism design)
// Naya user khata banata hai: username, email, password. Backend password ko bcrypt se hash karke save karta hai.

import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import type { RegisterInput } from '../types'
import { UserPlus, Mail, Lock, ArrowRight, ShieldCheck } from 'lucide-react'

export function Register() {
  const [form, setForm] = useState<RegisterInput>({ username: '', email: '', password: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const { register } = useAuth()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      // Context ki register() POST karti hai aur /login par redirect karti hai
      await register(form)
    } catch (err: any) {
      setError(err.response?.data?.error || 'Registration failed. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-950 px-4 py-8 relative overflow-hidden">
      {/* Background glow */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[500px] h-[400px] bg-sentinel-600/10 rounded-full blur-[100px] pointer-events-none -z-10" />

      <div className="relative z-10 w-full max-w-md glass rounded-3xl p-8 sm:p-10">
        <div className="text-center mb-10">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-br from-sentinel-500 to-indigo-600 mb-4 flex-shrink-0 mx-auto shadow-lg shadow-purple-500/25">
            <UserPlus className="h-7 w-7 text-white" />
          </div>
          <h2 className="text-3xl font-bold text-white tracking-tight">Create account</h2>
          <p className="text-slate-400 mt-3">Create an account to start using Sentinel IPR.</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">
              Username
            </label>
            <div className="relative">
              <UserPlus className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-500" />
              <input
                type="text"
                name="username"
                required
                minLength={3}
                autoComplete="username"
                className="w-full pl-10 pr-4 py-3.5 glass-input rounded-xl focus:ring-2 focus:ring-sentinel-500 focus:border-sentinel-500 transition-all"
                value={form.username}
                onChange={(e) => setForm({ ...form, username: e.target.value })}
                placeholder="devuser"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">
              Email address
            </label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-500" />
              <input
                type="email"
                name="email"
                required
                autoComplete="email"
                className="w-full pl-10 pr-4 py-3.5 glass-input rounded-xl focus:ring-2 focus:ring-sentinel-500 focus:border-sentinel-500 transition-all"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="you@example.com"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">
              Password
            </label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-500" />
              <input
                type="password"
                name="password"
                required
                minLength={6}
                autoComplete="new-password"
                className="w-full pl-10 pr-4 py-3.5 glass-input rounded-xl focus:ring-2 focus:ring-sentinel-500 focus:border-sentinel-500 transition-all"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder="••••••••"
              />
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Password must contain at least 6 characters.
            </p>
          </div>

          {error && (
            <div className="rounded-xl bg-red-900/20 p-4 text-sm text-red-400 border border-red-500/30 flex items-center gap-3">
              <ShieldCheck className="h-4 w-4 text-red-500" /> {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full flex items-center justify-center gap-2 px-4 py-4 bg-gradient-to-r from-sentinel-600 to-indigo-600 hover:from-sentinel-500 hover:to-indigo-500 text-white text-lg font-semibold rounded-xl shadow-lg shadow-purple-500/25 transition-all transform active:scale-[0.98] disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {loading ? (
              <>
                <ArrowRight className="h-5 w-5 animate-spin" /> Creating account...
              </>
            ) : (
              <>
                <ArrowRight className="h-5 w-5" /> Create account
              </>
            )}
          </button>
        </form>

        <p className="mt-8 text-center text-sm text-slate-400">
          Already have an account?{' '}
          <Link to="/login" className="text-sentinel-400 font-medium hover:text-sentinel-300 transition-colors">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  )
}
