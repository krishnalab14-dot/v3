import type { ReactNode } from 'react'

const colorMap = {
  default: 'bg-gray-100 text-gray-700',
  primary: 'bg-brand-100 text-brand-700',
  success: 'bg-emerald-100 text-emerald-700',
  warning: 'bg-amber-100 text-amber-700',
  danger: 'bg-red-100 text-red-700',
  info: 'bg-blue-100 text-blue-700',
  purple: 'bg-purple-100 text-purple-700',
} as const

const sizeMap = {
  sm: 'px-1.5 py-0.5 text-xs',
  md: 'px-2.5 py-1 text-sm',
  lg: 'px-3 py-1.5 text-sm',
} as const

export interface LimsBadgeProps {
  children: ReactNode
  variant?: keyof typeof colorMap
  size?: keyof typeof sizeMap
  className?: string
  dot?: boolean
}

export function LimsBadge({
  children,
  variant = 'default',
  size = 'md',
  className = '',
  dot,
}: LimsBadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 font-medium rounded-full ${colorMap[variant]} ${sizeMap[size]} ${className}`}
    >
      {dot && (
        <span
          className={`inline-block w-1.5 h-1.5 rounded-full ${
            variant === 'default'
              ? 'bg-gray-400'
              : variant === 'primary'
                ? 'bg-brand-500'
                : variant === 'success'
                  ? 'bg-emerald-500'
                  : variant === 'warning'
                    ? 'bg-amber-500'
                    : variant === 'danger'
                      ? 'bg-red-500'
                      : variant === 'info'
                        ? 'bg-blue-500'
                        : 'bg-purple-500'
          }`}
        />
      )}
      {children}
    </span>
  )
}
