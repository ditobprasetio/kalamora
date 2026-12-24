import { useRef, useState } from 'react'
import { Link } from 'react-router'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toTemplateError } from '../../api/errors'
import { adminTemplatesApi } from '../../api/templates'
import { BrandLoader } from '../../components/BrandLoader'
import { ConfirmDialog } from '../../components/ConfirmDialog'
import { DetailModal } from '../../components/DetailModal'
import { Icon } from '../../components/Icon'
import { Reveal, Stagger, StaggerLi } from '../../components/Motion'
import { SplitReveal } from '../../components/SplitReveal'
import { TemplateFrame } from '../../components/TemplateArt'
import { GridLines } from '../../components/Technical'
import type { Template } from '../../data/types'
import { formatDate } from '../../lib/format'
import { queryKeys } from '../../lib/queryClient'
import { shotsForSlots } from '../../lib/slots'
import {
  fetchAdminTemplates,
  invalidateTemplateQueries,
} from '../../lib/templateQueries'
import { useAppStore } from '../../store/useAppStore'

type StatusFilter = 'all' | 'active' | 'inactive'

const STATUS_FILTERS: Array<{ value: StatusFilter; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive' },
]

export function AdminTemplatesPage() {
  const showToast = useAppStore((state) => state.showToast)
  const queryClient = useQueryClient()
  const templatesQuery = useQuery({
    queryKey: queryKeys.admin.templates,
    queryFn: fetchAdminTemplates,
  })
  const templates = templatesQuery.data ?? []
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [selectedTemplate, setSelectedTemplate] = useState<Template | null>(null)
  const [modalOpen, setModalOpen] = useState(false)
  const [pendingDelete, setPendingDelete] = useState<Template | null>(null)
  const [deleteError, setDeleteError] = useState('')
  const closeButtonRef = useRef<HTMLButtonElement>(null)

  const deleteMutation = useMutation({
    mutationFn: (id: number) => adminTemplatesApi.delete(id),
    onSuccess: async () => {
      await invalidateTemplateQueries(queryClient, { photos: true })
      setPendingDelete(null)
      setModalOpen(false)
      showToast('Template deleted.')
    },
    onError: (error) => {
      setDeleteError(toTemplateError(error, 'delete'))
    },
  })

  const deleting = deleteMutation.isPending
  const confirmDelete = () => {
    if (!pendingDelete || deleting) return
    setDeleteError('')
    deleteMutation.mutate(pendingDelete.id)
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

  const openTemplate = (template: Template) => {
    setSelectedTemplate(template)
    setModalOpen(true)
  }
  const closeTemplate = () => {
    if (pendingDelete) return
    setModalOpen(false)
  }

  const activeCount = templates.filter((template) => template.isActive).length
  const inactiveCount = templates.length - activeCount
  const normalizedSearch = search.trim().toLowerCase()
  const filteredTemplates = templates.filter((template) => {
    const matchesSearch =
      !normalizedSearch || template.name.toLowerCase().includes(normalizedSearch)
    const matchesStatus =
      statusFilter === 'all' ||
      (statusFilter === 'active' ? template.isActive : !template.isActive)
    return matchesSearch && matchesStatus
  })
  const clearFilters = () => {
    setSearch('')
    setStatusFilter('all')
  }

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
        <Reveal
          delay={0.04}
          className="relative mt-4 flex flex-wrap items-center gap-x-5 gap-y-1 border-t border-border-subtle pt-3 text-xs"
        >
          <dl className="flex flex-wrap items-center gap-x-5 gap-y-1">
            <div className="flex items-baseline gap-2">
              <dt className="mono-label text-ink-muted">Total</dt>
              <dd className="mono-data font-semibold text-ink">
                {templatesQuery.data
                  ? templates.length.toString().padStart(2, '0')
                  : '--'}
              </dd>
            </div>
            <div className="flex items-baseline gap-2">
              <dt className="mono-label text-ink-muted">Active</dt>
              <dd className="mono-data font-semibold text-ink">
                {templatesQuery.data
                  ? activeCount.toString().padStart(2, '0')
                  : '--'}
              </dd>
            </div>
            <div className="flex items-baseline gap-2">
              <dt className="mono-label text-ink-muted">Inactive</dt>
              <dd className="mono-data font-semibold text-ink-muted">
                {templatesQuery.data
                  ? inactiveCount.toString().padStart(2, '0')
                  : '--'}
              </dd>
            </div>
          </dl>
        </Reveal>
      </section>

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
        <section aria-labelledby="admin-template-list-title" className="flex flex-col gap-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-border-subtle pb-2">
            <h2 id="admin-template-list-title" className="text-lg font-semibold">
              All templates
            </h2>
            <p
              aria-live="polite"
              className="mono-data text-sm text-ink-muted"
            >
              {filteredTemplates.length.toString().padStart(2, '0')} of{' '}
              {templates.length.toString().padStart(2, '0')}{' '}
              {templates.length === 1 ? 'template' : 'templates'}
            </p>
          </div>

          <div className="flex flex-col gap-3 border-2 border-ink bg-surface p-3 sm:flex-row sm:flex-wrap sm:items-end sm:justify-between">
            <div className="w-full min-w-0 sm:max-w-xs">
              <label
                htmlFor="admin-template-search"
                className="mono-label text-ink-muted"
              >
                Search templates
              </label>
              <input
                id="admin-template-search"
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search by name"
                className="input mt-1"
              />
            </div>
            <div
              role="group"
              aria-label="Filter templates by status"
              className="flex flex-wrap gap-2"
            >
              {STATUS_FILTERS.map((option) => {
                const pressed = statusFilter === option.value
                return (
                  <button
                    key={option.value}
                    type="button"
                    aria-pressed={pressed}
                    onClick={() => setStatusFilter(option.value)}
                    className={`btn min-h-11 px-3 text-xs ${
                      pressed
                        ? 'border-ink bg-ink text-ink-inverse hover:bg-ink'
                        : 'btn-secondary'
                    }`}
                  >
                    {option.label}
                  </button>
                )
              })}
            </div>
          </div>

          {filteredTemplates.length === 0 ? (
            <div className="relative isolate overflow-hidden border-2 border-dashed border-ink bg-surface-raised p-6 sm:p-8">
              <GridLines className="text-border-subtle" />
              <div className="relative flex flex-col items-start gap-3">
                <h3 className="text-xl font-semibold">No matching templates.</h3>
                <p className="max-w-md text-sm leading-6 text-ink-muted">
                  Try a different search term or show all statuses.
                </p>
                <button
                  type="button"
                  onClick={clearFilters}
                  className="btn btn-secondary min-h-11 w-full sm:w-auto"
                >
                  Clear filters
                </button>
              </div>
            </div>
          ) : (
            <Stagger>
              <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 xl:grid-cols-4">
                {filteredTemplates.map((template) => (
                  <StaggerLi key={template.id} className="min-w-0">
                    <button
                      type="button"
                      onClick={() => openTemplate(template)}
                      aria-label={`Open ${template.name} template`}
                      className="group block w-full min-w-0 border-2 border-ink bg-surface p-1.5 text-left transition-transform duration-150 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-focus)] motion-reduce:transition-none motion-reduce:hover:translate-y-0"
                    >
                      <div className="relative">
                        <TemplateFrame
                          image={template.imageUrl}
                          width={template.width}
                          height={template.height}
                          slots={template.slots}
                          framed={false}
                          frameAspect={4 / 5}
                          frameClassName="border border-border-subtle"
                        />
                        <span
                          className={`absolute right-1.5 top-1.5 inline-flex items-center gap-1 border bg-surface px-1.5 py-0.5 text-[11px] font-medium ${
                            template.isActive
                              ? 'border-success text-success'
                              : 'border-ink-muted text-ink-muted'
                          }`}
                        >
                          <span
                            className={`inline-block size-1.5 ${
                              template.isActive
                                ? 'bg-success'
                                : 'border border-ink-muted'
                            }`}
                            aria-hidden="true"
                          />
                          {template.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </div>
                      <p
                        title={template.name}
                        className="truncate px-1 pb-1 pt-2 text-sm font-semibold leading-snug text-ink"
                      >
                        {template.name}
                      </p>
                    </button>
                  </StaggerLi>
                ))}
              </ul>
            </Stagger>
          )}
        </section>
      )}

      {selectedTemplate && (
        <DetailModal
          open={modalOpen}
          onClose={closeTemplate}
          locked={Boolean(pendingDelete)}
          initialFocusRef={closeButtonRef}
          labelledBy="template-detail-title"
          describedBy="template-detail-meta"
        >
          <div className="flex shrink-0 items-center justify-center bg-surface-raised p-3 sm:p-4 lg:min-h-0 lg:flex-1">
            <div className="w-full max-w-[min(100%,44dvh)] lg:max-w-[min(100%,calc(80dvh_-_4rem))]">
              <TemplateFrame
                image={selectedTemplate.imageUrl}
                width={selectedTemplate.width}
                height={selectedTemplate.height}
                slots={selectedTemplate.slots}
                framed={false}
                frameAspect={4 / 5}
                frameClassName="border border-border-subtle"
              />
            </div>
          </div>

          <div className="flex w-full shrink-0 flex-col border-t-2 border-ink bg-surface lg:min-h-0 lg:w-80 lg:shrink lg:overflow-hidden lg:border-l-2 lg:border-t-0 xl:w-96">
            <div className="flex shrink-0 items-center justify-between gap-3 border-b-2 border-ink px-4 py-2.5">
              <p className="mono-label text-ink-muted">Template details</p>
              <button
                ref={closeButtonRef}
                type="button"
                onClick={closeTemplate}
                disabled={Boolean(pendingDelete)}
                aria-label="Close template preview"
                className="-mr-2 inline-flex size-11 shrink-0 items-center justify-center rounded-full text-ink-muted hover:text-ink disabled:opacity-50"
              >
                <Icon name="close" className="size-5" />
              </button>
            </div>

            <div
              className="p-4 sm:p-5 lg:min-h-0 lg:flex-1 lg:overflow-y-auto"
              data-lenis-prevent
            >
              <h2
                id="template-detail-title"
                className="min-w-0 break-words text-lg font-semibold leading-snug sm:text-xl"
              >
                {selectedTemplate.name}
              </h2>
              <dl
                id="template-detail-meta"
                className="mt-3 grid grid-cols-2 gap-3 border-t border-border-subtle pt-3 text-xs"
              >
                <div>
                  <dt className="text-ink-muted">Status</dt>
                  <dd className="mt-1">
                    <span
                      className={`inline-flex items-center gap-1.5 border px-1.5 py-0.5 text-xs font-medium ${
                        selectedTemplate.isActive
                          ? 'border-success bg-surface text-success'
                          : 'border-border bg-surface text-ink-muted'
                      }`}
                    >
                      <span
                        className={`inline-block size-2 ${
                          selectedTemplate.isActive
                            ? 'bg-success'
                            : 'border border-ink-muted'
                        }`}
                        aria-hidden="true"
                      />
                      {selectedTemplate.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </dd>
                </div>
                <div>
                  <dt className="text-ink-muted">Updated</dt>
                  <dd className="mono-data mt-0.5 text-ink">
                    {formatDate(selectedTemplate.updatedAt)}
                  </dd>
                </div>
                <div>
                  <dt className="text-ink-muted">Slots</dt>
                  <dd className="mono-data mt-0.5 text-ink">
                    {selectedTemplate.slots.length.toString().padStart(2, '0')}
                  </dd>
                </div>
                <div>
                  <dt className="text-ink-muted">Shots</dt>
                  <dd className="mono-data mt-0.5 text-ink">
                    {shotsForSlots(selectedTemplate.slots.length)
                      .toString()
                      .padStart(2, '0')}
                  </dd>
                </div>
              </dl>
            </div>

            <div className="shrink-0 border-t-2 border-ink bg-surface p-3">
              <div className="grid grid-cols-2 gap-2">
                <Link
                  to={`/admin/templates/${selectedTemplate.id}/edit`}
                  className="btn btn-secondary min-h-11 w-full px-3 text-xs"
                >
                  <Icon name="edit" className="size-4" />
                  Edit
                </Link>
                <Link
                  to={`/photobooth/${selectedTemplate.id}`}
                  className="btn btn-secondary min-h-11 w-full px-3 text-xs"
                >
                  <Icon name="camera" className="size-4" />
                  Try
                </Link>
              </div>
              <button
                type="button"
                onClick={() => openDelete(selectedTemplate)}
                disabled={Boolean(pendingDelete)}
                className="btn btn-danger mt-2 min-h-11 w-full px-3 text-xs"
              >
                <Icon name="delete" className="size-4" />
                Delete
              </button>
            </div>
          </div>
        </DetailModal>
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
