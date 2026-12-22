// src/pages/Dashboard.tsx — Dashboard listing user's scans (modern design)
// Hinglish: authenticate user ke scans ki list dikhata hai, naya scan banaane ka option deta hai.

import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import api from '../api'
import type { Scan } from '../types'
import { Code2, Play, Trash2, RefreshCw, AlertTriangle, Layers, ShieldCheck, Link as LinkIcon } from 'lucide-react'

export default function Dashboard() {
  const { githubConnect } = useAuth()
  const [scans, setScans] = useState<Scan[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const navigate = useNavigate()
  const getScanId = (scan: Scan) => scan.id || scan._id || ''

  const fetchScans = async () => {
    setLoading(true)
    setError('')
    try {
      const res = await api.get<{ scans: Scan[] }>('/api/scans')
      setScans(res.data.scans)
    } catch (err: any) {
      setError(err.response?.data?.error || err.message || 'Failed to load scans')
      if (err.response?.status === 401) navigate('/login')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchScans()
  }, [])

  const handleCreateScan = () => navigate('/scan')

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this scan?')) return
    try {
      await api.delete(`/api/scans/${id}`)
      fetchScans()
    } catch (err: any) {
      setError(err.response?.data?.error || err.message || 'Delete failed')
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950">
        <div className="glass p-8 rounded-3xl max-w-sm w-full">
          <div className="flex items-center justify-center mb-4">
            <div className="w-10 h-10 border-4 border-sentinel-200 border-t-sentinel-500 rounded-full animate-spin" />
          </div>
          <p className="text-center text-slate-300 text-sm">Loading...</p>
        </div>
      </div>
    )
  }

  const totalScans = scans.length
  const avgQuality = scans.length > 0 ? Math.round(scans.reduce((sum, s) => sum + (s.qualityScore ?? 0), 0) / scans.length) : 0
  const highRisk = scans.filter((s) => (s.qualityScore ?? 0) < 50).length

  return (
    <div className="min-h-screen bg-slate-950 pt-24 pb-8 px-4 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="max-w-7xl mx-auto mb-8">
        <div className="glass rounded-3xl p-6 sm:p-8 border border-white/5">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-2.5 mb-3">
                <div className="w-8 h-8 rounded-xl bg-sentinel-500/20 flex items-center justify-center text-sentinel-400">
                  <Code2 className="h-5 w-5" />
                </div>
                <h1 className="text-2xl font-bold text-white tracking-tight">Dashboard</h1>
              </div>
              <p className="text-slate-400 text-sm leading-relaxed">
                View all of your code scans here. Use the button below to create a new scan.
              </p>
            </div>
            <button
              onClick={handleCreateScan}
              className="flex items-center gap-2 px-5 py-3 bg-gradient-to-r from-sentinel-600 to-indigo-600 hover:from-sentinel-500 hover:to-indigo-500 text-white text-sm font-semibold rounded-xl shadow-lg shadow-purple-500/25 transition-all transform hover:-translate-y-0.5 active:scale-[0.98] whitespace-nowrap"
            >
              <Code2 className="h-5 w-5" /> New Scan
            </button>
            <button
              onClick={async () => {
                try {
                  const { authorizeUrl } = await githubConnect()
                  window.location.href = authorizeUrl
                } catch (err) {
                  alert('GitHub connect failed. Please try again.')
                }
              }}
              className="flex items-center gap-2 px-5 py-3 bg-amber-900/20 hover:bg-amber-900/40 text-amber-400 text-sm font-medium rounded-xl border border-amber-500/30 transition-all hover:-translate-y-0.5 whitespace-nowrap"
            >
              <LinkIcon className="h-5 w-5" /> Connect GitHub
            </button>
          </div>
        </div>
      </div>

      {/* Stats cards */}
      <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <StatCard
          icon={<Layers className="h-6 w-6" />}
          title="Total Scans"
          value={totalScans}
          color="text-sentinel-400"
          gradient="from-sentinel-500/10 to-sentinel-500/20"
        />
        <StatCard
          icon={<ShieldCheck className="h-6 w-6" />}
          title="Avg. Quality Score"
          value={`${avgQuality}%`}
          subtitle="Across all scans"
          color="text-indigo-400"
          gradient="from-indigo-500/10 to-indigo-500/20"
        />
        <StatCard
          icon={<AlertTriangle className="h-6 w-6" />}
          title="High Risk Scans"
          value={highRisk}
          subtitle="Needs attention"
          color="text-red-400"
          gradient="from-red-500/10 to-red-500/20"
        />
      </div>

      {/* Error */}
      {error && (
        <div className="max-w-7xl mx-auto mb-6 rounded-xl bg-red-900/20 p-4 text-sm text-red-400 border border-red-500/30 flex items-center gap-3">
          <AlertTriangle className="h-4 w-4 flex-shrink-0" /> {error}
        </div>
      )}

      {/* Scans list */}
      <div className="max-w-7xl mx-auto">
        {scans.length === 0 ? (
          <div className="glass rounded-3xl p-12 text-center border border-white/5">
            <div className="w-16 h-16 rounded-full bg-slate-800 flex items-center justify-center mx-auto mb-4 text-slate-500">
              <Play className="h-8 w-8" />
            </div>
            <h3 className="text-lg font-medium text-white">No scans yet</h3>
            <p className="text-slate-400 mt-2">
              You do not have any scans yet. Submit your first code sample to receive a review.
            </p>
            <button
              onClick={handleCreateScan}
              className="mt-6 inline-flex items-center gap-2 px-5 py-3 bg-gradient-to-r from-sentinel-600 to-indigo-600 text-white text-sm font-semibold rounded-xl shadow-lg shadow-purple-500/25 transition-all transform hover:-translate-y-0.5"
            >
              <Code2 className="h-4 w-4" /> Create your first scan
            </button>
          </div>
        ) : (
          <div className="glass rounded-3xl overflow-hidden border border-white/5">
            <table className="w-full text-left">
              <thead>
                <tr className="bg-slate-900/50 border-b border-white/5">
                  <th className="px-6 py-4 text-xs font-medium text-slate-400 uppercase tracking-wider">Title</th>
                  <th className="px-6 py-4 text-xs font-medium text-slate-400 uppercase tracking-wider">Language</th>
                  <th className="px-6 py-4 text-xs font-medium text-slate-400 uppercase tracking-wider">Quality Score</th>
                  <th className="px-6 py-4 text-xs font-medium text-slate-400 uppercase tracking-wider">Status</th>
                  <th className="px-6 py-4 text-xs font-medium text-slate-400 uppercase tracking-wider text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {scans.map((scan) => (
                  <tr key={getScanId(scan)} className="hover:bg-white/5 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-sentinel-100/20 flex items-center justify-center text-sentinel-300 text-xs font-bold">
                          {scan.title.charAt(0).toUpperCase()}
                        </div>
                        <Link
                          to={`/scans/${getScanId(scan)}`}
                          className="font-medium text-slate-200 hover:text-sentinel-400 transition-colors"
                        >
                          {scan.title}
                        </Link>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-slate-800 text-slate-300 border border-slate-700">
                        {scan.language}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                        (scan.qualityScore ?? 0) >= 80
                          ? 'bg-green-900/30 text-green-400 border border-green-500/30'
                          : (scan.qualityScore ?? 0) >= 50
                          ? 'bg-yellow-900/30 text-yellow-400 border border-yellow-500/30'
                          : 'bg-red-900/30 text-red-400 border border-red-500/30'
                      }`}>
                        {scan.qualityScore ?? '—'}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${
                        scan.status === 'completed'
                          ? 'bg-slate-800 text-green-400 border border-green-500/30'
                          : scan.status === 'failed'
                          ? 'bg-red-900/20 text-red-400 border border-red-500/30'
                          : 'bg-slate-800 text-yellow-400 border border-yellow-500/30'
                      }`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${
                          scan.status === 'completed'
                            ? 'bg-green-400'
                            : scan.status === 'failed'
                            ? 'bg-red-400'
                            : 'bg-yellow-400'
                        }`} />
                        {scan.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <Link
                        to={`/scans/${getScanId(scan)}`}
                        className="text-sm font-medium text-slate-400 hover:text-sentinel-400 transition-colors mr-4"
                      >
                        View details
                      </Link>
                      <button
                        onClick={() => handleDelete(getScanId(scan))}
                        className="text-sm text-red-400 hover:text-red-300 transition-colors"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="max-w-7xl mx-auto mt-8 flex items-center gap-2 text-sm font-medium text-sentinel-400 hover:text-sentinel-300 transition-colors cursor-pointer" onClick={fetchScans}>
        <RefreshCw className="h-4 w-4" /> Refresh scans
      </div>
    </div>
  )
}

function StatCard({ icon, title, value, color, gradient, subtitle }: { icon: React.ReactNode; title: string; value: string | number; color: string; gradient: string; subtitle?: string }) {
  return (
    <div className={`glass rounded-2xl p-6 border border-white/5 ${gradient}`}>
      <div className="flex items-center justify-between mb-4">
        <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center text-slate-300">
          {icon}
        </div>
        <div className="w-8 h-8 rounded-full bg-white/5 flex items-center justify-center text-slate-400">
          <div className="w-2 h-2 rounded-full bg-slate-500" />
        </div>
      </div>
      <div className="text-2xl font-bold text-white">{value}</div>
      <div className={`text-sm ${color} font-medium`}>{title}</div>
      {subtitle && <div className="text-xs text-slate-500 mt-1">{subtitle}</div>}
    </div>
  )
}
