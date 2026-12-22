// src/App.tsx — Sentinel IPR main app with routing
// Public routes: /login, /register
// Protected routes: /dashboard, /scan (new), /scans/:id (detail)
// Sabase pehle AuthProvider wrap karein taaki token har jagah available ho.

import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './contexts/AuthContext'
import { ProtectedRoute } from './components/ProtectedRoute'
import { Navbar } from './components/Navbar'
import { Login } from './pages/Login'
import { Register } from './pages/Register'
import { ChangePassword } from './pages/ChangePassword'
import Dashboard from './pages/Dashboard'
import ScanCreate from './pages/ScanCreate'
import ScanDetail from './pages/ScanDetail'
import { ShieldCheck, Code2, LayoutDashboard } from 'lucide-react'

// Redirect to dashboard if already logged in and tries to visit login/register
function GuestRoute({ element }: { element: React.ReactElement }) {
  const { isAuthenticated, isLoading } = useAuth()
  if (isLoading) return null
  if (isAuthenticated) return <Navigate to="/dashboard" replace />
  return element
}

// Landing page — unauthenticated users ke liye (resume / portfolio ke liye dikhta hai)
function Landing() {
  return (
    <div className="min-h-screen flex flex-col relative overflow-hidden">
      {/* Hero background glow */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[700px] h-[500px] bg-sentinel-600/20 rounded-full blur-[120px] pointer-events-none -z-10" />
      <div className="absolute top-20 right-0 w-[600px] h-[400px] bg-indigo-600/20 rounded-full blur-[100px] pointer-events-none -z-10" />

      <div className="relative z-10 flex flex-col justify-center py-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        {/* Badge */}
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/5 border border-white/10 backdrop-blur text-sentinel-300 text-xs font-medium mb-6 animate-fade-in">
          <span className="w-2 h-2 rounded-full bg-sentinel-400 animate-pulse-slow" />
          AI-Powered Code Review Platform
        </div>

        {/* Hero heading */}
        <h1 className="text-5xl md:text-7xl font-extrabold tracking-tight text-white mb-6 animate-fade-in page-slide-up">
          Review code like a{' '}
          <span className="text-gradient">security pro.</span>
        </h1>
        <p className="text-lg md:text-xl text-slate-300 mb-10 max-w-2xl animate-fade-in page-slide-up" style={{ animationDelay: '0.1s' }}>
          Automate static analysis, catch vulnerabilities early, and ship secure code with AI-powered reviews.
          Built for developers who care about quality.
        </p>

        {/* CTA buttons */}
        <div className="flex flex-col sm:flex-row gap-4 animate-fade-in page-slide-up" style={{ animationDelay: '0.2s' }}>
          <a href="/register" className="px-8 py-4 bg-gradient-to-r from-sentinel-600 to-indigo-600 hover:from-sentinel-500 hover:to-indigo-500 text-white text-lg font-semibold rounded-2xl shadow-lg shadow-purple-500/25 transition-all transform hover:-translate-y-1 hover:scale-[1.02] whitespace-nowrap">
            Get started free
          </a>
          <a href="/login" className="px-8 py-4 glass text-white text-lg font-semibold rounded-2xl border border-white/10 hover:bg-white/10 transition-all transform hover:-translate-y-1 whitespace-nowrap">
            Sign in
          </a>
        </div>

        {/* Stats row */}
        <div className="mt-16 flex flex-col sm:flex-row gap-8 justify-between items-start animate-fade-in page-slide-up" style={{ animationDelay: '0.3s' }}>
          <StatCard label="Languages Supported" value="12+" />
          <StatCard label="Security Rules" value="200+" />
          <StatCard label="Avg. Review Time" value="<2s" />
        </div>

        {/* Feature highlights */}
        <div className="mt-16 grid md:grid-cols-3 gap-6 animate-fade-in page-slide-up" style={{ animationDelay: '0.4s' }}>
          <FeatureIcon icon={<ShieldCheck className="h-5 w-5" />} title="AI-Powered Analysis" desc="Detect vulnerabilities, bugs, and code smells with intelligent static analysis." />
          <FeatureIcon icon={<Code2 className="h-5 w-5" />} title="Multi-Language" desc="Supports JavaScript, TypeScript, Python, Java, C++, C#, Go, Rust, HTML, CSS, and JSON." />
          <FeatureIcon icon={<LayoutDashboard className="h-5 w-5" />} title="Scan History" desc="Track all your code scans and quality scores in one intuitive dashboard." />
        </div>
      </div>

      {/* Decorative grid dots */}
      <div className="absolute inset-0 -z-10 opacity-10" style={{ backgroundImage: "radial-gradient(#6366f1 1px, transparent 1px)", backgroundSize: "32px 32px" }} />
    </div>
  )
}

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="glass px-6 py-4 rounded-2xl">
      <div className="text-2xl font-bold text-white">{value}</div>
      <div className="text-sm text-slate-400">{label}</div>
    </div>
  )
}

function FeatureIcon({ icon, title, desc }: { icon: React.ReactNode; title: string; desc: string }) {
  return (
    <div className="glass p-6 rounded-2xl hover:border-sentinel-500/50 transition-colors group">
      <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-sentinel-500/20 to-indigo-500/20 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
        {icon}
      </div>
      <h3 className="font-semibold text-white mb-2">{title}</h3>
      <p className="text-sm text-slate-400">{desc}</p>
    </div>
  )
}

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Navbar />
        <Routes>
          {/* Public landing */}
          <Route path="/" element={<Landing />} />

          {/* Public auth */}
          <Route path="/login" element={<GuestRoute element={<Login />} />} />
          <Route path="/register" element={<GuestRoute element={<Register />} />} />

          {/* Protected */}
          <Route element={<ProtectedRoute />}>
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/scan" element={<ScanCreate />} />
            <Route path="/scans/:id" element={<ScanDetail />} />
            <Route path="/change-password" element={<ChangePassword />} />
          </Route>

          {/* Catch-all */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  )
}

export default App
