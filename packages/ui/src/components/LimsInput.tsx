import { type InputHTMLAttributes, forwardRef, type ReactNode } from 'react'

export interface LimsInputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string
  error?: string
  helperText?: string
  icon?: ReactNode
}

export const LimsInput = forwardRef<HTMLInputElement, LimsInputProps>(
  ({ label, error, helperText, icon, className = '', id, ...props }, ref) => {
    const inputId = id || label?.toLowerCase().replace(/\s+/g, '-')

    return (
      <div className="w-full">
        {label && (
          <label
            htmlFor={inputId}
            className="block text-sm font-medium text-gray-700 mb-1.5"
          >
            {label}
          </label>
        )}
        <div className="relative">
          {icon && (
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400">
              {icon}
            </div>
          )}
          <input
            ref={ref}
            id={inputId}
            className={`w-full px-3 py-2 text-sm border rounded-lg outline-none transition-all duration-150
              ${icon ? 'pl-10' : ''}
              ${
                error
                  ? 'border-red-300 focus:ring-2 focus:ring-red-200 focus:border-red-400'
                  : 'border-gray-300 focus:ring-2 focus:ring-brand-200 focus:border-brand-500'
              }
              disabled:bg-gray-50 disabled:text-gray-500 disabled:cursor-not-allowed
              placeholder:text-gray-400
              ${className}`}
            aria-invalid={error ? 'true' : undefined}
            aria-describedby={error ? `${inputId}-error` : helperText ? `${inputId}-helper` : undefined}
            {...props}
          />
        </div>
        {error && (
          <p id={`${inputId}-error`} className="mt-1.5 text-sm text-red-500" role="alert">
            {error}
          </p>
        )}
        {helperText && !error && (
          <p id={`${inputId}-helper`} className="mt-1.5 text-sm text-gray-400">
            {helperText}
          </p>
        )}
      </div>
    )
  },
)

LimsInput.displayName = 'LimsInput'
