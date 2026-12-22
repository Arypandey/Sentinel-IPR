// src/contexts/AuthContext.tsx — Auth state provider
// JWT token localStorage mein store hota hai; protected routes check karte hain ke token hai ya nahi.

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import api, { apiChangePassword, getToken, getUser, setToken, setUser } from '../api'
import type { User, LoginInput, RegisterInput, ChangePasswordInput } from '../types'

interface AuthContextType {
  user: User | null
  token: string | null
  isAuthenticated: boolean
  isLoading: boolean
  login: (data: LoginInput) => Promise<void>
  register: (data: RegisterInput) => Promise<void>
  changePassword: (data: ChangePasswordInput) => Promise<void>
  logout: () => void
  fetchMe: () => Promise<void>
  githubConnect: () => Promise<{ authorizeUrl: string }>
  githubConnected: () => Promise<{ connected: boolean }>
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUserState] = useState<User | null>(null)
  const [token, setTokenState] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()

  // Mount par token load karo aur user fetch karo
  useEffect(() => {
    const initAuth = async () => {
      // Check if GitHub connection was successful (from callback redirect)
      const githubParam = searchParams.get('github')
      if (githubParam === 'connected') {
        // GitHub OAuth flow completed successfully
        // The githubToken is already stored in session by backend
        // Just refresh the auth state to pick up any session changes
        try {
          const res = await api.get('/api/github/connected')
          if (res.data.connected) {
            // Refresh user from session/github if needed
            const t = getToken()
            if (!t) {
              // Try to get user from auth me endpoint
              const meRes = await api.get('/api/auth/me')
              setUserState(meRes.data.user)
              setUser(JSON.stringify(meRes.data.user))
            }
          }
        } catch (err) {
          // Ignored — user still logged in via regular auth
        }
      }

      const t = getToken()
      const u = getUser()
      if (t) {
        setTokenState(t)
        try {
          const parsed = u ? JSON.parse(u) : null
          if (parsed) setUserState(parsed)
          else {
            const res = await api.get('/api/auth/me')
            setUserState(res.data.user)
            setUser(JSON.stringify(res.data.user))
          }
        } catch {
          // token invalid — clear
          setToken(null)
          setTokenState(null)
          setUserState(null)
        }
      }
      setIsLoading(false)
    }
    initAuth()
  }, [searchParams])

  const login = async (data: LoginInput) => {
    const res = await api.post<{ token: string; user: User }>('/api/auth/login', data)
    setTokenState(res.data.token)
    setToken(res.data.token)
    setUserState(res.data.user)
    setUser(JSON.stringify(res.data.user))
    navigate('/dashboard')
  }

  const githubConnect = async () => {
    try {
      const res = await api.post<{ authorizeUrl: string }>('/api/github/authorize')
      return res.data
    } catch (err) {
      console.error('GitHub connect error:', err)
      throw err
    }
  }

  const githubConnected = async () => {
    try {
      const res = await api.get<{ connected: boolean }>('/api/github/connected')
      return res.data
    } catch (err) {
      console.error('GitHub connected check error:', err)
      return { connected: false }
    }
  }

  const register = async (data: RegisterInput) => {
    const res = await api.post<{ user: User }>('/api/auth/register', data)
    setUserState(res.data.user)
    setUser(JSON.stringify(res.data.user))
    navigate('/login')
  }

  const changePassword = async (data: ChangePasswordInput) => {
    await apiChangePassword(data)
  }

  const logout = () => {
    setToken(null)
    setTokenState(null)
    setUserState(null)
    setUser(null)
    navigate('/login')
  }

  const fetchMe = async () => {
    const res = await api.get<{ user: User }>('/api/auth/me')
    setUserState(res.data.user)
    setUser(JSON.stringify(res.data.user))
  }

  const value = {
    user,
    token,
    isAuthenticated: !!token,
    isLoading,
    login,
    register,
    changePassword,
    logout,
    fetchMe,
    githubConnect,
    githubConnected,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export const useAuth = (): AuthContextType => {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
