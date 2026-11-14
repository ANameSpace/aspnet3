import { createContext } from 'react'
import type { AuthUser, LoginRequest, RegisterRequest } from '../api'

export interface AuthContextValue {
  user: AuthUser | null
  isAdmin: boolean
  login: (payload: LoginRequest) => Promise<AuthUser>
  register: (payload: RegisterRequest) => Promise<AuthUser>
  logout: () => void
  updateUser: (user: AuthUser) => void
}

export const AuthContext = createContext<AuthContextValue | null>(null)
