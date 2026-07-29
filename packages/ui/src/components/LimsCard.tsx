import type { ReactNode, HTMLAttributes } from 'react'

export interface LimsCardProps extends HTMLAttributes<HTMLDivElement> {
  header?: ReactNode
  footer?: ReactNode
  padding?: 'none' | 'sm' | 'md' | 'lg'
  hover?: boolean
}

const paddingStyles = {
  none: '',
  sm: 'p-4',
  md: 'p-5',
  lg: 'p-6',
} as const

export function LimsCard({
  header,
  footer,
  padding = 'md',
  hover = false,
  children,
  className = '',
  ...props
}: LimsCardProps) {
  return (
    <div
      className={`bg-white rounded-xl border border-gray-200 shadow-sm ${
        hover ? 'hover:shadow-md hover:border-gray-300 transition-all duration-200' : ''
      } ${className}`}
      {...props}
    >
      {header && (
        <div className="px-5 py-4 border-b border-gray-100">
          {header}
        </div>
      )}
      <div className={header || footer ? paddingStyles[padding] : paddingStyles[padding]}>
        {children}
      </div>
      {footer && (
        <div className="px-5 py-3 border-t border-gray-100 bg-gray-50/50 rounded-b-xl">
          {footer}
        </div>
      )}
    </div>
  )
}
