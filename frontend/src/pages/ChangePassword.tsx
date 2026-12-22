import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import type { ChangePasswordInput } from '../types'
import { ArrowLeft, KeyRound, Lock, Mail, ShieldCheck } from 'lucide-react'

export function ChangePassword() {
  const { user, changePassword } = useAuth()
  const [form, setForm] = useState<ChangePasswordInput>({
    email: user?.email ?? '',
    currentPassword: '',
    newPassword: '',
  })
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    setError('')
    setSuccess('')
    setLoading(true)

    try {
      await changePassword(form)
      setForm({ ...form, currentPassword: '', newPassword: '' })
      setSuccess('Password successfully changed.')
    } catch (err: any) {
      setError(err.response?.data?.error || 'Password change failed. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-950 px-4 py-8 relative overflow-hidden">
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[500px] h-[400px] bg-sentinel-600/10 rounded-full blur-[100px] pointer-events-none -z-10" />

      <div className="relative z-10 w-full max-w-md glass rounded-3xl p-8 sm:p-10">
        <Link to="/dashboard" className="inline-flex items-center gap-2 text-sm text-slate-400 hover:text-white mb-6">
          <ArrowLeft className="h-4 w-4" /> Back to dashboard
        </Link>

        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-br from-sentinel-500 to-indigo-600 mb-4 shadow-lg shadow-purple-500/25">
            <KeyRound className="h-7 w-7 text-white" />
          </div>
          <h1 className="text-2xl font-bold text-white">Change password</h1>
          <p className="text-slate-400 mt-2">Confirm your account details to set a new password.</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label htmlFor="email" className="block text-sm font-medium text-slate-300 mb-2">Email address</label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-500" />
              <input
                id="email"
                type="email"
                required
                autoComplete="email"
                className="w-full pl-10 pr-4 py-3 glass-input rounded-xl focus:ring-2 focus:ring-sentinel-500"
                value={form.email}
                onChange={(event) => setForm({ ...form, email: event.target.value })}
              />
            </div>
          </div>

          <div>
            <label htmlFor="currentPassword" className="block text-sm font-medium text-slate-300 mb-2">Current password</label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-500" />
              <input
                id="currentPassword"
                type="password"
                required
                autoComplete="current-password"
                className="w-full pl-10 pr-4 py-3 glass-input rounded-xl focus:ring-2 focus:ring-sentinel-500"
                value={form.currentPassword}
                onChange={(event) => setForm({ ...form, currentPassword: event.target.value })}
              />
            </div>
          </div>

          <div>
            <label htmlFor="newPassword" className="block text-sm font-medium text-slate-300 mb-2">New password</label>
            <div className="relative">
              <ShieldCheck className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-500" />
              <input
                id="newPassword"
                type="password"
                required
                minLength={6}
                autoComplete="new-password"
                className="w-full pl-10 pr-4 py-3 glass-input rounded-xl focus:ring-2 focus:ring-sentinel-500"
                value={form.newPassword}
                onChange={(event) => setForm({ ...form, newPassword: event.target.value })}
              />
            </div>
          </div>

          {error && (
            <div role="alert" className="rounded-xl bg-red-900/20 p-4 text-sm text-red-400 border border-red-500/30">
              {error}
            </div>
          )}
          {success && (
            <div role="status" className="rounded-xl bg-green-900/20 p-4 text-sm text-green-400 border border-green-500/30">
              {success}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full flex items-center justify-center gap-2 px-4 py-4 bg-gradient-to-r from-sentinel-600 to-indigo-600 hover:from-sentinel-500 hover:to-indigo-500 text-white font-semibold rounded-xl shadow-lg shadow-purple-500/25 disabled:opacity-60 disabled:cursor-not-allowed"
          >
            <KeyRound className="h-5 w-5" />
            {loading ? 'Updating password...' : 'Change password'}
          </button>
        </form>
      </div>
    </div>
  )
}
