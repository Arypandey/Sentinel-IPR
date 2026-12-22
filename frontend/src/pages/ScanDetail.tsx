// src/pages/ScanDetail.tsx — View a single scan + its review issues (modern design)
// Hinglish: scan ka code, quality score, aur issues ki list dikhata hai.

import { useCallback, useEffect, useState } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import api from '../api'
import type { Scan, Review } from '../types'
import { AlertCircle, CheckCircle, ArrowLeft, Layers, Info, ShieldCheck, Edit3 } from 'lucide-react'

const SEVERITY_CONFIG: Record<string, { color: string; bg: string; border: string; dot: string }> = {
  critical: { color: 'text-red-400', bg: 'bg-red-900/20', border: 'border-red-500/30', dot: '#ef4444' },
  high: { color: 'text-orange-400', bg: 'bg-orange-900/20', border: 'border-orange-500/30', dot: '#f97316' },
  medium: { color: 'text-yellow-400', bg: 'bg-yellow-900/20', border: 'border-yellow-500/30', dot: '#eab308' },
  low: { color: 'text-blue-400', bg: 'bg-blue-900/20', border: 'border-blue-500/30', dot: '#3b82f6' },
}

export default function ScanDetail() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [scan, setScan] = useState<Scan | null>(null)
  const [review, setReview] = useState<Review | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const fetchScan = useCallback(async (showLoading = true) => {
    if (!id) return
    if (showLoading) setLoading(true)
    setError('')
    try {
      const res = await api.get<{ scan: Scan; review: Review }>(`/api/scans/${id}`)
      setScan(res.data.scan)
      setReview(res.data.review)
    } catch (err: any) {
      setError(err.response?.data?.error || err.message || 'Failed to load scan')
      if (err.response?.status === 401) navigate('/login')
      else if (err.response?.status === 404) navigate('/dashboard')
    } finally {
      if (showLoading) setLoading(false)
    }
  }, [id, navigate])

  useEffect(() => {
    void fetchScan()
  }, [fetchScan])

  useEffect(() => {
    if (scan?.status !== 'pending') return

    const intervalId = window.setInterval(() => {
      void fetchScan(false)
    }, 2000)

    return () => window.clearInterval(intervalId)
  }, [fetchScan, scan?.status])

  const handleBack = () => navigate('/dashboard')

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950">
        <div className="glass p-8 rounded-3xl max-w-sm w-full">
          <div className="flex items-center justify-center mb-4">
            <div className="w-10 h-10 border-4 border-sentinel-200 border-t-sentinel-500 rounded-full animate-spin" />
          </div>
          <p className="text-center text-slate-300 text-sm">Loading scan...</p>
        </div>
      </div>
    )
  }

  if (error || !scan) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950 px-4">
        <div className="glass rounded-2xl p-8 text-center max-w-md">
          <AlertCircle className="mx-auto h-12 w-12 text-red-500 mb-4" />
          <h2 className="text-xl font-bold text-white mb-2">{error || 'Scan not found'}</h2>
          <button
            onClick={handleBack}
            className="px-5 py-2.5 bg-gradient-to-r from-sentinel-600 to-indigo-600 text-white text-sm font-semibold rounded-xl shadow-lg shadow-purple-500/25 transition-all hover:-translate-y-0.5"
          >
            Back to Dashboard
          </button>
        </div>
      </div>
    )
  }

  const issues = review?.issues ?? []
  const qualityScore = review?.qualityScore ?? scan.qualityScore ?? 0
  const severityCounts = issues.reduce<Record<string, number>>((acc, issue) => {
    acc[issue.severity] = (acc[issue.severity] || 0) + 1
    return acc
  }, {})

  return (
    <div className="min-h-screen bg-slate-950 py-8 px-4 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="max-w-5xl mx-auto mb-8">
        <div className="flex items-center justify-between">
          <div>
            <Link to="/dashboard" className="inline-flex items-center gap-2 text-sm font-medium text-slate-400 hover:text-sentinel-400 transition-colors mb-4">
              <ArrowLeft className="h-4 w-4" /> Back to Dashboard
            </Link>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-sentinel-100/20 flex items-center justify-center text-sentinel-400 text-xs font-bold">
                {scan.title.charAt(0).toUpperCase()}
              </div>
              <div>
                <h1 className="text-2xl font-bold text-white tracking-tight">{scan.title}</h1>
                <p className="text-slate-400 text-sm">
                  Language: {scan.language} &bull; Status: {scan.status}
                </p>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-bold border ${qualityScore >= 80 ? 'border-green-500/30 text-green-400' : qualityScore >= 50 ? 'border-yellow-500/30 text-yellow-400' : 'border-red-500/30 text-red-400'}`}>
              Quality Score: {qualityScore}
            </span>
          </div>
        </div>
      </div>

      {/* Score + counts row */}
      <div className="max-w-5xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <MetricCard label="Quality Score" value={qualityScore} icon={<ShieldCheck className="h-5 w-5" />} color="text-sentinel-400" />
        <MetricCard label="Total Issues" value={issues.length} icon={<AlertCircle className="h-5 w-5" />} color="text-red-400" />
        <MetricCard label="Summary" value={review?.summary || 'No summary'} icon={<Layers className="h-5 w-5" />} color="text-indigo-400" isText />
      </div>

      {/* Issues section */}
      <div className="max-w-5xl mx-auto space-y-8">
        <div className="glass rounded-2xl overflow-hidden border border-white/5">
          <div className="px-6 py-4 border-b border-white/5 flex items-center justify-between">
            <h2 className="text-lg font-bold text-white">
              {issues.length} Issue{issues.length !== 1 ? 's' : ''} Found
            </h2>
            <div className="flex gap-2">
              {Object.entries(severityCounts).map(([sev, count]) => (
                <span key={sev} className={`inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-medium ${SEVERITY_CONFIG[sev]?.color ?? 'text-slate-500'} ${SEVERITY_CONFIG[sev]?.bg ?? 'bg-slate-800'}`}>
                  <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: SEVERITY_CONFIG[sev]?.dot ?? '#94a3b8' }} />
                  {sev} {count}
                </span>
              ))}
            </div>
          </div>

          {scan.status === 'pending' ? (
            <div className="px-6 py-12 text-center">
              <p className="text-slate-300">Analysis is still running. This page will update automatically.</p>
            </div>
          ) : scan.status === 'failed' ? (
            <div className="px-6 py-12 text-center">
              <AlertCircle className="mx-auto h-12 w-12 text-red-500 mb-4" />
              <h3 className="text-lg font-medium text-white">Analysis failed</h3>
              <p className="text-slate-400">Please try creating the scan again.</p>
            </div>
          ) : issues.length === 0 ? (
            <div className="px-6 py-12 text-center">
              <CheckCircle className="mx-auto h-12 w-12 text-green-500 mb-4" />
              <h3 className="text-lg font-medium text-white">No issues found!</h3>
              <p className="text-slate-400">Code looks clean. Great job!</p>
            </div>
          ) : (
            <div className="divide-y divide-white/5">
              {issues.map((issue, idx) => (
                <div key={issue.id ?? idx} className="px-6 py-5">
                  <div className="flex items-start gap-3 mb-2">
                    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-bold ${SEVERITY_CONFIG[issue.severity as keyof typeof SEVERITY_CONFIG]?.color ?? 'text-slate-500'} ${SEVERITY_CONFIG[issue.severity as keyof typeof SEVERITY_CONFIG]?.bg ?? 'bg-slate-800'}`}>
                      {issue.severity}
                    </span>
                    <span className={`ml-auto text-xs font-medium text-slate-500 bg-slate-800 px-2 py-0.5 rounded border border-slate-700`}>
                      Line {issue.line ?? '—'}
                    </span>
                  </div>
                  <h3 className="text-base font-semibold text-white mb-1">{issue.title}</h3>
                  <p className="text-sm text-slate-300 mb-3">{issue.description}</p>
                  <div className="flex items-center gap-3 text-xs mb-3">
                    <span className="font-medium text-slate-400 capitalize">{issue.type}</span>
                    <span className="w-px h-3 bg-slate-700" />
                    <span className="text-slate-500">{issue.severity}</span>
                  </div>
                  {issue.suggestion && (
                    <div className="mt-2 pt-2 border-t border-white/5 bg-slate-900/50 rounded-lg p-3">
                      <div className="flex items-start gap-2 mb-1">
                        <Info className="h-3 w-3 text-slate-400 mt-0.5" />
                        <span className="text-xs font-medium text-slate-400">Suggestion:</span>
                      </div>
                      <p className="text-sm text-slate-300">{issue.suggestion}</p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* AI Explanation */}
        {review?.aiExplanation && (
          <div className="glass rounded-2xl p-6 border border-white/5">
            <div className="flex items-start gap-3 mb-3">
              <Layers className="h-5 w-5 text-sentinel-400 mt-0.5" />
              <h3 className="font-semibold text-white">AI Explanation</h3>
            </div>
            <p className="text-slate-300 leading-relaxed whitespace-pre-wrap">{review.aiExplanation}</p>
          </div>
        )}

        {/* AI Fix Suggestions */}
        {review?.aiFixSuggestions?.length && (
          <div className="glass rounded-2xl p-6 border border-white/5">
            <div className="flex items-start gap-3 mb-3">
              <Edit3 className="h-5 w-5 text-sentinel-400 mt-0.5" />
              <h3 className="font-semibold text-white">AI Fix Suggestions</h3>
            </div>
            <div className="space-y-3">
              {review.aiFixSuggestions.map((suggestion, idx) => (
                <div key={idx} className="bg-slate-900/50 rounded-lg p-4 border border-white/5">
                  <div className="flex items-start gap-2 mb-1">
                    <span className="text-slate-400 text-xs font-bold">Fix {idx + 1}</span>
                    <span className="ml-auto text-xs text-slate-500 bg-slate-800 px-2 py-0.5 rounded">Suggestion</span>
                  </div>
                  <p className="text-sm text-slate-300 leading-relaxed whitespace-pre-wrap">{suggestion}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

function MetricCard({ label, value, icon, color, isText }: { label: string; value: string | number; icon: React.ReactNode; color: string; isText?: boolean }) {
  return (
    <div className="glass rounded-2xl p-6 border border-white/5">
      <div className="flex items-center gap-3 mb-3">
        <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center text-slate-300">
          {icon}
        </div>
        <h3 className="text-sm font-medium text-white">{label}</h3>
      </div>
      <div className={`text-2xl font-bold ${color}`}>{isText ? value : value}</div>
    </div>
  )
}
