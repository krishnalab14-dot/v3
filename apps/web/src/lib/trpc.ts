import { createTRPCReact } from '@trpc/react-query'
import { httpBatchLink } from '@trpc/client'
import type { AppRouter } from '@v3/api'

// Use Vite proxy for same-origin requests, or direct API URL in production
const apiPrefix = import.meta.env.VITE_API_URL || ''
const trpcUrl = apiPrefix ? `${apiPrefix}/trpc` : '/trpc'

export const trpc = createTRPCReact<AppRouter>()

export function getTrpcClient(accessToken: string | null) {
  return trpc.createClient({
    links: [
      httpBatchLink({
        url: trpcUrl,
        headers() {
          if (accessToken) {
            return { Authorization: `Bearer ${accessToken}` }
          }
          return {}
        },
      }),
    ],
  })
}
