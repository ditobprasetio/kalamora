import { useState } from 'react'
import { Link } from 'react-router'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toTemplateError } from '../../api/errors'
import { adminTemplatesApi } from '../../api/templates'
import { BrandLoader } from '../../components/BrandLoader'
import { ConfirmDialog } from '../../components/ConfirmDialog'
import { Icon } from '../../components/Icon'
import { Reveal, Stagger, StaggerLi } from '../../components/Motion'
import { SplitReveal } from '../../components/SplitReveal'
import { TemplateFrame } from '../../components/TemplateArt'
import { GridLines } from '../../components/Technical'
import type { Template } from '../../data/types'
import { queryKeys } from '../../lib/queryClient'
import { shotsForSlots } from '../../lib/slots'
import {
  fetchAdminTemplates,
  invalidateTemplateQueries,
} from '../../lib/templateQueries'
import { useAppStore } from '../../store/useAppStore'

export function AdminTemplatesPage() {
  const showToast = useAppStore((state) => state.showToast)
  const queryClient = useQueryClient()
  const templatesQuery = useQuery({
    queryKey: queryKeys.admin.templates,
    queryFn: fetchAdminTemplates,
  })
  const templates = templatesQuery.data ?? []
  const [pendingDelete, setPendingDelete] = useState<Template | null>(null)
  const [deleteError, setDeleteError] = useState('')
  const deleteMutation = useMutation({
    mutationFn: (id: number) => adminTemplatesApi.delete(id),
    onSuccess: async () => {
      await invalidateTemplateQueries(queryClient, { photos: true })
      setPendingDelete(null)
      showToast('Template deleted.')
    },
    onError: (error) => {
      setDeleteError(toTemplateError(error, 'delete'))
    },
  })

  const deleteTemplate = deleteMutation.mutate
  const deleting = deleteMutation.isPending
  const confirmDelete = () => {
    if (!pendingDelete || deleting) return
    setDeleteError('')
    deleteTemplate(pendingDelete.id)
  }
  const cancelDelete = () => {
    if (deleting) return
    setPendingDelete(null)
    setDeleteError('')
  }
  const openDelete = (template: Template) => {
    setDeleteError('')
    setPendingDelete(template)
  }

  const activeCount = templates.filter((template) => template.isActive).length
  const inactiveCount = templates.length - activeCount

  return (
    <div className="flex flex-col gap-6">
      <section className="relative isolate overflow-hidden border-b-2 border-ink pb-5">
        <GridLines className="text-border-subtle" />
        <Reveal className="relative flex flex-wrap items-end justify-between gap-5">
          <div className="min-w-0 max-w-2xl">
            <SplitReveal
              as="h1"
              text="Templates"
              className="display-section text-ink"
              trigger="mount"
            />
            <p className="mt-3 max-w-xl text-sm leading-6 text-ink-muted sm:text-base">
              Manage template images, slot layouts, and visibility. Deleting a
              template is permanent; saved gallery photos keep their snapshot.
            </p>
          </div>
          <Link
            to="/admin/templates/new"
            className="btn btn-primary w-full sm:w-auto"
          >
            <Icon name="plus" className="size-5" />
            Add template
          </Link>
        </Reveal>
      </section>

      <Reveal delay={0.04}>
      <dl className="grid grid-cols-3 border-2 border-ink bg-surface">
        <div className="border-r-2 border-ink p-3 sm:p-4">
          <dt className="mono-label text-ink-muted">Total</dt>
          <dd className="mt-1 font-mono text-3xl font-semibold leading-none sm:text-4xl">
            {templatesQuery.data
              ? templates.length.toString().padStart(2, '0')
              : '--'}
          </dd>
        </div>
        <div className="border-r-2 border-ink bg-ink p-3 sm:p-4">
          <dt className="mono-label text-ink-inverse-muted">Active</dt>
          <dd className="mt-1 font-mono text-3xl font-semibold leading-none text-ink-inverse sm:text-4xl">
            {templatesQuery.data
              ? activeCount.toString().padStart(2, '0')
              : '--'}
          </dd>
        </div>
        <div className="p-3 sm:p-4">
          <dt className="mono-label text-ink-muted">Inactive</dt>
          <dd className="mt-1 font-mono text-3xl font-semibold leading-none text-ink-muted sm:text-4xl">
            {templatesQuery.data
              ? inactiveCount.toString().padStart(2, '0')
              : '--'}
          </dd>
        </div>
      </dl>
      </Reveal>

      {templatesQuery.isPending ? (
        <section
          aria-label="Loading templates"
          className="relative isolate flex min-h-56 items-center justify-center overflow-hidden border-2 border-ink bg-surface-raised p-6"
        >
          <GridLines className="text-border-subtle" />
          <BrandLoader label="Loading templates" />
        </section>
      ) : templatesQuery.isError ? (
        <section
          role="alert"
          className="relative isolate overflow-hidden border-2 border-ink bg-surface-raised p-6 sm:p-8"
        >
          <GridLines className="text-border-subtle" />
          <div className="relative flex flex-col items-start gap-4">
            <h2 className="text-2xl font-semibold leading-tight">
              Could not load templates.
            </h2>
            <p className="max-w-md text-sm leading-6 text-ink-muted">
              {toTemplateError(templatesQuery.error, 'load')}
            </p>
            <button
              type="button"
              onClick={() => void templatesQuery.refetch()}
              disabled={templatesQuery.isFetching}
              aria-busy={templatesQuery.isFetching}
              className="btn btn-primary min-h-11 w-full min-w-0 sm:w-auto"
            >
              {templatesQuery.isFetching ? 'Retrying…' : 'Retry'}
            </button>
          </div>
        </section>
      ) : templates.length === 0 ? (
        <section className="relative isolate overflow-hidden border-2 border-ink bg-surface-raised">
          <GridLines className="text-border-subtle" />
          <Reveal className="relative flex flex-col items-start gap-5 p-6 sm:p-10">
            <div
              className="grid w-28 grid-cols-2 gap-1.5 border-2 border-ink bg-surface p-2"
              aria-hidden="true"
            >
              {[1, 2, 3, 4].map((item) => (
                <div
                  key={item}
                  className="flex aspect-[4/5] items-end border border-dashed border-ink p-1"
                >
                  <span className="mono-data text-[10px] text-ink-muted">
                    {String(item).padStart(2, '0')}
                  </span>
                </div>
              ))}
            </div>
            <div className="min-w-0">
              <h2 className="text-2xl font-semibold sm:text-3xl">
                No templates yet.
              </h2>
              <p className="mt-2 max-w-md text-sm leading-6 text-ink-muted">
                Upload a template image and set up one to six photo slots. Active
                templates appear in the user template list and can be tried right
                away.
              </p>
            </div>
            <Link to="/admin/templates/new" className="btn btn-primary">
              <Icon name="plus" className="size-5" />
              Create first template
            </Link>
          </Reveal>
        </section>
      ) : (
        <section aria-labelledby="admin-template-list-title">
          <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2 border-b border-border-subtle pb-2">
            <h2 id="admin-template-list-title" className="text-lg font-semibold">
              All templates
            </h2>
            <p className="mono-data text-sm text-ink-muted">
              {templatesQuery.data
              ? templates.length.toString().padStart(2, '0')
              : '--'}{' '}
              {templates.length === 1 ? 'template' : 'templates'} in library
            </p>
          </div>
          <Stagger>
          <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {templates.map((template, index) => {
              const slotCount = template.slots.length
              const shotCount = shotsForSlots(slotCount)
              return (
                <StaggerLi
                  key={template.id}
                  className="flex min-w-0 flex-col border-2 border-ink bg-surface"
                >
                  <div className="flex items-center justify-between gap-2 border-b-2 border-ink bg-surface-raised px-3 py-2">
                    <span className="mono-data text-xs font-semibold text-ink">
                      Template {String(index + 1).padStart(2, '0')}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1.5 border px-1.5 py-0.5 text-xs font-medium ${
                        template.isActive
                          ? 'border-success bg-surface text-success'
                          : 'border-border bg-surface text-ink-muted'
                      }`}
                    >
                      <span
                        className={`inline-block size-2 ${
                          template.isActive
                            ? 'bg-success'
                            : 'border border-ink-muted'
                        }`}
                        aria-hidden="true"
                      />
                      {template.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                  <div className="bg-surface p-2">
                    <div className="border-2 border-ink bg-surface-raised p-1.5">
                      <TemplateFrame
                        image={template.imageUrl}
                        width={template.width}
                        height={template.height}
                        slots={template.slots}
                        framed={false}
                        frameAspect={4 / 5}
                        frameClassName="border border-border-subtle"
                      />
                    </div>
                  </div>
                  <div className="flex flex-1 flex-col gap-3 border-t-2 border-ink p-3 sm:p-4">
                    <h3 className="break-words text-base font-semibold leading-snug">
                      {template.name}
                    </h3>
                    <dl className="grid grid-cols-3 border-y border-border-subtle text-xs">
                      <div className="py-2 pr-2">
                        <dt className="text-ink-muted">Slots</dt>
                        <dd className="mono-data mt-0.5 text-ink">
                          {slotCount.toString().padStart(2, '0')}
                        </dd>
                      </div>
                      <div className="border-l border-border-subtle px-2 py-2">
                        <dt className="text-ink-muted">Shots</dt>
                        <dd className="mono-data mt-0.5 text-ink">
                          {shotCount.toString().padStart(2, '0')}
                        </dd>
                      </div>
                      <div className="border-l border-border-subtle pl-2 py-2">
                        <dt className="text-ink-muted">Size</dt>
                        <dd className="mono-data mt-0.5 break-all text-ink">
                          {template.width} × {template.height}
                        </dd>
                      </div>
                    </dl>
                    <div className="mt-auto grid grid-cols-2 gap-2">
                      <Link
                        to={`/admin/templates/${template.id}/edit`}
                        className="btn btn-secondary px-2 text-xs"
                      >
                        <Icon name="edit" className="size-4" />
                        Edit
                      </Link>
                      <Link
                        to={`/photobooth/${template.id}`}
                        className="btn btn-secondary px-2 text-xs"
                      >
                        <Icon name="camera" className="size-4" />
                        Try
                      </Link>
                      <button
                        type="button"
                        onClick={() => openDelete(template)}
                        className="btn btn-danger col-span-2 px-2 text-xs"
                      >
                        <Icon name="delete" className="size-4" />
                        Delete
                      </button>
                    </div>
                  </div>
                </StaggerLi>
              )
            })}
          </ul>
          </Stagger>
        </section>
      )}

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title="Delete this template permanently?"
        confirmLabel="Delete template"
        loadingLabel="Deleting…"
        cancelLabel="Cancel"
        busy={deleting}
        onConfirm={confirmDelete}
        onCancel={cancelDelete}
      >
        <p>
          {pendingDelete ? `“${pendingDelete.name}”` : 'This template'} will be
          removed from the admin and user lists and can’t be used for new
          sessions. Existing gallery photos stay safe with their snapshot name,
          slug, and dimensions.
        </p>
        {deleteError && (
          <p role="alert" className="mt-2 text-sm text-danger">
            {deleteError}
          </p>
        )}
      </ConfirmDialog>
    </div>
  )
}
