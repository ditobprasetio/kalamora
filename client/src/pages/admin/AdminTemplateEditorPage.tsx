import { useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toTemplateError } from '../../api/errors'
import { mapServerTemplate } from '../../api/mappers'
import { adminTemplatesApi } from '../../api/templates'
import type { ServerTemplate } from '../../api/types'
import { BrandLoader } from '../../components/BrandLoader'
import { ConfirmDialog } from '../../components/ConfirmDialog'
import { Icon } from '../../components/Icon'
import { SlotEditor } from '../../components/SlotEditor'
import { GridLines } from '../../components/Technical'
import type { Slot, Template } from '../../data/types'
import { queryKeys } from '../../lib/queryClient'
import { overlapPairs } from '../../lib/slots'
import {
  fetchAdminTemplates,
  invalidateTemplateQueries,
} from '../../lib/templateQueries'
import { useAppStore } from '../../store/useAppStore'
import {
  defaultSlots,
  MAX_TEMPLATE_NAME_LENGTH,
} from './template-editor/constants'
import { ReadinessPanel } from './template-editor/ReadinessPanel'
import { TemplateImageField } from './template-editor/TemplateImageField'
import { useTemplateImage } from './template-editor/useTemplateImage'

function MissingTemplateState() {
  return (
    <div className="relative isolate flex flex-col items-start gap-4 overflow-hidden border-2 border-ink bg-surface-raised p-6 sm:p-8">
      <GridLines className="text-border-subtle" />
      <div className="relative flex flex-col items-start gap-3">
        <h1 className="text-2xl font-semibold">This template doesn’t exist.</h1>
        <p className="max-w-md text-sm text-ink-muted">
          It may have been deleted. Existing gallery photos keep their template
          snapshot.
        </p>
        <Link to="/admin/templates" className="btn btn-secondary">
          <Icon name="back" className="size-5" />
          Back to templates
        </Link>
      </div>
    </div>
  )
}

export function AdminTemplateEditorPage() {
  const { id } = useParams()
  const parsedId = id ? Number(id) : undefined
  const templateId =
    parsedId !== undefined && Number.isInteger(parsedId) && parsedId > 0
      ? parsedId
      : undefined
  const templatesQuery = useQuery({
    queryKey: queryKeys.admin.templates,
    queryFn: fetchAdminTemplates,
    enabled: templateId !== undefined,
  })

  if (id && templateId === undefined) return <MissingTemplateState />
  if (templateId !== undefined) {
    if (templatesQuery.isPending) {
      return (
        <div
          aria-label="Loading template"
          className="relative isolate flex min-h-56 items-center justify-center overflow-hidden border-2 border-ink bg-surface-raised p-6"
        >
          <GridLines className="text-border-subtle" />
          <BrandLoader label="Loading template" />
        </div>
      )
    }
    if (templatesQuery.isError) {
      return (
        <div
          role="alert"
          className="relative isolate flex flex-col items-start gap-4 overflow-hidden border-2 border-ink bg-surface-raised p-6 sm:p-8"
        >
          <GridLines className="text-border-subtle" />
          <div className="relative flex flex-col items-start gap-3">
            <h1 className="text-2xl font-semibold">
              Could not load this template.
            </h1>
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
        </div>
      )
    }
    const template = templatesQuery.data.find((item) => item.id === templateId)
    if (!template) return <MissingTemplateState />
    return <TemplateForm key={template.id} template={template} />
  }

  return <TemplateForm key="new" />
}

function TemplateForm({ template }: { template?: Template }) {
  const showToast = useAppStore((state) => state.showToast)
  const queryClient = useQueryClient()
  const navigate = useNavigate()

  const [name, setName] = useState(template?.name ?? '')
  const [active, setActive] = useState(template?.isActive ?? true)
  const [slots, setSlots] = useState<Slot[]>(() =>
    template ? template.slots.map((slot) => ({ ...slot })) : defaultSlots(),
  )
  const [error, setError] = useState('')
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [deleteError, setDeleteError] = useState('')
  const [busyAction, setBusyAction] = useState<'save' | 'try' | null>(null)

  const deleteMutation = useMutation({
    mutationFn: () => {
      if (!template) return Promise.resolve()
      return adminTemplatesApi.delete(template.id)
    },
    onSuccess: async () => {
      await invalidateTemplateQueries(queryClient, { photos: true })
      setConfirmDelete(false)
      showToast('Template deleted.')
      navigate('/admin/templates')
    },
    onError: (caught) => {
      setDeleteError(toTemplateError(caught, 'delete'))
    },
  })

  const deleting = deleteMutation.isPending
  const {
    selectedFile,
    previewUrl,
    width,
    height,
    uploading,
    uploadError,
    image,
    hasImage,
    handleUpload,
    removeImage,
  } = useTemplateImage({
    template,
    blocked: busyAction !== null || deleting,
    onClearError: () => setError(''),
    onToast: showToast,
  })

  const pairs = overlapPairs(slots)
  const hasOverlap = pairs.length > 0

  const checks = [
    {
      label: 'Template name',
      detail: name.trim() ? 'Ready' : 'Required',
      ok: Boolean(name.trim()),
    },
    {
      label: 'Template image',
      detail: hasImage ? `${width} × ${height} px` : 'PNG, JPEG, or WebP',
      ok: hasImage,
    },
    {
      label: 'Slot count',
      detail: `${slots.length.toString().padStart(2, '0')} of 06 used`,
      ok: slots.length >= 1 && slots.length <= 6,
    },
    {
      label: 'Slot overlap',
      detail: hasOverlap ? 'Fix overlap' : 'No overlap',
      ok: !hasOverlap,
    },
  ]

  const validate = (): boolean => {
    if (!name.trim()) {
      setError('Template name is required.')
      return false
    }
    if (name.trim().length < 3) {
      setError('Template name must be at least 3 characters.')
      return false
    }
    if (name.trim().length > MAX_TEMPLATE_NAME_LENGTH) {
      setError('Template name must be 60 characters or fewer.')
      return false
    }
    if (!hasImage) {
      setError('Upload a template image before saving.')
      return false
    }
    if (hasOverlap) {
      setError('Fix overlapping slots before saving.')
      return false
    }
    if (slots.length < 1 || slots.length > 6) {
      setError('Slot count must be between 1 and 6.')
      return false
    }
    return true
  }

  const saveTemplate = async (mode: 'save' | 'try') => {
    if (busyAction || uploading || deleting) return
    setError('')
    if (!validate()) return
    setBusyAction(mode)
    let stage: 'create' | 'update' | 'replaceImage' = template
      ? 'update'
      : 'create'
    try {
      const trimmedName = name.trim()
      let saved: ServerTemplate
      if (template) {
        stage = 'update'
        saved = await adminTemplatesApi.update(template.id, {
          name: trimmedName,
          slots,
          isActive: active,
        })
        if (selectedFile) {
          stage = 'replaceImage'
          saved = await adminTemplatesApi.replaceImage(
            template.id,
            selectedFile,
            selectedFile.name,
          )
        }
      } else {
        if (!selectedFile) {
          setError('Upload a template image before saving.')
          return
        }
        stage = 'create'
        saved = await adminTemplatesApi.create({
          name: trimmedName,
          image: selectedFile,
          slots,
        })
      }
      const mapped = mapServerTemplate(saved)
      await invalidateTemplateQueries(queryClient)
      if (mode === 'try') {
        navigate(`/photobooth/${mapped.id}`)
      } else {
        showToast('Template saved.')
        navigate('/admin/templates')
      }
    } catch (caught) {
      setError(toTemplateError(caught, stage))
    } finally {
      setBusyAction(null)
    }
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    void saveTemplate('save')
  }

  const handleTry = () => {
    void saveTemplate('try')
  }

  const handleDelete = () => {
    if (!template || deleting) return
    setDeleteError('')
    deleteMutation.mutate()
  }

  const cancelDelete = () => {
    if (deleting) return
    setConfirmDelete(false)
    setDeleteError('')
  }

  const busy = busyAction !== null || uploading || deleting

  return (
    <div className="flex flex-col gap-5">
      <section className="relative isolate overflow-hidden border-b-2 border-ink pb-4">
        <GridLines className="text-border-subtle" />
        <div className="relative flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <Link
              to="/admin/templates"
              className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-ink-muted hover:text-ink"
            >
              <Icon name="back" className="size-4" />
              Templates
            </Link>
            <h1 className="mt-1 text-2xl font-semibold sm:text-3xl">
              {template ? 'Edit template' : 'New template'}
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-ink-muted">
              Set the name, upload a background image, and place between one and
              six photo slots. Overlapping slots must be fixed before saving.
            </p>
          </div>
          <div className="flex shrink-0 flex-col items-start gap-1 border-l-2 border-ink pl-3 sm:items-end">
            <span className="mono-label text-ink-muted">
              {template ? 'Editing' : 'New draft'}
            </span>
            {template && (
              <span className="mono-data border border-border bg-surface px-2 py-1 text-xs text-ink-muted">
                {template.id}
              </span>
            )}
          </div>
        </div>
      </section>

      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
        {error && (
          <p
            role="alert"
            className="border-l-4 border-danger bg-surface-raised px-3 py-2 text-sm text-danger"
          >
            {error}
          </p>
        )}

        <div className="grid gap-5 lg:grid-cols-12 lg:items-start">
          <div className="flex min-w-0 flex-col gap-4 lg:col-span-5">
            <section className="border-2 border-ink bg-surface">
              <div className="flex items-center justify-between gap-2 border-b-2 border-ink bg-surface-raised px-3 py-2">
                <h2 className="text-sm font-semibold">Template details</h2>
              </div>
              <div className="flex flex-col gap-4 p-3 sm:p-4">
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="template-name" className="label">
                    Template name
                  </label>
                  <input
                    id="template-name"
                    name="name"
                    className="input"
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    placeholder="e.g. Three Pauses"
                    aria-invalid={
                      error === 'Template name is required.' ||
                      error ===
                        'Template name must be at least 3 characters.' ||
                      error ===
                        'Template name must be 60 characters or fewer.'
                    }
                    maxLength={MAX_TEMPLATE_NAME_LENGTH}
                    disabled={busy}
                  />
                </div>

                <TemplateImageField
                  hasImage={hasImage}
                  width={width}
                  height={height}
                  previewUrl={previewUrl}
                  uploading={uploading}
                  uploadError={uploadError}
                  busy={busy}
                  onUpload={handleUpload}
                  onRemove={removeImage}
                />

                <label className="flex min-h-11 cursor-pointer items-start gap-3 border-2 border-ink bg-surface p-3 text-sm">
                  <input
                    type="checkbox"
                    checked={active}
                    onChange={(event) => setActive(event.target.checked)}
                    className="mt-0.5"
                    disabled={busy}
                  />
                  <span className="min-w-0">
                    <span className="block font-medium">Active template</span>
                    <span className="mt-0.5 block text-xs leading-5 text-ink-muted">
                      Inactive templates are hidden from users, but admins can
                      still try them.
                    </span>
                  </span>
                </label>
              </div>
            </section>

            <section className="grid grid-cols-1 gap-2 border-2 border-ink bg-surface p-3 min-[420px]:grid-cols-2">
              <button
                type="submit"
                disabled={busy}
                aria-busy={busyAction === 'save'}
                className="btn btn-primary min-h-11 w-full min-w-0 px-3"
              >
                <Icon name="save" className="size-5 shrink-0" />
                {busyAction === 'save' ? 'Saving…' : 'Save'}
              </button>
              <button
                type="button"
                onClick={handleTry}
                disabled={hasOverlap || busy}
                aria-busy={busyAction === 'try'}
                className="btn btn-secondary min-h-11 w-full min-w-0 px-3"
              >
                <Icon name="camera" className="size-5 shrink-0" />
                {busyAction === 'try' ? 'Preparing…' : 'Try template'}
              </button>
              <Link
                to="/admin/templates"
                aria-disabled={busy}
                onClick={(event) => {
                  if (busy) event.preventDefault()
                }}
                className={`btn btn-secondary min-h-11 w-full min-w-0 px-3 ${
                  busy ? 'pointer-events-none opacity-50' : ''
                }`}
              >
                Cancel
              </Link>
              {template && (
                <button
                  type="button"
                  onClick={() => {
                    setDeleteError('')
                    setConfirmDelete(true)
                  }}
                  disabled={busy}
                  aria-busy={deleting}
                  className="btn btn-danger min-h-11 w-full min-w-0 px-3"
                >
                  <Icon name="delete" className="size-5 shrink-0" />
                  Delete template
                </button>
              )}
            </section>

            <ReadinessPanel checks={checks} />
          </div>

          <div className="min-w-0 lg:col-span-7">
            <SlotEditor
              image={image}
              width={width}
              height={height}
              slots={slots}
              onChange={setSlots}
            />
          </div>
        </div>

        {hasOverlap && (
          <p
            role="alert"
            className="border-l-4 border-danger bg-surface-raised px-3 py-2 text-sm text-danger"
          >
            Fix overlapping slots to save or try the template.
          </p>
        )}
      </form>

      <ConfirmDialog
        open={confirmDelete}
        title="Delete this template permanently?"
        confirmLabel="Delete template"
        loadingLabel="Deleting…"
        cancelLabel="Cancel"
        busy={deleting}
        onConfirm={handleDelete}
        onCancel={cancelDelete}
      >
        <p>
          The template is removed from the admin and user lists and can’t be used
          for new sessions. Existing gallery photos stay safe with their snapshot
          name, slug, and dimensions.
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
