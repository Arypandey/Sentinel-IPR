// src/types.ts — Sentinel IPR TypeScript types
// Backend response shapes se match karte hain (http://localhost:5000)

export interface User {
  id: string
  username: string
  email: string
  createdAt?: string
}

export interface AuthTokens {
  token: string
  user: User
}

export interface RegisterInput {
  username: string
  email: string
  password: string
}

export interface LoginInput {
  email: string
  password: string
}

export interface ChangePasswordInput {
  email: string
  currentPassword: string
  newPassword: string
}

export interface ScanIssue {
  id?: string
  type: string
  severity: string
  title: string
  line?: number
  description: string
  suggestion?: string
}

export interface Review {
  id?: string
  scan?: string
  user?: string
  issues: ScanIssue[]
  qualityScore: number
  summary: string
  aiExplanation?: string
  aiFixSuggestions?: string[]
  createdAt?: string
}

export interface Scan {
  id?: string
  _id?: string
  user: string
  title: string
  language: string
  code: string
  status: 'pending' | 'completed' | 'failed'
  qualityScore?: number
  createdAt?: string
  updatedAt?: string
}

export interface ScanDetailResponse {
  scan: Scan
  review: Review | null
}

export interface ScanListResponse {
  scans: Scan[]
}

export interface ScanCreateInput {
  title: string
  language: string
  code: string
}

export interface ScanCreateResponse {
  message: string
  scan: Scan
  review?: Review
  jobId?: string
}
