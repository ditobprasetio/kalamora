import { Icon } from '../../../components/Icon'

interface ReadinessCheck {
  label: string
  detail: string
  ok: boolean
}

export function ReadinessPanel({ checks }: { checks: ReadinessCheck[] }) {
  return (
    <section
      aria-labelledby="editor-checks-title"
      className="border-2 border-ink bg-surface"
    >
      <div className="flex items-center justify-between gap-2 border-b-2 border-ink bg-surface-raised px-3 py-2">
        <h2 id="editor-checks-title" className="text-sm font-semibold">
          Readiness
        </h2>
      </div>
      <ul className="flex flex-col gap-2 p-3 sm:p-4">
        {checks.map((check) => (
          <li
            key={check.label}
            className="flex items-center justify-between gap-3 border-b border-border-subtle pb-2 text-sm last:border-b-0 last:pb-0"
          >
            <span className="flex min-w-0 items-center gap-2">
              <span
                className={`inline-flex size-5 shrink-0 items-center justify-center border-2 ${
                  check.ok
                    ? 'border-success text-success'
                    : 'border-border text-ink-muted'
                }`}
                aria-hidden="true"
              >
                {check.ok && <Icon name="check" className="size-3.5" />}
              </span>
              {check.label}
            </span>
            <span
              className={`mono-data shrink-0 text-right text-xs ${
                check.ok ? 'text-success' : 'text-ink-muted'
              }`}
            >
              {check.detail}
            </span>
          </li>
        ))}
      </ul>
    </section>
  )
}
