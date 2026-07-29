import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  type ReactNode,
} from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { trpc, getTrpcClient } from '../lib/trpc'

interface User {
  id: number
  name: string
  email: string
  role: string
  tenantId: number
}

interface AuthState {
  user: User | null
  accessToken: string | null
  refreshToken: string | null
  isAuthenticated: boolean
  isLoading: boolean
}

interface AuthContextType extends AuthState {
  login: (email: string, password: string) => Promise<void>
  logout: () => Promise<void>
}

const AuthContext = createContext<AuthContextType | null>(null)

// Storage keys
const AT_KEY = 'auth_access_token'
const RT_KEY = 'auth_refresh_token'
const USER_KEY = 'auth_user'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({
    user: null,
    accessToken: null,
    refreshToken: null,
    isAuthenticated: false,
    isLoading: true,
  })

  const [trpcClient, setTrpcClient] = useState(() =>
    getTrpcClient(null),
  )
  const [queryClient] = useState(() => new QueryClient())

  // Hydrate state from localStorage on mount
  useEffect(() => {
    const accessToken = localStorage.getItem(AT_KEY)
    const refreshToken = localStorage.getItem(RT_KEY)
    const userJson = localStorage.getItem(USER_KEY)

    if (accessToken && refreshToken && userJson) {
      try {
        const user = JSON.parse(userJson) as User
        setState({
          user,
          accessToken,
          refreshToken,
          isAuthenticated: true,
          isLoading: false,
        })
        setTrpcClient(getTrpcClient(accessToken))
      } catch {
        localStorage.removeItem(AT_KEY)
        localStorage.removeItem(RT_KEY)
        localStorage.removeItem(USER_KEY)
        setState((s) => ({ ...s, isLoading: false }))
      }
    } else {
      setState((s) => ({ ...s, isLoading: false }))
    }
  }, [])

  const persistAuth = useCallback(
    (accessToken: string, refreshToken: string, user: User) => {
      localStorage.setItem(AT_KEY, accessToken)
      localStorage.setItem(RT_KEY, refreshToken)
      localStorage.setItem(USER_KEY, JSON.stringify(user))
      setTrpcClient(getTrpcClient(accessToken))
      setState({
        user,
        accessToken,
        refreshToken,
        isAuthenticated: true,
        isLoading: false,
      })
    },
    [],
  )

  const clearAuth = useCallback(() => {
    localStorage.removeItem(AT_KEY)
    localStorage.removeItem(RT_KEY)
    localStorage.removeItem(USER_KEY)
    setTrpcClient(getTrpcClient(null))
    setState({
      user: null,
      accessToken: null,
      refreshToken: null,
      isAuthenticated: false,
      isLoading: false,
    })
  }, [])

  const login = useCallback(
    async (email: string, password: string) => {
      const client = getTrpcClient(null)
      const result = await client.auth.login.mutate({ email, password })
      persistAuth(result.accessToken, result.refreshToken, result.user)
    },
    [persistAuth],
  )

  const logout = useCallback(async () => {
    if (state.refreshToken) {
      try {
        const client = getTrpcClient(state.accessToken)
        await client.auth.logout.mutate({
          refreshToken: state.refreshToken,
        })
      } catch {
        // Ignore errors during logout
      }
    }
    clearAuth()
  }, [state.accessToken, state.refreshToken, clearAuth])

  if (state.isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-gray-500">Loading...</div>
      </div>
    )
  }

  return (
    <AuthContext.Provider value={{ ...state, login, logout }}>
      <trpc.Provider client={trpcClient} queryClient={queryClient}>
        <QueryClientProvider client={queryClient}>
          {children}
        </QueryClientProvider>
      </trpc.Provider>
    </AuthContext.Provider>
  )
}

export function useAuth(): AuthContextType {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider')
  }
  return ctx
}
