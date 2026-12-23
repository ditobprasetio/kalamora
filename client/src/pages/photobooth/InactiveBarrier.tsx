import { Link } from 'react-router'
import type { Template } from '../../data/types'
import { Shell } from './Shell'

interface InactiveBarrierProps {
  template: Template
  isAdmin: boolean
  backTo: string
}

export function InactiveBarrier({
  template,
  isAdmin,
  backTo,
}: InactiveBarrierProps) {
  return (
    <Shell backTo={backTo}>
          <div className="flex flex-col gap-4">
            <h1 className="display-section text-ink-inverse">
              This template is inactive
            </h1>
            <p className="max-w-md text-sm leading-6 text-ink-inverse-muted">
              Activate this template before running a session and saving photos.
            </p>
            {isAdmin && (
              <Link
                to={`/admin/templates/${template.id}/edit`}
                className="btn btn-primary w-full sm:w-auto sm:self-start"
              >
                Edit template
              </Link>
            )}
            <Link
              to={isAdmin ? '/admin/templates' : '/templates'}
              className="btn btn-inverse-outline w-full sm:w-auto sm:self-start"
            >
              Back
            </Link>
          </div>
    </Shell>
  )
}
