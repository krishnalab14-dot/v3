import { createTRPCReact } from '@trpc/react-query'
import { httpBatchLink } from '@trpc/client'
import type { AppRouter } from '@v3/api'

const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3000'

export const trpc = createTRPCReact<AppRouter>()

export function getTrpcClient(accessToken: string | null) {
  return trpc.createClient({
    links: [
      httpBatchLink({
        url: `${apiUrl}/trpc`,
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
