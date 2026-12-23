import { Icon } from './Icon'

interface PasswordFieldProps {
  id: string
  name: string
  label: string
  value: string
  onChange: (value: string) => void
  show: boolean
  onToggleShow: () => void
  error?: string
  describedBy?: string
  autoComplete?: string
}

export function PasswordField({
  id,
  name,
  label,
  value,
  onChange,
  show,
  onToggleShow,
  error,
  describedBy,
  autoComplete = 'new-password',
}: PasswordFieldProps) {
  const errorId = `${id}-error`
  const ariaDescribedBy =
    [error ? errorId : null, describedBy].filter(Boolean).join(' ') || undefined

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="label">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          name={name}
          type={show ? 'text' : 'password'}
          autoComplete={autoComplete}
          className="input pr-12"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          aria-invalid={Boolean(error)}
          aria-describedby={ariaDescribedBy}
        />
        <button
          type="button"
          onClick={onToggleShow}
          aria-label={show ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
          aria-pressed={show}
          aria-controls={id}
          className="absolute inset-y-0 right-0 inline-flex min-h-11 min-w-11 items-center justify-center rounded-brand px-2 text-ink-muted hover:text-ink"
        >
          <Icon name={show ? 'eye-off' : 'eye'} className="size-5" />
        </button>
      </div>
      {error && (
        <p id={errorId} className="text-sm font-medium text-danger">
          {error}
        </p>
      )}
    </div>
  )
}
