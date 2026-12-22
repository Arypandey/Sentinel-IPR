// src/pages/ScanCreate.tsx — Code submission form (modern design)
// Hinglish: user code likhta hai (Monaco editor ya textarea fallback), language select karta hai,
// aur submit karta hai scan ke liye. Non-code input ko client-side pehle detect karke warning dikhata hai.

import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Link } from 'react-router-dom'
import api from '../api'
import type { ScanCreateInput } from '../types'
import { MonacoEditor } from '../components/MonacoEditor'
import {
  Code2,
  Play,
  AlertCircle,
  FileCode,
  AlertTriangle,
  Info,
} from 'lucide-react'

const LANGUAGES: { value: string; label: string }[] = [
  { value: 'javascript', label: 'JavaScript' },
  { value: 'typescript', label: 'TypeScript' },
  { value: 'python', label: 'Python' },
  { value: 'java', label: 'Java' },
  { value: 'cpp', label: 'C++' },
  { value: 'csharp', label: 'C#' },
  { value: 'go', label: 'Go' },
  { value: 'rust', label: 'Rust' },
  { value: 'html', label: 'HTML' },
  { value: 'css', label: 'CSS' },
  { value: 'json', label: 'JSON' },
]

const JAVASCRIPT_EXAMPLE = `function getUserProfile(user) {
  if (!user) {
    return null;
  }

  const profile = {
    name: user.name,
    role: user.role,
  };

  console.log(profile);
  return profile;
}`

/**
 * Client-side heuristic mirroring backend analyzeCode()'s isLikelyCode().
 * Returns true if the input looks like code (so it will be scanned),
 * false if it looks like plain text / non-code.
 */
function isLikelyCode(code: string): boolean {
  if (!code || !code.trim()) return false
  const trimmed = code.trim()
  const patterns = [
    /\b(const|let|var|function|class|if|else|for|while|return|import|export|def|print|console\.log|document|window|public|private|void|int|string|bool|include|using|namespace|package|func|println|puts|echo)\b/,
    /[{}(;[\])]/,
    /=>/,
    /==|!=/,
    /\/\/|\/\*|\*\/|# /,
    /<[a-z][\s>]/,
  ]
  return patterns.some((p) => p.test(trimmed))
}

export default function ScanCreate() {
  const navigate = useNavigate()
  const [form, setForm] = useState<ScanCreateInput>({
    title: '',
    language: 'javascript',
    code: '',
  })
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  // Non-code detection: true when user typed something that isn't recognized as code.
  const [nonCode, setNonCode] = useState(false)

  const handleChange = (field: keyof ScanCreateInput, value: string) => {
    setForm({ ...form, [field]: value })
    // Re-evaluate non-code whenever the code changes.
    if (field === 'code') {
      setNonCode(value.trim().length > 0 && !isLikelyCode(value))
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    if (!form.code.trim()) {
      setError('Code is required')
      return
    }
    setSubmitting(true)
    try {
      const payload = {
        ...form,
        title: form.title.trim() || 'Untitled Scan',
      }
      const res = await api.post<{ scan: { id: string }; jobId: string }>('/api/scans', payload)
      navigate(`/scans/${res.data.scan.id}`)
    } catch (err: any) {
      setError(err.response?.data?.error || err.message || 'Scan creation failed')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen bg-slate-950">
      {/* Top nav */}
      <nav className="bg-slate-900/80 border-b border-white/5 backdrop-blur sticky top-0 z-20">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <LinkBack />
            <div className="flex items-center gap-3">
              <button
                onClick={() => navigate('/dashboard')}
                className="flex items-center gap-2 px-3 py-2 text-sm font-medium text-slate-400 bg-slate-800 rounded-lg hover:bg-slate-700 hover:text-white transition-all"
              >
                <FileCode className="h-4 w-4" /> All Scans
              </button>
            </div>
          </div>
        </div>
      </nav>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-sentinel-500 to-indigo-600 flex items-center justify-center text-white shadow-lg shadow-purple-500/25">
              <Code2 className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-white tracking-tight">New Code Scan</h1>
              <p className="text-slate-400 mt-1">
                Write or paste your code, select a language, and submit it. The AI-powered review
                will identify issues and generate a quality score for your code.
              </p>
            </div>
          </div>
        </div>

        {error && (
          <div className="mb-6 p-4 rounded-xl bg-red-900/20 text-red-400 text-sm flex items-center gap-3 border border-red-500/30">
            <AlertCircle className="h-4 w-4 flex-shrink-0" /> {error}
          </div>
        )}

        {/* Non-code warning banner — shown when user typed non-code */}
        {nonCode && (
          <div className="mb-6 p-4 rounded-xl bg-amber-900/20 text-amber-400 text-sm flex items-start gap-3 border border-amber-500/30">
            <AlertTriangle className="h-4 w-4 flex-shrink-0 mt-0.5" />
            <div>
              <h3 className="font-semibold text-amber-300 mb-1">
                This does not look like code (non-code input)
              </h3>
              <p className="text-amber-200 text-sm leading-relaxed">
                The entered text appears to be plain text rather than valid code. The scanner can only
                analyze valid code. If submitted, no issues may be found and the quality score may remain
                100. Please paste valid JavaScript, Python, Java, or other supported code.
              </p>
            </div>
          </div>
        )}

        <div className="glass rounded-2xl p-6 sm:p-8 border border-white/5">
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Title */}
            <div className="space-y-2">
              <label className="block text-sm font-medium text-slate-300">
                Scan Title
              </label>
              <input
                type="text"
                className="w-full pl-3 pr-9 py-2.5 glass-input rounded-xl focus:ring-2 focus:ring-sentinel-500 focus:border-sentinel-500 transition-all"
                placeholder="e.g. Login API endpoint"
                value={form.title}
                onChange={(e) => handleChange('title', e.target.value)}
              />
              <p className="text-xs text-slate-500 mt-1">
                Optional — default is "Untitled Scan"
              </p>
            </div>

            {/* Language */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="block text-sm font-medium text-slate-300">
                  Language
                </label>
                <span className="text-xs text-slate-500">
                  Auto-detects code vs plain text
                </span>
              </div>
              <div className="relative">
                <select
                  className="w-full pl-3 pr-10 py-2.5 glass-input rounded-xl focus:ring-2 focus:ring-sentinel-500 focus:border-sentinel-500 transition-all appearance-none cursor-pointer"
                  value={form.language}
                  onChange={(e) => handleChange('language', e.target.value as any)}
                >
                  {LANGUAGES.map((lang) => (
                    <option key={lang.value} value={lang.value}>
                      {lang.label}
                    </option>
                  ))}
                </select>
                <div className="pointer-events-none absolute inset-y-0 right-3 flex items-center px-3 text-slate-500">
                  <Code2 className="h-4 w-4" />
                </div>
              </div>
            </div>

            {/* Code editor */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="block text-sm font-medium text-slate-300">
                  Code
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setForm({
                      title: form.title,
                      language: 'javascript',
                      code: JAVASCRIPT_EXAMPLE,
                    })
                    setNonCode(false)
                    setError('')
                  }}
                  className="text-xs font-medium text-sentinel-400 hover:text-sentinel-300 transition-colors"
                >
                  Load JavaScript example
                </button>
              </div>
              <div
                className={`glass-input border rounded-xl p-1 focus-within:border-sentinel-500/50 transition-all min-h-[420px] ${nonCode ? 'border-amber-500/40 focus-within:border-amber-500/60' : ''}`}
              >
                <MonacoEditor
                  value={form.code}
                  language={form.language as any}
                  onChange={(val) => handleChange('code', val)}
                  height="420px"
                />
              </div>
            </div>

            {/* Submit */}
            <div className="pt-2">
              <button
                type="submit"
                disabled={submitting}
                className="w-full flex items-center justify-center gap-2 px-4 py-4 bg-gradient-to-r from-sentinel-600 to-indigo-600 hover:from-sentinel-500 hover:to-indigo-500 text-white text-lg font-semibold rounded-xl shadow-lg shadow-purple-500/25 transition-all transform active:scale-[0.98] disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {submitting ? (
                  <>
                    <svg className="animate-spin h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>
                    Scanning…
                  </>
                ) : (
                  <>
                    <Play className="h-5 w-5" /> Scan Code
                  </>
                )}
              </button>
              <p className="text-xs text-slate-500 mt-3 text-center">
                Plain text will not be scanned. Only valid code will be analyzed.
              </p>
            </div>
          </form>
        </div>

        {/* Info card */}
        <div className="mt-8 glass rounded-2xl p-6 sm:p-8 border border-white/5">
          <div className="flex items-start gap-3">
            <Info className="h-5 w-5 text-sentinel-400 mt-0.5 flex-shrink-0" />
            <div>
              <h3 className="font-semibold text-white mb-1">How does scanning work?</h3>
              <p className="text-sm text-slate-400 leading-relaxed">
                We check your code with static analysis for security issues, bugs, performance problems,
                and a quality score. JavaScript and Python syntax errors are also checked; the code is never
                executed. Plain text or non-code input is not scanned and may receive a quality score of 100
                with no issues.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

function LinkBack() {
  return (
    <Link to="/" className="flex items-center gap-2 cursor-pointer">
      <div className="inline-flex items-center justify-center h-8 w-8 rounded-xl bg-gradient-to-br from-sentinel-500 to-indigo-600 text-white">
        <Code2 className="h-5 w-5" />
      </div>
      <span className="font-bold text-xl tracking-tight text-white">Sentinel IPR</span>
    </Link>
  )
}
