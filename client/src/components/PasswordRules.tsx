import { Icon } from './Icon'
import { PASSWORD_RULES, type PasswordChecks } from '../lib/passwordPolicy'

interface PasswordRulesProps {
  id: string
  checks: PasswordChecks
}

export function PasswordRules({ id, checks }: PasswordRulesProps) {
  return (
    <div className="border border-border-subtle bg-surface-raised p-3">
      <p className="mono-label text-ink-muted">Password rules</p>
      <ul id={id} aria-live="polite" className="mt-2">
        {PASSWORD_RULES.map((item, index) => {
          const passed = checks[item.key]
          return (
            <li
              key={item.key}
              className={`flex items-center gap-2 border-t border-border-subtle py-1.5 text-sm first:border-t-0 first:pt-0 last:pb-0 ${
                passed ? 'text-ink' : 'text-ink-muted'
              }`}
            >
              <span className="mono-data text-[11px] text-ink-muted">
                {String(index + 1).padStart(2, '0')}
              </span>
              {passed ? (
                <Icon
                  name="check"
                  className="size-4 shrink-0 text-accent-strong"
                />
              ) : (
                <span
                  className="h-4 w-4 shrink-0 border border-ink-muted"
                  aria-hidden="true"
                />
              )}
              <span>{item.label}</span>
              <span className="sr-only">{passed ? ' met' : ' not met'}</span>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
