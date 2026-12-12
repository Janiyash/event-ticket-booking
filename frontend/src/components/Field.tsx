import { useId, type ReactNode } from 'react'

/**
 * Label + control + hint/error. The label is tied to the control by `id`, so extra buttons
 * (for example "Show password") can sit next to the input without changing its label.
 */
export function Field({
  label,
  error,
  hint,
  className = '',
  children,
}: {
  label: string
  error?: string
  hint?: string
  className?: string
  children: (id: string, invalid: boolean) => ReactNode
}) {
  const id = useId()
  return (
    <div className={className}>
      <label htmlFor={id} className="body-4">
        {label}
      </label>
      <div className="mt-1">{children(id, !!error)}</div>
      {error ? (
        <p role="alert" className="mt-1 body-6 text-brick">
          {error}
        </p>
      ) : (
        hint && <p className="mt-1 caption-5 text-ink-2">{hint}</p>
      )}
    </div>
  )
}
