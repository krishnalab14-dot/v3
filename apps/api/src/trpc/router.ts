import { initTRPC } from '@trpc/server'
import type { Context } from './context'
import { authRouter } from '../auth/router'
import { testsRouter } from '../tests/router'
import { referralsRouter } from '../referrals/router'
import { patientsRouter } from '../patients/router'
import { samplesRouter } from '../samples/router'
import { resultsRouter } from '../results/router'
import { reportsRouter } from '../reports/router'
import { billingRouter } from '../billing/router'
import { inventoryRouter } from '../inventory/router'
import { qcRouter } from '../qc/router'

export const t = initTRPC.context<Context>().create()

export const appRouter = t.router({
  health: t.procedure.query(() => {
    return {
      status: 'ok',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
    }
  }),
  auth: authRouter,
  tests: testsRouter,
  referrals: referralsRouter,
  patients: patientsRouter,
  samples: samplesRouter,
  results: resultsRouter,
  reports: reportsRouter,
  billing: billingRouter,
  inventory: inventoryRouter,
  qc: qcRouter,
})

export type AppRouter = typeof appRouter
