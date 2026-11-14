import { useCallback, useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { api } from '../api'
import {
  clearSession,
  getStoredUser,
  isSessionExpired,
  setStoredUser,
} from '../api'
import type { AuthUser, LoginRequest, RegisterRequest } from '../api'
import { AuthContext } from './authContext'
import type { AuthContextValue } from './authContext'

function readInitialUser(): AuthUser | null {
  if (isSessionExpired()) {
    clearSession()
    return null
  }

  return getStoredUser()
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(readInitialUser)

  useEffect(() => {
    const onUnauthorized = () => {
      clearSession()
      setUser(null)
    }

    window.addEventListener('psite3:unauthorized', onUnauthorized)
    return () => {
      window.removeEventListener('psite3:unauthorized', onUnauthorized)
    }
  }, [])

  useEffect(() => {
    if (!user) {
      return
    }

    const timer = window.setInterval(() => {
      if (isSessionExpired()) {
        clearSession()
        setUser(null)
      }
    }, 30_000)

    return () => {
      window.clearInterval(timer)
    }
  }, [user])

  const login = useCallback(async (payload: LoginRequest) => {
    const auth = await api.auth.login(payload)
    setUser(auth.user)
    return auth.user
  }, [])

  const register = useCallback(async (payload: RegisterRequest) => {
    const auth = await api.auth.register(payload)
    setUser(auth.user)
    return auth.user
  }, [])

  const logout = useCallback(() => {
    api.auth.logout()
    setUser(null)
  }, [])

  const updateUser = useCallback((next: AuthUser) => {
    setStoredUser(next)
    setUser(next)
  }, [])

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isAdmin: user?.role === 'Admin',
      login,
      register,
      logout,
      updateUser,
    }),
    [user, login, register, logout, updateUser],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
