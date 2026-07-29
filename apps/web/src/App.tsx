import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider } from './auth/AuthContext'
import { ProtectedRoute } from './auth/ProtectedRoute'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import TestList from './pages/tests/TestList'
import TestForm from './pages/tests/TestForm'
import ReferralList from './pages/referrals/ReferralList'
import ReferralForm from './pages/referrals/ReferralForm'
import RegistrationWorklist from './pages/patients/RegistrationWorklist'
import RegistrationForm from './pages/patients/RegistrationForm'
import CollectionWorklist from './pages/samples/CollectionWorklist'
import AccessionScreen from './pages/samples/AccessionScreen'
import ResultWorklist from './pages/results/ResultWorklist'
import ResultEntry from './pages/results/ResultEntry'
import ReportWorklist from './pages/reports/ReportWorklist'
import ReportPreview from './pages/reports/ReportPreview'
import BillingWorklist from './pages/billing/BillingWorklist'
import InvoiceDetail from './pages/billing/InvoiceDetail'
import InventoryDashboard from './pages/inventory/InventoryDashboard'
import QCDashboard from './pages/qc/QCDashboard'

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <Dashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/tests"
            element={
              <ProtectedRoute>
                <LayoutWithSidebar><TestList /></LayoutWithSidebar>
              </ProtectedRoute>
            }
          />
          <Route
            path="/tests/new"
            element={
              <ProtectedRoute>
                <LayoutWithSidebar><TestForm /></LayoutWithSidebar>
              </ProtectedRoute>
            }
          />
          <Route
            path="/tests/:id"
            element={
              <ProtectedRoute>
                <LayoutWithSidebar><TestForm /></LayoutWithSidebar>
              </ProtectedRoute>
            }
          />
          <Route
            path="/referrals"
            element={
              <ProtectedRoute>
                <LayoutWithSidebar><ReferralList /></LayoutWithSidebar>
              </ProtectedRoute>
            }
          />
          <Route
            path="/referrals/new"
            element={
              <ProtectedRoute>
                <LayoutWithSidebar><ReferralForm /></LayoutWithSidebar>
              </ProtectedRoute>
            }
          />
          <Route
            path="/referrals/:id"
            element={
              <ProtectedRoute>
                <LayoutWithSidebar><ReferralForm /></LayoutWithSidebar>
              </ProtectedRoute>
            }
          />
          <Route
            path="/registrations"
            element={
              <ProtectedRoute>
                <LayoutWithSidebar><RegistrationWorklist /></LayoutWithSidebar>
              </ProtectedRoute>
            }
          />
          <Route
            path="/registrations/new"
            element={
              <ProtectedRoute>
                <LayoutWithSidebar><RegistrationForm /></LayoutWithSidebar>
              </ProtectedRoute>
            }
          />
          <Route
            path="/registrations/:sid"
            element={
              <ProtectedRoute>
                <LayoutWithSidebar><RegistrationForm /></LayoutWithSidebar>
              </ProtectedRoute>
            }
          />
          <Route
            path="/samples"
            element={
              <ProtectedRoute>
                <LayoutWithSidebar><CollectionWorklist /></LayoutWithSidebar>
              </ProtectedRoute>
            }
          />
          <Route
            path="/samples/:id"
            element={
              <ProtectedRoute>
                <LayoutWithSidebar><AccessionScreen /></LayoutWithSidebar>
              </ProtectedRoute>
            }
          />
          <Route
            path="/results"
            element={
              <ProtectedRoute>
                <LayoutWithSidebar><ResultWorklist /></LayoutWithSidebar>
              </ProtectedRoute>
            }
          />
          <Route
            path="/results/:orderTestId"
            element={
              <ProtectedRoute>
                <LayoutWithSidebar><ResultEntry /></LayoutWithSidebar>
              </ProtectedRoute>
            }
          />
          <Route
            path="/reports"
            element={
              <ProtectedRoute>
                <LayoutWithSidebar><ReportWorklist /></LayoutWithSidebar>
              </ProtectedRoute>
            }
          />
          <Route
            path="/reports/:id"
            element={
              <ProtectedRoute>
                <LayoutWithSidebar><ReportPreview /></LayoutWithSidebar>
              </ProtectedRoute>
            }
          />
          <Route
            path="/billing"
            element={
              <ProtectedRoute>
                <LayoutWithSidebar><BillingWorklist /></LayoutWithSidebar>
              </ProtectedRoute>
            }
          />
          <Route
            path="/billing/:id"
            element={
              <ProtectedRoute>
                <LayoutWithSidebar><InvoiceDetail /></LayoutWithSidebar>
              </ProtectedRoute>
            }
          />
          <Route
            path="/inventory"
            element={
              <ProtectedRoute>
                <LayoutWithSidebar><InventoryDashboard /></LayoutWithSidebar>
              </ProtectedRoute>
            }
          />
          <Route
            path="/qc"
            element={
              <ProtectedRoute>
                <LayoutWithSidebar><QCDashboard /></LayoutWithSidebar>
              </ProtectedRoute>
            }
          />
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route
            path="*"
            element={
              <div className="min-h-screen flex items-center justify-center bg-gray-50">
                <div className="text-center">
                  <h1 className="text-4xl font-bold text-gray-900">404</h1>
                  <p className="text-gray-500 mt-2">Page not found</p>
                </div>
              </div>
            }
          />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  )
}

// Simple layout wrapper with sidebar for module pages
function LayoutWithSidebar({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuthHook()
  const navigate = useNavigate()
  
  const navItems = [
    { label: 'Dashboard', path: '/dashboard', icon: '📊' },
    { label: 'Test Master', path: '/tests', icon: '🔬' },
    { label: 'Referral Partners', path: '/referrals', icon: '🤝' },
    { label: 'Registrations', path: '/registrations', icon: '📋' },
    { label: 'Sample Collection', path: '/samples', icon: '🧪' },
    { label: 'Results', path: '/results', icon: '📝' },
    { label: 'Reports', path: '/reports', icon: '📄' },
    { label: 'Billing', path: '/billing', icon: '💰' },
    { label: 'Inventory', path: '/inventory', icon: '📦' },
    { label: 'QC', path: '/qc', icon: '✅' },
  ]

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* Sidebar */}
      <aside className="w-64 bg-white border-r border-gray-200 flex flex-col shrink-0">
        <div className="h-16 flex items-center gap-3 px-5 border-b border-gray-100">
          <div className="w-8 h-8 bg-brand-600 rounded-lg flex items-center justify-center shadow-sm">
            <span className="text-white text-sm font-bold">L</span>
          </div>
          <span className="font-semibold text-gray-900">Cloud LIMS</span>
        </div>
        <nav className="flex-1 py-4 px-3 space-y-1 overflow-y-auto">
          {navItems.map((item) => (
            <button
              key={item.label}
              onClick={() => navigate(item.path)}
              className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                location.pathname.startsWith(item.path) && item.path !== '#'
                  ? 'bg-brand-50 text-brand-700'
                  : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
              }`}
            >
              <span>{item.icon}</span>
              {item.label}
            </button>
          ))}
        </nav>
        <div className="p-4 border-t border-gray-100">
          {user && (
            <div className="flex items-center justify-between">
              <div className="text-sm">
                <p className="font-medium text-gray-900 truncate">{user.name}</p>
                <p className="text-xs text-gray-500 truncate">{user.role}</p>
              </div>
              <button onClick={logout} className="text-gray-400 hover:text-gray-600 p-1">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                </svg>
              </button>
            </div>
          )}
        </div>
      </aside>
      {/* Main content */}
      <main className="flex-1 overflow-auto">
        <div className="max-w-7xl mx-auto px-6 py-8">
          {children}
        </div>
      </main>
    </div>
  )
}

import { useAuth as useAuthHook } from './auth/AuthContext'
import { useNavigate } from 'react-router-dom'
