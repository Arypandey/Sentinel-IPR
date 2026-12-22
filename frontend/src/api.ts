// src/api.ts — Sentinel IPR API client
// Single axios wrapper with baseURL http://localhost:5000 and Bearer JWT auth header injection.
// localStorage mein token store hota hai; har request mein Authorization header jodta hai.

import axios, { AxiosError } from 'axios'
import type { InternalAxiosRequestConfig } from 'axios'
import type { ChangePasswordInput } from './types'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000'

export interface ApiErrorResponse {
  error?: string
  message?: string
}

export class ApiError extends Error {
  status: number
  data: ApiErrorResponse

  constructor(status: number, message: string, data: ApiErrorResponse) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.data = data
  }
}

// Auth token helpers
export const getToken = (): string | null => {
  if (typeof window === 'undefined') return null
  return localStorage.getItem('sentinel_ipr_token')
}

export const setToken = (token: string | null): void => {
  if (typeof window === 'undefined') return
  if (token) {
    localStorage.setItem('sentinel_ipr_token', token)
  } else {
    localStorage.removeItem('sentinel_ipr_token')
  }
}

export const getUser = (): string | null => {
  if (typeof window === 'undefined') return null
  return localStorage.getItem('sentinel_ipr_user')
}

export const setUser = (user: string | null): void => {
  if (typeof window === 'undefined') return
  if (user) {
    localStorage.setItem('sentinel_ipr_user', user)
  } else {
    localStorage.removeItem('sentinel_ipr_user')
  }
}

// Axios instance
const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
})

// Request interceptor: inject Bearer token from localStorage
api.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const token = getToken()
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => Promise.reject(error)
)

// Response interceptor: normalize errors and clear token on 401
api.interceptors.response.use(
  (response) => response,
  (error: AxiosError<ApiErrorResponse>) => {
    // Network error — backend likely not running
    if (!error.response) {
      if (
        error.code === 'ECONNREFUSED' ||
        (error.message && error.message.includes('ECONNREFUSED'))
      ) {
        error.message =
          'Backend server nahi chal raha hai. Kripya backend server start karein aur dobara koshish karein.'
      } else if (error.message === 'Network Error') {
        error.message =
          'Network error — backend server pahunch mein nahi hai. Kripya server status check karein.'
      }
    }

    if (error.response && error.response.status === 401) {
      // Token invalid/expired — clear auth and let caller handle redirect
      setToken(null)
      setUser(null)
    }
    return Promise.reject(error)
  }
)

export default api

// Typed request helpers
export const apiChangePassword = (data: ChangePasswordInput) => api.post('/api/auth/change-password', data)

export const apiPost = <T = any, D = any>(
  url: string,
  data?: D,
  config?: Parameters<typeof api.post>[2]
) => api.post<T, any>(url, data, config)

export const apiGet = <T = any>(
  url: string,
  config?: Parameters<typeof api.get>[1]
) => api.get<T, any>(url, config)

export { AxiosError }
