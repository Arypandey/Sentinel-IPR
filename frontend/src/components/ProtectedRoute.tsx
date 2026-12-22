// src/components/ProtectedRoute.tsx — Protected route wrapper (modern design)
// Agar token nahi hai toh login par redirect karta hai; loading state mein glass card dikhata hai.

import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'

export function ProtectedRoute() {
  const { isAuthenticated, isLoading } = useAuth()
  const location = useLocation()

  if (isLoading) {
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

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />
  }

  return <Outlet />
}
