import type { ReactNode, FormHTMLAttributes } from 'react'

export interface LimsFormProps extends FormHTMLAttributes<HTMLFormElement> {
  children: ReactNode
  sections?: boolean
}

export function LimsForm({ children, sections, className = '', ...props }: LimsFormProps) {
  if (sections) {
    return (
      <form className={`space-y-6 ${className}`} {...props}>
        {children}
      </form>
    )
  }

  return (
    <form className={`space-y-4 ${className}`} {...props}>
      {children}
    </form>
  )
}

export function LimsFormSection({ title, description, children }: { title?: string; description?: string; children: ReactNode }) {
  return (
    <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
      {(title || description) && (
        <div className="px-5 py-4 border-b border-gray-100">
          {title && <h3 className="text-base font-semibold text-gray-900">{title}</h3>}
          {description && <p className="mt-1 text-sm text-gray-500">{description}</p>}
        </div>
      )}
      <div className="p-5 space-y-4">{children}</div>
    </div>
  )
}
