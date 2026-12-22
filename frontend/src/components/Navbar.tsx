// src/components/Navbar.tsx — Top navigation bar (modern glassmorphism design)
// Hinglish: navigation component jo login/logout aur links handle karta hai.

import React from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { ShieldCheck, Code2, LayoutDashboard, LogIn, UserPlus, LogOut, Menu, X, KeyRound } from 'lucide-react'

export function Navbar() {
  const { user, isAuthenticated, logout, isLoading } = useAuth()
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false)

  if (isLoading) return null

  return (
    <>
      <nav className="fixed top-0 left-0 right-0 z-50 glass border-b border-white/5">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <Link to="/" className="flex items-center gap-3 group" aria-label="Home">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-sentinel-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-purple-500/25 group-hover:scale-105 transition-transform">
                <ShieldCheck className="h-5 w-5 text-white" />
              </div>
              <div>
                <div className="font-bold text-xl tracking-tight text-white">Sentinel IPR</div>
                <div className="text-xs text-sentinel-200 tracking-wider font-medium uppercase">AI Code Review</div>
              </div>
            </Link>

            <div className="hidden md:flex items-center gap-6">
              <NavLinkItem to="/dashboard" label="Dashboard" icon={<LayoutDashboard className="h-5 w-5" />} />
              <NavLinkItem to="/scan" label="New Scan" icon={<Code2 className="h-5 w-5" />} />
              {isAuthenticated && <NavLinkItem to="/change-password" label="Change Password" icon={<KeyRound className="h-5 w-5" />} />}
            </div>

            <div className="flex items-center gap-3">
              {!isAuthenticated ? (
                <>
                  <NavLinkItem to="/login" label="Sign in" icon={<LogIn className="mr-2 h-4 w-4" />} />
                  <a
                    href="/register"
                    className="px-5 py-2.5 bg-gradient-to-r from-sentinel-600 to-indigo-600 hover:from-sentinel-500 hover:to-indigo-500 text-white text-sm font-medium rounded-xl transition-all shadow-lg shadow-purple-500/20 hover:shadow-purple-500/40 transform hover:-translate-y-0.5 whitespace-nowrap"
                  >
                    <UserPlus className="mr-2 h-4 w-4" /> Register
                  </a>
                </>
              ) : (
                <button
                  onClick={logout}
                  className="flex items-center gap-2 px-4 py-2.5 bg-red-900/20 hover:bg-red-900/40 text-red-400 text-sm font-medium rounded-xl border border-red-500/30 transition-all hover:-translate-y-0.5"
                >
                  <LogOut className="h-4 w-4" /> Sign out ({user?.username})
                </button>
              )}
              <button
                className="md:hidden text-slate-300 hover:text-white"
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                aria-label="Toggle menu"
              >
                {mobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
              </button>
            </div>
          </div>
        </div>
      </nav>

      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/90 backdrop-blur-sm"
          onClick={() => setMobileMenuOpen(false)}
        >
          <div className="absolute top-0 right-0 p-4">
            <button
              className="text-slate-400 hover:text-white"
              onClick={() => setMobileMenuOpen(false)}
              aria-label="Close menu"
            >
              <X className="h-6 w-6" />
            </button>
          </div>
          <div className="px-6 pt-6 pb-10 space-y-4">
            <NavLinkItem to="/dashboard" label="Dashboard" icon={<LayoutDashboard className="h-5 w-5" />} />
            <NavLinkItem to="/scan" label="New Scan" icon={<Code2 className="h-5 w-5" />} />
            {isAuthenticated && <NavLinkItem to="/change-password" label="Change Password" icon={<KeyRound className="h-5 w-5" />} />}
            {!isAuthenticated && (
              <>
                <NavLinkItem to="/login" label="Sign in" icon={<LogIn className="mr-2 h-4 w-4" />} />
                <a
                  href="/register"
                  className="block px-5 py-2.5 bg-gradient-to-r from-sentinel-600 to-indigo-600 text-white text-sm font-medium rounded-xl text-center transition-all"
                >
                  Register
                </a>
              </>
            )}
            {isAuthenticated && (
              <button
                onClick={logout}
                className="w-full text-left px-5 py-3 bg-red-900/20 hover:bg-red-900/40 text-red-400 text-sm font-medium rounded-xl border border-red-500/30 transition-all"
              >
                Sign out ({user?.username})
              </button>
            )}
          </div>
        </div>
      )}
    </>
  )
}

function NavLinkItem({ to, label, icon }: { to: string; label: string; icon: React.ReactNode }) {
  return (
    <Link
      to={to}
      className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium text-slate-300 hover:text-white hover:bg-white/5 transition-colors"
    >
      {icon}
      {label}
    </Link>
  )
}
