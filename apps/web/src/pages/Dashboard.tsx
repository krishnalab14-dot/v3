import { useAuth } from '../auth/AuthContext'
import {
  LimsButton,
  LimsCard,
  LimsPageHeader,
  LimsBadge,
  LimsStatusPill,
} from '@v3/ui'

const stats = [
  { label: 'Today Registrations', value: '—', color: 'bg-blue-500' },
  { label: 'Pending Samples', value: '—', color: 'bg-amber-500' },
  { label: 'Pending Results', value: '—', color: 'bg-purple-500' },
  { label: 'TAT Breached', value: '—', color: 'bg-red-500' },
]

const quickActions = [
  { label: 'New Registration', icon: '📋', desc: 'Register patient & order tests' },
  { label: 'Sample Collection', icon: '🧪', desc: 'Collect & accession samples' },
  { label: 'Result Entry', icon: '📊', desc: 'Enter & verify test results' },
  { label: 'Reports', icon: '📄', desc: 'Generate & dispatch reports' },
]

export default function Dashboard() {
  const { user, logout } = useAuth()

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Top bar */}
      <header className="bg-white border-b border-gray-200 shadow-sm sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-brand-600 rounded-lg flex items-center justify-center shadow-sm">
              <span className="text-white text-sm font-bold">L</span>
            </div>
            <span className="text-lg font-semibold text-gray-900">Cloud LIMS</span>
            {user && <LimsBadge variant="primary" size="sm">{user.role}</LimsBadge>}
          </div>

          {user && (
            <div className="flex items-center gap-4">
              <div className="text-right hidden sm:block">
                <p className="text-sm font-medium text-gray-900">{user.name}</p>
                <p className="text-xs text-gray-500">{user.email}</p>
              </div>
              <LimsButton variant="ghost" size="sm" onClick={logout}>
                Sign out
              </LimsButton>
            </div>
          )}
        </div>
      </header>

      {/* Main content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <LimsPageHeader
          title="Dashboard"
          subtitle={`Welcome back, ${user?.name}. Here's your lab overview.`}
          actions={
            <LimsButton variant="primary" size="sm">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
              </svg>
              New Registration
            </LimsButton>
          }
        />

        {/* Stats cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {stats.map((stat) => (
            <LimsCard key={stat.label} padding="lg" hover>
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm text-gray-500">{stat.label}</p>
                  <p className="text-3xl font-bold text-gray-900 mt-1">{stat.value}</p>
                </div>
                <div className={`w-10 h-10 rounded-lg ${stat.color} bg-opacity-10 flex items-center justify-center`}>
                  <div className={`w-2 h-2 rounded-full ${stat.color}`} />
                </div>
              </div>
            </LimsCard>
          ))}
        </div>

        {/* Quick actions */}
        <LimsCard header={<h3 className="text-base font-semibold text-gray-900">Quick Actions</h3>}>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {quickActions.map((action) => (
              <button
                key={action.label}
                className="flex flex-col items-center gap-2 p-4 rounded-xl border border-gray-200 hover:border-brand-300 hover:bg-brand-50/50 hover:shadow-sm transition-all duration-200 text-sm font-medium text-gray-700 group"
              >
                <span className="text-2xl group-hover:scale-110 transition-transform duration-200">
                  {action.icon}
                </span>
                <span className="font-medium">{action.label}</span>
                <span className="text-xs text-gray-400 font-normal">{action.desc}</span>
              </button>
            ))}
          </div>
        </LimsCard>

        {/* Session Info */}
        <LimsCard
          header={
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-gray-900">Session Info</h3>
              {user && <LimsStatusPill status={user.role} />}
            </div>
          }
        >
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
            <div>
              <span className="text-gray-400">Tenant ID</span>
              <p className="font-medium text-gray-900 mt-0.5">{user?.tenantId}</p>
            </div>
            <div>
              <span className="text-gray-400">Role</span>
              <p className="font-medium text-gray-900 mt-0.5">{user?.role}</p>
            </div>
            <div>
              <span className="text-gray-400">User ID</span>
              <p className="font-medium text-gray-900 mt-0.5">{user?.id}</p>
            </div>
          </div>
        </LimsCard>
      </main>
    </div>
  )
}
