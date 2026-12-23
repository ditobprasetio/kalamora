import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { Icon } from '../../components/Icon'

export function Shell({
  backTo,
  children,
}: {
  backTo: string
  children: ReactNode
}) {
  return (
    <div className="on-inverse relative flex min-h-dvh flex-col overflow-x-clip bg-ink text-ink-inverse">
      <header className="border-b border-border-inverse">
        <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-2 px-4 py-3 pt-[max(0.75rem,env(safe-area-inset-top))]">
          <Link to={backTo} className="btn btn-inverse-outline px-3">
            <Icon name="back" className="size-5" />
            Back
          </Link>
          <img
            src="/brand/logo/kalamora-symbol-color-reverse.svg"
            alt="Kalamora"
            className="h-7 w-7"
          />
        </div>
      </header>
      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-4 py-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
        {children}
      </main>
    </div>
  )
}
